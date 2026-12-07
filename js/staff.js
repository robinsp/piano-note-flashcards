// Draws a staff (or grand staff) with clef, key signature and one note as an SVG string.
// Pure string building so it runs under node for tests. All vertical placement comes
// from the staff positions in theory.js; glyph outlines come from Bravura (glyphs.js).

import { GLYPHS, UNITS_PER_STAFF_SPACE } from './glyphs.js';
import { keySignaturePositions, ledgerLinePositions, staffPosition } from './theory.js';

const SP = 10; // one staff space in SVG user units
const GLYPH_SCALE = SP / UNITS_PER_STAFF_SPACE;

// Line weights from Bravura's engraving defaults, in staff spaces.
const STAFF_LINE = 0.13 * SP;
const LEDGER_LINE = 0.16 * SP;
const LEDGER_EXTENSION = 0.4 * SP;
const STEM = 0.12 * SP;
const BARLINE = 0.16 * SP;

const MARGIN_Y = 3.2 * SP; // room for two ledger lines and the clef above/below a staff
const STAFF_HEIGHT = 4 * SP;
const GRAND_GAP = 5 * SP; // between treble bottom line and bass top line

const CLEF_GLYPH = { treble: 'gClef', bass: 'fClef' };
// Staff position of the line each clef glyph's origin sits on (G4 line, F3 line).
const CLEF_LINE = { treble: 2, bass: 6 };

const CLEF_X = 0.6 * SP;
const SIGNATURE_X = 4.2 * SP;
const SIGNATURE_ADVANCE = { sharp: 1.1 * SP, flat: 1.0 * SP };
const NOTE_X = 16.5 * SP;
const STAFF_WIDTH = 20.5 * SP;
const CLEF_ONLY_WIDTH = 6 * SP;

const round = (n) => Math.round(n * 100) / 100;

function glyph(name, x, y, className) {
  const cls = className ? ` class="${className}"` : '';
  return `<path${cls} d="${GLYPHS[name].d}" transform="translate(${round(x)} ${round(y)}) scale(${GLYPH_SCALE} ${-GLYPH_SCALE})"/>`;
}

function hline(x1, x2, y, width, className) {
  return `<line class="${className}" x1="${round(x1)}" x2="${round(x2)}" y1="${round(y)}" y2="${round(y)}" stroke="currentColor" stroke-width="${width}"/>`;
}

// y coordinate of a staff position on a staff whose top line is at `top`.
export function positionY(top, position) {
  return top + ((8 - position) * SP) / 2;
}

function drawStaff(clef, top, left, right, key) {
  const parts = [];
  for (let line = 0; line < 5; line++) {
    parts.push(hline(left, right, top + line * SP, STAFF_LINE, 'staff-line'));
  }
  parts.push(glyph(CLEF_GLYPH[clef], left + CLEF_X, positionY(top, CLEF_LINE[clef]), 'clef'));
  if (key && key.type) {
    keySignaturePositions(clef, key).forEach(({ letter, position }, i) => {
      const x = left + SIGNATURE_X + i * SIGNATURE_ADVANCE[key.type];
      parts.push(glyph(key.type, x, positionY(top, position), `signature signature-${letter}`));
    });
  }
  return parts.join('');
}

function drawNote(note, top, left) {
  const position = staffPosition(note.clef, note.letter, note.octave);
  const x = left + NOTE_X;
  const y = positionY(top, position);
  const headWidth = GLYPHS.noteheadBlack.width * GLYPH_SCALE;
  const parts = [];

  const ledgers = ledgerLinePositions(position);
  for (const p of ledgers) {
    parts.push(hline(x - LEDGER_EXTENSION, x + headWidth + LEDGER_EXTENSION, positionY(top, p), LEDGER_LINE, 'ledger-line'));
  }

  parts.push(glyph('noteheadBlack', x, y, 'notehead'));

  // Stem: up below the middle line, down on or above it; at least 3.5 spaces,
  // and long enough to reach the middle line for notes on ledger lines.
  const up = position < 4;
  const length = Math.max(3.5 * SP, (Math.abs(position - 4) * SP) / 2);
  const stemX = up ? x + headWidth - STEM / 2 : x + STEM / 2;
  const y1 = up ? y - 0.168 * SP : y + 0.168 * SP;
  const y2 = up ? y - length : y + length;
  parts.push(
    `<line class="stem" x1="${round(stemX)}" x2="${round(stemX)}" y1="${round(y1)}" y2="${round(y2)}" stroke="currentColor" stroke-width="${STEM}"/>`,
  );

  if (note.accidental) {
    const width = GLYPHS[note.accidental].width * GLYPH_SCALE;
    const gap = (ledgers.length ? 0.25 * SP + LEDGER_EXTENSION : 0.3 * SP);
    parts.push(glyph(note.accidental, x - gap - width, y, `accidental accidental-${note.accidental}`));
  }

  return `<g class="note" data-position="${position}">${parts.join('')}</g>`;
}

// options:
//   clefs: ['treble'] | ['bass'] | ['treble', 'bass'] (grand staff)
//   key:   key object from theory.js, or null for no signature
//   note:  { clef, letter, octave, accidental } or null
//   label: accessible description (must not give the answer away)
export function renderStaff({ clefs, key = null, note = null, label = '' }) {
  const grand = clefs.length === 2;
  const left = grand ? 1.6 * SP : 0.2 * SP;
  const width = key || note ? STAFF_WIDTH : CLEF_ONLY_WIDTH;
  const right = left + width;
  const tops = clefs.map((_, i) => MARGIN_Y + i * (STAFF_HEIGHT + GRAND_GAP));
  const bottom = tops[tops.length - 1] + STAFF_HEIGHT;
  const viewWidth = right + 0.2 * SP;
  const viewHeight = bottom + MARGIN_Y;

  const parts = [];
  clefs.forEach((clef, i) => parts.push(drawStaff(clef, tops[i], left, right, key)));

  if (grand) {
    const height = bottom - tops[0];
    parts.push(
      `<line class="barline" x1="${left}" x2="${left}" y1="${round(tops[0] - STAFF_LINE / 2)}" y2="${round(bottom + STAFF_LINE / 2)}" stroke="currentColor" stroke-width="${BARLINE}"/>`,
    );
    const braceWidth = 0.9 * SP;
    parts.push(
      `<path class="brace" d="${GLYPHS.brace.d}" transform="translate(${round(left - 0.35 * SP - braceWidth)} ${bottom}) scale(${round(braceWidth / GLYPHS.brace.width)} ${-height / 1000})"/>`,
    );
  }

  if (note) {
    const i = clefs.indexOf(note.clef);
    if (i < 0) throw new Error(`Note clef ${note.clef} is not on this staff`);
    parts.push(drawNote(note, tops[i], left));
  }

  const aria = label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"';
  return `<svg class="staff" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(viewWidth)} ${round(viewHeight)}" fill="currentColor"${aria}>${parts.join('')}</svg>`;
}
