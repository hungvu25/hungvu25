import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');
const FONT_REG_PATH = path.join(__dirname, 'fonts', 'JetBrainsMono-Regular.ttf');
const FONT_BOLD_PATH = path.join(__dirname, 'fonts', 'JetBrainsMono-Bold.ttf');

// 5x7 Pixel Font for Header Name
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['000', '000', '000', '000', '000', '010', '010'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const ICON_MAP = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === 'object' && val.slug && val.path) {
    ICON_MAP.set(val.slug, val);
  }
}

// Custom crisp line icons when simple-icons doesn't include a logo (e.g. C#, LinkedIn)
const CUSTOM_LINE_ICONS = {
  csharp: (color) => `
    <g fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2.2L20.5 7.1V16.9L12 21.8L3.5 16.9V7.1L12 2.2Z"/>
      <path d="M11.6 8.8A3.6 3.6 0 1 0 11.6 15.2"/>
      <line x1="14.6" y1="9.2" x2="14.6" y2="14.8"/>
      <line x1="17.3" y1="9.2" x2="17.3" y2="14.8"/>
      <line x1="13.5" y1="10.9" x2="18.4" y2="10.9"/>
      <line x1="13.5" y1="13.1" x2="18.4" y2="13.1"/>
    </g>`,
  linkedin: (color) => `
    <g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3.5"/>
      <line x1="8" y1="11" x2="8" y2="16.5"/>
      <circle cx="8" cy="7.8" r="0.9" fill="${color}" stroke="none"/>
      <path d="M12 16.5V13.2C12 11.8 13 10.9 14.3 10.9C15.6 10.9 16.4 11.8 16.4 13.2V16.5"/>
      <line x1="12" y1="11" x2="12" y2="16.5"/>
    </g>`,
  email: (color) => `
    <g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/>
      <path d="M3.5 6L12 12.5L20.5 6"/>
    </g>`,
  default: (color) => `
    <g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/>
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/>
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/>
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>
    </g>`,
};

function renderIcon24(slug, x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  const found = ICON_MAP.get(slug);
  if (found) {
    return `<g transform="translate(${x}, ${y}) scale(${scale})"><path d="${found.path}" fill="${color}"/></g>`;
  }
  const fn = CUSTOM_LINE_ICONS[slug] || CUSTOM_LINE_ICONS.default;
  return `<g transform="translate(${x}, ${y}) scale(${scale})">${fn(color)}</g>`;
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatNum(n) {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return Number(n).toLocaleString('en-US');
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function formatRangeShort(start, end) {
  if (!start || !end) return 'No active streak';
  const [, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (start === end) return `${months[m1 - 1]} ${d1}, ${y2}`;
  return `${months[m1 - 1]} ${d1} – ${months[m2 - 1]} ${d2}, ${y2}`;
}

function wrapText(text, maxChars) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Language color map (distinct neon-purple-harmonized hues for light & dark modes)
const LANG_PALETTE_DARK = ['#8B5CF6', '#EC4899', '#38BDF8', '#F59E0B', '#10B981', '#A78BFA'];
const LANG_PALETTE_LIGHT = ['#7C3AED', '#DB2777', '#0284C7', '#D97706', '#059669', '#6366F1'];
const KNOWN_LANG_COLORS = {
  'C#': { dark: '#9B6BFF', light: '#7C3AED' },
  TypeScript: { dark: '#38BDF8', light: '#0284C7' },
  JavaScript: { dark: '#FBBF24', light: '#D97706' },
  Python: { dark: '#34D399', light: '#059669' },
  HTML: { dark: '#F472B6', light: '#DB2777' },
  CSS: { dark: '#A78BFA', light: '#6D28D9' },
  'C++': { dark: '#FB7185', light: '#E11D48' },
  PHP: { dark: '#818CF8', light: '#4F46E5' },
};

// Build sample data fallback when profile/data/github.json doesn't exist
function buildSampleData(username) {
  const rand = seededRand(25082026);
  const weeks = [];
  const start = new Date(Date.UTC(2025, 11, 21));
  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      // Create a sample 14-day streak in weeks 34-35
      const idx = w * 7 + d;
      let count = 0;
      if (idx >= 240 && idx <= 253) {
        count = 2 + Math.floor(rand() * 7);
      } else if (rand() > 0.56) {
        count = 1 + Math.floor(rand() * 6);
      }
      contributionDays.push({
        date: iso,
        contributionCount: count,
        weekday: d,
      });
    }
    weeks.push({ contributionDays });
  }
  return {
    isSample: true,
    username,
    stats: {
      commits: 240,
      prs: 14,
      issues: 9,
      stars: 12,
      repos: 25,
      followers: 8,
    },
    languages: [
      { name: 'C#', size: 46000 },
      { name: 'TypeScript', size: 21000 },
      { name: 'JavaScript', size: 15000 },
      { name: 'Python', size: 11000 },
      { name: 'HTML', size: 7000 },
    ],
    calendar: {
      totalContributions: 385,
      weeks,
      longestStreak: { count: 14, start: '2026-08-18', end: '2026-08-31' },
      currentStreak: { count: 4, start: '2026-12-17', end: '2026-12-20' },
    },
  };
}

// Font subsetting cache per unique character set
function createFontSubsetter(regBuf, boldBuf) {
  const cache = new Map();
  async function getFontCss(svgBody) {
    // Extract all text content between > and < plus common ASCII digits/letters safety
    const textMatches = svgBody.match(/>([^<]+)</g) || [];
    const rawText = textMatches
      .map((m) => m.slice(1, -1))
      .join('')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    const chars = [...new Set((rawText + ' •·↗✓$()[]->0123456789').split(''))].sort().join('');
    if (cache.has(chars)) return cache.get(chars);

    const [subReg, subBold] = await Promise.all([
      subsetFont(regBuf, chars, { targetFormat: 'woff2' }),
      subsetFont(boldBuf, chars, { targetFormat: 'woff2' }),
    ]);

    const regB64 = Buffer.from(subReg).toString('base64');
    const boldB64 = Buffer.from(subBold).toString('base64');
    const css = `
      @font-face {
        font-family: 'JBMono';
        font-style: normal;
        font-weight: 400;
        src: url(data:font/woff2;base64,${regB64}) format('woff2');
      }
      @font-face {
        font-family: 'JBMono';
        font-style: normal;
        font-weight: 700;
        src: url(data:font/woff2;base64,${boldB64}) format('woff2');
      }
    `;
    cache.set(chars, css);
    return css;
  }
  return getFontCss;
}

// Delay bucket CSS classes (.d0 .. .d47) spanning 0s .. 1.65s inside a 12.5s cycle
function buildDelayClasses(count = 48, maxDelay = 1.65) {
  const rules = [];
  for (let i = 0; i < count; i++) {
    const delay = ((i / Math.max(1, count - 1)) * maxDelay).toFixed(3);
    rules.push(`.d${i}{animation-delay:${delay}s}`);
  }
  return rules.join('');
}

const BASE_ANIM_CSS = `
  .mono { font-family: 'JBMono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace; }
  @keyframes sqPop {
    0% { opacity: 0; transform: scale(0.35); }
    4.5% { opacity: 1; transform: scale(1.06); }
    7% { opacity: 1; transform: scale(1); }
    78% { opacity: 1; transform: scale(1); }
    84% { opacity: 0; transform: scale(0.45); }
    100% { opacity: 0; transform: scale(0.35); }
  }
  @keyframes fadeSlide {
    0% { opacity: 0; transform: translateY(6px); }
    6% { opacity: 1; transform: translateY(0); }
    78% { opacity: 1; transform: translateY(0); }
    84% { opacity: 0; transform: translateY(-4px); }
    100% { opacity: 0; transform: translateY(6px); }
  }
  .sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: sqPop 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
  }
  .fs {
    animation: fadeSlide 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
  }
  ${buildDelayClasses(48, 1.65)}
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
      stroke-dashoffset: 0 !important;
    }
  }
`;

async function wrapSvg({ width, height, title, extraCss = '', body, getFontCss }) {
  const fontCss = await getFontCss(body);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(title)}">`,
    `<title>${esc(title)}</title>`,
    `<style>${fontCss}${BASE_ANIM_CSS}${extraCss}</style>`,
    body,
    `</svg>`,
  ].join('\n');
}

