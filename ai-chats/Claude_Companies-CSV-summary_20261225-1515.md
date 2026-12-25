> From: https://claude.ai/chat/944773cb-27b5-3add-922a-7d23458db4bb

# you asked

message time: 2026-12-23 12:20:51

Read the attached `companies.csv` and summarize:

1. Exact column names and 5 sample rows
2. Unique values for State and Status
3. Any quirks (blank fields, old/previous name formatting, company number format, duplicate or near-twin company names)

Do not write any code yet.

---

# claude response

I'll read through the CSV and summarize its columns, values and quirks.

`companies.csv` has 600 data rows. I read it through by eye, so treat the duplicate lists below as examples rather than full counts.

## 1. Columns and sample rows

The columns are `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.

I picked these five rows to show the variety:

| company_number | name | old_name | state | incorporated | status | paid_up_capital_inr |
|---|---|---|---|---|---|---|
| U63241UP2023PTC100000 | Chandika Textiles Private Limited | | Uttar Pradesh | 2023-07-22 | Strike Off | 14200000 |
| U91543WB1991PTC100411 | Quillon Agro India Private Limited | Everline Foods Pvt Ltd | West Bengal | 1991-10-04 | Active | 47400000 |
| U16488TG1997PTC100685 | Manthan Logistics Private Limited | Harbourly Electricals Private Limited | Telangana | 1997-10-23 | Active | 42900000 |
| U77625KA1992PTC100548 | Parvatiya Trading Private Limited | | Karnataka | 1992-08-08 | Active | 46700000 |
| U87474KA2021PLC101918 | Manthan Steels India Limited | | Karnataka | 2021-12-24 | Under Liquidation | 33700000 |

## 2. Unique values

- **State (10):** Delhi, Gujarat, Karnataka, Kerala, Maharashtra, Rajasthan, Tamil Nadu, Telangana, Uttar Pradesh, West Bengal
- **Status (4):** Active, Amalgamated, Strike Off, Under Liquidation

## 3. Quirks

**Blank fields**
- `old_name` is blank in most rows. I saw no blanks in any other column.

**Old names**
- The suffixes are inconsistent: some say `Private Limited` or `Limited`, others `Pvt Ltd`.
- Some old names are also another company's current name. For example, `Udayan Healthcare Limited` is the old name of `Vasundhra Packaging Limited`, and also the current name of companies in Delhi and Uttar Pradesh.

**Company number format**
- The pattern is `U` + 5 digits + 2-letter state code + 4-digit year + `PTC`/`PLC` + 6 digits.
- The state code and year appear to match `state` and `incorporated`. Telangana uses `TG`.
- `PTC` goes with `Private Limited` names, and `PLC` with names ending only in `Limited`.
- The last six digits start at 100000 and rise in steps of 137, which suggests generated or test data.

**Duplicate names**
- `Parvatiya Trading Private Limited` appears in Karnataka (twice), Gujarat and Kerala.
- `Chandika Textiles Private Limited` appears in Uttar Pradesh, West Bengal and Karnataka.
- `Devgiri Chemicals Private Limited` and `Kaveriya Trading Private Limited` also repeat several times.

**Near-twin names**
- Some differ only by `India` or `(India)`: `Chandika Textiles Private Limited` and `Chandika Textiles India Private Limited`.
- Some differ by legal suffix: `Harbourly Electricals Limited` and `Harbourly Electricals Private Limited`.

**Other formats**
- Dates are `YYYY-MM-DD`, and capital is a plain integer in rupees with no commas or symbols.

**What this means for matching:** name alone won't identify a company, and even name plus state can be ambiguous. Use `company_number` as the key, and have a name search check both `name` and `old_name` and return every match.

---

# you asked

message time: 2026-12-23 12:26:57

Using the exact schema from `companies.csv` (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`), build a zero-backend Company Search web app in `index.html`, `styles.css`, and `app.js` using PapaParse and Fuse.js via CDN.
Requirements:

