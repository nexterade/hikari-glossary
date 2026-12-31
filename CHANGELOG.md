# Changelog

## [0.2.0] - 2026-12-31
### Added
- Seed content from Creative Glossary 1.0.0 and the PERNAH Glosarium, with one page per entry
- Category filter and "Show more" paging
- Confirmation before Push, listing the files to be written
### Changed
- Push refuses any path other than data/glossary.json and w/*.html
- JSON import saves in one step

## [0.1.1] - 2026-12-31
### Changed
- Renamed to HIKARI ./GLOSSARY (spelling fix): UI, manifest, docs, storage keys, export and commit names

## [0.1.0] - 2026-12-31
### Added
- Ask console: free dictionaries (Wiktionary, Wikipedia, MyMemory) or your own AI key (Gemini, Claude, OpenAI-compatible)
- Index with drafts, search, tags, sort, edit, delete with undo
- Push to GitHub as one commit, or export a ZIP
- One static HTML page per entry (`w/<id>.html`)
- Dashboard with stats, activity heatmap, daily recall, quiz, Ctrl+K search
- Animated background, parallax, tilt and reveal effects, light/dark, six accents, motion switch
- Installable PWA with offline reading