function cardFrame(width, height, theme, sampleBadge = false) {
  const badge = sampleBadge
    ? `<g transform="translate(${width - 142}, 18)">
        <rect width="114" height="24" rx="6" fill="${theme.squares[1]}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="9" y="8" width="8" height="8" rx="2" fill="${theme.squares[3]}"/>
        <text x="23" y="16" class="mono" font-size="11" font-weight="700" fill="${theme.text}">Sample data</text>
      </g>`
    : '';
  return `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
    ${badge}
  `;
}

function sectionHeader(x, y, label, rightText, theme, rightOffset = 32, cardWidth = 1280) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="7" height="7" rx="1.8" fill="${theme.squares[3]}"/>
      <rect x="9" y="0" width="7" height="7" rx="1.8" fill="${theme.squares[2]}"/>
      <rect x="0" y="9" width="7" height="7" rx="1.8" fill="${theme.squares[4]}"/>
      <rect x="9" y="9" width="7" height="7" rx="1.8" fill="${theme.squares[1]}"/>
      <text x="26" y="13" class="mono" font-size="13" font-weight="700" letter-spacing="1.2" fill="${theme.text}">${esc(label)}</text>
    </g>
    ${
      rightText
        ? `<text x="${cardWidth - rightOffset}" y="${y + 13}" text-anchor="end" class="mono" font-size="12" fill="${theme.secondary}">${esc(rightText)}</text>`
        : ''
    }
  `;
}

// Read avatar.jpg via sharp at 400x400 (10x10 supersampling per cell) so white background never bleeds into dark hair/shirt edges
async function loadAvatarGrid(avatarCfg) {
  const fullPath = path.resolve(ROOT_DIR, avatarCfg.path || 'profile/avatar.jpg');
  const bgThreshold = avatarCfg.bgThreshold ?? 232;
  const S = 10; // 10x10 subpixels per grid cell -> 400x400
  const W = 40 * S;

  const { data } = await sharp(fullPath)
    .resize(W, W, { fit: 'cover', position: 'centre' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cells = [];
  const fgLums = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      let fgCount = 0;
      let lumSum = 0;
      for (let sr = 0; sr < S; sr++) {
        for (let sc = 0; sc < S; sc++) {
          const idx = ((r * S + sr) * W + (c * S + sc)) * 3;
          const R = data[idx];
          const G = data[idx + 1];
          const B = data[idx + 2];
          const lum = 0.299 * R + 0.587 * G + 0.114 * B;
          const sat = Math.max(R, G, B) - Math.min(R, G, B);
          const isBg = lum >= bgThreshold && sat < 28;
          if (!isBg) {
            // Also skip thin 1px anti-aliased bright halo pixels (>205 lum with near-zero saturation)
            if (lum > 205 && sat < 18) continue;
            fgCount += 1;
            lumSum += lum;
          }
        }
      }
      const isCellBg = fgCount < 45;
      const lum = isCellBg ? 255 : lumSum / fgCount;
      cells.push({ r, c, lum, isBg: isCellBg });
      if (!isCellBg) fgLums.push(lum);
    }
  }

  // Compute percentile thresholds across foreground pixels so all 7 shades read crisply as a face
  fgLums.sort((a, b) => a - b);
  const pct = (p) => fgLums[Math.min(fgLums.length - 1, Math.max(0, Math.floor(p * fgLums.length)))] ?? 128;
  const cuts = [pct(0.16), pct(0.32), pct(0.46), pct(0.60), pct(0.75), pct(0.89)];

  for (const cell of cells) {
    if (cell.isBg) {
      cell.level = -1;
    } else {
      let lv = 6;
      for (let i = 0; i < cuts.length; i++) {
        if (cell.lum <= cuts[i]) {
          lv = i;
          break;
        }
      }
      cell.level = lv;
    }
  }
  return cells;
}

function buildPixelNameBitmap(text) {
  const upper = text.toUpperCase().slice(0, 10);
  const cols = [];
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' '];
    const w = glyph[0].length;
    for (let c = 0; c < w; c++) {
      const colBits = [];
      for (let r = 0; r < 7; r++) {
        colBits.push(glyph[r][c] === '1');
      }
      cols.push(colBits);
    }
    if (i < upper.length - 1) {
      cols.push([false, false, false, false, false, false, false]);
    }
  }
  return cols;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(config, avatarCells, mode, theme, getFontCss) {
  const W = 1280;
  const H = 420;

  // Portrait shades:
  // In light mode: portrait[0..6] goes lightest -> darkest, so bright skin (level 6) -> portrait[0], dark hair/eyes (level 0) -> portrait[6]
  // In dark mode: portrait[0..6] goes darkest -> lightest, so dark hair/eyes (level 0) -> portrait[0], bright skin (level 6) -> portrait[6]
  const portraitRects = [];
  const pX0 = 34;
  const pY0 = 31;
  const pSize = 7.2;
  const pStep = 9.0;

  for (const cell of avatarCells) {
    const x = (pX0 + cell.c * pStep).toFixed(1);
    const y = (pY0 + cell.r * pStep).toFixed(1);
    let fill = theme.squares[0];
    if (cell.level >= 0) {
      const shadeIdx = mode === 'light' ? 6 - cell.level : cell.level;
      fill = theme.portrait[shadeIdx];
    }
    const dIdx = Math.min(47, Math.floor(((cell.r + cell.c) / 78) * 44));
    portraitRects.push(
      `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}" class="sq d${dIdx}"/>`
    );
  }

  // Right side: 47 x 11 contribution graph that morphs into 5x7 pixel name + soft shimmer sweep
  const nameCols = buildPixelNameBitmap(config.headerName || 'HUNG VU');
  const gridCols = Math.max(47, nameCols.length + 6);
  const gridRows = 11;
  const padX = Math.floor((gridCols - nameCols.length) / 2);
  const padY = 2;

  const availW = 796;
  const cellStep = Math.floor(availW / gridCols); // 16 or 17
  const cellSize = cellStep - 3;
  const gX0 = 442;
  const gY0 = 46;

  const rand = seededRand(79560590);
  const bannerRects = [];

  for (let c = 0; c < gridCols; c++) {
    const nc = c - padX;
    const colDelay = ((c / Math.max(1, gridCols - 1)) * 1.35).toFixed(3);
    for (let r = 0; r < gridRows; r++) {
      const nr = r - padY;
      const isName = nc >= 0 && nc < nameCols.length && nr >= 0 && nr < 7 && nameCols[nc][nr];
      const x = gX0 + c * cellStep;
      const y = gY0 + r * cellStep;

      // Random initial contribution shade index 0..3
      const rnd = rand();
      const randLevel = rnd < 0.42 ? 0 : rnd < 0.68 ? 1 : rnd < 0.87 ? 2 : 3;

      if (isName) {
        // Resting fill is vibrant accent; animation starts at random contribution shade, lights up left-to-right, sweeps bright shimmer, holds!
        const activeFill = mode === 'dark' ? theme.squares[3] : theme.squares[3];
        bannerRects.push(
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="${activeFill}" class="nc r${randLevel}" style="animation-delay:${colDelay}s"/>`
        );
      } else {
        // Ambient cell: starts as random contribution graph, then settles to subtle background grid so the name stands out cleanly
        const restFill = rnd < 0.84 ? theme.squares[0] : mode === 'dark' ? '#23173B' : '#E5DAFA';
        bannerRects.push(
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="${restFill}" class="bgc r${randLevel}" style="animation-delay:${colDelay}s"/>`
        );
      }
    }
  }

  const sweepColor = mode === 'dark' ? '#F3E8FF' : '#4C1D95';
  const activeColor = theme.squares[3];
  const dimBg = theme.squares[0];

  const headerExtraCss = `
    .r0 { --init-fill: ${theme.squares[0]}; }
    .r1 { --init-fill: ${theme.squares[1]}; }
    .r2 { --init-fill: ${theme.squares[2]}; }
    .r3 { --init-fill: ${theme.squares[3]}; }
    @keyframes nameMorph {
      0% { opacity: 0; fill: var(--init-fill); transform: scale(0.4); }
      4% { opacity: 1; fill: var(--init-fill); transform: scale(1); }
      11% { opacity: 1; fill: var(--init-fill); transform: scale(1); }
      16% { opacity: 1; fill: ${activeColor}; transform: scale(1.1); }
      21% { opacity: 1; fill: ${sweepColor}; transform: scale(1.14); }
      27% { opacity: 1; fill: ${activeColor}; transform: scale(1); }
      79% { opacity: 1; fill: ${activeColor}; transform: scale(1); }
      86% { opacity: 0; fill: ${activeColor}; transform: scale(0.45); }
      100% { opacity: 0; fill: var(--init-fill); transform: scale(0.4); }
    }
    @keyframes bgMorph {
      0% { opacity: 0; fill: var(--init-fill); transform: scale(0.4); }
      4% { opacity: 1; fill: var(--init-fill); transform: scale(1); }
      11% { opacity: 1; fill: var(--init-fill); transform: scale(1); }
      19% { opacity: 0.72; fill: ${dimBg}; transform: scale(1); }
      79% { opacity: 0.72; fill: ${dimBg}; transform: scale(1); }
      86% { opacity: 0; fill: ${dimBg}; transform: scale(0.45); }
      100% { opacity: 0; fill: var(--init-fill); transform: scale(0.4); }
    }
    .nc {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameMorph 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    .bgc {
      transform-box: fill-box;
      transform-origin: center;
      animation: bgMorph 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
  `;

  const legendX = gX0 + gridCols * cellStep - 135;
  const metaY = gY0 + gridRows * cellStep + 26;

  const body = `
    ${cardFrame(W, H, theme, false)}
    <rect x="24" y="21" width="378" height="378" rx="12" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
    ${portraitRects.join('\n')}

    <line x1="418" y1="28" x2="418" y2="392" stroke="${theme.border}" stroke-width="1" stroke-dasharray="4 4"/>

    ${bannerRects.join('\n')}

    <g class="fs d18">
      <rect x="${gX0}" y="${metaY - 12}" width="10" height="10" rx="2.5" fill="${theme.squares[3]}"/>
      <text x="${gX0 + 18}" y="${metaY - 2}" class="mono" font-size="13" font-weight="700" fill="${theme.squares[mode === 'dark' ? 4 : 3]}">@${esc(config.username)}</text>
      <text x="${gX0 + 112}" y="${metaY - 2}" class="mono" font-size="12" fill="${theme.secondary}">· ${esc(config.fullName || config.headerName)}</text>

      <text x="${legendX - 36}" y="${metaY - 2}" class="mono" font-size="11" fill="${theme.secondary}">Less</text>
      ${theme.squares
        .map(
          (sq, i) =>
            `<rect x="${legendX + i * 15}" y="${metaY - 12}" width="11" height="11" rx="2.2" fill="${sq}"/>`
        )
        .join('')}
      <text x="${legendX + 82}" y="${metaY - 2}" class="mono" font-size="11" fill="${theme.secondary}">More</text>
    </g>

    <line x1="${gX0}" y1="${metaY + 16}" x2="${gX0 + gridCols * cellStep - 3}" y2="${metaY + 16}" stroke="${theme.border}" stroke-width="1"/>

    <g class="fs d24">
      <text x="${gX0}" y="${metaY + 52}" class="mono" font-size="19.5" font-weight="700" fill="${theme.text}">${esc(config.role)}</text>
    </g>

    <g class="fs d30">
      <rect x="${gX0}" y="${metaY + 76}" width="8" height="8" rx="2" fill="${theme.squares[3]}"/>
      <rect x="${gX0 + 2}" y="${metaY + 86}" width="4" height="4" rx="1" fill="${theme.squares[2]}"/>
      <text x="${gX0 + 18}" y="${metaY + 86}" class="mono" font-size="14" fill="${theme.secondary}">${esc(config.location)}</text>

      <rect x="${gX0 + 272}" y="${metaY + 71}" width="246" height="24" rx="6" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="${gX0 + 282}" y="${metaY + 79}" width="8" height="8" rx="2" fill="${theme.squares[3]}"/>
      <text x="${gX0 + 298}" y="${metaY + 87}" class="mono" font-size="12" font-weight="700" fill="${theme.text}">Open to Game Dev Roles</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — ${config.role} (${config.location})`,
    extraCss: headerExtraCss,
    body,
    getFontCss,
  });
}

