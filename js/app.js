// UI wiring: setup -> 20 cards -> summary. No persistence.

import { DEFAULT_KEY_MODE, HANDS, KEY_MODES, makeSession } from './session.js';
import { renderStaff } from './staff.js';
import { PIANO_KEYS, spelledName } from './theory.js';

const $ = (id) => document.getElementById(id);

const screens = { setup: $('setup'), play: $('play'), summary: $('summary') };

const HAND_CHOICES = [
  { hand: 'right', detail: 'Treble clef' },
  { hand: 'left', detail: 'Bass clef' },
  { hand: 'both', detail: 'Grand staff' },
];

const CORRECT_PAUSE_MS = 900;
const WRONG_PAUSE_MS = 2400;

// Computer keyboard shortcuts for laptop use, laid out like piano keys.
const SHORTCUTS = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11 };

let keyMode = DEFAULT_KEY_MODE; // setup choice, not persisted
let state = null; // { hand, keyMode, cards, index, results: [{ card, played, correct }], locked, timer }

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  window.scrollTo(0, 0);
}

function clefWords(clef) {
  return clef === 'treble' ? 'treble' : 'bass';
}

function signatureWords(key) {
  if (!key.type) return 'no sharps or flats';
  return `${key.count} ${key.type}${key.count > 1 ? 's' : ''}`;
}

function pianoKeyName(pitchClass) {
  return PIANO_KEYS[pitchClass].name;
}

// Extra hint when the spelling hides which key it is, e.g. E♯ -> ", the F key".
function keyHint(card) {
  const name = spelledName(card.note, card.key).replace('♮', '');
  const key = PIANO_KEYS[card.answer];
  return key.name.split(' / ').includes(name) ? '' : `, the ${key.name} key`;
}

// "E♯ in C♯ major, the F key"
function answerWords(card) {
  return `${spelledName(card.note, card.key)} in ${card.key.name}${keyHint(card)}`;
}

/* ---------- setup ---------- */

function buildKeyMode() {
  const group = $('keymode');
  for (const [mode, { label, detail }] of Object.entries(KEY_MODES)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'keymode-option';
    button.setAttribute('role', 'radio');
    button.dataset.mode = mode;
    button.innerHTML = `<span class="keymode-label">${label}</span><span class="keymode-detail">${detail}</span>`;
    button.addEventListener('click', () => {
      keyMode = mode;
      syncKeyMode();
    });
    group.append(button);
  }
  syncKeyMode();
}

function syncKeyMode() {
  for (const button of $('keymode').children) {
    button.setAttribute('aria-checked', String(button.dataset.mode === keyMode));
  }
}

function buildSetup() {
  buildKeyMode();
  const list = $('hands');
  for (const { hand, detail } of HAND_CHOICES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hand';
    button.innerHTML = `
      <span class="hand-staff">${renderStaff({ clefs: HANDS[hand].clefs })}</span>
      <span class="hand-text"><span class="hand-label">${HANDS[hand].label}</span><span class="hand-detail">${detail}</span></span>`;
    button.addEventListener('click', () => startSession(hand));
    list.append(button);
  }
}

/* ---------- play ---------- */

function buildKeyboard() {
  const keyboard = $('keyboard');
  let whiteIndex = 0;
  for (const key of PIANO_KEYS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `key ${key.color}`;
    button.dataset.pc = key.pitchClass;
    button.setAttribute('aria-label', key.name.replaceAll('♯', ' sharp').replaceAll('♭', ' flat'));
    if (key.color === 'white') {
      whiteIndex += 1;
    } else {
      // Centred on the boundary after the white key to its left.
      button.style.setProperty('--boundary', whiteIndex);
    }
    button.addEventListener('click', () => answer(key.pitchClass));
    keyboard.append(button);
  }
}

function keyButton(pitchClass) {
  return $('keyboard').querySelector(`[data-pc="${pitchClass}"]`);
}

function startSession(hand) {
  clearTimeout(state?.timer);
  state = { hand, keyMode, cards: makeSession(hand, undefined, Math.random, keyMode), index: 0, results: [], locked: false, timer: null };
  const ticks = $('ticks');
  ticks.replaceChildren(...state.cards.map(() => document.createElement('li')));
  show('play');
  showCard();
}

