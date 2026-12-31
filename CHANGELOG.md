# Changelog

## [0.4.0] - 2027-01-01
### Changed
- The library ships as one file (data/glossary.json); Push writes only that file
### Removed
- The 975 static pages in w/. Term links are now #/w/<id>; 404.html forwards old w/<id>.html links

## [0.3.0] - 2026-12-31
### Added
- News ticker and "Did you know?" card with shuffle, auto next and a repeating queue, plus settings switches
- Draggable card deck, quick quiz, rotating recall card and newly added list
- Library A-Z per category with a bubble slider and letter index
- Diagonal menu (Home, Library, Quiz, Settings, About), gradual blur at the bottom edge
- EN/ID interface switch in the header
- GitHub Actions workflow that tests and deploys to Pages
- README screenshots
### Changed
- Library rewritten in HIKARI's voice: 975 terms in 28 categories; source labels removed
- Category bubbles replace the tag chips
### Removed
- Statistics tiles and activity heatmap (replaced by the cards above)
### Fixed
- The phone keyboard sometimes did not open on the ask form (the form no longer tilts or slides; tapping it focuses the input)

## [0.2.0] - 2026-12-31
### Added
- Seed glossary content, with one page per entry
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
