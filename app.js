
/* =========================================
   1. DOM REFERENCES & GLOBAL VARIABLES
========================================= */

const $ = id => document.getElementById(id);

const PAGE = 25;

let rows = [];
let vocab;
let numberFuse;
let limit = PAGE;

const cache = new Map();


/* =========================================
   2. HELPER FUNCTIONS
========================================= */

// Normalize company names for searching
const canon = s =>
    (s || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .replace(/\bpvt\b/g, 'private')
        .replace(/\bltd\b/g, 'limited');

// Remove common company suffixes
const core = c =>
    c.split(' ')
        .filter(w => w && w !== 'private' && w !== 'limited')
        .join(' ');

// Remove "India" for company family matching
const family = c =>
    core(c)
        .split(' ')
        .filter(w => w !== 'india')
        .join(' ');

// Escape HTML characters
const esc = s =>
    String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Indian currency formatter
const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
});

// Format date
const date = s => {
    const [y, m, d] = s.split('-');
    const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

    return `${+d} ${months[m - 1]} ${y}`;
};

// Company / companies text
const plural = n =>
    `${n} ${n === 1 ? 'company' : 'companies'}`;


/* =========================================
   3. LOAD CSV DATA
========================================= */

function load(source) {
    Papa.parse(source, {
        header: true,
        skipEmptyLines: true,
        download: typeof source === 'string',

        complete: ({ data, meta }) => {
            const need = [
                'company_number',
                'name',
                'old_name',
                'state',
                'incorporated',
                'status',
                'paid_up_capital_inr'
            ];

            if (need.every(f => meta.fields?.includes(f))) {
                init(data);
            } else {
                fail(
                    'This file doesn’t have the expected columns: ' +
                    need.join(', ')
                );
            }
        },

        error: () =>
            fail(
                'companies.csv couldn’t load automatically. Choose the file to continue.'
            )
    });
}


// Display loading error
function fail(message) {
    $('summary').textContent = message;
    $('picker').hidden = false;
}


/* =========================================
   4. INITIALIZE COMPANY DATA
========================================= */

function init(data) {
    rows = data.map(r => {
        const full = canon(r.name);
        const old = canon(r.old_name);

        return {
            ...r,
            full,
            core: core(full),
            old,
            oldCore: core(old)
        };
    });

    // Create vocabulary from current and old company names
    const words = new Set(
        rows
            .flatMap(r => `${r.core} ${r.oldCore}`.split(' '))
            .filter(Boolean)
    );

    vocab = {
        list: [...words],

        fuse: new Fuse([...words], {
            threshold: 0.5,
            ignoreLocation: true,
            includeScore: true
        })
    };

    // Fuzzy search for company numbers
    numberFuse = new Fuse(
        rows.map(r => r.company_number),
        {
            threshold: 0.12,
            includeScore: true
        }
    );

    cache.clear();

    // Populate state and status dropdowns
    for (const key of ['state', 'status']) {
        $(key).length = 1;

        [...new Set(rows.map(r => r[key]))]
            .sort()
            .forEach(v => $(key).add(new Option(v, v)));
    }

    $('picker').hidden = true;

    render();
}


/* =========================================
   5. EDIT DISTANCE ALGORITHM
========================================= */

// A swapped pair of letters counts as one edit
function distance(a, b) {
    const d = Array.from(
        { length: a.length + 1 },
        (_, i) =>
            Array.from(
                { length: b.length + 1 },
                (_, j) => i && j ? 0 : i + j
            )
    );

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            d[i][j] = Math.min(
                d[i - 1][j] + 1,
                d[i][j - 1] + 1,
                d[i - 1][j - 1] +
                (a[i - 1] === b[j - 1] ? 0 : 1)
            );

            if (
                i > 1 &&
                j > 1 &&
                a[i - 1] === b[j - 2] &&
                a[i - 2] === b[j - 1]
            ) {
                d[i][j] = Math.min(
                    d[i][j],
                    d[i - 2][j - 2] + 1
                );
            }
        }
    }

    return d[a.length][b.length];
}


/* =========================================
   6. SIMILAR WORD SEARCH
========================================= */

