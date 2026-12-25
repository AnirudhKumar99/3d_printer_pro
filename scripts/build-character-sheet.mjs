#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SPRITE_PATH = path.join(ROOT, 'src/assets/sprites/charactersSprite.svg');
const OUTPUT_PATH = path.join(ROOT, 'docs/assets/character-sprite-sheet.svg');

const CHARACTERS = [
  { id: 'gus', name: 'Uncle Gus', role: 'Retired Tinkerer' },
  { id: 'nora', name: 'Nora', role: 'Robotics Captain' },
  { id: 'hank', name: 'Hank', role: 'Block Electrician' },
  { id: 'bea', name: 'Nana Bea', role: 'Regular Neighbor' },
  { id: 'sterling', name: 'Sterling', role: 'MegaPrint CEO' },
  { id: 'mina', name: 'Mina', role: 'Cafe Owner' },
  { id: 'marco', name: 'Marco', role: 'Bike Mechanic' },
  { id: 'iris', name: 'Iris', role: 'Balcony Gardener' },
  { id: 'theo', name: 'Theo', role: 'Drone Hobbyist' },
];

const MOODS = ['neutral', 'happy', 'smug', 'shock'];

const rawSprite = fs.readFileSync(SPRITE_PATH, 'utf8');

// Extract symbol IDs and assert uniqueness + completeness
const idMatches = [...rawSprite.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const seenIds = new Set();
const duplicateIds = [];
for (const id of idMatches) {
  if (seenIds.has(id)) duplicateIds.push(id);
  seenIds.add(id);
}
if (duplicateIds.length > 0) {
  console.error(`Duplicate SVG IDs detected in charactersSprite.svg: ${duplicateIds.join(', ')}`);
  process.exit(1);
}

const missingSymbols = [];
for (const char of CHARACTERS) {
  for (const mood of MOODS) {
    const symId = `portrait-${char.id}-${mood}`;
    if (!rawSprite.includes(`id="${symId}"`)) {
      missingSymbols.push(symId);
    }
  }
}
if (missingSymbols.length > 0) {
  console.error(`Missing portrait symbols in charactersSprite.svg: ${missingSymbols.join(', ')}`);
  process.exit(1);
}

// Strip outer <svg ...>...</svg> wrapper so defs & symbols embed natively inside the contact sheet SVG
const innerSpriteMarkup = rawSprite
  .replace(/^\s*<svg[^>]*>\s*/i, '')
  .replace(/\s*<\/svg>\s*$/i, '');

const LEFT_COL_W = 210;
const CELL_SIZE = 96;
const COL_GAP = 24;
const ROW_H = 114;
const TOP_HEADER_H = 92;
const PADDING = 24;

const width = PADDING * 2 + LEFT_COL_W + MOODS.length * (CELL_SIZE + COL_GAP) - COL_GAP;
const height = PADDING * 2 + TOP_HEADER_H + CHARACTERS.length * ROW_H;

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const lines = [];
lines.push(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
);
lines.push(innerSpriteMarkup);
lines.push(`  <rect width="${width}" height="${height}" fill="#020617" />`);
lines.push(
  `  <text x="${PADDING}" y="${PADDING + 24}" fill="#f8fafc" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="900">FINE PRINT — CHARACTER PORTRAIT SPRITE SHEET</text>`,
);
lines.push(
  `  <text x="${PADDING}" y="${PADDING + 46}" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600">${CHARACTERS.length} Characters × ${MOODS.length} Moods (${CHARACTERS.length * MOODS.length} Vector Symbols · viewBox 0 0 80 80)</text>`,
);

MOODS.forEach((mood, colIdx) => {
  const cx = PADDING + LEFT_COL_W + colIdx * (CELL_SIZE + COL_GAP) + CELL_SIZE / 2;
  const cy = PADDING + TOP_HEADER_H - 16;
  lines.push(
    `  <text x="${cx}" y="${cy}" text-anchor="middle" fill="#38bdf8" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="800">${esc(mood.toUpperCase())}</text>`,
  );
});

CHARACTERS.forEach((char, rowIdx) => {
  const rowY = PADDING + TOP_HEADER_H + rowIdx * ROW_H;
  lines.push(
    `  <rect x="${PADDING}" y="${rowY}" width="${width - PADDING * 2}" height="${ROW_H - 10}" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />`,
  );
  lines.push(
    `  <text x="${PADDING + 16}" y="${rowY + 34}" fill="#f8fafc" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="800">${esc(char.name)}</text>`,
  );
  lines.push(
    `  <text x="${PADDING + 16}" y="${rowY + 54}" fill="#22d3ee" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700">id: ${esc(char.id)}</text>`,
  );
  lines.push(
    `  <text x="${PADDING + 16}" y="${rowY + 72}" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600">${esc(char.role)}</text>`,
  );

  MOODS.forEach((mood, colIdx) => {
    const px = PADDING + LEFT_COL_W + colIdx * (CELL_SIZE + COL_GAP);
    const py = rowY + 4;
    lines.push(
      `  <svg x="${px}" y="${py}" width="${CELL_SIZE}" height="${CELL_SIZE}" viewBox="0 0 80 80">`,
    );
    lines.push(`    <use href="#portrait-${char.id}-${mood}" />`);
    lines.push(`  </svg>`);
  });
});

lines.push('</svg>');

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, `${lines.join('\n')}\n`, 'utf8');
console.log(
  `Generated ${path.relative(ROOT, OUTPUT_PATH)} (${CHARACTERS.length} characters × ${MOODS.length} moods = ${CHARACTERS.length * MOODS.length} portraits verified)`,
);