function showCard() {
  const card = state.cards[state.index];
  state.locked = false;
  $('count').textContent = `${state.index + 1} of ${state.cards.length}`;
  $('ticks').children[state.index].className = 'now';
  const sheet = $('sheet');
  sheet.className = `sheet${state.hand === 'both' ? ' grand' : ''}`;
  sheet.innerHTML = renderStaff({
    clefs: HANDS[state.hand].clefs,
    key: card.key,
    note: card.note,
    label: `One note on the ${clefWords(card.note.clef)} staff. Key signature: ${signatureWords(card.key)}.`,
  });
  $('verdict').textContent = '';
  $('verdict').className = 'verdict';
  for (const button of $('keyboard').children) button.classList.remove('right', 'wrong');
}

function answer(pitchClass) {
  if (!state || state.locked || screens.play.hidden) return;
  state.locked = true;
  const card = state.cards[state.index];
  const correct = pitchClass === card.answer;
  state.results.push({ card, played: pitchClass, correct });

  keyButton(card.answer).classList.add('right');
  if (!correct) keyButton(pitchClass).classList.add('wrong');
  $('sheet').classList.add(correct ? 'is-right' : 'is-wrong');
  $('ticks').children[state.index].className = correct ? 'right' : 'wrong';

  const verdict = $('verdict');
  verdict.className = `verdict ${correct ? 'right' : 'wrong'}`;
  verdict.textContent = correct
    ? `Yes, ${answerWords(card)}.`
    : `Not ${pianoKeyName(pitchClass)}. It is ${answerWords(card)}.`;

  state.timer = setTimeout(nextCard, correct ? CORRECT_PAUSE_MS : WRONG_PAUSE_MS);
}

function nextCard() {
  if (!state || !state.locked) return;
  clearTimeout(state.timer);
  state.index += 1;
  if (state.index >= state.cards.length) showSummary();
  else showCard();
}

/* ---------- summary ---------- */

function showSummary() {
  const total = state.cards.length;
  const missed = state.results.filter((r) => !r.correct);
  const right = total - missed.length;
  $('summary-hand').textContent = HANDS[state.hand].label;
  $('score').textContent = `${right} of ${total}`;
  $('summary-note').textContent =
    missed.length === 0
      ? 'Every note right.'
      : missed.length === 1
        ? 'One note to look at again:'
        : `${missed.length} notes to look at again:`;

  const list = $('missed');
  list.replaceChildren(
    ...missed.map(({ card, played }) => {
      const item = document.createElement('li');
      item.innerHTML = `
        <span class="missed-staff">${renderStaff({ clefs: [card.note.clef], key: card.key, note: card.note })}</span>
        <span class="missed-text">
          <span class="missed-name"></span>
          <span class="missed-detail"></span>
        </span>`;
      item.querySelector('.missed-name').textContent = spelledName(card.note, card.key);
      item.querySelector('.missed-detail').textContent = `${card.key.name}${keyHint(card)}. You played ${pianoKeyName(played)}.`;
      return item;
    }),
  );
  show('summary');
  $('score').focus({ preventScroll: true });
}

/* ---------- wiring ---------- */

function endSession() {
  clearTimeout(state?.timer);
  state = null;
  show('setup');
}

$('quit').addEventListener('click', endSession);
$('change').addEventListener('click', endSession);
$('again').addEventListener('click', () => startSession(state.hand));
// During feedback, a tap on the sheet skips the pause.
$('sheet').addEventListener('click', nextCard);

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
  const pitchClass = SHORTCUTS[event.key.toLowerCase()];
  if (pitchClass !== undefined && !screens.play.hidden) answer(pitchClass);
});

buildSetup();
buildKeyboard();
show('setup');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Offline support is unavailable (e.g. opened over plain http on a LAN); the app still works online.
    });
  });
}
// Ask the browser not to evict the offline copy under storage pressure.
navigator.storage?.persist?.().catch(() => {});
