import test from 'node:test';
import assert from 'node:assert/strict';

import { positionY, renderStaff } from '../js/staff.js';
import { KEYS, keyById } from '../js/theory.js';

const count = (svg, className) => (svg.match(new RegExp(`class="${className}[ "]`, 'g')) || []).length;

// y translate of every key signature glyph, in drawing order.
const signatureYs = (svg) =>
  [...svg.matchAll(/class="signature [^"]*" d="[^"]*" transform="translate\(([\d.-]+) ([\d.-]+)\)/g)].map((m) => Number(m[2]));

test('positionY: 5 units per staff position, top line at the staff top', () => {
  assert.equal(positionY(100, 8), 100); // top line
  assert.equal(positionY(100, 0), 140); // bottom line
  assert.equal(positionY(100, 4), 120); // middle line
  assert.equal(positionY(100, -2), 150); // first ledger line below
  assert.equal(positionY(100, 12), 80); // second ledger line above
});

test('a single staff draws 5 lines, one clef, the full signature and one note', () => {
  for (const clef of ['treble', 'bass']) {
    for (const key of KEYS) {
      const svg = renderStaff({ clefs: [clef], key, note: { clef, letter: 'D', octave: clef === 'treble' ? 5 : 3, accidental: null } });
      assert.equal(count(svg, 'staff-line'), 5);
      assert.equal(count(svg, 'clef'), 1);
      assert.equal(count(svg, 'signature'), key.count, `${clef} ${key.id}`);
      assert.equal(count(svg, 'notehead'), 1);
      assert.equal(count(svg, 'stem'), 1);
      assert.equal(count(svg, 'accidental'), 0);
    }
  }
});

test('a grand staff draws the signature in both clefs, each at its own positions', () => {
  const svg = renderStaff({ clefs: ['treble', 'bass'], key: keyById('Cb'), note: { clef: 'bass', letter: 'C', octave: 4, accidental: null } });
  assert.equal(count(svg, 'staff-line'), 10);
  assert.equal(count(svg, 'clef'), 2);
  assert.equal(count(svg, 'signature'), 14);
  assert.equal(count(svg, 'brace'), 1);
  assert.equal(count(svg, 'notehead'), 1);
  const ys = signatureYs(svg);
  const trebleTop = 32;
  const bassTop = 32 + 40 + 50;
  assert.deepEqual(ys.slice(0, 7), [4, 7, 3, 6, 2, 5, 1].map((p) => positionY(trebleTop, p)));
  assert.deepEqual(ys.slice(7), [2, 5, 1, 4, 0, 3, -1].map((p) => positionY(bassTop, p)));
});

test('sharp signature glyphs are drawn at the tested staff positions', () => {
  const top = 32;
  const treble = renderStaff({ clefs: ['treble'], key: keyById('C#') });
  assert.deepEqual(signatureYs(treble), [8, 5, 9, 6, 3, 7, 4].map((p) => positionY(top, p)));
  const bass = renderStaff({ clefs: ['bass'], key: keyById('C#') });
  assert.deepEqual(signatureYs(bass), [6, 3, 7, 4, 1, 5, 2].map((p) => positionY(top, p)));
});

test('middle C gets exactly one ledger line in either clef', () => {
  const treble = renderStaff({ clefs: ['treble'], key: keyById('C'), note: { clef: 'treble', letter: 'C', octave: 4, accidental: null } });
  assert.equal(count(treble, 'ledger-line'), 1);
  assert.match(treble, /data-position="-2"/);
  const bass = renderStaff({ clefs: ['bass'], key: keyById('C'), note: { clef: 'bass', letter: 'C', octave: 4, accidental: null } });
  assert.equal(count(bass, 'ledger-line'), 1);
  assert.match(bass, /data-position="10"/);
});

test('extreme notes get two ledger lines, notes on the staff get none', () => {
  const draw = (clef, letter, octave) => renderStaff({ clefs: [clef], key: keyById('C'), note: { clef, letter, octave, accidental: null } });
  assert.equal(count(draw('treble', 'C', 6), 'ledger-line'), 2);
  assert.equal(count(draw('bass', 'C', 2), 'ledger-line'), 2);
  assert.equal(count(draw('treble', 'G', 4), 'ledger-line'), 0);
  assert.equal(count(draw('treble', 'G', 5), 'ledger-line'), 0); // space above the staff
  assert.equal(count(draw('bass', 'F', 2), 'ledger-line'), 0); // space below the staff
});

test('a printed accidental is drawn next to the note', () => {
  for (const accidental of ['sharp', 'flat', 'natural']) {
    const svg = renderStaff({ clefs: ['treble'], key: keyById('G'), note: { clef: 'treble', letter: 'A', octave: 4, accidental } });
    assert.equal(count(svg, 'accidental'), 1);
    assert.match(svg, new RegExp(`accidental-${accidental}`));
  }
});

test('stems go up below the middle line and down on or above it', () => {
  const stem = (letter, octave) => {
    const svg = renderStaff({ clefs: ['treble'], key: keyById('C'), note: { clef: 'treble', letter, octave, accidental: null } });
    const [, y1, y2] = svg.match(/class="stem"[^>]*y1="([\d.-]+)" y2="([\d.-]+)"/);
    return Number(y2) - Number(y1);
  };
  assert.ok(stem('A', 4) < 0); // below middle line: up
  assert.ok(stem('B', 4) > 0); // middle line: down
  assert.ok(stem('E', 5) > 0);
  // Ledger-line notes reach the middle line.
  assert.ok(Math.abs(stem("C", 6)) >= 38); // 8 positions = 40 units, minus the notehead attachment offset
});

test('a note in a clef that is not on the staff is rejected', () => {
  assert.throws(() => renderStaff({ clefs: ['treble'], key: keyById('C'), note: { clef: 'bass', letter: 'C', octave: 3, accidental: null } }));
});