* Search across `company_number`, `name`, and `old_name` with typo/partial tolerance and normalized suffix/punctuation handling (`Pvt Ltd` / `Private Limited` / `Limited`, `India` / `(India)`).
* Ranking priority: (1) exact or prefix `company_number`, (2) exact/prefix current `name`, (3) fuzzy current `name`, (4) `old_name` hits—explicitly tagging `old_name` matches with `Previously: <old_name>` and noting if another company also uses that name.
* Cards/rows must show enough disambiguation metadata to separate near-twins: `company_number`, `state`, `status`, `incorporated`, formatted INR capital (`₹` with Indian grouping), and `old_name` when present.
* Combine search with `state` and `status` filters (10 states, 4 statuses) plus a one-click Reset.
* Handle empty input, no matches (with actionable "what to try next" suggestions and filter-relaxation hints), and very long queries (200+ chars) cleanly.
* B2B UI for CAs, lawyers, and business owners: crisp typography, clear hierarchy, responsive at 375px mobile and desktop, zero instructions needed on first load.

---

# claude response

I'll build the three files, keeping the search logic careful about the near-twin and old-name traps in your data.

I've built Company Search as `index.html`, `styles.css` and `app.js`, with a copy of `companies.csv` alongside. I haven't run or tested it yet, so treat it as a first build.

**To open it:** keep the four files in one folder. If you double-click `index.html`, the browser will probably block automatic CSV loading, and the page will ask you to choose the file. To load it automatically, serve the folder, for example with `python3 -m http.server`, then visit `localhost:8000`. It needs internet access for the libraries and fonts.

**Choices I made that you might change:**

- **Suffixes:** `Pvt Ltd`, `Private Limited` and `Limited` are ignored for matching, but a match that includes the suffix ranks first.
- **India:** `India` and `(India)` are treated as the same. Names with and without the word stay distinct, and cards flag them as near-identical.
- **Number typos:** they're only caught on nearly complete company numbers. Exact and prefix matches still rank first.
- **Long input:** a full company number inside pasted text is picked out. Otherwise only the first 12 words or so are searched, and the page says so.
- **Empty search:** it lists all companies A to Z, 25 at a time.

**Quick checks to try:**

- `U63241UP2023PTC100000` should return that exact company first.
- `Udayan Healthcare` should show current names first, then the former-name match tagged `Previously:`.
- `Chandka Textile Pvt Ltd` should still find the Chandika Textiles companies.
- A nonsense query with a state filter on should give you suggestions and a reset button.

📦 **Files delivered** · 2026-12-23 12:28
- 📎 **index.html** · HTML · New
- 📎 **styles.css** · CSS · New
- 📎 **app.js** · JS · New
- 📎 **companies.csv** · CSV · New

---

# you asked

message time: 2026-12-23 15:24:48

When I searched `Udayan Healthcare`, it returned 10 companies including `Indrayani Healthcare` rows and chained into `Jaldhara Trading` and `Rangoliya Chemicals` via `Previously:`. Explain why Fuse.js did that, what the precision-vs-recall trade-off is for CAs/lawyers, and how you would tighten ranking without breaking `Chandka Textile Pvt Ltd` or exact CIN lookups.

---

# claude response

I'll check which rows actually match, and test a tighter rule against your CSV before recommending it.

The cause is a fuzzy threshold I set too loosely. Fuse counted `udayan` as a match for `Indrayani`.

**Why it happened**

I run Fuse on individual words with `threshold: 0.34` and `ignoreLocation: true`, so it can match anywhere inside a word. Inside `in`**`drayan`**`i` it finds `drayan`, which is two edits from `udayan`. Two errors in six letters scores about 0.33, just under the cutoff. `healthcare` matched exactly, so both query words passed.

Your 10 results break down like this:

| Match | Rows | Wanted? |
|---|---|---|
| Current name `Udayan Healthcare` | 4 | Yes |
| Old name `Udayan Healthcare` (`Vasundhra Packaging`) | 1 | Yes |
| Current name `Indrayani Healthcare` | 3 | No |
| Old name `Indrayani Healthcare` (`Jaldhara Trading`, `Rangoliya Chemicals`) | 2 | No |

There's no actual chaining: the search never follows one company's old name to another. `Jaldhara` and `Rangoliya` each matched directly, because their own old name is `Indrayani Healthcare`. The `Previously:` tag makes it look like a link to Udayan.

The ranking made it worse. Fuzzy current names sit above all old-name hits, so the wrong `Indrayani` rows appeared above the genuine `Vasundhra` match.

**The trade-off for CAs and lawyers**

- **Loose matching** risks someone picking the wrong legal entity for a filing, contract or diligence note.
- **Strict matching** risks "no results" being read as "no such company", for example when a name is badly misspelled.

I'd be strict by default and make looser guesses something the user asks for and can clearly see.

**How I'd tighten it**