// Find vocabulary words matching a typed word
function similar(t) {
    if (cache.has(t)) {
        return cache.get(t);
    }

    const out = new Map();

    for (const w of vocab.list) {
        if (w === t) {
            out.set(w, 0);
        } else if (w.startsWith(t)) {
            out.set(w, 0.05);
        } else if (t.length > 2 && w.includes(t)) {
            out.set(w, 0.2);
        }
    }

    if (t.length > 3) {
        for (const { item, score } of vocab.fuse.search(t)) {
            if (
                !out.has(item) &&
                distance(t, item) <= (t.length < 8 ? 1 : 2)
            ) {
                out.set(item, 1 + score);
            }
        }
    }

    cache.set(t, out);

    return out;
}


/* =========================================
   7. COMPANY NAME MATCHING
========================================= */

// Match levels:
// 0 = exact
// 1 = exact apart from suffix
// 2 = prefix
// 3 = partial
// 4 = spelling guess

function matchName(full, short, q) {
    if (!short) return null;

    if (full === q.full) return [0, 0];

    if (short === q.core) return [1, 0];

    if (short.startsWith(q.core)) return [2, 0];

    const words = short.split(' ');

    let total = 0;
    let guess = false;

    for (const options of q.options) {
        const best = Math.min(
            ...words.map(w => options.get(w) ?? 9)
        );

        if (best === 9) return null;

        total += best;

        if (best >= 1) {
            guess = true;
        }
    }

    return [
        guess ? 4 : 3,
        total / q.options.length
    ];
}


/* =========================================
   8. PARSE SEARCH INPUT
========================================= */

function parse(raw) {
    const embedded = raw.match(
        /U\d{5}[A-Z]{2}\d{4}P[TL]C\d{6}/i
    );

    const text = embedded ? embedded[0] : raw;

    let words = canon(text.slice(0, 160))
        .split(' ')
        .filter(Boolean);

    const cut = !embedded &&
        (text.length > 160 || words.length > 12);

    words = words.slice(0, 12);

    // Ignore a half-typed "Private" or "Limited" at the end
    const last = words.at(-1);

    if (
        words.length > 1 &&
        last.length > 2 &&
        ['private', 'limited'].some(s => s.startsWith(last)) &&
        !vocab.list.some(w => w.startsWith(last))
    ) {
        words.pop();
    }

    const full = words.join(' ');
    const short = core(full);

    const number = text
        .slice(0, 40)
        .replace(/[^a-z0-9]/gi, '')
        .toUpperCase();

    const cin = embedded?.[0].toUpperCase();

    const rest = embedded
        ? raw.replace(embedded[0], '')
        : '';

    const ignored = !/[a-z0-9]/i.test(rest)
        ? ''
        : /U\d{5}[A-Z]{2}\d{4}P[TL]C\d{6}/i.test(rest)
            ? 'Other pasted text, including another CIN, was ignored.'
            : 'Other pasted text was ignored.';

    return {
        full,
        core: short,
        cut,
        cin,
        ignored,
        number,
        options: short
            .split(' ')
            .filter(Boolean)
            .map(similar)
    };
}


/* =========================================
   9. SEARCH COMPANIES
========================================= */

function search(q) {
    const isNumber =
        /^U\d/.test(q.number) ||
        /^\d{4,}$/.test(q.number);

    const near = new Map(
        isNumber && q.number.length > 11
            ? numberFuse.search(q.number)
                .map(x => [x.item, x.score])
            : []
    );

    const hits = [];

    for (const r of rows) {
        const n = r.company_number;

        let rank = null;
        let oldHit = false;

        if (isNumber) {
            if (n === q.number) {
                rank = [0, 0];
            } else if (n.startsWith(q.number)) {
                rank = [1, 0];
            } else if (
                q.number.length > 4 &&
                n.includes(q.number)
            ) {
                rank = [3.5, 0];
            } else if (near.has(n)) {
                rank = [3.6, near.get(n)];
            }
        } else if (q.core) {
            const now = matchName(r.full, r.core, q);
            const before = matchName(r.old, r.oldCore, q);

            // Solid matches rank above spelling guesses
            if (now && now[0] < 4) {
                rank = [
                    now[0] < 3 ? 2 + now[0] / 10 : 3,
                    now[1]
                ];
            } else if (before && before[0] < 4) {
                rank = [
                    4 + before[0] / 10,
                    before[1]
                ];
            } else if (now) {
                rank = [5, now[1]];
            } else if (before) {
                rank = [5.5, before[1]];
            }

            oldHit = !!before &&
                (before[0] < 4 || rank[0] >= 5);
        }

        if (rank) {
            hits.push({ r, rank, oldHit });
        }
    }

    return hits.sort(
        (a, b) =>
            a.rank[0] - b.rank[0] ||
            a.rank[1] - b.rank[1] ||
            a.r.name.localeCompare(b.r.name)
    );
}


