import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CLEFS,
  KEYS,
  PIANO_KEYS,
  keyAlteration,
  keyById,
  keySignatureLetters,
  keySignaturePositions,
  ledgerLinePositions,
  noteAtPosition,
  notesInRange,
  pitchClass,
  soundingAlteration,
  spelledName,
  staffPosition,
} from '../js/theory.js';

const note = (letter, octave, accidental = null) => ({ letter, octave, accidental });

test('there are exactly 15 major key signatures: C, 1-7 sharps, 1-7 flats', () => {
  assert.equal(KEYS.length, 15);
  assert.deepEqual(KEYS.filter((k) => k.type === 'sharp').map((k) => k.count), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(KEYS.filter((k) => k.type === 'flat').map((k) => k.count), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(KEYS.filter((k) => k.type === null).map((k) => k.id), ['C']);
});

test('accidental set of every key signature', () => {
  const expected = {
    C: '',
    G: 'F',
    D: 'F C',
    A: 'F C G',
    E: 'F C G D',
    B: 'F C G D A',
    'F#': 'F C G D A E',
    'C#': 'F C G D A E B',
    F: 'B',
    Bb: 'B E',
    Eb: 'B E A',
    Ab: 'B E A D',
    Db: 'B E A D G',
    Gb: 'B E A D G C',
    Cb: 'B E A D G C F',
  };
  assert.deepEqual(Object.keys(expected).sort(), KEYS.map((k) => k.id).sort());
  for (const [id, letters] of Object.entries(expected)) {
    assert.equal(keySignatureLetters(keyById(id)).join(' '), letters, id);
  }
});

test('key signature alteration per letter', () => {
  assert.equal(keyAlteration(keyById('G'), 'F'), 1);
  assert.equal(keyAlteration(keyById('G'), 'C'), 0);
  assert.equal(keyAlteration(keyById('Eb'), 'A'), -1);
  assert.equal(keyAlteration(keyById('Eb'), 'D'), 0);
  for (const letter of 'CDEFGAB') {
    assert.equal(keyAlteration(keyById('C'), letter), 0);
    assert.equal(keyAlteration(keyById('C#'), letter), 1);
    assert.equal(keyAlteration(keyById('Cb'), letter), -1);
  }
});

test('the tonic of each key, spelled through its own signature, is the key name', () => {
  // e.g. the F in F♯ major is F♯, the B in B♭ major is B♭.
  for (const key of KEYS) {
    const letter = key.id[0];
    const suffix = { '#': '♯', b: '♭' }[key.id[1]] ?? '';
    assert.equal(spelledName(note(letter, 4), key), letter + suffix, key.id);
  }
});

test('each major scale has the major-scale interval pattern', () => {
  // Independent check of the signatures: W W H W W W H from the tonic.
  const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  for (const key of KEYS) {
    const start = letters.indexOf(key.id[0]);
    const scale = Array.from({ length: 8 }, (_, i) => pitchClass(note(letters[(start + i) % 7], 4), key));
    const steps = scale.slice(1).map((pc, i) => (pc - scale[i] + 12) % 12);
    assert.deepEqual(steps, [2, 2, 1, 2, 2, 2, 1], key.id);
  }
});

test('treble clef staff positions', () => {
  assert.equal(staffPosition('treble', 'E', 4), 0); // bottom line
  assert.equal(staffPosition('treble', 'F', 4), 1); // first space
  assert.equal(staffPosition('treble', 'G', 4), 2); // G line the clef curls around
  assert.equal(staffPosition('treble', 'B', 4), 4); // middle line
  assert.equal(staffPosition('treble', 'F', 5), 8); // top line
  assert.equal(staffPosition('treble', 'C', 4), -2); // middle C, first ledger line below
  assert.equal(staffPosition('treble', 'D', 4), -1); // space below the staff
  assert.equal(staffPosition('treble', 'G', 5), 9); // space above the staff
  assert.equal(staffPosition('treble', 'A', 5), 10); // first ledger line above
  assert.equal(staffPosition('treble', 'C', 6), 12); // second ledger line above
});

test('bass clef staff positions', () => {
  assert.equal(staffPosition('bass', 'G', 2), 0); // bottom line
  assert.equal(staffPosition('bass', 'A', 2), 1); // first space
  assert.equal(staffPosition('bass', 'D', 3), 4); // middle line
  assert.equal(staffPosition('bass', 'F', 3), 6); // F line between the clef dots
  assert.equal(staffPosition('bass', 'A', 3), 8); // top line
  assert.equal(staffPosition('bass', 'C', 4), 10); // middle C, first ledger line above
  assert.equal(staffPosition('bass', 'B', 3), 9); // space above the staff
  assert.equal(staffPosition('bass', 'F', 2), -1); // space below the staff
  assert.equal(staffPosition('bass', 'E', 2), -2); // first ledger line below
  assert.equal(staffPosition('bass', 'C', 2), -4); // second ledger line below
});

test('lines and spaces spell the classroom mnemonics', () => {
  const at = (clef, positions) => positions.map((p) => noteAtPosition(clef, p).letter).join('');
  assert.equal(at('treble', [0, 2, 4, 6, 8]), 'EGBDF');
  assert.equal(at('treble', [1, 3, 5, 7]), 'FACE');
  assert.equal(at('bass', [0, 2, 4, 6, 8]), 'GBDFA');
  assert.equal(at('bass', [1, 3, 5, 7]), 'ACEG');
});

test('noteAtPosition is the inverse of staffPosition', () => {
  for (const clef of ['treble', 'bass']) {
    for (let p = -6; p <= 14; p++) {
      const n = noteAtPosition(clef, p);
      assert.equal(staffPosition(clef, n.letter, n.octave), p);
    }
  }
});

test('ledger lines', () => {
  assert.deepEqual(ledgerLinePositions(0), []);
  assert.deepEqual(ledgerLinePositions(8), []);
  assert.deepEqual(ledgerLinePositions(-1), []); // space below the staff
  assert.deepEqual(ledgerLinePositions(9), []); // space above the staff
  assert.deepEqual(ledgerLinePositions(-2), [-2]); // treble middle C
  assert.deepEqual(ledgerLinePositions(-3), [-2]);
  assert.deepEqual(ledgerLinePositions(-4), [-2, -4]); // bass C2
  assert.deepEqual(ledgerLinePositions(10), [10]); // bass middle C
  assert.deepEqual(ledgerLinePositions(11), [10]);
  assert.deepEqual(ledgerLinePositions(12), [10, 12]); // treble C6
});

test('middle C sits on one ledger line in each clef', () => {
  assert.deepEqual(ledgerLinePositions(staffPosition('treble', 'C', 4)), [-2]);
  assert.deepEqual(ledgerLinePositions(staffPosition('bass', 'C', 4)), [10]);
});

test('hand ranges', () => {
  const names = (clef) => notesInRange(clef).map((n) => n.letter + n.octave);
  const treble = names('treble');
  assert.equal(treble[0], 'C4');
  assert.equal(treble.at(-1), 'C6');
  assert.equal(treble.length, 15);
  const bass = names('bass');
  assert.equal(bass[0], 'C2');
  assert.equal(bass.at(-1), 'C4');
  assert.equal(bass.length, 15);
});

test('treble clef key signature positions (sharps)', () => {
  // F5 top line, C5 3rd space, G5 above staff, D5 4th line, A4 2nd space, E5 4th space, B4 middle line.
  assert.deepEqual(
    keySignaturePositions('treble', keyById('C#')).map((a) => a.position),
    [8, 5, 9, 6, 3, 7, 4],
  );
});

test('treble clef key signature positions (flats)', () => {
  // B4 middle line, E5 4th space, A4 2nd space, D5 4th line, G4 2nd line, C5 3rd space, F4 1st space.
  assert.deepEqual(
    keySignaturePositions('treble', keyById('Cb')).map((a) => a.position),
    [4, 7, 3, 6, 2, 5, 1],
  );
});

test('bass clef key signature positions (sharps)', () => {
  // F3 4th line, C3 2nd space, G3 4th space, D3 middle line, A2 1st space, E3 3rd space, B2 2nd line.
  assert.deepEqual(
    keySignaturePositions('bass', keyById('C#')).map((a) => a.position),
    [6, 3, 7, 4, 1, 5, 2],
  );
});

test('bass clef key signature positions (flats)', () => {
  // B2 2nd line, E3 3rd space, A2 1st space, D3 middle line, G2 bottom line, C3 2nd space, F2 below staff.
  assert.deepEqual(
    keySignaturePositions('bass', keyById('Cb')).map((a) => a.position),
    [2, 5, 1, 4, 0, 3, -1],
  );
});

test('key signature accidentals sit on the staff position of their own letter, in every key and clef', () => {
  for (const clef of ['treble', 'bass']) {
    for (const key of KEYS) {
      const placed = keySignaturePositions(clef, key);
      assert.equal(placed.length, key.count, `${clef} ${key.id}`);
      for (const { letter, position } of placed) {
        assert.equal(noteAtPosition(clef, position).letter, letter, `${clef} ${key.id} ${letter}`);
      }
    }
  }
});

test('bass signatures are the treble shapes moved down one line (two positions)', () => {
  for (const kind of ['sharpPositions', 'flatPositions']) {
    assert.deepEqual(
      CLEFS.bass[kind],
      CLEFS.treble[kind].map((p) => p - 2),
    );
  }
});

test('a shorter signature is a prefix of a longer one', () => {
  assert.deepEqual(keySignaturePositions('bass', keyById('A')), [
    { letter: 'F', position: 6 },
    { letter: 'C', position: 3 },
    { letter: 'G', position: 7 },
  ]);
  assert.deepEqual(keySignaturePositions('treble', keyById('Bb')), [
    { letter: 'B', position: 4 },
    { letter: 'E', position: 7 },
  ]);
  assert.deepEqual(keySignaturePositions('treble', keyById('C')), []);
});

test('pitch class follows the key signature', () => {
  assert.equal(pitchClass(note('F', 4), keyById('C')), 5);
  assert.equal(pitchClass(note('F', 4), keyById('G')), 6); // F♯: the black key F♯/G♭
  assert.equal(pitchClass(note('F', 5), keyById('G')), 6); // every octave
  assert.equal(pitchClass(note('C', 4), keyById('G')), 0); // untouched letter
  assert.equal(pitchClass(note('B', 3), keyById('F')), 10); // B♭
  assert.equal(pitchClass(note('E', 3), keyById('Bb')), 3); // E♭
  assert.equal(pitchClass(note('G', 2), keyById('A')), 8); // G♯
});

test('enharmonic spellings resolve to white keys', () => {
  assert.equal(pitchClass(note('E', 4), keyById('F#')), 5); // E♯ = F
  assert.equal(pitchClass(note('E', 4), keyById('C#')), 5); // E♯ = F
  assert.equal(pitchClass(note('B', 4), keyById('C#')), 0); // B♯ = C
  assert.equal(pitchClass(note('C', 3), keyById('Gb')), 11); // C♭ = B
  assert.equal(pitchClass(note('C', 3), keyById('Cb')), 11); // C♭ = B
  assert.equal(pitchClass(note('F', 3), keyById('Cb')), 4); // F♭ = E
  // The same spellings produced by printed accidentals in C major.
  assert.equal(pitchClass(note('E', 4, 'sharp'), keyById('C')), 5);
  assert.equal(pitchClass(note('B', 4, 'sharp'), keyById('C')), 0);
  assert.equal(pitchClass(note('C', 4, 'flat'), keyById('C')), 11);
  assert.equal(pitchClass(note('F', 4, 'flat'), keyById('C')), 4);
});

test('a printed accidental overrides the key signature', () => {
  assert.equal(pitchClass(note('F', 4, 'natural'), keyById('G')), 5); // natural cancels F♯
  assert.equal(pitchClass(note('B', 4, 'natural'), keyById('F')), 11); // natural cancels B♭
  assert.equal(pitchClass(note('C', 4, 'sharp'), keyById('G')), 1); // sharp on an unaltered letter
  assert.equal(pitchClass(note('A', 4, 'flat'), keyById('C')), 8); // flat on an unaltered letter
  assert.equal(pitchClass(note('F', 4, 'sharp'), keyById('G')), 6); // restating the signature changes nothing
  assert.equal(pitchClass(note('F', 4, 'flat'), keyById('G')), 4); // flat replaces the signature sharp, it does not stack
  assert.equal(pitchClass(note('B', 4, 'sharp'), keyById('F')), 0); // sharp replaces the signature flat
  assert.equal(soundingAlteration(note('F', 4, 'natural'), keyById('C#')), 0);
  assert.throws(() => pitchClass(note('F', 4, 'double-sharp'), keyById('C')));
});

test('every letter/alteration lands on the expected pitch class', () => {
  const table = {
    C: [11, 0, 1],
    D: [1, 2, 3],
    E: [3, 4, 5],
    F: [4, 5, 6],
    G: [6, 7, 8],
    A: [8, 9, 10],
    B: [10, 11, 0],
  };
  for (const [letter, [flat, natural, sharp]] of Object.entries(table)) {
    assert.equal(pitchClass(note(letter, 4, 'flat'), keyById('C')), flat, `${letter} flat`);
    assert.equal(pitchClass(note(letter, 4, 'natural'), keyById('C')), natural, `${letter} natural`);
    assert.equal(pitchClass(note(letter, 4, 'sharp'), keyById('C')), sharp, `${letter} sharp`);
  }
});

test('spelled names', () => {
  assert.equal(spelledName(note('F', 4), keyById('G')), 'F♯');
  assert.equal(spelledName(note('F', 4, 'natural'), keyById('G')), 'F♮');
  assert.equal(spelledName(note('C', 4), keyById('Cb')), 'C♭');
  assert.equal(spelledName(note('C', 4), keyById('C')), 'C');
  assert.equal(spelledName(note('A', 4, 'flat'), keyById('C')), 'A♭');
});

test('the on-screen keyboard is one octave, C to B, 7 white and 5 black keys', () => {
  assert.deepEqual(PIANO_KEYS.map((k) => k.pitchClass), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(PIANO_KEYS.filter((k) => k.color === 'white').length, 7);
  assert.deepEqual(PIANO_KEYS.filter((k) => k.color === 'black').map((k) => k.pitchClass), [1, 3, 6, 8, 10]);
});