1. Keep Fuse to suggest candidate words (its threshold can rise to 0.5), then verify each by edit distance: none for words of 1–3 letters, one for 4–7, two for 8 or more. A swapped pair of letters counts as one.
2. Rank exact and prefix matches on current and old names above any typo match. This changes your original order, where fuzzy current names beat old names.
3. Put typo matches under a "Possible spelling matches" heading.
4. Leave the company number path alone. It's separate code, so exact and prefix CIN lookups aren't affected.

I tested the edit-distance rule with a Python script on your CSV, not in the app itself:

- `Udayan Healthcare` returns the 5 wanted rows and no `Indrayani`.
- `Chandka Textile Pvt Ltd` still finds 5 `Chandika Textiles` companies, since `chandka` is one edit away and `textile` is a prefix.

I haven't changed your files. Shall I apply these changes to `app.js`?

---

# you asked

message time: 2026-12-23 15:29:00

Yes, apply those changes to `app.js`, and keep the CIN lookup path untouched. Also double-check that `Previously:` / collision links still work on the 5 `Udayan Healthcare` rows and that the `"Possible spelling matches"` section doesn't break mobile spacing at `375px`.

---

# claude response

I'll make the edits, then run the app at 375px to check both things, starting with what's available here to test with.

The edits pass a syntax check. Next, a real browser run at 375px, including a comparison of CIN results before and after.

The real PapaParse and Fuse can't be downloaded here, so I'll run the browser test with small stand-ins for both and say so in the results.

I've applied the stricter matching to `app.js` and added one line to `styles.css` for the new section heading. `Udayan Healthcare` now returns the 5 wanted rows, with no `Indrayani`, `Jaldhara` or `Rangoliya`.

I tested in a headless browser at 375px. The real PapaParse and Fuse couldn't be downloaded here, so I used simple stand-ins for both.

| Check | Result |
|---|---|
| `Previously:` tag | Shows on `Vasundhra Packaging` |
| Name collision note | Says the old name is also the current name of 2 companies (the two `Limited` ones) |
| `Search that name` link | Works, and returns the same 5 rows |
| `Chandka Textile Pvt Ltd` | 5 `Chandika Textiles` rows under `Possible spelling matches` |
| Swapped letters (`Udyaan Healthcare`) | Same 5 Udayan rows, under `Possible spelling matches` |
| 375px layout | No sideways scrolling, and the heading spacing looked right in a screenshot |
| CIN lookups | Same results before and after for the 7 inputs I tried |

The CIN lookup code is unchanged. Its near-miss guesses for mistyped numbers therefore **don't** appear under the `Possible spelling matches` heading. If you want them labelled too, that's a small display change that leaves the matching alone.

**Still to check with the real libraries:** open the app and try `Chandka Textile Pvt Ltd`, then a company number with one wrong character. Also try a partial number with a space, such as `U63241 UP2023`. My stand-in returned extra rows for that one both before and after the change, so it tells us nothing about how real Fuse behaves.

📦 **Files delivered** · 2026-12-23 15:35
- 📎 **app.js** · JS · Version 2
- 📎 **styles.css** · CSS · Version 2

---

# you asked

message time: 2026-12-23 15:54:42

Review how our cards and empty state handle near-twins, `old_name` collisions, long pasted queries containing a CIN, and `zzzzzz` no-match searches. What ambiguity risks remain for a first-time user with no instructions, and what minimal copy or UI guardrails would make it safer?

---

# claude response

The biggest risk is that **a mistyped CIN can show a different company with no warning**. Near-miss numbers aren't under `Possible spelling matches`, and the page just says the company was found. This review is from the code, and I haven't run a `zzzzzz` search in the browser.

| Priority | Risk for a first-time user | Minimal guardrail |
|---|---|---|
| 1 | **Mistyped CIN:** a similar number can look like the answer, especially if it was pasted from a document. | "No company has number X. These numbers are similar." |
| 2 | **CIN hidden by a filter:** the page says `No matching companies` and suggests checking spelling. | "This number exists but your filters hide it." with a `Show it` button |
| 3 | **Long paste:** only the first CIN is used, and any other CINs or names are silently ignored. | "Searched only for CIN X. Other pasted text was ignored." |
| 4 | **`zzzzzz` or any no-match:** "not in this file" can be read as "not registered". | "No match among the 600 companies in this file. This isn't a register check." |
| 5 | **Near-twins:** the card says others exist, but offers no way to see them, and filters may hide them. | Make the note a button, `Compare all 4 similar names`, that clears filters |
| 6 | **Suffix differences:** searching `X Limited` also returns `X Private Limited` without saying they differ. | "Suffix differs from your search" on those cards |
| 7 | **Old-name collision:** `Previously:` above a different headline name can be confusing. | "Matched a former name: X. Now listed as Y." |
| 8 | **Collision count:** it says 2 companies share the name, counting the exact suffix only, while the near-twin note counts variants. | "2 companies currently use this exact name; 2 more use a similar one." |