/* =========================================
   10. FILTER COMPANIES
========================================= */

const filtered = (hits, state, status) =>
    hits.filter(({ r }) =>
        (!state || r.state === state) &&
        (!status || r.status === status)
    );


/* =========================================
   11. RENDER COMPANY CARD
========================================= */

function card({ r, oldHit }) {
    const twins = rows.filter(
        x => x !== r && family(x.full) === family(r.full)
    ).length;

    let old = '';

    if (r.old_name) {
        const current = rows.filter(
            x => x !== r && x.full === r.old
        ).length;

        const former = rows.filter(
            x => x !== r && x.old === r.old
        ).length;

        const notes = [
            current && `current name of ${plural(current)}`,
            former && `former name of ${plural(former)}`
        ].filter(Boolean);

        old = `
            <p class="old">
                ${oldHit
                ? `<span class="prev">Previously: ${esc(r.old_name)}</span>`
                : `Old name: ${esc(r.old_name)}`
            }
            </p>
        `;

        if (notes.length) {
            old += `
                <p class="note">
                    That name is also the ${notes.join(' and the ')}.
                    <button class="link" data-q="${esc(r.old_name)}">
                        Search that name
                    </button>
                </p>
            `;
        }
    }

    const n = esc(r.company_number).replace(
        /^(.{6})(.{2})(.{4})/,
        '$1<b>$2</b><b>$3</b>'
    );

    return `
        <li>
            <div class="top">
                <h2>${esc(r.name)}</h2>

                <span class="status ${esc(r.status.split(' ')[0])}">
                    ${esc(r.status)}
                </span>
            </div>

            <div class="cin">${n}</div>

            <dl>
                <div>
                    <dt>State</dt>
                    <dd>${esc(r.state)}</dd>
                </div>

                <div>
                    <dt>Incorporated</dt>
                    <dd>${date(r.incorporated)}</dd>
                </div>

                <div>
                    <dt>Paid-up capital</dt>
                    <dd>${inr.format(r.paid_up_capital_inr)}</dd>
                </div>
            </dl>

            ${old}

            ${twins
            ? `<p class="note">
                        ${twins} other ${twins === 1 ? 'company has' : 'companies have'
            } a near-identical name. Check the company number.
                    </p>`
            : ''
        }
        </li>
    `;
}


// Render section heading
const heading = (title, text, button = '') => `
    <li class="divider">
        <h2>${title}</h2>
        <p class="note">${text}</p>
        ${button}
    </li>
`;


/* =========================================
   12. MAIN RENDER FUNCTION
========================================= */

