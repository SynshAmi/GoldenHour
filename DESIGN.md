---
version: 1
name: GoldenHour
description: >
  Design system for GoldenHour, an agentic cashless pre-authorization desk. Quiet neutral chrome,
  Geist type, independent dark and light themes, and one rule that makes it recognisable:
  gold is the clock.
status: implemented             # approved by the owner; implemented on refine_ui (see §19 for amendments)
themes: [dark, light]            # html[data-theme]; presentation mode is separate (html.presentation)
colors:
  dark:
    bg: "#121211"
    surface: "#181817"
    surface-raised: "#202020"
    surface-sunken: "#0E0E0D"
    border: "rgb(237 234 227 / 0.08)"
    border-strong: "rgb(237 234 227 / 0.14)"
    text-primary: "#EDEAE3"
    text-secondary: "#ABA69D"
    text-muted: "#8C877E"
    action: "#EDEAE3"           # primary button fill
    on-action: "#121211"
    clock: "#E2B252"            # gold: time only
    clock-start: "#F2CF86"
    clock-end: "#D98A1C"
    positive: "#4CC3B0"
    critical: "#EC6A7E"
    waiting: "#8FA6D8"
    focus: "#EDEAE3"
  light:
    bg: "#F7F7F5"
    surface: "#FFFFFF"
    surface-raised: "#F0EFEC"
    surface-sunken: "#F3F3F1"
    border: "rgb(26 25 23 / 0.09)"
    border-strong: "rgb(26 25 23 / 0.16)"
    text-primary: "#1A1917"
    text-secondary: "#55524C"
    text-muted: "#6B675F"
    action: "#1A1917"
    on-action: "#FFFFFF"
    clock: "#8A5A12"
    clock-start: "#A9791F"
    clock-end: "#8A4B06"
    positive: "#0B6E5A"
    critical: "#B4234F"
    waiting: "#3F5BA9"
    focus: "#1A1917"
  paper:                        # documents only, identical in both themes
    paper: "#F5EFE6"
    paper-ink: "#1B1A17"
    paper-line: "#E2D6C8"
    paper-muted: "#645E55"
typography:
  sans: "Geist"                 # variable 100-900; used at 400, 500, 600
  mono: "Geist Mono"            # variable 100-900; used at 400, 500
  families: 2                   # Geist Sans + Geist Mono only; no third family (see §20 for the evaluation)
  scale-rem: { xs: 0.75, sm: 0.8125, md: 0.875, body: 0.9375, lg: 1.125, xl: 1.5, 2xl: 2, 3xl: 2.75 }
  display-size: "clamp(2.75rem, 6vw, 4.5rem)"
spacing: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96]
rounded: { xs: 4, sm: 6, md: 8, lg: 12, round: "50%" }
motion:
  ease: "cubic-bezier(0.2, 0, 0, 1)"
  fast: 120ms
  base: 200ms
  slow: 320ms
---

# GoldenHour design system

This file is the authoritative design reference for GoldenHour. `CLAUDE.md` points here. Where this file and older text
in `CLAUDE.md`, `README.md` or `DEMO_SCRIPT.md` disagree about visual design, this file wins (see §17 for the known
conflicts). Implementation happens on branch `refine_ui`, only after owner approval.

**How to use it:** before touching `app/static/`, read §1–§5 (the system), the component rules in §6, and the page section
you are working on in §12. Before handing work back, run the checklist in §14.

**Constraints, not a template.** This file fixes the tokens, the scales and the hard constraints (§14.1), and says what
each page must communicate. It does not dictate every pixel. Within those limits, implementers are expected to use
design judgement on composition, proportion, rhythm, microcopy and the small details that make a screen feel considered.
When a constraint gets in the way of a clearly better solution, propose an amendment to this file instead of quietly
deviating from it.

**Preserve the product.** Agent behaviour, data, workflows, interaction behaviour and every piece of decision,
governance, traceability and accountability information stay exactly as they are. This is a visual refinement.

Sources this spec consolidates: the owner's ten-point critique; the technical UI audit (C1–C3, H1–H6, minor items); the
anti-slop references (SlopFix, illos.dev, design.yaps.ai, the borghei `ai_slop_patterns.md`, O'Reilly on design systems as
control planes); read-only reviews by the installed `unslop:unslop` and `interfaces:*` skills; four getdesign.md reference
files (IBM, Linear, Oracle, Palantir: used for vocabulary and discipline, not copied); the existing code and baseline
screenshots at commit `7682e62`.

---

## 1. Vision and personality

GoldenHour is a **smart, calm, modern agentic operations tool**. A claims desk races a 60-minute regulatory clock while
six agents read, check and draft, and a person signs every consequential decision.

- **Character:** exact, unhurried, accountable. It should not feel playful, cute, "AI magic" or "cyber".
- **World:** a night-shift claims desk: a dark room, a wall clock, signed paper case files, rubber stamps.
- **The feel we want:** contemporary product design (calm surfaces, generous but efficient space), refined enterprise
  discipline (sentence case, hairlines, consistent scales), and modern minimalism. The minimalism is functional: things
  are removed because they add no meaning, never just to look clean.
- **Not this:** a generic SaaS dashboard, a dense terminal/hacker aesthetic, or a stack of glowing cards.

### The signature: gold is the clock

Gold appears **only** where time is meant:
- the SLA sun-dial arc and its minutes
- the 60-minute line in charts
- "minutes" in the landing headline
- the landing problem figures that are durations (1 hour, 3 hours)
- the brand mark (a clock)

Gold is not used for buttons, tabs, filters, tool names, tags, eyebrows or emphasis. Because gold always means "time",
the clock becomes the memorable thing about the product.

### Moments

Three places may be rich and detailed: the **SLA sun-dial**, the **decision card** (waterfall + rule ledger), and the
**paper documents** (admission note, authorization letter). Everything around them stays quiet.

## 2. Core principles

1. **Hierarchy through type and space, not boxes.** One surface per page region. Separate sub-sections with space,
   a heading and at most one hairline. Never put a card inside a card.
2. **Keep the evidence visible; order it by importance.** Decisions, governance, traceability and accountability stay
   on screen. The agent trace shows every step, and the audit shows every event, by default. Hierarchy comes from
   typography, weight and position, not from hiding things. Progressive disclosure is limited to controls that already
   exist (the "Document / What the model saw" toggle, the inbox "show more"). No new collapsing of existing content.
3. **Colour carries meaning, never decoration.** Gold is time; three semantic hues mark state; everything else is neutral.
   Colour is never the only signal: every state also has a word or icon.
4. **One system, two themes.** Components reference semantic tokens only. Dark and light are two expressions of the same
   tokens, not two designs.
5. **Calm motion.** Animate only to show that something changed, arrived or finished. Nothing loops except loading.
6. **Respect what already works.** The live-update model (keyed rows, appended trace lines, in-place chart updates,
   View Transitions, reduced-motion handling) and every agentic behaviour stay as they are. This is a presentation change.
7. **No overlap.** Elements never sit on top of each other (except toasts, the demo caption and menus, which float on purpose).

## 3. Colour system and theme tokens

### 3.1 Token architecture

Two tiers, following `interfaces:better-colors`. Primitives (`--graphite-*`, `--gold-*`) may be defined, but
**components use semantic tokens only**. Names describe a role, never a colour.

| Semantic token | Role |
|---|---|
| `--color-bg` | page background |
| `--color-surface` | panels (the one surface per region) |
| `--color-surface-raised` | inputs, hover, selected row, segmented selection |
| `--color-surface-sunken` | top navigation, the trace rail |
| `--color-border` / `--color-border-strong` | hairlines / table headers, emphasised dividers |
| `--color-text-primary` / `--color-text-secondary` / `--color-text-muted` | the only three text roles |
| `--color-action` / `--color-on-action` | primary button fill / its label |
| `--color-clock`, `--color-clock-start`, `--color-clock-end`, `--color-clock-track` | gold: time only |
| `--color-positive`, `--color-critical`, `--color-waiting` (+ `-subtle` 10–12% alpha) | state |
| `--color-focus` | focus ring |
| `--chart-neutral`, `--chart-positive-soft`, `--chart-critical-soft` | data ink (see §8) |
| `--paper`, `--paper-ink`, `--paper-line`, `--paper-muted` | documents (same in both themes) |
| `--overlay-shadow` | toasts, demo caption, menus only |

### 3.2 Dark theme: warm graphite

Neutral charcoal with a faint warm tint. No blue cast, no pure black.

| Token | Value | Contrast (measured) |
|---|---|---|
| bg | `#121211` | |
| surface | `#181817` | |
| surface-raised | `#202020` | |
| surface-sunken | `#0E0E0D` | |
| border / border-strong | `rgb(237 234 227 / .08)` / `/ .14` | |
| text-primary | `#EDEAE3` | 14.8 on surface |
| text-secondary | `#ABA69D` | 7.3 on surface |
| text-muted | `#8C877E` | 5.0 on surface, 4.56 on raised |
| action / on-action | `#EDEAE3` / `#121211` | 15.6 |
| clock | `#E2B252` | 9.1 on surface |
| clock-start → clock-end | `#F2CF86` → `#D98A1C` | ≥ 6.4 on surface |
| clock-track | `#3A3936` | decorative track, 1.5 |
| positive | `#4CC3B0` | 8.2 |
| critical | `#EC6A7E` | 5.9 |
| waiting | `#8FA6D8` | 7.3 |
| focus | `#EDEAE3` | |
| chart-neutral | `#6B6760` | 3.2 (graphics ≥ 3:1) |
| chart-positive-soft / chart-critical-soft | `#2F8A7C` / `#A84E5E` | 4.3 / 3.3 |
| overlay-shadow | `0 0 0 1px var(--color-border-strong), 0 12px 32px rgb(0 0 0 / .45)` | |

### 3.3 Light theme: enterprise white

Off-white page, white panels, charcoal text. This is **not** the paper look.

| Token | Value | Contrast (measured) |
|---|---|---|
| bg | `#F7F7F5` | |
| surface | `#FFFFFF` | |
| surface-raised | `#F0EFEC` | |
| surface-sunken | `#F3F3F1` | |
| border / border-strong | `rgb(26 25 23 / .09)` / `/ .16` | |
| text-primary | `#1A1917` | 17.6 on white |
| text-secondary | `#55524C` | 7.8 |
| text-muted | `#6B675F` | 5.6 on white, 4.9 on raised |
| action / on-action | `#1A1917` / `#FFFFFF` | 17.6 |
| clock | `#8A5A12` | 5.9 |
| clock-start → clock-end | `#A9791F` → `#8A4B06` | 3.9 → 6.8 |
| clock-track | `#D6D3CC` | |
| positive | `#0B6E5A` | 6.2 (5.4 on raised) |
| critical | `#B4234F` | 6.4 (5.5 on raised) |
| waiting | `#3F5BA9` | 6.4 |
| focus | `#1A1917` | |
| chart-neutral | `#8E8A82` | 3.4 |
| chart-positive-soft / chart-critical-soft | `#3F8F7E` / `#C25A77` | 3.9 / 4.2 |
| overlay-shadow | `0 0 0 1px rgb(0 0 0 / .06), 0 1px 2px -1px rgb(0 0 0 / .06), 0 12px 32px rgb(0 0 0 / .08)` | interfaces.dev `--shadow-border` recipe |