// 2. ABOUT CARD — git log --graph panel (1280 x 284)
async function renderAbout(config, mode, theme, getFontCss) {
  const W = 1280;
  const H = 284;
  const items = config.about.slice(0, 4);

  const rowY0 = 96;
  const rowStep = 48;
  const lineTop = rowY0;
  const lineBottom = rowY0 + (items.length - 1) * rowStep;
  const lineLen = lineBottom - lineTop;

  const extraCss = `
    @keyframes branchDraw {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0; }
      3% { opacity: 1; }
      18% { stroke-dashoffset: 0; opacity: 1; }
      78% { stroke-dashoffset: 0; opacity: 1; }
      84% { stroke-dashoffset: 0; opacity: 0; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: branchDraw 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
  `;

  const rows = items.map((item, idx) => {
    const y = rowY0 + idx * rowStep;
    const hash = shortHash(item.message);
    const dIdx = idx * 10;
    const isHead = idx === 0;
    const headBadgeWidth = 126;
    const msgX = isHead ? 180 + headBadgeWidth : 180;

    return `
      <g class="fs d${dIdx}">
        <rect x="47" y="${y - 7}" width="14" height="14" rx="3.5" fill="${isHead ? theme.squares[4] : theme.squares[3]}" stroke="${theme.card}" stroke-width="2"/>
        <text x="78" y="${y + 5}" class="mono" font-size="14" font-weight="700" fill="${theme.squares[mode === 'dark' ? 4 : 3]}">${hash}</text>
        ${
          isHead
            ? `<rect x="164" y="${y - 13}" width="${headBadgeWidth}" height="24" rx="6" fill="${theme.squares[1]}" stroke="${theme.squares[3]}" stroke-width="1"/>
               <text x="174" y="${y + 4}" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">(HEAD -&gt; main)</text>`
            : ''
        }
        <text x="${msgX}" y="${y + 5}" class="mono" font-size="14" fill="${theme.text}">${esc(item.message)}</text>
        <rect x="${W - 146}" y="${y - 13}" width="114" height="24" rx="6" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${W - 89}" y="${y + 4}" text-anchor="middle" class="mono" font-size="12" fill="${theme.secondary}">${esc(item.date)}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(W, H, theme, false)}
    ${sectionHeader(32, 26, 'ABOUT // GIT LOG --GRAPH', `branch: main · ${items.length} commits`, theme)}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    <line x1="54" y1="${lineTop}" x2="54" y2="${lineBottom}" stroke="${theme.squares[3]}" stroke-width="3" stroke-linecap="round" class="branch-line"/>
    ${rows.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `About ${config.headerName} — git log history`,
    extraCss,
    body,
    getFontCss,
  });
}

