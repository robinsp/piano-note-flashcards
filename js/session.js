// Card and session generation. Pure; the random source is injectable for tests.

import { KEYS, keyAlteration, keyById, notesInRange, pitchClass } from './theory.js';

export const HANDS = {
  right: { label: 'Right hand', clefs: ['treble'] },
  left: { label: 'Left hand', clefs: ['bass'] },
  both: { label: 'Both hands', clefs: ['treble', 'bass'] },
};

// Key-signature choice on the setup screen. 'mix' draws a random one of all 15 major keys per card;
// 'c' is C major: no key signature, but the occasional printed accidental stays.
export const KEY_MODES = {
  c: { label: 'C major', detail: 'No key signature' },
  mix: { label: 'Mix', detail: 'Any key signature' },
};
export const DEFAULT_KEY_MODE = 'mix';

export const SESSION_LENGTH = 20;

// Share of cards that carry a printed accidental on the note.
export const PRINTED_ACCIDENTAL_RATE = 0.2;

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

// Printed accidentals that actually change the note in this key:
// a natural cancels a signature sharp/flat; an unaltered letter can take a sharp or a flat.
export function printedAccidentalOptions(key, letter) {
  return keyAlteration(key, letter) === 0 ? ['sharp', 'flat'] : ['natural'];
}

export function makeCard(hand, rng = Math.random, keyMode = DEFAULT_KEY_MODE) {
  const key = keyMode === 'c' ? keyById('C') : pick(KEYS, rng);
  const clef = pick(HANDS[hand].clefs, rng);
  const { letter, octave } = pick(notesInRange(clef), rng);
  const accidental = rng() < PRINTED_ACCIDENTAL_RATE ? pick(printedAccidentalOptions(key, letter), rng) : null;
  const note = { clef, letter, octave, accidental };
  return { hand, key, note, answer: pitchClass(note, key) };
}

function sameCard(a, b) {
  return (
    a.key.id === b.key.id &&
    a.note.clef === b.note.clef &&
    a.note.letter === b.note.letter &&
    a.note.octave === b.note.octave &&
    a.note.accidental === b.note.accidental
  );
}

export function makeSession(hand, length = SESSION_LENGTH, rng = Math.random, keyMode = DEFAULT_KEY_MODE) {
  const cards = [];
  while (cards.length < length) {
    const card = makeCard(hand, rng, keyMode);
    const previous = cards[cards.length - 1];
    if (previous && sameCard(previous, card)) continue;
    cards.push(card);
  }
  return cards;
}