### 3.4 Paper (documents only)

`--paper #F5EFE6`, `--paper-ink #1B1A17` (15.2:1), `--paper-line #E2D6C8`, `--paper-muted #645E55`. The paper colours are the
same in both themes. They are used for the admission note, the authorization or denial letter, and nothing else. In
dark mode, the paper is intentionally the brightest object on screen.

### 3.5 Theme mechanics

- `html[data-theme="dark" | "light"]`, set before first paint by an inline script (the same pattern as today's
  `gh.present`), persisted in `localStorage` key **`gh.theme`**. Default **`dark`** (the brand's home). The OS
  preference is not followed automatically, so demos and screenshots stay deterministic.
- A theme toggle (icon button, sun/moon, `aria-pressed`, label "Light theme" / "Dark theme") sits in the console header
  next to the presentation button, and in the landing nav. Both pages read the same key.
- **Presentation mode stays separate:** `html.presentation` (key `gh.present`, existing button) only changes scale and
  projector legibility (§12.6). It works in either theme.
- Chart.js colours are read from CSS variables at draw time (as `drawCharts()` does today), so a theme switch only needs a
  chart redraw. It must not rebuild the view.

### 3.6 State colours: distinct from each other and from the clock

Gold is the clock, so the three state colours must never be mistaken for it, or for each other, by anyone. The values
in §3.2 and §3.3 were chosen by simulating protanopia, deuteranopia and tritanopia (Machado matrices, CIE Lab distance).
The worst-case pair distance rose from ΔE 8.3 (light: gold vs red for deuteranopes) to ΔE 14.7 in light and 19.2 in dark.
Critical leans crimson and positive leans teal, so neither sits near gold or the other.

Red and green can never be fully separated by hue alone, so **every state also carries a non-colour cue**:

| State | Colour | Icon (16px, `currentColor`) | Word |
|---|---|---|---|
| Approved, Pass, decided | positive | check | "Approved", "Pass" |
| Partially approved | positive (outlined dot) | check | "Partially approved" |
| Escalated, Not approved, Fail, Breached, Injection, Blocked | critical | alert triangle or cross | the state word |
| Query to hospital, SLA paused | waiting | pause | "Query to hospital", "Paused" |
| Awaiting sign-off, New, Processing | neutral | none / half-filled dot | the state word |
| Time remaining | clock (gold) | the dial itself | "min left", "min taken" |

The breached dial also changes its unit word to "min over" and fills the whole ring, so a breach never relies on red
against gold. In charts, critical series are solid, pending series are hatched, and every series is labelled in the legend.

### 3.7 Retired tokens (migration map)

| Old | New |
|---|---|
| `--ink-950`, `--bg` | `--color-bg` |
| `--ink-900`, `--surface` | `--color-surface` |
| `--ink-850`/`--surface-2`, `--ink-800`/`--surface-3` | `--color-surface-raised` |
| `--ink-700`/`--line` | `--color-border` |
| `--ink-600` | `--color-border-strong` |
| `--text`, `--muted`, `--faint` | `--color-text-primary`, `--color-text-secondary`, `--color-text-muted` |
| `--gold-*`, `--accent`, `--accent-text`, `--amber-600` | `--color-clock*` (time) or `--color-action` (buttons): decide per use |
| `--gold-glow`, `--gold-bg`, `--nav-bg` | removed |
| `--teal`, `--coral`, `--violet` (+`-bg`) | `--color-positive`, `--color-critical`, `--color-waiting` (+`-subtle`) |
| `--sky`, `--sky-bg` | removed: info becomes neutral; "Partially approved" uses `--chart-positive-soft` |
| `html.presentation` palette block (`app.css:37-47`) | removed (presentation no longer changes colours) |

## 4. Typography

### 4.1 Families

| Family | Weights | Use |
|---|---|---|
| **Geist** (Sans) | 400, 500, 600 | All interface text, including every number: money, KPIs, dial numerals, counts |
| **Geist Mono** | 400, 500 | Case IDs, policy tokens, hashes, timestamps, trace tool lines, clause refs, ICD-10 codes, the LLM mode label, eyebrows, feed event kinds |

- **Two families only.** There is no display or serif face: the wordmark, landing headlines, KPIs and the letterhead all
  use Geist, and hierarchy comes from size, weight and spacing.
- Vendored as the two official variable `woff2` files from Vercel's `geist-font` repository (SIL OFL, `fonts/Geist-OFL.txt`):
  `Geist-Variable.woff2` and `GeistMono-Variable.woff2`, about 70 KB each, covering Latin, ₹ and arrows. No npm dependency.
- Geist figures are proportional by default, so `body` sets `font-variant-numeric: tabular-nums`: amounts, IDs and times
  align in every column.
- `font-display: swap`. Fallback stacks: Geist → `system-ui, "Segoe UI", sans-serif`; Geist Mono → `ui-monospace, "Cascadia Mono", Menlo, monospace`.
- Geist needs firmer tracking at display sizes: -0.03em for page and decision titles (26–28px), -0.035em for landing
  section titles, -0.045em for the hero; 600 weight for titles and panel headings.
- Global: `font-feature-settings: "tnum"` on numeric cells; `font-variant-numeric: tabular-nums` on money, counts, times.

### 4.2 Scale (8 steps + display)

The root stays at the browser default (16px). Presentation mode scales the root (§12.6).

| Token | rem / px | Line height | Weight | Use |
|---|---|---|---|---|
| `--text-xs` | .75 / 12 | 16 | 400–500 | table headers, meta, mono IDs and hashes, chart ticks, dial unit |
| `--text-sm` | .8125 / 13 | 18 | 400 | secondary lines, captions, trace step lines |
| `--text-md` | .875 / 14 | 20 | 400–500 | default UI: rows, buttons, labels, ledger |
| `--text-body` | .9375 / 15 | 24 | 400 | reading prose: decision summary, rationale, email body |
| `--text-lg` | 1.125 / 18 | 26 | 500 | panel titles, section headings |
| `--text-xl` | 1.5 / 24 | 30 | 600 | page titles, case title, decision outcome |
| `--text-2xl` | 2 / 32 | 36 | 500 | primary amount, lead KPI, case-header dial numeral |
| `--text-3xl` | 2.75 / 44 | 48 | 500 | landing section titles |
| `--text-display` | `clamp(2.75rem, 6vw, 4.5rem)` | 1.02 | 600 | landing hero only (Geist) |

Rules:
- **Sentence case everywhere.** No `text-transform: uppercase` in the console or landing. The only capitals are real
  acronyms (IRDAI, PHI, ICD-10, SLA) and mono codes as stored.
- **Letter-spacing 0** below 24px. `-0.01em` for 24–32px. `-0.02em` for 44px and up (landing titles and hero). Never negative on mono or small text.
- **Weights:** 400 body, 500 emphasis and headings, 600 only for the page or case title and the decision outcome. No 700.
- **No italics for emphasis** (the hero "minutes" becomes roman in `--color-clock`). No bold phrases inside running copy.
- Measure: prose ≤ 72ch; landing lede ≤ 60ch.
- Headlines, labels and buttons have no trailing full stop. Multi-sentence paragraphs keep theirs.

## 5. Spacing, sizing, borders, radii, elevation

**Spacing** (4px grid): `--space-1 4` · `-2 8` · `-3 12` · `-4 16` · `-5 20` · `-6 24` · `-8 32` · `-10 40` · `-12 48` · `-16 64` · `-24 96`.
- Inside a control 4–12; between related rows 0–8 (rows are separated by hairlines, not gaps); between groups 16–24;
  between page sections 32–48; landing sections 96.
- Panel padding 20 (16 at ≤ 760). Page padding 24 (16 at ≤ 760). Page max-width 1600, centred.
- Spacing inside a group is always smaller than spacing between groups.

**Sizing:** top nav 56px. Buttons 32 (sm) / 36 (default) / 44 (lg, landing). Table rows: 44 (ledger, audit), 56 (inbox:
holds a 40px dial). Touch targets ≥ 24px everywhere (WCAG 2.5.8), ≥ 40px at ≤ 760.

**Borders:** 1px `--color-border`. `--color-border-strong` for table header rules and the selected filter. Coloured
borders only for state: focus, the quarantine banner, the verify-failure row.

**Radii:**

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 4px | tags, keycaps, chart bars, waterfall bars, segmented inner items |
| `--radius-sm` | 6px | buttons, inputs, selects, segmented control, toasts, filter tabs |
| `--radius-md` | 8px | panels, banners, paper documents, email block |
| `--radius-lg` | 12px | the phone frame (outer), the landing pipeline frame |
| `50%` | | status dots, the sun-dial, avatars only |

No `999px` pills anywhere. Nested radius: inner = outer − padding, minimum 4px.

**Elevation:** three levels only.
1. **Flat** (default): surface steps + hairlines. Dark mode has no drop shadows.
2. **Sticky** (nav): `--color-surface-sunken` + bottom hairline, solid. No `backdrop-filter`.
3. **Overlay** (toasts, demo caption, menus): `--overlay-shadow`.
No glows, `text-shadow`, coloured shadows or `drop-shadow` filters anywhere.

**Gradients:** never on surfaces, text or buttons. Allowed only as **data encoding**: the diagonal hatch on
waterfall "blocked" and "deduction" bars and on pending chart segments, built from one hue.

## 6. Component rules

### 6.1 When is X justified?

| Element | Use it when | Never |
|---|---|---|
| **Panel** (`.panel`) | It bounds one region of the page (a decision, the evidence, a table) | Inside another panel; around a single number; per list row |
| **Status marker** (state icon or dot + word) | It shows a case or rule state | As decoration; without its word |
| **Tag** (mono, 1px outline, `--radius-xs`) | It marks a real classification: hero case A/B/C, Feed, Live model, Override | For counts or metadata (use plain muted text); with a fill colour |
| **Icon** (one sprite, 16px, 1.5 stroke, `currentColor`) | It identifies an action (buttons), an object type (document, letter, SMS) or an alert | In panel titles, KPI labels or list bullets; in tinted tiles; in its own colour (except alert icons in critical) |
| **Chip with fill** | Never in the console | |
| **Uppercase label** | Never | |
| **Animation** | It signals change, arrival, completion or loading (§9) | Looping, decorative, on load for every element |
| **Explanatory copy** | It answers "why" or "what happens next" in one line | Repeating what a heading or a value already says |

### 6.2 Catalogue

| Component | Specification |
|---|---|
| **Top nav** `.topnav` | 56px, `--color-surface-sunken`, bottom hairline. Left: clock mark + "GoldenHour" wordmark (Geist 600, 17px, letter-spacing -0.02em); "Cashless desk" subline only > 1440px. Centre-left: text tabs (Inbox · Case · Dashboard · Audit) at `--text-md`/500, `--color-text-secondary`; active = `--color-text-primary` + 2px `--color-text-primary` underline. The inbox count is plain text after the label ("Inbox 3"), no pill. Right, in groups separated by 16px space and a 1px divider: the LLM mode as mono `--text-xs` with a 6px dot (dimmed while reconnecting, existing behaviour); "Autonomy" label + L1/L2/L3 segmented; kill switch; "Role" label + select; theme toggle; presentation toggle; demo ▶ (24px target, quiet). Labels sentence case `--text-xs` `--color-text-muted`. |
| **Buttons** `.btn` | `--radius-sm`. **Primary**: `--color-action` fill, `--color-on-action` text, no gradient, no glow; hover: mix 8% toward bg; press `scale(.97)` 120ms. **Secondary**: `--color-surface-raised` + border. **Ghost**: text only, hover raised. **Danger**: `--color-critical` text + critical 40% border; hover `--color-critical-subtle`. At most one primary per view region. Icon + label gap 8; icon side padding 2px less than text side (better-ui optical alignment). |
| **Segmented** `.segmented`, `.doc-toggle` | `--radius-sm` outer, 2px padding, `--radius-xs` items; selected = `--color-surface-raised` + `--color-text-primary`. No gold. |
| **Select, input, textarea** | `--radius-sm`, raised fill, border; focus = 2px `--color-focus` outline, offset 2px. Labels above, sentence case `--text-xs` secondary. |
| **Status marker** (replaces `chip(status)`) | The state icon from §3.6 (16px, state colour) for positive, critical and waiting states, or an 8px dot for neutral states, + the `--text-md` word in `--color-text-primary`. The colour assignments below apply to the icon or dot. Dot colours: positive (Approved, Partially approved uses an outlined positive dot), critical (With Medical Officer, Not approved, Breached), waiting (Query to hospital, Paused), `--color-text-muted` (New, Processing; Processing adds a static half-filled dot). "Awaiting sign-off" = `--color-text-primary` dot (needs a human, not time). |
| **Injection flag** | Alert icon + "Injection" in `--color-critical`, no box. |
| **Tag** | Mono `--text-xs`, `--color-text-secondary`, 1px `--color-border-strong`, `--radius-xs`, padding 0 4px. Used for: hero A/B/C, Feed, Live model, Override, "cited". |
| **Meta and counts** | Plain mono `--text-xs` `--color-text-muted` ("19 events · 6,856 tokens"). Never pills. |
| **Risk score** | Tabular number, right-aligned, no box. 0–29 `--color-text-secondary`; 30–59 `--color-text-primary`; ≥ 60 `--color-critical` weight 600 + sr-only "high risk". |
| **Panel** `.panel` (replaces `.card`) | `--color-surface`, 1px border, `--radius-md`, padding 20. Panel title `--text-lg`/500 sentence case, optional right-aligned meta. Sub-sections: 24px space + `--text-md`/500 heading + optional top hairline. |
| **Table** (inbox list, ledger, governance, audit entries) | Header row `--text-xs`/500 `--color-text-muted`, bottom `--color-border-strong`. Rows separated by `--color-border`; hover `--color-surface-raised`; keyboard focus 2px inset `--color-focus`; selected (if any) raised + 2px left inset `--color-text-primary`. Numbers right-aligned, tabular. |
| **Banners** (quarantine, verify, kill switch) | `--radius-md`, flat `--color-*-subtle` fill, 1px state colour at 40%, icon in state colour, text primary. Kill-switch banner spans the page under the nav, no radius. |
| **Toasts, demo caption** | `--radius-sm`, `--color-surface-raised`, `--overlay-shadow`. Caption: `--text-body`, a mono step label in `--color-text-muted`, centred bottom, max 820px. No gold ring. |
| **Empty, loading, error** | Empty: `--text-lg` title + one line + one action, no dashed ring. Loading: skeleton rows at the real row height, shimmer 1.6s (the only loop allowed). Error: critical banner with Retry. |
| **Disclosure** | Only for controls that already exist (document view toggle, inbox "show more"). Do not add new collapsing of existing content. |

## 7. Layout and navigation

- **App shell:** sticky top nav + one scrolling page. No sidebar (none today; not adding one). Content max 1600px.
- **Page header pattern** (Inbox, Dashboard, Audit): title `--text-xl`/600, one-line lede `--text-md` secondary,
  actions right-aligned on the same baseline. 32px below the header.
- **Navigation model is unchanged:** hash routes `#/inbox`, `#/case/<id>`, `#/dashboard`, `#/audit`; the Case tab shows the last
  opened case; the breadcrumb "Inbox / PA-1001" returns to the inbox.
- **Reading order** matches visual order at every width (DOM order = layout order; no CSS `order` that breaks it,
  except the documented case-view reflow in §10).
- **No overlap:** every floating decoration that overlaps content (the landing float cards) is replaced with in-flow layout.

## 8. Data visualisation

- **One accent per chart.** The thing the chart is about leads; everything else is `--chart-neutral` or the text ramp.
  Gold is used **only** for the 60-minute line.
- **Series encoding:** solved within SLA = `--chart-neutral`; breached = `--color-critical`; still open = hatched
  `--chart-neutral` (pending); median turnaround = 1.5px `--color-text-primary` line. Feed/replay versus seeded cases:
  same hue, hatched versus solid (not blue).
- Every series is ≥ 3:1 against the surface (tokens in §3). Adjacent stacked segments are separated by a 2px surface gap.
- **Axes:** grid `--color-border`; ticks mono `--text-xs` `--color-text-muted`; axis titles sentence case; no second y-axis
  unless two units truly share the chart (the hourly chart keeps its median-minutes axis on the right, labelled).
- **Legends** sit above the chart, left-aligned, inline, using the same marks as the chart.
- **Shares:** one 100% stacked bar + a ranked list (label · count · %), never a donut.
- **Chart types:** trend = line; comparison = bars; share = stacked bar; goal = progress bar. One main chart per page
  is clearly the largest (dashboard: the hourly chart, full width, 320px).
- **Numbers** next to charts state their comparison ("98% within the 60-minute SLA (240 of 244)").
- **Updates** patch in place (`upsertChart`), animating ≤ 300ms only when values change. No load-in animation on every repaint.

## 9. Interaction and motion

Tokens: `--ease: cubic-bezier(.2, 0, 0, 1)`; `--t-fast 120ms` (hover, press, toggles, disclosure chevron); `--t-base 200ms`
(view cross-fade, row insert, menus); `--t-slow 320ms` (one-off entrances: waterfall bars, banner entry). Animate only
`opacity`, `transform`, `color`, `background-color`, `border-color`.

| Keep (purpose) | Change | Remove |
|---|---|---|
| View Transitions cross-fade on user navigation (200ms) | Row `fresh`: fade + 6px rise 200ms, then a raised-background flash fading over 1.2s (no gold border, no glow) | `.agent.active` infinite `pulse` → static active marker |
| Keyed row patching, appended trace lines, in-place chart updates, `.no-enter` | Row `changed`: background flash only (1.2s) | Landing `.pipeline .flow` infinite dots → static arrows |
| Trace line append: 120ms fade | Waterfall `grow`: 320ms once, `transform: scaleX` | Landing float-card staggered `rise` |
| Verify chain: nodes tick in sequence, total ≤ 1.2s (cap `paintVerify` step so `steps × delay ≤ 1200ms`) | Dial arc: `stroke-dashoffset` 600ms → 320ms; drop the `drop-shadow` | Landing dial 6s sweep → 1.2s once |
| **Tamper failure shake** on the broken entry, once, 320ms (it marks a real event; kept on unslop's advice) | `.day-progress` animates `transform: scaleX` instead of `width`; the risk marker animates `transform` instead of `left` | Hover `transform` on `.case-row` and `.guard`; glow growth on `.btn.primary:hover` |
| Count-up on dashboard numbers only when the value changes (≤ 400ms) | Skeleton shimmer 1.6s, lower contrast | Count-up on every first paint |
| Toast/caption rise 200ms | | Slide-in from the side for agent cards |

- `prefers-reduced-motion: reduce` keeps the existing global override (`app.css:464-466`) and the View Transitions guard.
- Interaction model is unchanged: same buttons, same flows, same role switching, same guided demo.

## 10. Responsive rules

Breakpoints (max-width): **1440 · 1280 · 1100 · 760 · 480**, plus two navigation-only steps: the console nav wraps to two rows at ≤ 900 (≤ 1180 in presentation mode, where the larger type needs the room). Test at 390, 768, 1024, 1280, **1366**, 1440, 1920, in both themes and in
presentation mode. Zero horizontal page overflow; nothing clipped; wide tables may scroll only inside their own region.

| Width | Behaviour |
|---|---|
| > 1440 | Case: trace 280 · decision fluid · evidence 380. Dashboard: lead row + full-width chart + 2/3–1/3 row. |
| ≤ 1440 | Case keeps three columns, narrower sides: trace 260 · decision fluid · evidence 320. With the ledger fixes (§13.3) the decision column has room at 1366 (fixes C2). |
| ≤ 1280 | Case: decision fluid · evidence 340, and the trace spans the full width below them, fully expanded (the existing ≤ 1280 behaviour, restyled). |
| ≤ 1100 | Inbox hides Patient and Risk columns and keeps Status (C1). Nav control labels hidden (icons keep `aria-label`s). Dashboard 2/3–1/3 row stacks. Case: one column (header, decision, evidence, trace). |
| ≤ 760 | Nav wraps to two rows: brand + tabs (horizontally scrollable), then controls. Inbox rows become two lines (dial · title + hospital / amount + status). Stat strip 2-up. Charts 240px tall. Page padding 16. Touch targets ≥ 40px. |
| ≤ 480 | Ledger rows stack (rule + result + impact on one line, clause and explanation below). Stat strip 1-up. Landing pipeline scrolls horizontally inside its frame with an edge fade. |

## 11. Accessibility and contrast

- **WCAG 2.2 AA minimum.** Text ≥ 4.5:1 (all text tokens in §3 are measured); large text and UI graphics ≥ 3:1 (chart
  series, dial arcs, status dots, focus ring); dividers are exempt.
- **Never colour alone:** every status has a word; risk ≥ 60 adds weight and sr-only text; chart series have legend
  labels and patterns for pending.
- **Focus:** visible 2px `--color-focus` outline, 2px offset, on every interactive element, including table rows (which
  are already keyboard-reachable `role="link"`).
- **Targets:** ≥ 24×24px (2.5.8): the demo ▶ grows from 20px to 24px; ≥ 40px on touch layouts.
- **Live regions:** keep `aria-live` on the ticker, toasts and caption; trace appends stay polite.
- **Motion:** honour `prefers-reduced-motion` (existing). No content depends on animation.
- **Zoom:** layouts survive 200% zoom (equivalent to the ≤ 760 rules).
- **Body text ≥ 14px** (`--text-md`); 12px is only for meta, headers and mono identifiers.
- **Redaction:** PHI bars stay non-revealing for roles without PHI access (existing behaviour); the legend swatch gets a
  1px `--color-border-strong` outline so it is visible on dark.
- **Root size:** `html { font-size: 100% }` (presentation `112.5%`), never a px root, so the user's browser font setting
  is respected. No rendered text below 12px (the `cited` tag, hero tag, trace detail and list headers are 9–10.5px today).
  Inputs and selects use `font-size: max(16px, 1rem)` at ≤ 760 (prevents iOS zoom).
- **No nested interactive controls** (pending approval, §18): inbox rows must not be `role="link"` wrappers around buttons. Each row keeps its
  mouse click-anywhere behaviour, but the keyboard and screen-reader path is one real link per row (the request title,
  `<a href="#/case/ID">`) plus the "Process" button on New rows. `.case-row` and `[data-id]` stay.
- **Navigation semantics** (pending approval, §18): the console tabs navigate between routes, so they would be marked up
  as links with `aria-current="page"` rather than `role="tab"`. Moving focus or changing `document.title` on a route
  change alters behaviour and is **out of scope**. `[data-tab]` stays.
- **Live regions** (pending approval, §18): `aria-live` goes on a dedicated `role="status"` element that announces arrivals and outcomes
  (throttled), not on the whole incoming-requests region.
- **Focus ring:** `:focus-visible` must not change `border-radius`; the outline follows the element's own radius.
- **Sticky header:** `html { scroll-padding-top: 72px }` so anchors and focused elements never land under the nav.
- **Truncation:** any ellipsised text has a keyboard path to its full value (wrap it, or reveal it in the disclosure).
- **Hover:** hover-only styles sit inside `@media (hover: hover)`; nothing depends on hover (PHI reveal is a bonus for
  roles that already have access).
- **Labels:** the autonomy control is a group with `aria-labelledby` (today `<label for="autonomy">` points at a `div`).
  A disabled admin control shows its reason as visible text ("Admin only"), not only as a tooltip.

## 12. Page direction

### 12.1 Landing (`/`: `index.html`, `landing.css`)

- **Keep:** headline and subline copy (trailing full stops removed from headings); the 60-minute dial; the three sourced
  problem statistics; the agent pipeline diagram; all eight guardrails; the `core/` + `packs/` reuse diagram; the footer
  disclaimer and builder credit; one call to action: "Open the console".
- **Hero:** asymmetric split, text left (vertically centred), dial right, solid `--color-clock` arc (no gradient, no
  radial halo, no glow). "minutes" in `--color-clock`, roman. The three case results (PA-1001 approved, PA-1002 query
  sent, PA-1003 quarantined) move from overlapping float cards to **one in-flow row of three compact results under the
  dial** (each: mono ID, status marker, one line). The trust line becomes three short text items with 16px mono-colour icons.
- **Problem:** three statistics in one row separated by hairlines, not cards. Durations 1 hour and 3 hours in
  `--color-clock`; 6–48 hours in `--color-critical`; sources stay under each.
- **How it works:** the pipeline diagram stays the protagonist: static wires with arrowheads, nodes on `--color-surface`
  with hairlines, the human node outlined in `--color-text-primary`, and the "missing docs → query hospital" branch as a
  dashed neutral. Node descriptions ≥ 12px. The eight agent cards become a two-column definition list (name in
  `--text-md`/500, one line in secondary). No icons in tiles.
- **Guardrails:** a two-column list with hairlines between items: 16px icon inline with the title, description, mono
  "where to see it" line. No tinted icon tiles, no hover lift.
- **Built to reuse:** keep the tree and the planes; module names become plain mono text separated by middots; the core
  plane is distinguished by a `--color-border-strong` border, not a gradient.
- **Close:** remove the empty `.cta-band` box (H5). End with a left-aligned "Open the console" primary button above the footer.
- **Remove:** radial page washes, frosted nav (solid), section kicker rules (keep at most a small sentence-case muted label
  where it helps scanning), the italic, the glow, the flowing-dot animation, the overlapping float cards.

### 12.2 Inbox (`inboxShell()`, `caseRow()`, `paintLivePanel()`)

- **Header:** "Inbox", lede "243 cashless requests · 3 need a human now · 239 decided · IRDAI window 60 min", actions
  "Process all new" (secondary) and "Reset demo" (ghost).
- **Incoming requests** (no card): a single line: "Incoming requests" `--text-md`/500 · muted "A new synthetic request
  arrives about every 40 s; agents pick it up within seconds" · "next in 18 s" (mono) · actions "Replay the day",
  "Pause feed" (secondary sm) on the right. The day-replay progress bar is a 2px neutral line with a `--color-clock` fill
  (replay is time). Then the 5-line ticker as a plain list: mono time, status dot, text.
- **Filters:** neutral text tabs with counts ("All 243", "Awaiting sign-off 2", …), `--radius-sm` hit area, selected = raised
  + `--color-border-strong`. No per-status colours (the colour lives in the rows). Must be visually distinct from focus.
- **Table** (one panel, `.case-row` kept on each row, `[data-id]` kept): columns SLA dial (40px) · Request (hero tag,
  mono ID, title; hospital below) · Patient (name; age/gender · received) · Amount (right, tabular; sub-line
  eligible/authorized) · Status (marker + injection/override/feed/live tags) · Risk (number) · action (chevron icon, or
  primary "Process" for New rows). Row height 56, hover raised, no per-row border radius.
- **Remove:** per-row cards and gaps, the gold hero-row border, risk pills, coloured filter pills, the "Open →" button.
  The request title becomes the row's real link (keyboard and screen readers); a mouse click anywhere on the row still
  opens the case; a muted chevron at the row end is the visual affordance (§11, i1).
- **Fixes:** C1, H1 (§15).

### 12.3 Case detail (`renderCaseShell()`, `renderHead()`, `renderMain()`, `renderSide()`, `renderTrace()`)

The three columns stop competing because each gets a role and a visual weight:

| Region | Role | Weight |
|---|---|---|
| Centre: **Decision** (one panel) | What the agents recommend and why | Primary: the only full-contrast panel |
| Right: **Evidence** (one panel) | Source document and supporting analysis | Secondary |
| Left: **Agent trace** (no panel; on the page background with a 1px rail) | How the agents got there | Tertiary, quiet |

- **Header:** breadcrumb (Inbox / mono ID / hero tag); title `--text-xl`/600; one meta line in secondary
  (patient · hospital · mono policy token · product); status marker; on the right the large **sun-dial** (120px) with a
  one-line caption "58 min left of 60" / "Decided in 1 min" / "Paused: waiting for the hospital".
- **Quarantine banner** (kept, `.quarantine`): critical-subtle, quotes the injected sentence in mono, states what
  happened ("Removed before any model read it · guard model + regex · score 0.9965 · escalated to a Medical Officer").
- **Decision panel**, top to bottom:
  1. Outcome block. **The existing wording is kept exactly.** It is a two-part heading: a lead-in in `--text-sm`
     `--color-text-secondary` (sentence case, no longer uppercased by CSS) and the outcome in `--text-xl`/600:
     "GoldenHour recommends" / "Approve"; "Documents missing" / "Query sent to hospital"; "Routed to a human" /
     "Escalate to Medical Officer". Verified semantics (`console.js:653-657`): this block renders the agents'
     `decision.outcome` (`RECOMMEND_APPROVE`, `QUERY_HOSPITAL`, `ESCALATE_MEDICAL_OFFICER`). The human sign-off is a
     separate control (`console.js:733`) with its own decision record, so the lead-in is what marks it as a recommendation
     and must stay visible. A state icon (§3.6) replaces the 46px badge tile. The amount sits on the right in
     `--text-2xl`/500 tabular, with "eligible of ₹1,10,000 requested" (or "payable under policy rules / ₹… if waived") below.
  2. Summary paragraph (`--text-body`, ≤ 72ch). Below it one provenance line in muted `--text-xs`: "Explanation by recorded
     reasoning model (replay) · grounded in rule results · money math by rules.py". The sparkle icon and the orphan "·" go.
  3. "Why a human must decide" (when escalated): a plain list, critical markers.
  4. Waterfall (§13.3).
  5. Rule ledger (§13.3), columns Rule 46% · Clause 24% · Result 14% · Impact 16%.
  6. Sign-off area (existing role- and autonomy-aware controls; one primary button) or the decision record.
  7. Outbox (§13.5).
- **Evidence panel**, sections separated by hairlines: **Admission note** (paper, redaction, "Document / What the model saw"
  toggle, legend) → **Risk** (score `--text-2xl`, a neutral 4px track with a marker, signals list, rationale as plain
  secondary text) → **Docs & coding** (procedure + ICD tag, checklist, benchmark row with the H3 fix) → **Intake extraction**
  (definition list). The document scroll area keeps `max-height: 520px`, gains `overscroll-behavior: contain` and a 24px fade at the scroll edge.
- **Agent trace** (the existing component and workflow, kept as the single representation of agent activity: left
  column > 1280, full width below ≤ 1280). Same six agents, same order, same live streaming and appended lines, same
  done/active/alert states, every step line visible. Readability and hierarchy improve without hiding anything:
  - The agent cards lose their boxes and sit on a 1px vertical rail. Each agent is a node: done = positive check,
    active = static `--color-text-primary` ring (no pulse), alert = critical, waiting = muted hollow.
  - Agent name `--text-md`/500 in primary; its role line in `--text-xs` muted.
  - Step lines are indented under their agent, mono `--text-sm`, no background box: the step name in primary, the tool
    in primary weight 500, then muted meta ("fast model · 1,324 tokens · 3 ms"). Alert and blocked lines use the
    critical colour and icon.
  - Detail lines wrap instead of ellipsising, so nothing is cut off (fixes the truncation finding).
  - "19 events · 6,856 tokens" is muted meta beside the trace heading, not pills.
  - Sticky with its own scroll at > 1280, with `overscroll-behavior: contain` and an edge fade (H6).
- **Preserve:** every field and explanation, the 403 behaviour, simulate upload, MO amount + reason, autonomy-aware
  sign-off, PHI toggle and masking, live streaming.

### 12.4 Dashboard (`dashShell()`, `paintDashboard()`, `drawCharts()`)

1. **Header:** "Dashboard", lede "Last 24 hours · IST · synthetic data", meta right "Autonomy level 2" as plain text.
2. **Lead row:** one lead figure: **Median turnaround 19.1 min**, `--text-2xl`, with the comparison underneath: "98%
   decided within the 60-minute SLA (240 of 244)". Beside it a **stat strip** (no cards; hairline dividers): Cases processed
   245 · Human override rate 2% (4 of 242 reviews) · Processor hours saved 130.7 h (32 min per case). No icons.
3. **Main chart:** "Requests and turnaround by hour", full width, 320px, legend inline above, "Replay the day" (secondary)
   in the chart header. The 60-minute line is the only gold mark.
4. **Two-thirds / one-third row:** "Turnaround per decided case (last 30)" (neutral bars; breaches critical; feed and replay
   hatched; 60-minute line gold) and **Decision split** (stacked bar + ranked list; fixes H2: Denied by MO = critical
   solid, With Medical Officer = critical hatched, Partially approved = positive-soft, Query = waiting, Awaiting sign-off =
   text-primary). No empty space under the left chart: both share the row height.
5. **Governance** (a 4-row table, label · value · one-line meaning): hospital queries sent by the agent; prompt injections
   quarantined; unauthorized actions blocked (403); policy deductions identified and cited (₹).
6. **AI-to-ROI:** the projection figure in `--text-2xl`, the assumptions sentence beside it, then the comparison bars
   (typical today in critical, IRDAI mandate in gold because it is the clock, GoldenHour median in positive).
- `#day-chart` and `#dash-replay` keep their IDs.

### 12.5 Audit (`paintAudit()`, `blockHtml()`, `paintVerify()`)

A first-time user must see, without reading documentation: **what happened, in order; who did it (agent or person); and
whether the chain is intact.**

1. **Header:** "Audit chain", lede "Every case receipt, agent step, gateway action, blocked attempt and human decision,
   hash-linked".
2. **Status block** (keeps `#verify-slot`, `.verify-banner.ok/.bad`): a large status line, "Chain verified · 2,441 entries ·
   checked 03:14" (positive check) / "Chain broken at entry #2,050 · every later entry is unverified" (critical) /
   "Not verified in this session" (neutral), then one explanatory line: "Each entry stores sha256(previous hash + payload);
   changing any stored entry breaks every entry after it." Right: **Verify chain** (`#verify`, primary). Admin tools are
   visually separate and smaller: "Tamper test" (danger, sm) and "Restore" (secondary, sm), disabled for non-admins with
   the tooltip "Admin only" (the "(Admin)" suffix in the label goes). The "N new events · refresh" notice is a ghost button
   with a 16px gap from the actions.
3. **Legend**, one line: ● Human decision · ● Blocked attempt · ● Agent step · ● System / case received.
4. **Chronological ledger, newest first**, in one panel. Each entry is a row with class `.block` and `data-id` (contract):
   - A 1px vertical rail joins the nodes at the left: the chain, read top to bottom.
   - Columns: time (mono xs, muted) · `#id` (mono xs) · **event sentence** built from existing fields (`action`, `role`,
     `case_id`, `payload.details`): "Medical Officer denied PA-2007", "Processor approval blocked (403) on PA-1003",
     "Intake agent completed on PA-3171", "Case PA-3172 received from hospital" · actor (secondary) · hash link
     `3c70f1 → 7a4840e1` (mono xs, muted, right-aligned).
   - Node and text by kind: human decision = `--color-text-primary` node, 500 weight; blocked = critical node and verb;
     agent step = small muted node, secondary text; system = hollow node.
   - **Every event stays visible by default.** Nothing is grouped or collapsed. Readability comes from the kind styling
     above. Agent steps are visually quieter than human decisions and blocked attempts, but they are complete,
     legible rows. Consecutive events for the same case share a subtle left indent on the rail, so a case's run reads
     as a sequence without hiding anything.
   - The number of entries shown, and any existing paging or limit, stay as the current `/api/audit` behaviour.
5. **Verification:** nodes become positive checks down the rail (≤ 1.2s total). A broken entry gets a critical-subtle row, a
   "Hash mismatch" label, and the single shake; later entries dim with "Unverified"; it scrolls into view (existing).
- **Remove:** the 6-column card grid, the dangling connectors (`.block::after`), per-card check circles before verification.
- **No API change:** `/api/audit` already returns `ts`, `case_id`, `actor`, `role`, `action`, `payload`, `prev_hash`, `hash`.

### 12.6 Presentation mode (`html.presentation`, key `gh.present`)

- Independent of the theme. It **does not change colours** (the paper chrome palette is retired).
- Root font-size 16px → 18px (all rem tokens scale by 1.125). `--color-border` steps up to the `border-strong` value for
  projectors. Chart tick and legend fonts +2px (read in `drawCharts()`). The brand subline and control labels are hidden
  (existing rule). The case layout uses the 1281–1440 column widths (trace 260 · evidence 320) up to 1600px, so the larger type never
  clips (fixes C2 in this mode, which overflowed by 24–98px).
- Documents keep paper in both themes.

## 13. Distinctive GoldenHour components

These stay. They are made consistent with the system, not replaced.

### 13.1 SLA sun-dial (`GH.dial()`, `.dial`)
- Sizes: 36px ring in the inbox with the unit label set under the ring (a 36–40px ring cannot hold an 11px label inside it), 120px in the case header, the landing hero (up to 420px).
- Arc colour = interpolation from `--color-clock-start` to `--color-clock-end` as time elapses (kept from `dialColor()`,
  now reading the theme tokens). Breached = `--color-critical`; paused = `--color-waiting`; decided = `--color-positive`.
  Track `--color-clock-track`. No drop-shadow.
- Centre: numeral Geist 500 tabular (`--text-lg` at 40px, `--text-2xl` at 120px); unit below in `--text-xs` sentence case
  "min left" / "paused" / "min taken" / "min over" (breached: the ring fills completely), letter-spacing 0, minimum rendered size 11px (fixes H1: today 8.5px).
- The demo narration "fills gold, then turns coral if breached" stays true (gold arc; critical is a coral-red).

### 13.2 Quarantine banner (`.quarantine`): see §12.3. It keeps its weight because it is a real security alert.

### 13.3 Decision card, waterfall and rule ledger
- **Waterfall:** rows label · bar · value; 10px bars, `--radius-xs`. Requested = `--chart-neutral`; each deduction = neutral
  with a diagonal hatch; blocked = `--color-critical` hatched; payable = `--color-positive` solid. Labels may wrap at
  narrow widths rather than ellipsise. Bars grow once (320ms).
- **Ledger:** a table with sentence-case headers; rule name `--text-md`/500 with a "cited" tag; explanation in
  secondary `--text-sm`; clause mono `--text-xs` (wraps); result = status marker (Pass positive, Deduct neutral, Fail
  critical); impact tabular right-aligned. Failed rows get a 2px critical inset left edge (no tinted row). Column widths
  in §12.3. At ≤ 480px, rows stack.

### 13.4 Paper documents
- Admission note: `--paper` block, `--radius-md`, 20px padding, `--text-sm`/24px line height, black redaction bars (`.phi`),
  tokens and injection highlights unchanged in meaning. The folded-corner decoration is removed.
- Authorization/denial letter (`.letter`): unchanged in content and structure; the letterhead name is set in Geist 600 `--text-xl` (no serif);
  the stamp keeps its colours (positive or critical ink); body in Geist; the shadow is reduced to the overlay recipe at 50%.

### 13.5 Outbox: email and SMS
- Email: a bordered block (`--radius-md`) with sender/recipient/subject header, body in `--text-body`, attachment as a tag.
- SMS: the phone frame stays (it tells the viewer this is what the patient receives) at 240px wide, `--radius-lg` outer,
  no fixed min-height, neutral bubble (`--color-surface-raised`), delivery time muted.

### 13.6 Hash-chain audit: see §12.5. The tamper test and its visible break are the governance proof; keep them prominent
but separated as admin tools.

### 13.7 Live update system
- Keep: SSE desk stream, keyed row patching, appended trace lines, throttled refreshes, `.no-enter`, View Transitions,
  fresh/changed row cues (restyled per §9), the mode label dimming while reconnecting.
- New rows announce themselves through motion and the ticker, never through colour alone.

### 13.8 Agent activity
- The agent trace (§12.3) remains the only representation of agent activity, with no duplicate strip or summary view.
  Agents are identified by name and position on the rail, not by coloured icon tiles; the existing agent icons may
  stay at 16px in `currentColor` beside the agent name.

## 14. Anti-slop constraints and review checklist

### 14.1 Hard constraints (reject a change that violates one)
- No `border-radius` other than the five tokens; no `999px`.
- No `text-transform: uppercase`; no letter-spacing on text under 24px.
- No `linear-gradient`/`radial-gradient` except the data hatches listed in §5.
- No `box-shadow` except focus, inset table states and `--overlay-shadow`; no `text-shadow`, `drop-shadow`, `backdrop-filter`.
- No raw hex in component CSS or in JS templates: semantic tokens only (paper colours included).
- Only Geist and Geist Mono. No third family, no serif.
- No new collapsing, grouping or hiding of existing content; no change to interaction behaviour.
- No `animation: … infinite` except the skeleton shimmer. The one scripted loop allowed is the landing pipeline token
  (§20): it runs only while the diagram is on screen and never under reduced motion.
- No panel inside a panel; no card per list row.
- Gold (`--color-clock*`) only for time and the brand mark.
- No icon in a tinted tile; no icon in panel titles or KPI labels.
- No new dependencies, frameworks or build steps. Vanilla HTML/CSS/JS only.
- Preserve every selector in §16.2.

### 14.2 Review checklist (run before handing back; use `/unslop` in audit-only mode and `/interfaces:interface-review` on the diff)
- [ ] Does every screen pass the template test: would it still fit if "GoldenHour" were swapped for another product? If yes, the clock signature is missing.
- [ ] Count distinct radii, shadows, font sizes and spacing values in the changed CSS: all from the tokens.
- [ ] Gold appears only on time.
- [ ] Each page has one primary action per region and one main visual (dial, decision, or chart).
- [ ] No uppercase micro-labels, no pills, no glows, no tinted icon tiles, no nested panels.
- [ ] Status always has a word; risk ≥ 60 is announced.
- [ ] Contrast spot-check in both themes (text 4.5:1, graphics 3:1).
- [ ] 390 / 768 / 1024 / 1280 / 1366 / 1440 / 1920, both themes, presentation on and off: no overflow, no clipping, no overlap.
- [ ] Reduced motion: nothing moves except the cross-fade guard.
- [ ] Guided demo `/console?demo=1` runs end to end; `scripts/screenshots.mjs` selectors still resolve.
- [ ] `LLM_MODE=mock pytest -q` passes (87); `scripts/smoke_http.py` passes against the local server.
- [ ] No copy lost: every metric, explanation, governance signal and accountability record from the baseline is still on screen or one disclosure away.

## 15. Technical audit findings mapped to priorities

Nothing from the audit is dropped. Each finding is mapped to a priority and a fix.

| ID | Finding | Priority | Resolution |
|---|---|---|---|
| C1 | Inbox rows break at 561–1100px: the status cell's inline `style="display:flex"` (`console.js:445`) overrides the media query's `display:none` (`app.css:484-485`); chips clip, the page scrolls sideways, and the "Risk" header sits over Status | **Must fix** | Move the inline style to `.status-cell`; at ≤ 1100 hide Patient and Risk, keep Status; header mirrors the columns |
| C2 | Rule ledger overflows the decision card: +44px at 1366, +62px at 1024; presentation +24px at 1440, +98px at 1366 | **Must fix** | Column widths, wrapping clause, narrower side columns at 1281–1440 (presentation uses them up to 1600) |
| C3 | `--faint #707A8E` ≈ 4.2:1 on surfaces; presentation `#7A7368` ≈ 4.1:1 | **Must fix** | New `--color-text-muted` (≥ 4.56 dark, ≥ 4.9 light) |
| H1 | Inbox dial unit renders at 8.5px and touches the ring | **Must fix** | 11px minimum, sentence case, letter-spacing 0 |
| H2 | "Denied by MO" (`--coral`) vs "With Medical Officer" (`#F59E9E`) indistinguishable; sky overloaded with three meanings | **Must fix** | §8 encoding, stacked bar + list, sky retired |
| H3 | Benchmark labels collide: "₹1,10,000 requested₹1,05,000 benchmark" (`console.js:903`) | **Must fix** | `gap: 8px; flex-wrap: wrap` |
| H4 | Ledger columns uneven (rule names wrap to 3 lines, clause column wide) | **Should fix** (done with C2) | 46/24/14/16 |
| H5 | Empty `.cta-band` box on the landing page | **Should fix** | Remove the box; closing button only |
| H6 | Nested scrolling in the trace and document | **Should fix** | `overscroll-behavior: contain` + edge fades |
| m1 | Landing float cards overlap each other and the dial | **Must fix** (owner: no overlap) | In-flow results row |
| m2 | Pipeline node text 10.5px | **Should fix** | ≥ 12px |
| m3 | Landing nav 68px vs console 64px; different side padding | **Should fix** | Both 56px, 24px padding |
| m4 | Demo ▶ button 20px (below the 24px target) | **Should fix** | 24px, still visually quiet. Revises the earlier audit's "deliberately tiny, owner's call": accessibility wins |
| m5 | "Risk" header left-aligned over centred pills | **Should fix** | Right-aligned numbers and header |
| m6 | Active filter outline resembles the focus ring | **Should fix** | Raised + strong border for selection; focus stays the outline |
| m7 | Orphan "·" before "money math by rules.py" (`console.js:668`) | **Should fix** | Single provenance line |
| m8 | PHI legend swatch invisible on dark | **Should fix** | Outlined swatch |
| m9 | Trace details truncated with no way to read them | **Should fix** | `title` attribute; full lines in the disclosure |
| m10 | Phone frame `min-height: 300px` leaves dead space | **Optional** | Remove min-height |
| m11 | Turnaround card stretched with ~100px empty below the chart | **Should fix** | Shared row height, chart fills |
| m12 | Hourly chart came out blank in a full-page capture | **Optional (verify)** | Probably a Chart.js resize re-animation; confirm by resizing; animate ≤ 300ms only on data change |
| m13 | Audit connectors dangle into the margin on the last block of each row | **Must fix** (moot: the grid is replaced) | Rail layout |
| m14 | "1 new event · refresh" pill cramped against the actions | **Should fix** | Ghost button, 16px gap |
| m15 | Waterfall animates, risk marker and benchmark do not | **Optional** | One `grow` treatment for data bars; marker via transform |
| m16 | `.case-row:hover` declares a transform transition but never moves | **Should fix** | Drop transform from the transition list |
| m17 | Unslop: `.day-progress` animates `width`, `.gauge .bar i` animates `left` | **Should fix** | `transform` |
| m18 | Unslop: negative tracking on `.mono` (`app.css:68`) | **Must fix** (constraint) | 0 |
| m19 | Unslop: off-grid paddings (14, 10, 6, 3px; letter 34/38/30) | **Should fix** | Token scale |
| m20 | Unslop: sparkle icon on the model explanation; "(Admin)" in the Tamper label; headline full stops | **Should fix** | Remove sparkle; tooltip instead of suffix; drop the stops |
| i1 | interfaces review: inbox row is `role="link"` + `tabindex` + `aria-label` wrapping a button (`console.js:437-439`); two tab stops per row; the label hides patient, amount and status | **Must fix** | §11 "No nested interactive controls" |
| i2 | interfaces review: active filter `outline: 2px currentColor` (`app.css:531`) overrides `:focus-visible`, so a focused active filter shows no focus | **Must fix** (raises m6) | Selection = raised + strong border; outline only for focus |
| i3 | interfaces review: "Reset demo" wipes all cases with no confirmation and ghost styling (`console.js:185,453`) | **Should fix** (styling only) | Style the button as danger. **Confirmation: out of scope** (owner: no interaction-behaviour changes); recorded here, not implemented |
| i4 | interfaces review: error toasts show raw "500 Internal Server Error" and vanish after 4.5–7s (`common.js:105-113`) | **Optional** (visual only) | Restyle toasts. **Persistence change and copy rewrite: out of scope** (owner: no behaviour changes); recorded here, not implemented |
| i5 | interfaces review: tablist semantics on navigation links; no focus move or title change on route change (`console.html:18-22`, `console.js:142-157`) | **Should fix** | §11 "Navigation semantics" |
| i6 | interfaces review: `aria-live` on the whole live panel (`console.js:186`) floods screen readers | **Should fix** | §11 "Live regions" |
| i7 | interfaces review: px root (`html{font-size:15px}`), sub-12px text (dial unit 7.5px at the 15px root, `cited` 9.3px, tags 9.9px, details 10.2px), inputs under 16px | **Must fix** | §4.2 scale + §11 "Root size" |
| i8 | interfaces review: no `scroll-padding-top` under the sticky headers | **Should fix** | §11 |
| i9 | interfaces review: `:focus-visible { border-radius: 6px }` (`app.css:66`) reshapes elements on focus | **Should fix** | §11 |
| i10 | interfaces review: presentation accent `#C27C0E` button text 3.29:1, teal chip 3.88:1 | **Must fix** (resolved by design) | The presentation palette is retired; the light theme tokens are measured ≥ 4.5 |
| i11 | interfaces review (low): hover not gated by `(hover: hover)`; hand-built plurals ("case(s)", `console.js:202,427`); Restore's disabled reason only in a tooltip; `label for` a div | **Optional** | §11; use proper singular/plural strings |
| P1 | No horizontal scroll at phone width; keyboard-reachable rows; ARIA live regions; reduced motion; tabular ₹ with Indian grouping | **Preserve intentionally** | Verified in baseline; keep |
| P2 | Tamper shake on the broken block | **Preserve intentionally** | Kept once at 320ms. Revises the earlier plan, which removed it; unslop's review argued it marks a real event, and I agree |

Disagreements recorded:
- unslop suggested keeping Instrument Serif for KPIs and the paper presentation theme. **Overridden by the owner's
  decisions**: IBM Plex Sans + Mono only (no serif anywhere, including the wordmark and landing); independent themes;
  presentation separate.
- interfaces suggested a reset confirmation, persistent error toasts and focus management on route change.
  **Out of scope** (owner: UI refinement, no interaction-behaviour changes). Recorded in §15, not implemented.
- An earlier draft added an agent progress strip and collapsed audit runs. **Withdrawn** (owner): the trace stays the
  single representation of agent activity, and every audit event stays visible.
- The earlier internal plan made presentation mode the light theme, and gold primary buttons. **Superseded**: themes
  are independent (owner), and primary buttons are neutral so gold can mean time (unslop signature, adopted).

## 16. Phased implementation sequence

Each phase ends with: screenshots at the §10 widths (both themes) compared with `../baseline-screenshots/`;
`LLM_MODE=mock pytest -q`; the guided demo; `git diff --stat` limited to the expected files. Work happens on `refine_ui`.

| Phase | Scope | Files |
|---|---|---|
| 0 | Vendor IBM Plex Sans (400/500/600) and Mono (400/500) woff2; remove Inter, JetBrains Mono and Instrument Serif files once unreferenced; add `sun`, `moon` and `pause` symbols to the icon sprite | `static/fonts/`, `static/vendor/icons.svg` |
| 1 | **Tokens:** §3–§5 in `:root`, `[data-theme="light"]`, `html.presentation` (scale only); theme bootstrap script + toggle wiring; migration of old token names | `app.css`, `console.html`, `index.html`, `common.js` (toggle), `console.js` (chart redraw on theme change) |
| 2 | **Shared components:** nav, buttons, segmented, inputs, status marker, tags, panel, table, banners, toasts, caption, empty/loading/error, disclosure; motion tokens; remove glows, gradients, uppercase | `app.css`, small template edits in `console.js`/`common.js` |
| 3 | **Must-fix findings** not absorbed above: C1, C2, H1, H2 (with phase 7), H3, m1, m18 | as listed in §15 |
| 4 | **Inbox** (§12.2) | `console.js` (`inboxShell`, `caseRow`, live panel), `app.css` |
| 5 | **Case detail** (§12.3): decision panel, evidence panel, agent trace readability, outbox | `console.js`, `app.css` |
| 6 | **Audit** (§12.5) | `console.js` (`paintAudit`, `blockHtml`, `paintVerify`), `app.css` |
| 7 | **Dashboard** (§12.4) | `console.js` (`dashShell`, `paintDashboard`, `drawCharts`), `app.css` |
| 8 | **Landing** (§12.1) | `index.html`, `landing.css` |
| 9 | **Presentation mode** (§12.6) | `app.css`, `drawCharts()` font sizes |
| 10 | **Responsive and accessibility pass** (§10, §11) | CSS |
| 11 | **Review:** §14.2 checklist, `/unslop` audit-only, `/interfaces:interface-review`, smoke test, full screenshot set | none (fixes loop back) |
| 12 | **Docs follow-up** (with approval): README and DEMO_SCRIPT colour wording ("violet when paused, teal when decided"), `docs/screenshots/` regeneration (the script's output path needs a Windows fix), one line in `DECISIONS.md` recording this redesign | tracked docs |

### 16.1 Out of scope
Backend, API, database, agent behaviour, routing, RBAC, guided-demo script logic, the replay cache, and new features
beyond the theme toggle and the presentation re-expressions described here.

### 16.2 Selector and behaviour contract (must survive every phase)
Used by `scripts/screenshots.mjs` and the guided demo (`console.js` `guidedDemo()`): `.case-row`, `.ledger`,
`.quarantine`, `#sim-upload`, `#day-chart`, `#dash-replay`, `#verify`, `.verify-banner.ok`, `.verify-banner.bad`,
`.doc-toggle button[data-mode="model"]`, `#c-outbox`, `#demo`, `.block` with `data-id`, `[data-id]` on inbox rows,
`[data-process]`, `[data-tab]` tabs, `#role`, `#present`, `#kill`, `#autonomy button[data-level]`. Local storage keys
`gh.role`, `gh.present` (and the new `gh.theme`).

## 17. Conflicts with existing project documents

| Document | Existing statement | Resolution |
|---|---|---|
| `CLAUDE.md` → "Visual design" | Ink tokens `#0A0E16`/`#101622`, `--gold-400` accent "that glows", Instrument Serif for "big KPI numbers", Inter UI, "soft inner glow on the active agent", "frosted glass only on the top nav", "gold dots flowing along the connectors", "large serif KPI numbers that count up", "Presentation mode: paper theme", landing CTA "Run the 3-case demo" | Replaced by a pointer to this file (the section is rewritten in the same change). The landing demo CTA was already removed (DECISIONS.md, line 52) |
| `CLAUDE.md` → "Signature moments" | The list of eight moments | Kept in spirit; their visual specification moves here (§13) |
| `CLAUDE.md` → "Quality bar" | WCAG AA, body ≥ 14px, 150–300ms motion, reduced motion, no lorem ipsum, no emoji icons | Compatible; restated in §9 and §11 |
| `DECISIONS.md` line 37 | No "live" icons; the mode badge is plain text and dims while reconnecting | Compatible (§6.2 nav) |
| `DECISIONS.md` line 45 | Smoothness: View Transitions, keyed patching, entrance animations only on first paint or status change | Compatible and preserved (§9, §13.7) |
| `DECISIONS.md` line 52 | Landing has no demo button; the ▶ and `?demo=1` play it | Compatible |
| `README.md` §4.8, `DEMO_SCRIPT.md` | Colour words: "violet when paused, teal when decided", blocks "tick green", "the header badge should read REPLAY" | Behaviour is unchanged. Colour words need a light edit after implementation (phase 12); "REPLAY" becomes "Replay" (sentence case) |
| `scripts/screenshots.mjs` | Writes `presentation.png` assuming the paper theme | It still works (presentation mode exists); the image will look different |

## 18. Open decisions (owner approval needed before implementation)

Resolved in this revision (no longer open): typography is IBM Plex Sans + Mono only; there is no agent progress strip;
audit events are never grouped; the reset confirmation and persistent error toasts are out of scope; the decision-card
wording is kept exactly ("GoldenHour recommends" / "Approve").

Still open:
1. **Default theme** `dark`, without following the OS preference (§3.5), to keep demos and screenshots deterministic.
2. **Font files:** vendor IBM Plex from IBM's official release (latin subset, OFL); remove Inter, JetBrains Mono and
   Instrument Serif once unreferenced.
3. **Accessibility semantics** recommended by the interfaces review, each of which slightly changes keyboard or
   screen-reader behaviour (mouse behaviour and visuals are unaffected):
   (a) the inbox row title becomes the row's real link, instead of a `role="link"` row wrapping a button (i1);
   (b) the console tabs are marked up as links with `aria-current` instead of `role="tab"` (i5, without focus moves);
   (c) `aria-live` moves from the whole incoming-requests region to a throttled status element (i6).
   Approve all, some, or none. If none, they stay recorded in §15 and are not implemented.
4. **Copy touch-ups** that change visible wording without changing meaning: no trailing full stops on headings
   ("Discharge in minutes, not hours"); "Tamper test (Admin)" becomes "Tamper test" with a visible "Admin only" note; "REPLAY"
   becomes "Replay"; the breached dial unit reads "min over".
5. **Docs follow-up** (phase 12): README/DEMO_SCRIPT colour wording, `docs/screenshots/` regeneration, a `DECISIONS.md` line.

## 19. Implementation notes and amendments

Implemented on `refine_ui`. These changes to the approved spec came up during implementation. None of them changes
agent behaviour, data, APIs or the interaction model.

| Amendment | Why |
|---|---|
| Inbox sun-dial is a 36px ring with its unit label under the ring | An 11px "min left" does not fit inside a 36–40px ring; the label stays readable (fixes H1) without growing the row past 64px |
| Extra nav breakpoints: wrap at ≤ 900, and at ≤ 1180 in presentation mode | At 1024px with presentation type the header controls ran 9–35px past the viewport |
| The first route after page load paints without a View Transition | On the 400-row audit view the start-up transition kept a full-page overlay active for about 2 s, blocking clicks and adding a transient horizontal scroll. User-initiated changes still cross-fade |
| Waterfall bars grow together (no per-row stagger) | The stagger delayed the payable bar long enough to look missing in captures; one 320ms grow is calmer |
| Chart resize never re-animates (`transitions.resize` duration 0) | Resizing (or a full-page capture) replayed the entrance and briefly showed empty charts |
| Turnaround chart: feed and day-replay cases hatched; seeded history no longer drawn at reduced opacity | The old blue encoding overloaded one hue with three meanings (H2); the seeded opacity had no legend and would fall below 3:1 |
| Decision split percentages under 1% read "<1%" | "0%" next to a non-zero count was misleading |
| Audit actor column shows the actor id alone for agents and hospitals ("agent:policy"), and "Role · actor" for people | "GoldenHour agent · agent:policy" repeated itself and wrapped every agent row onto two lines |
| Ledger "Deduct" uses the neutral attention dot; "Pass" and "Fail" use the state icons | Deductions are policy outcomes, not failures or successes (DECISIONS.md: a Processor may sign the computed amount) |
| Theme toggle has a constant label ("Light theme") with `aria-pressed`; the icon shows the theme it switches to | A toggle button's name must not change with its state |
| Ellipsised labels (the evidence filename tag) carry a `title` with the full value | §11 truncation rule |
| Long action buttons and the dashboard meta line may wrap at ≤ 760 | "Approve ₹2,50,000 (Medical Officer only)" overflowed a 360px screen |

Verification on `refine_ui` (replay mode, local server):
- `LLM_MODE=mock pytest -q`: 94 passed, including `tests/test_ui_static.py`, which locks the selector contract (§16.2), the fonts (Plex at the time, Geist since §20) and the §14.1 hard constraints.
- `scripts/smoke_http.py`: hero cases A, B, C and the audit chain pass.
- Guided demo `/console?demo=1`: completes in about 70 s. A approved, B approved after the hospital query, C denied by the Medical Officer; the only console error is case C's intended 403.
- 168 automated overflow and clipping checks: dark and light, presentation on and off, 360, 768, 1024, 1280, 1366, 1440 and 1920px, across landing, inbox, case A, case C, dashboard and audit. No horizontal overflow, no clipped elements, no console errors.
- Interactions: theme and presentation toggles are independent and persist; charts redraw on a theme change; inbox filters; keyboard Tab reaches one link per row with a visible focus ring, and Enter opens the case; a mouse click anywhere on a row still opens it; Admin tamper test, then a broken entry with later entries marked unverified, then restore and a verified chain; the kill-switch banner; the Auditor sees "Admin only".

Known limitations:
- Headless captures can freeze CSS animations at their first frame for up to about 1 s after a heavy render (no frames are produced in that time). In a browser nothing is shown during those frames either; waiting about 1.3 s before a capture (as `scripts/screenshots.mjs` does) gives final frames.
- Chart.js canvases cannot use CSS hatching, so pending series use a canvas pattern built from the same token colour.

## 20. Second refinement pass: typography, landing, console character

Owner feedback after the first pass: the structure, colours and direction are right, but some areas still read bland or
template-generated. Plex Sans felt slightly toy-like in large titles such as "Escalate to Medical Officer". This pass
changes presentation only: agents, data, APIs, workflows and decision wording are untouched.

### 20.1 Typography: Geist Sans + Geist Mono (replaces IBM Plex)

Candidates were rendered with real GoldenHour content on Windows Chromium: the hero, "Escalate to Medical Officer" with
₹2,50,000, a 19.1 min KPI, an inbox row, a right-aligned ₹ ledger, summary prose, and IDs, hashes and times in each mono.

| Family | Verdict |
|---|---|
| IBM Plex Sans + Mono (was) | Quirky spurs and terminals ('t', 'a', 'g') read friendly, slightly toy-like at title sizes |
| **Geist + Geist Mono** | **Chosen.** Sharp, neutral grotesk with crisp large titles; even figures with `tnum`, so ₹ columns align; the mono shares its proportions; hinted for Windows; OFL; one ~70 KB variable file per family with ₹ and arrows |
| Source Sans 3 + Source Code Pro | Very readable, but humanist and soft: titles read like documentation and amounts look small |
| Manrope | Geometric and wide; loose figures ("19.1"); reads consumer or startup; no mono partner |
| Schibsted Grotesk | Its tabular figures break Indian grouping apart ("₹2 ,50 ,000"): unsuitable for money |
| Public Sans | No → arrow, which the interface uses throughout |
| Instrument Sans, Hanken Grotesk, Onest, JetBrains Mono | No ₹ glyph: every amount would fall back to another font |

### 20.2 What changed

| Area | Change | Why |
|---|---|---|
| Type system | Geist / Geist Mono everywhere; titles 600 with tighter tracking; tabular figures globally; mono eyebrows | A sharper, more deliberate voice; numbers align in every context |
| Landing: pipeline | One request token travels the diagram: it moves along each wire, pauses while each agent works (the node lights up and a status line says what it is doing), dwells at the human gate, and on alternate runs takes the missing-documents loop in the waiting colour. The matching agent description highlights below | Shows the flow of a request, the human gate and the autonomous query loop, instead of a static diagram. It runs only while visible (IntersectionObserver), with no CSS infinite animation, and is removed under reduced motion |
| Landing: problem | A to-scale 48-hour timeline under the three figures: the 1 h and 3 h rules (gold, they are clocks) against the 6–48 h reported waits (critical, hatched) | The gap between the rule and reality, shown rather than stated |
| Landing: guardrails | Each control shows a one-line specimen of what it produces in the console (a redaction bar and token, the quarantined sentence, a cited ledger line, a 403, a hash link, an override, the human-queue route, the kill switch) | Ties each claim to the product; it no longer reads as plain documentation |
| Landing: console band | Replaces the lone closing button with a faithful miniature of the inbox (the three hero cases with SLA dials, statuses and amounts) next to the call to action | Gives the closing section identity and a direct link to the real interface |
| Landing: "Built to reuse" | Removed from the landing page and the nav ("The console" replaces it). The content stays in README §6 | Owner request; it is technical documentation, not landing material |
| Inbox: incoming requests | An operations log on a sunken surface: aligned columns (time · event kind · message), mono event kinds with a status dot and colour (arrived, agents, approved, escalated, query, 403…), a draining gold countdown to the next request (gold because it is a clock), and the explanatory note as a footnote | A live operational feel without a fake terminal; scannable at a glance |
| Inbox: filters | Each status filter carries the same mark as its rows | Colour helps find a status; it is never the only cue |
| Case: decision | 28px Geist title; a facts line under it (rules checked · deductions · failed · risk · confidence · missing documents · injection) | Connects the verdict to its evidence before the explanation |
| Case: agent trace | Agents numbered 01–06 (a real sequence), time spent per agent, and a one-line result per agent (for example "eligible ₹1,01,000", "risk 5 · low", "Escalate to Medical Officer", "3 messages sent"), all from the agent's own trace events. Step names in sans, tools and metadata in mono, under an indented guide line. Every step line remains | The trace reads as an ordered pipeline log rather than a list of generic cards; nothing is hidden or duplicated |
| Dashboard | A 0–60 minute gauge under the median turnaround, with the 60-minute limit in gold | The lead figure is read against the rule it answers to |
| Audit | The legend counts each kind among the entries shown | Orientation for a first-time reader |

### 20.3 Amendments to the rules above
- §14.1 now allows one scripted loop: the landing pipeline token, gated by visibility and reduced motion.
- Mono is also used for landing eyebrows and feed event kinds (short technical labels), still sentence case.
- No new colours, tokens or radii; the regression test caught and removed two off-scale radii introduced in this pass.

### 20.4 Verification (replay mode, local server)
- `LLM_MODE=mock pytest -q`: 94 passed at the time (`test_ui_static.py` now locks Geist-only fonts; 96 since §21).
- 168 overflow checks (two themes × presentation on and off × 7 widths × 6 views), plus a clipped-text check across
  7 views × 4 widths × 2 themes. Two findings were fixed: a phone-width outbox meta line, and a missing-document label
  clipped inside the email card.
- Guided demo: 67 s, all 17 captions; A approved, B approved after the hospital query, C denied by the Medical Officer.
- Theme and presentation toggles, inbox filters, keyboard row links, trace summaries, tamper and restore, kill switch:
  all working.

## 21. Third refinement pass: walkthrough, trace, clock, inbox, audit

A targeted pass on six owner requests; everything else from §20 stands. No backend, API, data, agent or decision
changes; no new colours, fonts, radii or dependencies.

### 21.1 What changed
| Area | Change | Rule it follows |
|---|---|---|
| Landing pipeline | A compact transport under the figure: previous, pause/play, next, a stage counter (`04 / 09`, `07 / 13` on the loop run) and the current stage in words. Manual steps pause playback; play resumes from the stage on screen with a full dwell there. ← and → step while focus is in the controls. The stage line is announced (`aria-live="polite"`) only while a person is stepping. | One state machine and one rAF loop (runs only while something moves or plays and the figure is visible). A step during travel lands the request first, so no half-finished states. Reduced motion: no autoplay, steps jump. |
| Minute dial (signature) | Large dial: 60 ticks, quarter-hours longest, on a sunken face; elapsed minutes light in the gold ramp by position (the hour warms as it runs out); the minute in progress is a long hand. Inbox dial: twelve five-minute segments, the segment in progress filling by the minute. Breached: every tick critical with "min over"; paused: waiting; decided: positive, no hand. | Gold is the clock. Motion is one-shot: ticks sweep in on first paint, the newest tick fades in when a minute passes. Dials repaint only when the minute shown changes. |
| Inbox table | A 2 px status rail on rows that need someone (critical escalated, waiting query, neutral awaiting sign-off, dashed agents working); the last-opened case stays marked (`aria-current`, "last opened"); hover raises the row, underlines the title and nudges the chevron; IDs smaller and muted, titles lead; "live feed" moved from a chip into the secondary line; risk gets a 28 px meter (critical only when high). | Still a table: one grid, hairline rows, no cards. Colour always paired with words or shape. |
| Display type | Headings carry two voices of Geist: the claim at full weight, its consequence in a lighter, secondary weight (`.t-quiet`). Hero: "minutes" at 780 weight in gold over a minute ruler (a tick per minute, a longer one every five) that draws once; "not hours" recedes at 380. Page titles 30 px/640, case titles 32 px/640, decision headline 34 px/660 under a mono label. | One family, variable weights only. `text-wrap: balance` on multi-line headings. |
| Agent trace | One spine through six stage markers; each stage reads name → state word → time → result. State markers: dashed pending, ring running, positive done, critical-outline flagged, critical-filled blocked/failed, waiting "waiting on hospital". Each line is a 3-column grid (glyph, step, latency) with tool · model · tokens on one muted row and the output below; tool calls show their arguments as key/value lines. Blocked and failed lines are tinted. A resumed run is marked inside each agent ("run 2 · resumed from saved state · +21.1 s"). | Every event remains. Nested borders removed; repeated labels dropped (the role line once a stage has events, "guard_model · guard model", "Step failed · failed"). Durations come from event timestamps over unbroken stretches of each agent's work, so waits are never counted. |
| Audit chain | Block markers by shape (human ■, agent ▪, system □, blocked ◆); a 2 px chain that turns positive link by link on verify, snaps (offset segment) under the failing entry and hangs dashed above it; case runs separated by a stronger rule; pointing at an entry highlights its previous-hash fragment and the matching hash of the entry below. | Recovers the original's linked-block character inside the chronological, accessible list. Verify, tamper and restore unchanged. |

### 21.2 Verification (replay mode, local server)
- `LLM_MODE=mock pytest -q`: 96 passed (two new UI checks: accessible pipeline controls with a single rAF loop, and
  distinct trace states). `scripts/smoke_http.py` passes.
- 168 overflow and clipped-text checks (two themes × presentation on/off × 7 widths × landing, inbox, cases A, B, C,
  audit): no findings.
- Pipeline controls (normal frame rate): autoplay advances; pause holds; next/prev move one stage and light the
  matching node and list item; four rapid nexts land exactly four stages on; ← → and Enter work; play resumes from
  the current stage; the loop stage appears on alternate runs; reduced motion does not autoplay and steps jump.
- Trace checked against case A (clean), B (query, upload, resume: two runs) and C (injection, failed rule, 403
  blocked), plus a failed step injected into the events response in the test browser only.
- Guided demo: 69 s; A approved, B approved after the query, C denied. Tamper → 1 broken, later entries unverified →
  restore → verified.

## 22. Final pass: typography identity and the execution ledger

Scope: the typeface and the live agent trace only. Everything else from §20–21 stands.

### 22.1 Typeface evaluation (real GoldenHour content, Windows Chromium)
Sheet: `font-eval2/comparison-sheet.png` (outside the repo). Glyphs were tested in the font files (fontTools), or for
foundry-served fonts by a fallback-width probe on the foundry's own tester page.

| Candidate | ₹ | → ← | Tabular | Styles | Licence | Result |
|---|---|---|---|---|---|---|
| Fabbrica Sharp (CAST) | yes | yes | tnum | 8 weights + italics | Commercial; trial for presentations only | Best fit; not shippable without a licence |
| Sharp Sans (Sharp Type) | yes | yes | – | weights, italics, display cuts | Commercial | Round, consumer geometry; rejected |
| **Archivo** (Omnibus-Type) | yes | yes | tnum | wght 100–900, wdth 62–125, italics | SIL OFL, no RFN | **Chosen** |
| Hubot / Mona Sans (GitHub) | yes | yes | tnum | wght, wdth, italics | OFL | Strong, but reads as GitHub's brand |
| Host Grotesk | yes | yes | fixed digits | no italics | OFL | Generic; no italic voice |
| Funnel Sans / Display | no | no | – | – | OFL | Excluded |
| Monaspace Neon | yes | yes | mono | wght, wdth, slant | OFL with RFN | 510 KB, cannot be subset under its name |

### 22.2 The system
- `--font-sans: "Archivo"` at normal width for the interface; `font-variant-numeric: tabular-nums` on the body.
- `--stretch-head: 108%` for page, case and decision headings and landing titles (weight 680–700).
- `--stretch-identity: 125%` with the italic, only for the wordmark, the landing "minutes" (over its minute ruler),
  the landing 60, the problem figures and the SLA clock numerals.
- Geist Mono (unchanged file) only for IDs, hashes, timings, tool calls and keys.
- Files: `Archivo-Variable.woff2` (93 KB) and `Archivo-Italic-Variable.woff2` (107 KB), subset with fontTools to Latin,
  ₹, arrows, − and typographic punctuation, all OpenType features and both axes kept; licence in `fonts/Archivo-OFL.txt`.
- The landing hero is set as three lines ("Discharge in / minutes, / not hours").

### 22.3 Execution ledger (live agent trace)
- One section per agent: a header band (surface, 3 px state edge) with number, name and duration, then a state badge
  (icon + word: pending, running, done, flagged, blocked, failed, waiting on hospital) and the result in the interface
  face. The role line shows only before the agent has events.
- Steps are ledger rows separated by hairlines: state mark, step name (sans 14 px), via/model/tokens (sans with the
  tool in mono), output (sans 13 px, items wrap as units). Tool calls: the function name in mono, the recorded
  arguments as key/value rows, then a "Returned" block with up to four recorded fields (lists counted; "+N more
  fields recorded").
- Blocked and failed rows are tinted critical with a rule; waiting rows are tinted waiting; flagged rows use the mark
  and word. Run 2 after a resume is a waiting-tinted separator with its time offset.
- The trace column is 320 px (296 px at ≤1440 and in presentation mode).

### 22.4 Verification
- 96 tests pass (the type test now locks Archivo + Geist Mono); smoke test passes; 168 overflow and clip checks clean.
- Every trace event rendered exactly once for A (23), B (36) and C (24); all 14 tool calls match their recorded
  arguments and returned keys; B shows run 2 in the four agents that reran; C reads flagged/blocked; a failed step
  injected in the test browser renders as failed. Guided demo 67 s: A and B approved, C denied.
