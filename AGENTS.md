# Project agent memory

This file is the project's committed home for project-intrinsic agent knowledge: build, test, release, architecture, and sharp-edge notes that should travel with the code.

- Static PWA: no build step, no runtime dependencies, relative URLs only (it is served from a GitHub Pages subpath). See `README.md` for run, test and deploy steps.
- Tests: `node --test`. Music theory lives in `js/theory.js` and is pinned by `test/`; change a notation table only together with its test.
- Any change to a file listed in `APP_FILES` in `sw.js` needs a `VERSION` bump there, or installed copies keep serving the old cache. New app files must be added to `APP_FILES`.
- `sw.js` must never unregister itself or delete the current cache: the installed app has to keep working if the site goes away.
- After a notation or rendering change, check `tools/notation-check.html` in a browser (all 15 key signatures in both clefs).
- The icon's source is `icons/icon.svg`; regenerate the PNGs with `tools/render-icons.sh` (headless Chrome), never edit them by hand.
- When testing in a browser, remember the service worker serves cached files: unregister it or bump `VERSION` to see edits.

## Maintaining this file

Keep this file for knowledge useful to almost every future agent session in this project.
Do not repeat what the codebase already shows; point to the authoritative file or command instead.
Prefer rewriting or pruning existing entries over appending new ones.
When updating this file, preserve this bar for all agents and keep entries concise.