// 3. STACK CARD — 8 square tiles per row, flipping in one by one (1280 x 336)
async function renderStack(config, mode, theme, getFontCss) {
  const W = 1280;
  const H = 336;
  const tools = config.stack.slice(0, 16);

  const extraCss = `
    @keyframes tileFlip {
      0% { opacity: 0; transform: scaleX(0.05) scaleY(0.88); }
      5% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
      8% { opacity: 1; transform: scaleX(1) scaleY(1); }
      78% { opacity: 1; transform: scaleX(1) scaleY(1); }
      84% { opacity: 0; transform: scaleX(0.1) scaleY(0.9); }
      100% { opacity: 0; transform: scaleX(0.05) scaleY(0.88); }
    }
    .flip {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
  `;

  const tileW = 138;
  const tileH = 112;
  const gapX = 16;
  const gapY = 16;
  const startX = 32;
  const startY = 74;

  const tiles = tools.map((tool, i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const dIdx = Math.min(47, i * 3);
    const iconColor = mode === 'dark' ? theme.squares[4] : theme.squares[3];

    return `
      <g class="flip d${dIdx}">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="11" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${x + tileW - 18}" y="${y + 10}" width="7" height="7" rx="1.8" fill="${theme.squares[2]}"/>
        ${renderIcon24(tool.slug, x + (tileW - 30) / 2, y + 24, 30, iconColor)}
        <text x="${x + tileW / 2}" y="${y + 88}" text-anchor="middle" class="mono" font-size="13" font-weight="700" fill="${theme.text}">${esc(tool.name)}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(W, H, theme, false)}
    ${sectionHeader(32, 26, 'STACK & TOOLCHAIN', `${tools.length} modules loaded`, theme)}
    <line x1="32" y1="56" x2="${W - 32}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${tiles.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `Tech Stack — ${tools.map((t) => t.name).join(', ')}`,
    extraCss,
    body,
    getFontCss,
  });
}

// 4. STATS CARD — half width (630 x 350), log-scaled towers of stacked square blocks dropping in
async function renderStats(config, ghData, mode, theme, getFontCss) {
  const W = 630;
  const H = 350;
  const isSample = Boolean(ghData.isSample);

  const metrics = [
    { label: 'Commits', value: ghData.stats.commits ?? 0 },
    { label: 'PRs', value: ghData.stats.prs ?? 0 },
    { label: 'Issues', value: ghData.stats.issues ?? 0 },
    { label: 'Stars', value: ghData.stats.stars ?? 0 },
    { label: 'Repos', value: ghData.stats.repos ?? 0 },
  ];

  const extraCss = `
    @keyframes blockDrop {
      0% { opacity: 0; transform: translateY(-28px) scale(0.85); }
      5% { opacity: 1; transform: translateY(2px) scale(1.02); }
      8% { opacity: 1; transform: translateY(0) scale(1); }
      78% { opacity: 1; transform: translateY(0) scale(1); }
      84% { opacity: 0; transform: translateY(12px) scale(0.85); }
      100% { opacity: 0; transform: translateY(-28px) scale(0.85); }
    }
    .drop {
      transform-box: fill-box;
      transform-origin: center;
      animation: blockDrop 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
  `;

  const maxTiers = 10;
  const baseY = 266;
  const tierStep = 17;
  const towerLefts = [47, 165, 283, 401, 519]; // width 64 each, symmetric across 630px

  const towers = metrics.map((m, colIdx) => {
    const x0 = towerLefts[colIdx];
    const tiers =
      m.value <= 0 ? 0 : Math.max(1, Math.min(maxTiers, Math.round(1.4 + Math.log10(m.value + 1) * 2.75)));

    const blocks = [];
    // Faint background ghost grid so every tower column reads like a contribution column
    for (let t = 0; t < maxTiers; t++) {
      const y = baseY - t * tierStep;
      for (let b = 0; b < 3; b++) {
        const bx = x0 + b * 22;
        blocks.push(`<rect x="${bx}" y="${y}" width="18" height="13" rx="3" fill="${theme.squares[0]}" opacity="0.55"/>`);
      }
    }

    // Active dropping tiers from bottom (0) to top (tiers - 1)
    for (let t = 0; t < tiers; t++) {
      const y = baseY - t * tierStep;
      const shadeIdx = t >= tiers - 1 ? 4 : t >= Math.floor(tiers * 0.6) ? 3 : t >= Math.floor(tiers * 0.25) ? 2 : 1;
      const fill = theme.squares[Math.min(4, Math.max(1, shadeIdx))];
      const dIdx = Math.min(47, colIdx * 6 + t * 2);
      for (let b = 0; b < 3; b++) {
        const bx = x0 + b * 22;
        blocks.push(
          `<rect x="${bx}" y="${y}" width="18" height="13" rx="3" fill="${fill}" class="drop d${dIdx}"/>`
        );
      }
    }

    const numY = tiers > 0 ? baseY - (tiers - 1) * tierStep - 11 : baseY - 10;
    const numDelay = Math.min(47, colIdx * 6 + tiers * 2 + 2);

    return `
      <g>
        ${blocks.join('\n')}
        <text x="${x0 + 31}" y="${numY}" text-anchor="middle" class="mono fs d${numDelay}" font-size="15.5" font-weight="700" fill="${theme.text}">${formatNum(m.value)}</text>
        <text x="${x0 + 31}" y="308" text-anchor="middle" class="mono" font-size="12.5" font-weight="700" fill="${theme.secondary}">${esc(m.label)}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(W, H, theme, isSample)}
    ${sectionHeader(28, 24, 'STATS // LOG SCALE', isSample ? '' : `@${config.username}`, theme, 28, W)}
    <line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${theme.border}" stroke-width="1"/>
    <line x1="36" y1="${baseY + 17}" x2="${W - 36}" y2="${baseY + 17}" stroke="${theme.border}" stroke-width="1.2"/>
    ${towers.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `GitHub Stats — ${metrics.map((m) => `${m.value} ${m.label}`).join(', ')}`,
    extraCss,
    body,
    getFontCss,
  });
}

// 5. LANGUAGES CARD — half width (630 x 350), 10x10 grid where each square = 1%
async function renderLanguages(config, ghData, mode, theme, getFontCss) {
  const W = 630;
  const H = 350;
  const isSample = Boolean(ghData.isSample);

  const rawLangs = (ghData.languages || []).filter((l) => l.size > 0);
  const totalBytes = rawLangs.reduce((s, l) => s + l.size, 0) || 1;

  // Group into top 5 + Other if more than 5
  let entries = rawLangs.slice(0, 5).map((l) => ({ name: l.name, size: l.size }));
  if (rawLangs.length > 5) {
    const otherSize = rawLangs.slice(5).reduce((s, l) => s + l.size, 0);
    if (otherSize > 0) entries.push({ name: 'Other', size: otherSize });
  }
  if (entries.length === 0) {
    entries = [{ name: 'C#', size: 100 }];
  }

  // Largest Remainder Method so square counts sum to exactly 100
  const exact = entries.map((e, idx) => {
    const pct = (e.size / totalBytes) * 100;
    const palette = mode === 'dark' ? LANG_PALETTE_DARK : LANG_PALETTE_LIGHT;
    const color = KNOWN_LANG_COLORS[e.name]?.[mode] || palette[idx % palette.length];
    return {
      ...e,
      pct,
      floor: Math.max(pct >= 0.5 ? 1 : 0, Math.floor(pct)),
      rem: pct - Math.floor(pct),
      color,
    };
  });

  let sumSquares = exact.reduce((s, e) => s + e.floor, 0);
  if (sumSquares < 100) {
    const byRem = [...exact].sort((a, b) => b.rem - a.rem);
    let k = 0;
    while (sumSquares < 100) {
      byRem[k % byRem.length].floor += 1;
      sumSquares += 1;
      k += 1;
    }
  } else if (sumSquares > 100) {
    const bySize = [...exact].sort((a, b) => b.floor - a.floor);
    let k = 0;
    while (sumSquares > 100) {
      if (bySize[k % bySize.length].floor > 1) {
        bySize[k % bySize.length].floor -= 1;
        sumSquares -= 1;
      }
      k += 1;
    }
  }

  const squareColors = [];
  for (const e of exact) {
    for (let i = 0; i < e.floor; i++) {
      squareColors.push(e.color);
    }
  }

  // Draw 10x10 grid on left (x=32, y=80, 19px square + 4px gap = 226x226)
  const gridRects = [];
  const gx0 = 32;
  const gy0 = 80;
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx0 + c * 23;
    const y = gy0 + r * 23;
    const dIdx = Math.min(47, Math.floor((i / 99) * 46));
    gridRects.push(
      `<rect x="${x}" y="${y}" width="19" height="19" rx="4" fill="${squareColors[i] || theme.squares[2]}" class="sq d${dIdx}"/>`
    );
  }

  // Legend on right (x=286..598)
  const legendStartY = 86;
  const legendStep = Math.min(39, Math.floor(224 / Math.max(1, exact.length)));
  const legendItems = exact.map((e, idx) => {
    const y = legendStartY + idx * legendStep;
    const pctStr = `${e.pct >= 10 ? e.pct.toFixed(1) : e.pct.toFixed(1)}%`;
    const sqCount = `${e.floor} sq`;
    const dIdx = Math.min(47, idx * 7 + 6);
    return `
      <g class="fs d${dIdx}">
        <rect x="288" y="${y}" width="15" height="15" rx="3.5" fill="${e.color}"/>
        <text x="313" y="${y + 12}" class="mono" font-size="13.5" font-weight="700" fill="${theme.text}">${esc(e.name)}</text>
        <text x="530" y="${y + 12}" text-anchor="end" class="mono" font-size="12" fill="${theme.secondary}">${sqCount}</text>
        <text x="598" y="${y + 12}" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${theme.text}">${pctStr}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(W, H, theme, isSample)}
    ${sectionHeader(28, 24, 'LANGUAGES // 100 SQUARES', isSample ? '' : '1 sq = 1%', theme, 28, W)}
    <line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${theme.border}" stroke-width="1"/>
    ${gridRects.join('\n')}
    ${legendItems.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `Top Languages — ${exact.map((e) => `${e.name} ${e.pct.toFixed(1)}%`).join(', ')}`,
    body,
    getFontCss,
  });
}

// 6. STREAK CARD — full year graph + longest streak lighting up day by day (1280 x 296)
async function renderStreak(config, ghData, mode, theme, getFontCss) {
  const W = 1280;
  const H = 296;
  const isSample = Boolean(ghData.isSample);
  const cal = ghData.calendar;
  const weeks = (cal.weeks || []).slice(-53);
  const longest = cal.longestStreak || { count: 0, start: null, end: null };
  const current = cal.currentStreak || { count: 0, start: null, end: null };

  // Compute quartile thresholds from non-zero daily counts
  const nonZero = [];
  for (const w of weeks) {
    for (const d of w.contributionDays) {
      if (d.contributionCount > 0) nonZero.push(d.contributionCount);
    }
  }
  nonZero.sort((a, b) => a - b);
  const q = (p) => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))] || 1;
  const t1 = q(0.25);
  const t2 = q(0.55);
  const t3 = q(0.82);

  const gx0 = 32;
  const gy0 = 92;
  const sqSize = 11.5;
  const sqStep = 14.8; // 53 * 14.8 = 784.4px wide

  const highlightFill = mode === 'dark' ? '#F0ABFC' : '#6D28D9';
  const highlightStroke = mode === 'dark' ? '#FFFFFF' : '#F3E8FF';

  const extraCss = `
    @keyframes streakGlow {
      0% { opacity: 0; transform: scale(0.35); fill: ${theme.squares[2]}; }
      5% { opacity: 1; transform: scale(1); fill: ${theme.squares[2]}; }
      14% { opacity: 1; transform: scale(1.22); fill: ${highlightFill}; }
      20% { opacity: 1; transform: scale(1); fill: ${highlightFill}; }
      78% { opacity: 1; transform: scale(1); fill: ${highlightFill}; }
      84% { opacity: 0; transform: scale(0.45); fill: ${highlightFill}; }
      100% { opacity: 0; transform: scale(0.35); fill: ${theme.squares[2]}; }
    }
    .st-day {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 12.5s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
  `;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelX = -40;

  const dayRects = [];
  let streakIndex = 0;
  const streakTotal = Math.max(1, longest.count);

  weeks.forEach((week, wIdx) => {
    const firstDay = week.contributionDays[0];
    if (firstDay) {
      const m = Number(firstDay.date.slice(5, 7)) - 1;
      const x = gx0 + wIdx * sqStep;
      if (m !== lastMonth && x - lastLabelX >= 34) {
        monthLabels.push(
          `<text x="${x.toFixed(1)}" y="${gy0 - 10}" class="mono" font-size="11" fill="${theme.secondary}">${monthNames[m]}</text>`
        );
        lastMonth = m;
        lastLabelX = x;
      }
    }

    for (const d of week.contributionDays) {
      const x = (gx0 + wIdx * sqStep).toFixed(1);
      const y = (gy0 + d.weekday * sqStep).toFixed(1);
      const c = d.contributionCount;
      let level = 0;
      if (c > 0) {
        level = c <= t1 ? 1 : c <= t2 ? 2 : c <= t3 ? 3 : 4;
      }
      const inLongest =
        longest.count > 0 && longest.start && longest.end && d.date >= longest.start && d.date <= longest.end;

      if (inLongest) {
        // Stagger longest streak days sequentially after calendar builds (0.75s .. 1.75s)
        const delay = (0.75 + (streakIndex / streakTotal) * 1.0).toFixed(3);
        streakIndex += 1;
        dayRects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="${highlightFill}" stroke="${highlightStroke}" stroke-width="0.9" class="st-day" style="animation-delay:${delay}s"/>`
        );
      } else {
        const dIdx = Math.min(30, Math.floor((wIdx / Math.max(1, weeks.length - 1)) * 26));
        dayRects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[level]}" class="sq d${dIdx}"/>`
        );
      }
    }
  });

  // Date span of calendar
  const firstCalDate = weeks[0]?.contributionDays[0]?.date;
  const lastWeek = weeks[weeks.length - 1];
  const lastCalDate = lastWeek?.contributionDays[lastWeek.contributionDays.length - 1]?.date;

  // Right side 3 stat panels (x = 846 .. 1248)
  const panelX = 846;
  const panelW = 402;

  const body = `
    ${cardFrame(W, H, theme, isSample)}
    ${sectionHeader(32, 24, 'CONTRIBUTION STREAK', isSample ? '' : formatRangeShort(firstCalDate, lastCalDate), theme)}
    <line x1="32" y1="54" x2="${W - 32}" y2="54" stroke="${theme.border}" stroke-width="1"/>

    ${monthLabels.join('\n')}
    ${dayRects.join('\n')}

    <g transform="translate(${gx0}, ${gy0 + 7 * sqStep + 22})" class="fs d22">
      <rect x="0" y="-10" width="11" height="11" rx="2.5" fill="${highlightFill}" stroke="${highlightStroke}" stroke-width="0.9"/>
      <text x="18" y="0" class="mono" font-size="11.5" fill="${theme.secondary}">Longest streak (${longest.count} days)</text>

      <text x="580" y="0" class="mono" font-size="11" fill="${theme.secondary}">Less</text>
      ${theme.squares
        .map((sq, i) => `<rect x="${614 + i * 15}" y="-10" width="11" height="11" rx="2.5" fill="${sq}"/>`)
        .join('')}
      <text x="694" y="0" class="mono" font-size="11" fill="${theme.secondary}">More</text>
    </g>

    <g class="fs d18">
      <rect x="${panelX}" y="72" width="194" height="88" rx="10" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${panelX + 16}" y="96" class="mono" font-size="11.5" fill="${theme.secondary}">TOTAL (1 YEAR)</text>
      <text x="${panelX + 16}" y="128" class="mono" font-size="24" font-weight="700" fill="${theme.text}">${formatNum(cal.totalContributions || 0)}</text>
      <text x="${panelX + 16}" y="147" class="mono" font-size="10.5" fill="${theme.secondary}">contributions</text>
    </g>

    <g class="fs d24">
      <rect x="${panelX + 208}" y="72" width="194" height="88" rx="10" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${panelX + 224}" y="96" class="mono" font-size="11.5" fill="${theme.secondary}">CURRENT STREAK</text>
      <text x="${panelX + 224}" y="128" class="mono" font-size="24" font-weight="700" fill="${theme.text}">${current.count}d</text>
      <text x="${panelX + 224}" y="147" class="mono" font-size="10.5" fill="${theme.secondary}">${esc(current.count > 0 ? formatDateShort(current.end) : 'Rest day')}</text>
    </g>

    <g class="fs d32">
      <rect x="${panelX}" y="172" width="${panelW}" height="96" rx="10" fill="${theme.cardAlt}" stroke="${theme.squares[3]}" stroke-width="1.4"/>
      <rect x="${panelX + panelW - 24}" y="184" width="10" height="10" rx="2.5" fill="${highlightFill}"/>
      <text x="${panelX + 18}" y="197" class="mono" font-size="11.5" font-weight="700" fill="${theme.squares[mode === 'dark' ? 4 : 3]}">LONGEST STREAK</text>
      <text x="${panelX + 18}" y="232" class="mono" font-size="28" font-weight="700" fill="${theme.text}">${longest.count} days</text>
      <text x="${panelX + 18}" y="253" class="mono" font-size="11.5" fill="${theme.secondary}">${esc(formatRangeShort(longest.start, longest.end))}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `Contribution Streak — ${cal.totalContributions} total, ${longest.count} days longest streak`,
    extraCss,
    body,
    getFontCss,
  });
}

// 7A. PROJECTS HEADING CARD (1280 x 74)
async function renderProjectsHeading(config, mode, theme, getFontCss) {
  const W = 1280;
  const H = 74;
  const miniSquares = [];
  for (let i = 0; i < 12; i++) {
    const shade = theme.squares[(i % 4) + 1];
    miniSquares.push(
      `<rect x="${W - 220 + i * 15}" y="31" width="11" height="11" rx="2.5" fill="${shade}" class="sq d${i * 3}"/>`
    );
  }
  const body = `
    ${cardFrame(W, H, theme, false)}
    ${sectionHeader(32, 29, 'SELECTED PROJECTS // 4 REPOSITORIES & BUILDS', '', theme)}
    ${miniSquares.join('\n')}
  `;
  return wrapSvg({
    width: W,
    height: H,
    title: 'Selected Projects',
    body,
    getFontCss,
  });
}

// 7B. INDIVIDUAL PROJECT CARD — half width (630 x 216)
async function renderProjectCard(project, index, mode, theme, getFontCss) {
  const W = 630;
  const H = 216;
  const lines = wrapText(project.description, 52).slice(0, 2);
  const langColor =
    KNOWN_LANG_COLORS[project.language]?.[mode] ||
    (mode === 'dark' ? LANG_PALETTE_DARK[index % 6] : LANG_PALETTE_LIGHT[index % 6]);

  // 3x3 pixel-square repo badge
  const pattern = [1, 3, 2, 3, 4, 3, 2, 3, 1];
  const glyph = pattern.map((lv, k) => {
    const r = Math.floor(k / 3);
    const c = k % 3;
    return `<rect x="${28 + c * 8}" y="${26 + r * 8}" width="6.5" height="6.5" rx="1.5" fill="${theme.squares[lv]}" class="sq d${k * 3}"/>`;
  });

  // Tags positioned sequentially
  let tagX = 112;
  const tagEls = (project.tags || []).slice(0, 3).map((tag, tIdx) => {
    const label = `#${tag}`;
    const pillW = Math.max(64, label.length * 8.2 + 20);
    const el = `
      <g transform="translate(${tagX.toFixed(1)}, 162)" class="fs d${18 + tIdx * 6}">
        <rect width="${pillW.toFixed(1)}" height="26" rx="6" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${(pillW / 2).toFixed(1)}" y="17" text-anchor="middle" class="mono" font-size="12" fill="${theme.secondary}">${esc(label)}</text>
      </g>
    `;
    tagX += pillW + 8;
    return el;
  });

  const body = `
    ${cardFrame(W, H, theme, false)}
    ${glyph.join('\n')}
    <text x="62" y="44" class="mono fs d6" font-size="18.5" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>

    <g transform="translate(${W - 56}, 24)" class="sq d12">
      <rect width="28" height="28" rx="7" fill="${theme.cardAlt}" stroke="${theme.border}" stroke-width="1"/>
      <text x="14" y="19" text-anchor="middle" class="mono" font-size="14" font-weight="700" fill="${theme.squares[mode === 'dark' ? 4 : 3]}">↗</text>
    </g>

    <g class="fs d14">
      ${lines
        .map(
          (line, lIdx) =>
            `<text x="28" y="${92 + lIdx * 24}" class="mono" font-size="13.5" fill="${theme.secondary}">${esc(line)}</text>`
        )
        .join('\n')}
    </g>

    <line x1="28" y1="146" x2="${W - 28}" y2="146" stroke="${theme.border}" stroke-width="1"/>

    <g class="fs d16">
      <rect x="28" y="168" width="13" height="13" rx="3" fill="${langColor}"/>
      <text x="49" y="179" class="mono" font-size="13" font-weight="700" fill="${theme.text}">${esc(project.language)}</text>
    </g>

    ${tagEls.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    body,
    getFontCss,
  });
}

// 8. LINK BUTTON CARD — 23% width in README (300 x 92)
async function renderLinkCard(link, index, mode, theme, getFontCss) {
  const W = 300;
  const H = 92;
  const iconColor = mode === 'dark' ? theme.squares[4] : theme.squares[3];

  const body = `
    ${cardFrame(W, H, theme, false)}
    <g class="sq d${index * 6}">
      <rect x="18" y="20" width="52" height="52" rx="11" fill="${theme.cardAlt}" stroke="${theme.squares[2]}" stroke-width="1.2"/>
      ${renderIcon24(link.slug, 32, 34, 24, iconColor)}
    </g>
    <g class="fs d${index * 6 + 6}">
      <text x="84" y="42" class="mono" font-size="15.5" font-weight="700" fill="${theme.text}">${esc(link.name)}</text>
      <text x="${W - 20}" y="42" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${iconColor}">↗</text>
      <text x="84" y="64" class="mono" font-size="11.5" fill="${theme.secondary}">${esc(link.handle)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.name}: ${link.handle}`,
    body,
    getFontCss,
  });
}

// 9. FOOTER CARD — git push origin main + progress bar of squares + Everything up-to-date (1280 x 132)
async function renderFooter(config, mode, theme, getFontCss) {
  const W = 1280;
  const H = 132;
  const barCount = 48;
  const barX0 = 36;
  const barY = 74;
  const sqW = 14.5;
  const sqStep = 19; // 48 * 19 - 4.5 = 907.5px

  const barSquares = [];
  for (let i = 0; i < barCount; i++) {
    const x = barX0 + i * sqStep;
    const dIdx = Math.min(40, 3 + Math.floor((i / (barCount - 1)) * 36));
    const shade = i >= barCount - 6 ? theme.squares[4] : i >= barCount - 18 ? theme.squares[3] : theme.squares[2];
    // Faint empty slot behind + animated filling square on top
    barSquares.push(`<rect x="${x}" y="${barY}" width="${sqW}" height="${sqW}" rx="3" fill="${theme.squares[0]}"/>`);
    barSquares.push(
      `<rect x="${x}" y="${barY}" width="${sqW}" height="${sqW}" rx="3" fill="${shade}" class="sq d${dIdx}"/>`
    );
  }

  const statusW = 276;
  const statusX = W - 36 - statusW;

  const body = `
    ${cardFrame(W, H, theme, false)}
    <g class="fs d0">
      <rect x="36" y="33" width="10" height="10" rx="2.5" fill="${theme.squares[3]}"/>
      <text x="54" y="43" class="mono" font-size="14.5" font-weight="700" fill="${theme.squares[mode === 'dark' ? 4 : 3]}">$</text>
      <text x="72" y="43" class="mono" font-size="14.5" font-weight="700" fill="${theme.text}">git push origin main</text>
      <text x="${W - 36}" y="43" text-anchor="end" class="mono" font-size="12" fill="${theme.secondary}">@${esc(config.username)}/${esc(config.username)}.git</text>
    </g>

    ${barSquares.join('\n')}

    <g class="fs d42">
      <rect x="${statusX}" y="${barY - 5}" width="${statusW}" height="24.5" rx="6" fill="${theme.cardAlt}" stroke="${theme.squares[3]}" stroke-width="1"/>
      <rect x="${statusX + 14}" y="${barY + 3.2}" width="8" height="8" rx="2" fill="${theme.squares[4]}"/>
      <text x="${statusX + 32}" y="${barY + 11.5}" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">Everything up-to-date</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'git push origin main — Everything up-to-date',
    body,
    getFontCss,
  });
}

