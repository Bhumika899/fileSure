# FileSure — Company Search

A static B2B company search application built over a 600-company dataset for CAs, lawyers, and business owners, designed to find records even when queries contain spelling mistakes, stale company names, or mistyped CINs.

## Links
- **Live Page:** https://bhumika899.github.io/fileSure/ *(update if deployed to a different host)*
- **GitHub Repository:** https://github.com/Bhumika899/fileSure
- **AI Chats:**
  - Share link: `https://claude.ai/share/e79a1410-dbf3-4a70-b3c6-ad171f3e2205`
  - Full exported chat(s): `./ai-chats/`
- **Walkthrough Video (<10 min):** `TODO: add video link after recording`

## What It Does
- Searches across **600 companies** by current name, previous/old name, or company number (CIN).
- Handles fuzzy/typo matching with disambiguation cues (such as `Previously:` badges) so similar companies remain distinguishable.
- Supports filtering by **state** and **status**, plus **CSV download** of the dataset.
- Includes guardrails for empty, very long, mistyped, or zero-match queries—explaining what happened and what to try next.
- Responsive layout across desktop and mobile (`375px`) viewports with tabular numerals and status pills.

## Repository Structure
- `index.html` — Page structure, controls, and asset references
- `styles.css` (or `style.css`) — Layout, typography, status pills, and responsive rules
- `app.js` — CSV loading, search/ranking, filtering, disambiguation, and guardrails
- `companies.csv` — 600-company dataset
- `ai-chats/` — Unedited exported AI conversation files (PDF/Markdown)
- `README.md` — Project overview, links, and notes

