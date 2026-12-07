import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_KEY_MODE, HANDS, KEY_MODES, SESSION_LENGTH, makeCard, makeSession, printedAccidentalOptions } from '../js/session.js';
import { CLEFS, KEYS, keyAlteration, keyById, pitchClass, staffPosition } from '../js/theory.js';

// Small deterministic generator (mulberry32) so the tests are repeatable.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const manyCards = (hand, n = 4000) => {
  const rng = seeded(42);
  return Array.from({ length: n }, () => makeCard(hand, rng));
};

test('a session is 20 cards by default', () => {
  assert.equal(SESSION_LENGTH, 20);
  assert.equal(makeSession('right', undefined, seeded(1)).length, 20);
});

test('no card repeats the one before it', () => {
  const cards = makeSession('left', 500, seeded(7));
  for (let i = 1; i < cards.length; i++) {
    const [a, b] = [cards[i - 1], cards[i]];
    const same =
      a.key.id === b.key.id &&
      a.note.letter === b.note.letter &&
      a.note.octave === b.note.octave &&
      a.note.accidental === b.note.accidental;
    assert.equal(same, false);
  }
});

test('hands map to clefs', () => {
  assert.deepEqual(HANDS.right.clefs, ['treble']);
  assert.deepEqual(HANDS.left.clefs, ['bass']);
  assert.deepEqual(HANDS.both.clefs, ['treble', 'bass']);
  assert.ok(manyCards('right').every((c) => c.note.clef === 'treble'));
  assert.ok(manyCards('left').every((c) => c.note.clef === 'bass'));
  const both = new Set(manyCards('both').map((c) => c.note.clef));
  assert.deepEqual([...both].sort(), ['bass', 'treble']);
});

test('notes stay inside the range of their clef and cover all of it', () => {
  for (const hand of ['right', 'left', 'both']) {
    const seen = { treble: new Set(), bass: new Set() };
    for (const { note } of manyCards(hand)) {
      const { low, high } = CLEFS[note.clef];
      const p = staffPosition(note.clef, note.letter, note.octave);
      assert.ok(p >= staffPosition(note.clef, low.letter, low.octave));
      assert.ok(p <= staffPosition(note.clef, high.letter, high.octave));
      seen[note.clef].add(p);
    }
    for (const clef of HANDS[hand].clefs) assert.equal(seen[clef].size, 15, `${hand} ${clef}`);
  }
});

test('all 15 key signatures come up', () => {
  const seen = new Set(manyCards('both').map((c) => c.key.id));
  assert.equal(seen.size, 15);
  assert.deepEqual([...seen].sort(), KEYS.map((k) => k.id).sort());
});

test('printed accidentals are a minority and include sharps, flats and naturals', () => {
  const cards = manyCards('both');
  const printed = cards.filter((c) => c.note.accidental);
  const share = printed.length / cards.length;
  assert.ok(share > 0.1 && share < 0.3, `share was ${share}`);
  assert.deepEqual([...new Set(printed.map((c) => c.note.accidental))].sort(), ['flat', 'natural', 'sharp']);
});

test('a printed accidental always changes the note the signature would give', () => {
  for (const { key, note } of manyCards('both')) {
    if (!note.accidental) continue;
    const fromSignature = pitchClass({ ...note, accidental: null }, key);
    assert.notEqual(pitchClass(note, key), fromSignature);
    if (keyAlteration(key, note.letter) !== 0) assert.equal(note.accidental, 'natural');
    else assert.notEqual(note.accidental, 'natural');
  }
});

test('printed accidental options', () => {
  assert.deepEqual(printedAccidentalOptions(keyById('G'), 'F'), ['natural']);
  assert.deepEqual(printedAccidentalOptions(keyById('F'), 'B'), ['natural']);
  assert.deepEqual(printedAccidentalOptions(keyById('G'), 'C'), ['sharp', 'flat']);
});

test('the stored answer is the pitch class of the note in its key', () => {
  for (const card of manyCards('both')) {
    assert.equal(card.answer, pitchClass(card.note, card.key));
    assert.ok(Number.isInteger(card.answer) && card.answer >= 0 && card.answer <= 11);
  }
});

test('all 12 piano keys are reachable as answers', () => {
  const answers = new Set(manyCards('both').map((c) => c.answer));
  assert.equal(answers.size, 12);
});

const manyCardsIn = (hand, mode, n = 4000) => {
  const rng = seeded(99);
  return Array.from({ length: n }, () => makeCard(hand, rng, mode));
};

test('there are exactly two key modes and Mix is the default', () => {
  assert.deepEqual(Object.keys(KEY_MODES).sort(), ['c', 'mix']);
  assert.equal(DEFAULT_KEY_MODE, 'mix');
});

test('C major mode never has a signature; printed accidentals still appear and resolve by pitch', () => {
  for (const hand of ['right', 'left', 'both']) {
    const cards = manyCardsIn(hand, 'c');
    for (const card of cards) {
      assert.equal(card.key.id, 'C');
      assert.equal(card.key.type, null);
      assert.equal(card.answer, pitchClass(card.note, card.key));
      // In C major no letter is altered, so a natural is never printed.
      if (card.note.accidental) assert.notEqual(card.note.accidental, 'natural');
    }
    const printed = cards.filter((c) => c.note.accidental);
    const share = printed.length / cards.length;
    assert.ok(share > 0.1 && share < 0.3, `share was ${share}`);
    assert.deepEqual([...new Set(printed.map((c) => c.note.accidental))].sort(), ['flat', 'sharp']);
    assert.equal(new Set(cards.map((c) => c.answer)).size, 12);
  }
});

test('C major sessions are 20 cards without repeats in a row', () => {
  const cards = makeSession('both', undefined, seeded(3), 'c');
  assert.equal(cards.length, 20);
  assert.ok(cards.every((c) => c.key.id === 'C'));
  const long = makeSession('left', 500, seeded(5), 'c');
  for (let i = 1; i < long.length; i++) {
    const [a, b] = [long[i - 1], long[i]];
    assert.ok(a.note.letter !== b.note.letter || a.note.octave !== b.note.octave || a.note.accidental !== b.note.accidental);
  }
});

test('Mix mode is the unchanged default behaviour', () => {
  const a = makeSession('both', 200, seeded(11));
  const b = makeSession('both', 200, seeded(11), 'mix');
  assert.deepEqual(a, b);
  const cards = manyCardsIn('both', 'mix');
  assert.equal(new Set(cards.map((c) => c.key.id)).size, 15);
  assert.ok(cards.some((c) => c.note.accidental));
});
