# ▸_ HIKARI ./GLOSSARY

Ask what a word or sentence means, keep the answer, publish it on GitHub Pages.

## Setup (once)
1. Create a repository such as `hikari-glossary` and add all these files with the tool you already use (keep the empty `.nojekyll`).
2. In the repository: **Settings → Pages → Deploy from a branch → `main` / root**.
3. Open the site. No build step.

## Use
1. Type a word or sentence and press **Ask HIKARI**. The answer is saved as a draft.
2. Keep collecting, or press **Push to GitHub**. **Export ZIP** gives the changed files if you prefer pushing yourself.

**Push only publishes content** (`data/glossary.json` and `w/*.html`) to the repository set in Settings; it never touches the app files. If the site lives in a subfolder of your `<name>.github.io` repository, set Repository to that repo and Site folder to the subfolder.

## Engines
| Engine | Key | Good for |
|---|---|---|
| Free dictionaries | none | single words; sentences get machine translation only |
| Gemini | Google AI Studio key (has a free tier with limits) | slang, idioms, sentences |
| Claude / OpenAI-compatible | your own paid key | same |

## Push button token
GitHub → Settings → Developer settings → Fine-grained tokens. Select **only this repository**, permission **Contents: Read and write**, set an expiry.

## Privacy
- The index is **public** if your Pages site is public. Do not store personal text you would not publish.
- Terms you ask about are sent to the engine you choose.
- Keys stay in the browser. All sites under one `*.github.io` host share browser storage.

## Data and license
`data/glossary.json` is the source of truth; `w/` pages are generated from it on push. Text from Wiktionary and Wikipedia is CC BY-SA: the source link is kept on each entry.

## Test
`node tests/store.test.js`