function render() {
    if (!rows.length) return;

    const raw = $('q').value.trim();
    const state = $('state').value;
    const status = $('status').value;

    const q = raw ? parse(raw) : null;

    const all = q
        ? search(q)
        : rows
            .map(r => ({ r }))
            .sort((a, b) => a.r.name.localeCompare(b.r.name));

    const hits = filtered(all, state, status);

    // Labels only: ranks come from search() unchanged
    const exact = all.find(h => h.rank?.[0] === 0);
    const hidden = exact && !hits.includes(exact);

    const onlySimilar =
        all.length > 0 &&
        all[0].rank?.[0] === 3.6;

    const asked = q ? esc(q.number) : '';

    const extra =
        (q?.ignored
            ? ` Searched only for CIN ${q.cin}. ${q.ignored}`
            : '') +
        (q?.cut
            ? ' Long search: only the first part was used.'
            : '');

    $('summary').textContent =
        (
            hidden
                ? 'The number you searched is hidden by your filters.'
                : onlySimilar
                    ? `No company has this number. ${hits.length} similar shown.`
                    : q
                        ? `${plural(hits.length)} found.`
                        : `${plural(hits.length)}, listed A to Z.`
        ) + extra;

    $('more').hidden = hits.length <= limit;

    const notice = hidden
        ? heading(
            'This number exists but your filters hide it',
            `${asked} is in this file.`,
            '<button data-clear="state status">Show it</button>'
        )
        : '';

    if (hits.length) {
        $('results').innerHTML =
            notice +
            hits.slice(0, limit)
                .map((h, i) => {
                    const rank = h.rank?.[0];
                    const before = hits[i - 1]?.rank?.[0];

                    let label = '';

                    if (rank === 3.6 && before !== 3.6) {
                        label = onlySimilar
                            ? heading(
                                `No company has number ${asked}`,
                                'These numbers are similar. Check each one.'
                            )
                            : heading(
                                'Similar numbers',
                                'These are not the number you searched.'
                            );
                    } else if (
                        rank >= 5 &&
                        !(before >= 5)
                    ) {
                        label = heading(
                            'Possible spelling matches',
                            'These don’t match exactly. Check the name and company number.'
                        );
                    }

                    return label + card(h);
                })
                .join('');

        return;
    }

    if (hidden) {
        $('results').innerHTML = notice;
        return;
    }


    /* =====================================
       13. NO RESULTS & FILTER SUGGESTIONS
    ===================================== */

    const relax = [];

    const add = (label, attrs, s, t) => {
        const n = filtered(all, s, t).length;

        if (n) {
            relax.push(
                `<button ${attrs}>${label} (${n})</button>`
            );
        }
    };

    if (state) {
        add(
            'Search all states',
            'data-clear="state"',
            '',
            status
        );
    }

    if (status) {
        add(
            'Search all statuses',
            'data-clear="status"',
            state,
            ''
        );
    }

    if (state && status && !relax.length) {
        add(
            'Remove both filters',
            'data-clear="state status"',
            '',
            ''
        );
    }

    const word = q?.core
        .split(' ')
        .sort((a, b) => b.length - a.length)[0];

    const tip =
        q && !q.core && !/^U?\d/.test(q.number)
            ? 'Add a distinctive word from the name. “Private” and “Limited” alone match too much.'
            : 'Try one distinctive word, check the spelling, or enter the first characters of the company number.';

    const title = onlySimilar
        ? `No company has number ${asked}`
        : all.length
            ? 'Your filters hide the matches'
            : 'No matching companies';

    const scope =
        !q
            ? 'No company in this file has that combination of filters.'
            : onlySimilar
                ? 'Similar numbers are hidden by your filters.'
                : all.length
                    ? `${plural(all.length)} matched before filtering.`
                    : `No match among the ${rows.length} companies in this file. This isn’t a register check.`;

    $('results').innerHTML = `
        <li class="empty">
            <h2>${title}</h2>

            <p>${scope}</p>

            ${all.length ? '' : `<p>${tip}</p>`}

            ${relax.join('')}

            ${word && word !== q.full
            ? `<button data-q="${esc(word)}">
                        Search “${esc(word.slice(0, 30))}”
                    </button>`
            : ''
        }

            ${state || status || raw
            ? '<button data-reset>Reset everything</button>'
            : ''
        }
        </li>
    `;
}


/* =========================================
   14. EVENT HANDLERS
========================================= */

// Update results
const update = () => {
    limit = PAGE;
    render();
};


// Reset all filters and search input
const reset = () => {
    $('q').value = '';
    $('state').value = '';
    $('status').value = '';

    update();

    $('q').focus();
};


// Search input with debounce
let timer;

$('q').addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 120);
});


// State filter
$('state').addEventListener('change', update);


// Status filter
$('status').addEventListener('change', update);


// Reset button
$('reset').addEventListener('click', reset);


// Load more results
$('more').addEventListener('click', () => {
    limit += PAGE;
    render();
});


// Upload CSV file
$('file').addEventListener('change', e => {
    if (e.target.files[0]) {
        load(e.target.files[0]);
    }
});


// Handle dynamic result buttons
$('results').addEventListener('click', e => {
    const b = e.target.closest('button');

    if (!b) return;

    if ('reset' in b.dataset) {
        return reset();
    }

    if (b.dataset.q) {
        $('q').value = b.dataset.q;
    }

    b.dataset.clear
        ?.split(' ')
        .forEach(id => {
            $(id).value = '';
        });

    update();

    scrollTo(0, 0);
});


/* =========================================
   15. INITIAL LOAD
========================================= */

load('companies.csv');
