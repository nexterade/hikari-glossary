<div align="center">

# ▸_ HIKARI ./GLOSSARY

**Ask what a word or sentence means. Keep the answer. Publish it on GitHub Pages.**

975 terms · 28 categories · EN/ID interface · no build step · installable PWA

![Home](docs/screenshots/home.jpg)

</div>

| Card deck, Did you know, quiz | Library A–Z | Diagonal menu |
|---|---|---|
| ![Cards](docs/screenshots/cards.jpg) | ![Library](docs/screenshots/library.jpg) | ![Menu](docs/screenshots/menu.jpg) |

## Features
- **Ask HIKARI**: free dictionaries or your own AI key; every answer is filed as a draft.
- **News ticker** and **Did you know?** with shuffle, previous/next and a repeating queue (both can be switched off).
- **Card deck** you can drag, scroll or tap, a **quick quiz**, a rotating **recall** card and the newest additions.
- **Library A–Z** per category, with a bubble slider, letter index, search and Ctrl+K.
- **Push** publishes content only; **Export ZIP** if you prefer pushing yourself.
- Dark and light themes, six accents, an animation switch, offline reading.

## Setup (once)
1. Create a repository such as `hikari-glossary` and add all these files with the tool you already use, including the hidden `.github/` folder and `.nojekyll`.
2. **Settings → Pages → Source: GitHub Actions**.
3. A push to `main` runs the tests and deploys (`.github/workflows/pages.yml`). Without Actions, choose *Deploy from a branch → `main` / root* and delete the workflow.

## Use
1. Type a word or sentence and press **Ask HIKARI**, or **Write it myself**.
2. Keep collecting, or press **Push to GitHub**.

**Push only writes `data/glossary.json` and `w/*.html`** to the repository set in Settings. If the site lives in a subfolder, set *Site folder* to it.

## Engines
| Engine | Key | Good for |
|---|---|---|
| Free dictionaries | none | single words; sentences get machine translation only |
| Gemini | Google AI Studio key (has a free tier with limits) | slang, idioms, sentences |
| Claude / OpenAI-compatible | your own paid key | same |

## Push button token
GitHub → Settings → Developer settings → Fine-grained tokens. Select **only this repository**, permission **Contents: Read and write**, set an expiry.

## Privacy
- The index is **public** if your Pages site is public. Do not store text you would not publish.
- Terms you ask about are sent to the engine you choose.
- Keys stay in the browser. All sites under one `*.github.io` host share browser storage.

## Data and license
`data/glossary.json` is the source of truth; `w/` pages are generated from it on push. Text from Wiktionary and Wikipedia is CC BY-SA: the source link is kept on each entry.

## Test
`node tests/store.test.js`
