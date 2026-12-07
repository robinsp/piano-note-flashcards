# Piano Note Flashcards

A small offline web app for practising sheet-music note reading on piano.

It shows one note on a staff, in a random key signature or in C major, and you tap the
matching key on a one-octave piano keyboard. Pick a hand, answer 20 notes, see
which ones you missed.

- **Right hand**: treble clef, middle C (C4) up to C6.
- **Left hand**: bass clef, C2 up to middle C (C4).
- **Both hands**: grand staff, the note appears in either staff.

Setup also asks about key signatures, with two choices: **Mix** (the default) or
**C major**. C major draws no key signature; everything else is the same as Mix,
including the occasional printed accidental.

In Mix, every card uses one of the 15 major key signatures (C, 1 to 7 sharps, 1 to 7
flats), and the key signature counts: an F in G major is F♯, so the right answer
is the black key. About one card in five also has a sharp, flat or natural printed
on the note, which overrides the signature. Answers are checked by pitch, not
octave, so E♯ is the F key, C♭ is the B key, and so on.

Nothing is stored: no accounts, no statistics, no settings (the key-signature choice resets to Mix on each launch).

<img src="docs/screenshots/01-setup.png" width="220" alt="Hand selection"> <img src="docs/screenshots/04-left-wrong.png" width="220" alt="A wrong answer in the bass clef"> <img src="docs/screenshots/06-summary.png" width="220" alt="Session summary">

## Run it on a laptop

It is plain static files, with no build step and nothing to install. Serve the
folder with any static server and open it in a browser:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk (`file://`) does not work, because
browsers block JavaScript modules and service workers there.

On a laptop you can also answer with the computer keyboard, laid out like piano
keys: `A S D F G H J` are the white keys C to B, and `W E T Y U` are the black keys.

## Run the tests

```bash
node --test
```

Needs Node.js 20 or newer and nothing else. The tests pin the music theory: the
accidentals of every key signature, where each accidental sits in treble and bass
clef, the note-to-staff-position mapping, ledger lines, and pitch resolution
including enharmonic spellings and printed accidentals. They also check what the
renderer actually draws.

To check the notation by eye, serve the folder as above and open
`http://localhost:8000/tools/notation-check.html`. It draws every key signature
in both clefs, every note in range, and the edge cases
([reference screenshot](docs/screenshots/notation-check.png)).

## Put it on an iPhone

The app is a PWA: once it has been loaded one time over HTTPS, it works with no
connection.

### 1. Publish with GitHub Pages

1. On GitHub, open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**,
   choose branch `main` and folder `/ (root)`, and save.
3. After a minute the site is live at `https://<user>.github.io/piano-note-flashcards/`.

GitHub Pages on a **private** repository needs a paid plan (GitHub Pro, Team or
Enterprise). On a free plan the repository has to be public for Pages to work.
Either way the published site itself is public to anyone who has the URL; it is
just not linked from anywhere.

### 2. Add to Home Screen

1. Open the Pages URL in **Safari** on the iPhone and wait for the page to load.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open the app once from the Home Screen icon while still online, so that copy
   downloads all of its files. From then on it works offline.

### If the site goes away later

The installed app keeps working from its own offline copy even if Pages is
unpublished or the repository is made private: the service worker never deletes
its cache or unregisters itself when an update check fails. It only stops working
if you delete the app from the Home Screen or clear Safari's website data, and
then it needs the site again to reinstall.

## Changing the app

- `js/theory.js`: key signatures, staff positions, pitch resolution (no DOM).
- `js/session.js`: random card generation, including the C major / Mix key mode.
- `js/staff.js`: draws the staff as SVG. `js/glyphs.js` holds the clef,
  accidental and notehead outlines.
- `js/app.js`, `css/app.css`, `index.html`: the interface.
- `icons/icon.svg`: the app icon. After editing it, run `tools/render-icons.sh` to
  regenerate `icon-180.png`, `icon-192.png` and `icon-512.png` (needs only Google
  Chrome or Chromium; set `CHROME=` if it is not found). Keep the card, note and lit
  key inside the centre circle (radius 40% of the width): the PNGs are declared
  maskable. `tools/render-icons.sh --previews` also redraws the review images
  ([sizes](docs/screenshots/icon-sizes.png), [home screen](docs/screenshots/icon-home.png)).
- `sw.js`: offline cache. **Bump `VERSION` in `sw.js` whenever you change any app
  file**, otherwise installed copies keep using the old files. While developing,
  remember the browser is serving the cached copy too.

## Credits

Music glyph outlines are from [Bravura](https://github.com/steinbergmedia/bravura)
by Steinberg Media Technologies GmbH, used under the SIL Open Font License 1.1
(`licenses/Bravura-OFL.txt`).
