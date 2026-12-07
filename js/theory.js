// Music theory for the flashcards: key signatures, staff positions, pitch resolution.
// Pure functions, no DOM. Pinned by test/theory.test.js.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const NATURAL_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Order in which accidentals are added to a key signature.
export const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

// All 15 major key signatures. `count` is the number of accidentals.
export const KEYS = [
  { id: 'C', name: 'C major', type: null, count: 0 },
  { id: 'G', name: 'G major', type: 'sharp', count: 1 },
  { id: 'D', name: 'D major', type: 'sharp', count: 2 },
  { id: 'A', name: 'A major', type: 'sharp', count: 3 },
  { id: 'E', name: 'E major', type: 'sharp', count: 4 },
  { id: 'B', name: 'B major', type: 'sharp', count: 5 },
  { id: 'F#', name: 'F♯ major', type: 'sharp', count: 6 },
  { id: 'C#', name: 'C♯ major', type: 'sharp', count: 7 },
  { id: 'F', name: 'F major', type: 'flat', count: 1 },
  { id: 'Bb', name: 'B♭ major', type: 'flat', count: 2 },
  { id: 'Eb', name: 'E♭ major', type: 'flat', count: 3 },
  { id: 'Ab', name: 'A♭ major', type: 'flat', count: 4 },
  { id: 'Db', name: 'D♭ major', type: 'flat', count: 5 },
  { id: 'Gb', name: 'G♭ major', type: 'flat', count: 6 },
  { id: 'Cb', name: 'C♭ major', type: 'flat', count: 7 },
];

export function keyById(id) {
  const key = KEYS.find((k) => k.id === id);
  if (!key) throw new Error(`Unknown key: ${id}`);
  return key;
}

// Letters altered by the key signature, in signature order.
export function keySignatureLetters(key) {
  if (!key.type) return [];
  const order = key.type === 'sharp' ? SHARP_ORDER : FLAT_ORDER;
  return order.slice(0, key.count);
}

// Semitone alteration (+1, -1 or 0) the key signature applies to a letter.
export function keyAlteration(key, letter) {
  if (!keySignatureLetters(key).includes(letter)) return 0;
  return key.type === 'sharp' ? 1 : -1;
}

// Staff positions count diatonic steps up from the bottom line:
// 0 = bottom line, 1 = first space, ... 8 = top line. Even = line, odd = space.
// Negative and >8 positions are outside the staff (ledger lines at even positions).
export const CLEFS = {
  treble: {
    bottomLine: { letter: 'E', octave: 4 },
    low: { letter: 'C', octave: 4 }, // middle C, one ledger line below
    high: { letter: 'C', octave: 6 }, // two ledger lines above
    // Standard signature placement: sharps F5 C5 G5 D5 A4 E5 B4, flats B4 E5 A4 D5 G4 C5 F4.
    sharpPositions: [8, 5, 9, 6, 3, 7, 4],
    flatPositions: [4, 7, 3, 6, 2, 5, 1],
  },
  bass: {
    bottomLine: { letter: 'G', octave: 2 },
    low: { letter: 'C', octave: 2 }, // two ledger lines below
    high: { letter: 'C', octave: 4 }, // middle C, one ledger line above
    // Same shapes one line/space lower: sharps F3 C3 G3 D3 A2 E3 B2, flats B2 E3 A2 D3 G2 C3 F2.
    sharpPositions: [6, 3, 7, 4, 1, 5, 2],
    flatPositions: [2, 5, 1, 4, 0, 3, -1],
  },
};

export function diatonicIndex(letter, octave) {
  const i = LETTERS.indexOf(letter);
  if (i < 0) throw new Error(`Unknown letter: ${letter}`);
  return octave * 7 + i;
}

export function staffPosition(clef, letter, octave) {
  const { bottomLine } = CLEFS[clef];
  return diatonicIndex(letter, octave) - diatonicIndex(bottomLine.letter, bottomLine.octave);
}

// Inverse of staffPosition: which note sits at a staff position in a clef.
export function noteAtPosition(clef, position) {
  const { bottomLine } = CLEFS[clef];
  const index = diatonicIndex(bottomLine.letter, bottomLine.octave) + position;
  return { letter: LETTERS[((index % 7) + 7) % 7], octave: Math.floor(index / 7) };
}

// Positions of the ledger lines needed to reach a note at `position`.
export function ledgerLinePositions(position) {
  const lines = [];
  for (let p = -2; p >= position; p -= 2) lines.push(p);
  for (let p = 10; p <= position; p += 2) lines.push(p);
  return lines;
}

// Where each accidental of a key signature is drawn in a clef, in signature order.
export function keySignaturePositions(clef, key) {
  if (!key.type) return [];
  const positions = key.type === 'sharp' ? CLEFS[clef].sharpPositions : CLEFS[clef].flatPositions;
  return keySignatureLetters(key).map((letter, i) => ({ letter, position: positions[i] }));
}

// Every note a clef can show, low to high.
export function notesInRange(clef) {
  const { low, high } = CLEFS[clef];
  const notes = [];
  for (let p = staffPosition(clef, low.letter, low.octave); p <= staffPosition(clef, high.letter, high.octave); p++) {
    notes.push(noteAtPosition(clef, p));
  }
  return notes;
}

const ACCIDENTAL_ALTERATION = { sharp: 1, flat: -1, natural: 0 };

// Sounding alteration of a note: a printed accidental overrides the key signature.
export function soundingAlteration(note, key) {
  if (note.accidental) {
    if (!(note.accidental in ACCIDENTAL_ALTERATION)) throw new Error(`Unknown accidental: ${note.accidental}`);
    return ACCIDENTAL_ALTERATION[note.accidental];
  }
  return keyAlteration(key, note.letter);
}

// Pitch class 0-11 (C = 0) that the note sounds as. Enharmonics collapse here:
// E♯ = F (5), B♯ = C (0), C♭ = B (11), F♭ = E (4).
export function pitchClass(note, key) {
  return (((NATURAL_SEMITONE[note.letter] + soundingAlteration(note, key)) % 12) + 12) % 12;
}

const ALTERATION_SYMBOL = { '-1': '♭', 0: '', 1: '♯' };

// Spelled name as written, e.g. "F♯", "C♭", or "F♮" when a natural is printed.
export function spelledName(note, key) {
  if (note.accidental === 'natural') return `${note.letter}♮`;
  return note.letter + ALTERATION_SYMBOL[soundingAlteration(note, key)];
}

// The 12 piano keys of one octave, C to B.
export const PIANO_KEYS = [
  { pitchClass: 0, color: 'white', name: 'C' },
  { pitchClass: 1, color: 'black', name: 'C♯ / D♭' },
  { pitchClass: 2, color: 'white', name: 'D' },
  { pitchClass: 3, color: 'black', name: 'D♯ / E♭' },
  { pitchClass: 4, color: 'white', name: 'E' },
  { pitchClass: 5, color: 'white', name: 'F' },
  { pitchClass: 6, color: 'black', name: 'F♯ / G♭' },
  { pitchClass: 7, color: 'white', name: 'G' },
  { pitchClass: 8, color: 'black', name: 'G♯ / A♭' },
  { pitchClass: 9, color: 'white', name: 'A' },
  { pitchClass: 10, color: 'black', name: 'A♯ / B♭' },
  { pitchClass: 11, color: 'white', name: 'B' },
];
