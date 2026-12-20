import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');

async function graphql(token, query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'hungvu25-profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`);
  }
  return payload.data;
}

function computeStreaks(weeks) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const days = [];
  for (const week of weeks) {
    for (const d of week.contributionDays) {
      if (d.date <= todayStr) {
        days.push({
          date: d.date,
          count: d.contributionCount,
          weekday: d.weekday,
        });
      }
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  let longest = { count: 0, start: null, end: null };
  let run = { count: 0, start: null, end: null };

  for (const d of days) {
    if (d.count > 0) {
      if (run.count === 0) run.start = d.date;
      run.count += 1;
      run.end = d.date;
      if (run.count >= longest.count) {
        longest = { ...run };
      }
    } else {
      run = { count: 0, start: null, end: null };
    }
  }

  // Current streak: check from last day (or yesterday if today has 0 so far)
  let current = { count: 0, start: null, end: null };
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  if (idx >= 0 && days[idx].count > 0) {
    const end = days[idx].date;
    let start = end;
    let count = 0;
    while (idx >= 0 && days[idx].count > 0) {
      start = days[idx].date;
      count += 1;
      idx -= 1;
    }
    current = { count, start, end };
  }

  return { longest, current };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('[fetch] No GITHUB_TOKEN set — skipping live GitHub fetch (renderer will use sample data if needed).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;

  console.log(`[fetch] Querying GitHub GraphQL data for @${login}...`);

  const baseQuery = `
    query BaseProfile($login: String!, $after: String) {
      user(login: $login) {
        login
        name
        createdAt
        followers { totalCount }
        pullRequests { totalCount }
        issues { totalCount }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                date
                weekday
              }
            }
          }
        }
        repositories(
          first: 100
          after: $after
          ownerAffiliations: [OWNER]
          isFork: false
          privacy: PUBLIC
          orderBy: { field: UPDATED_AT, direction: DESC }
        ) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            name
            stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
      }
    }
  `;

  let after = null;
  let user = null;
  const allRepos = [];

  do {
    const data = await graphql(token, baseQuery, { login, after });
    if (!data?.user) {
      throw new Error(`GitHub user "${login}" not found.`);
    }
    if (!user) user = data.user;
    allRepos.push(...data.user.repositories.nodes);
    after = data.user.repositories.pageInfo.hasNextPage
      ? data.user.repositories.pageInfo.endCursor
      : null;
  } while (after);

  // Query lifetime commits across all years since account creation
  const startYear = new Date(user.createdAt).getUTCFullYear();
  const currentYear = new Date().getUTCFullYear();
  let totalCommits =
    user.contributionsCollection.totalCommitContributions +
    (user.contributionsCollection.restrictedContributionsCount || 0);

  if (currentYear >= startYear) {
    try {
      const yearFields = [];
      for (let y = startYear; y <= currentYear; y++) {
        const from = `${y}-01-01T00:00:00Z`;
        const to = `${y}-12-31T23:59:59Z`;
        yearFields.push(`
          y${y}: contributionsCollection(from: "${from}", to: "${to}") {
            totalCommitContributions
            restrictedContributionsCount
          }
        `);
      }
      const yearsQuery = `
        query LifetimeCommits($login: String!) {
          user(login: $login) {
            ${yearFields.join('\n')}
          }
        }
      `;
      const yearsData = await graphql(token, yearsQuery, { login });
      let sum = 0;
      for (let y = startYear; y <= currentYear; y++) {
        const bucket = yearsData?.user?.[`y${y}`];
        if (bucket) {
          sum += (bucket.totalCommitContributions || 0) + (bucket.restrictedContributionsCount || 0);
        }
      }
      if (sum > totalCommits) {
        totalCommits = sum;
      }
    } catch (err) {
      console.warn(`[fetch] Multi-year commit query fallback to trailing year: ${err.message}`);
    }
  }

  let totalStars = 0;
  const langMap = new Map();
  const excludedLangRepos = new Set((config.excludeLanguageRepos || []).map((n) => n.toLowerCase()));

  for (const repo of allRepos) {
    totalStars += repo.stargazerCount || 0;
    if (excludedLangRepos.has(repo.name.toLowerCase())) continue;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const prev = langMap.get(name) || { name, size: 0, color: edge.node.color };
      prev.size += edge.size;
      langMap.set(name, prev);
    }
  }

  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);
  const calendar = user.contributionsCollection.contributionCalendar;
  const streaks = computeStreaks(calendar.weeks);

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits: totalCommits,
      prs: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      stars: totalStars,
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions,
      weeks: calendar.weeks,
      longestStreak: streaks.longest,
      currentStreak: streaks.current,
    },
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(
    `[fetch] Saved live data to profile/data/github.json — ` +
      `${output.stats.commits} commits, ${output.stats.repos} repos, ${output.stats.stars} stars, ` +
      `${output.calendar.totalContributions} contributions (longest streak: ${streaks.longest.count}d).`
  );
}

main().catch((err) => {
  console.error('[fetch] Failed:', err.message);
  process.exit(1);
});