function pictureTag(baseName, alt, widthAttr) {
  return [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${baseName}-dark.svg">`,
    `<source media="(prefers-color-scheme: light)" srcset="./profile/cards/${baseName}-light.svg">`,
    `<img alt="${esc(alt)}" src="./profile/cards/${baseName}-dark.svg" width="${widthAttr}">`,
    `</picture>`,
  ].join('');
}

function linkedPictureTag(url, baseName, alt, widthAttr) {
  return `<a href="${esc(url)}">${pictureTag(baseName, alt, widthAttr)}</a>`;
}

function buildReadme(config) {
  const p = config.projects.slice(0, 4);
  const l = config.links.slice(0, 4);

  return [
    `<!-- Generated by profile/render.mjs — edit profile/config.json to update -->`,
    `<div align="center">`,
    ``,
    `<p>${pictureTag('header', `${config.headerName} — ${config.role} (${config.location})`, '100%')}</p>`,
    ``,
    `<p>${pictureTag('about', `About ${config.headerName} as git commits`, '100%')}</p>`,
    ``,
    `<p>${pictureTag('stack', `${config.headerName} tech stack`, '100%')}</p>`,
    ``,
    `<p>${pictureTag('stats', `${config.username} GitHub statistics`, '49%')}&nbsp;${pictureTag('languages', `${config.username} top programming languages`, '49%')}</p>`,
    ``,
    `<p>${pictureTag('streak', `${config.username} yearly contribution graph and longest streak`, '100%')}</p>`,
    ``,
    `<p>${pictureTag('projects-heading', 'Selected projects', '100%')}</p>`,
    ``,
    `<p>${linkedPictureTag(p[0].url, 'project-1', `${p[0].name}: ${p[0].description}`, '49%')}&nbsp;${linkedPictureTag(p[1].url, 'project-2', `${p[1].name}: ${p[1].description}`, '49%')}</p>`,
    ``,
    `<p>${linkedPictureTag(p[2].url, 'project-3', `${p[2].name}: ${p[2].description}`, '49%')}&nbsp;${linkedPictureTag(p[3].url, 'project-4', `${p[3].name}: ${p[3].description}`, '49%')}</p>`,
    ``,
    `<p>${l.map((item, idx) => linkedPictureTag(item.url, `link-${idx + 1}`, `${item.name} (${item.handle})`, '23%')).join('&nbsp;')}</p>`,
    ``,
    `<p>${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}</p>`,
    ``,
    `</div>`,
    ``,
  ].join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const [regBuf, boldBuf] = await Promise.all([fs.readFile(FONT_REG_PATH), fs.readFile(FONT_BOLD_PATH)]);
  const getFontCss = createFontSubsetter(regBuf, boldBuf);

  let ghData = null;
  try {
    ghData = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    ghData.isSample = false;
    console.log(`[render] Loaded live GitHub data from profile/data/github.json (fetched ${ghData.fetchedAt}).`);
  } catch {
    ghData = buildSampleData(config.username);
    console.log('[render] No profile/data/github.json found — rendering with labeled Sample data.');
  }

  const avatarCells = await loadAvatarGrid(config.avatar || {});
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.colours[mode];
    const tasks = [
      ['header', () => renderHeader(config, avatarCells, mode, theme, getFontCss)],
      ['about', () => renderAbout(config, mode, theme, getFontCss)],
      ['stack', () => renderStack(config, mode, theme, getFontCss)],
      ['stats', () => renderStats(config, ghData, mode, theme, getFontCss)],
      ['languages', () => renderLanguages(config, ghData, mode, theme, getFontCss)],
      ['streak', () => renderStreak(config, ghData, mode, theme, getFontCss)],
      ['projects-heading', () => renderProjectsHeading(config, mode, theme, getFontCss)],
      ...config.projects.slice(0, 4).map((proj, i) => [
        `project-${i + 1}`,
        () => renderProjectCard(proj, i, mode, theme, getFontCss),
      ]),
      ...config.links.slice(0, 4).map((lnk, i) => [
        `link-${i + 1}`,
        () => renderLinkCard(lnk, i, mode, theme, getFontCss),
      ]),
      ['footer', () => renderFooter(config, mode, theme, getFontCss)],
    ];

    for (const [name, buildFn] of tasks) {
      const filename = `${name}-${mode}.svg`;
      const svg = await buildFn();
      await fs.writeFile(path.join(CARDS_DIR, filename), svg + '\n', 'utf8');
      written.push(filename);
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`[render] Rendered ${written.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error('[render] Error:', err);
  process.exit(1);
});