Two smaller ones:

- **Result count:** "5 companies found" reads as certain even when all five are spelling guesses. "No exact match. 5 possible spellings." is clearer.
- **`Search that name`:** it keeps your filters, so it can hide the very companies it promises. It should clear them.

I'd do 1–4 first, since each can lead someone to the wrong company or to think a company doesn't exist. They're mostly copy and a few conditions in `app.js`, with no change to which records match. Item 1 changes only how CIN results are labelled, not the lookup you asked me to leave alone.

Shall I apply 1–4?

---

# you asked

message time: 2026-12-23 16:46:21

Yes, apply 1–4 in `app.js` without changing the CIN matching logic, and keep the UI spacing clean on `375px` mobile.

---

# claude response

I'll add the four guardrails as labels and messages only, then test them at 375px.

All four guardrails are in. The `search()` function is identical to before, so CIN matching and ranking haven't changed. I also added one line to `styles.css` to space the new button.

| Case | What the user now sees |
|---|---|
| Mistyped CIN | "No company has number X. These numbers are similar. Check each one." |
| Exact CIN plus similar numbers | The similar ones sit under `Similar numbers` |
| CIN hidden by a filter | "This number exists but your filters hide it", with a `Show it` button that clears both filters |
| Long paste with two CINs | "Searched only for CIN X. Other pasted text, including another CIN, was ignored." |
| `zzzzzz` | "No match among the 600 companies in this file. This isn't a register check." |

At 375px there was no sideways scrolling in the cases I ran (mistyped, exact, long paste, `zzzzzz`, hidden by filter), and `Show it` worked. I checked screenshots of the mistyped, hidden and no-match screens, and the spacing looked clean.

These tests still used stand-ins for PapaParse and Fuse. With the real Fuse, check that a CIN with one wrong digit brings up the warning. Which similar numbers appear, and whether any show under an exact match, depends on Fuse.

Items 5–8 from the review are still open. Of those, I'd do the `Search that name` fix next, since your current filters can hide the companies that link promises to show.

📦 **Files delivered** · 2026-12-23 16:46
- 📎 **app.js** · JS · Version 3
- 📎 **styles.css** · CSS · Version 3

---

# you asked

message time: 2026-12-23 16:54:59

Explain how `index.html`, `style.css`, `app.js`, `companies.csv`, PapaParse, and Fuse.js work together in 5 plain-English sentences for a non-technical reviewer, and list the 3 hardest follow-up questions they might ask about this zero-backend build.

---

# claude response

`index.html` lays out the page, with its search box and filters, and `styles.css` (the file you called `style.css`) controls how it looks on phones and computers. `companies.csv` is the list of 600 companies, and PapaParse, a free add-on fetched from the internet, turns that file into records the page can use. `app.js` is the rulebook: it takes what you type, finds and ranks matching companies, applies the filters and draws the result cards and warnings. Fuse.js, a second free add-on, helps `app.js` suggest likely matches for misspelled words or mistyped company numbers. "Zero-backend" means there is no database or application server doing the searching, because after the page and data are downloaded, it all happens inside your own browser.

**The 3 hardest follow-up questions**

1. **"Can we rely on a result, or on finding nothing, for legal or compliance work?"** Not on its own. It searches only this file, which shows no source or as-of date and has patterns suggesting it may be test data, so anything important should be checked against the official register.

2. **"Is our company data private?"** Not from anyone who can open the app, since their browser receives the whole CSV. Searches run locally, but the add-ons and fonts come from outside services, so restricted data would need access control and preferably self-hosted copies of those files.

3. **"How do you know it works, and will it keep working with more data?"** Browser tests here covered selected searches using stand-ins for PapaParse and Fuse.js, so testing with the real ones is still needed. Speed with a much larger list is also untested, and a very large one would probably call for a backend.

---
Powered by [AI Exporter](https://saveai.net)