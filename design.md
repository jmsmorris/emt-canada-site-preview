# Design: EMT Canada

This is the locked system. Every Hallmark run reads this file first, and all pages share it. Change it on purpose: the file is the rule.

## System
- Genre: editorial
- Shape of the first page: Marquee Hero, with a Poster hero (a full-bleed class photograph under the headline). Inner pages open with a Banner hero: the head, one line and the actions, then a large photograph.
- Theme: the client's brand. It keeps EMT Canada's dark red and logo, set in Archivo.
- Axes: light/grotesk-heavy/warm · posture: restrained. The red signals; it doesn't fill. One dark ink band per page at most.

## Tokens
`tokens.css` is the source of truth. The roles are:
```css
:root {
  --color-paper: oklch(97.6% 0.006 45);  --color-paper-2: oklch(94.6% 0.012 45);  --color-paper-3: oklch(91% 0.017 40);
  --color-ink: oklch(19% 0.012 30);  --color-ink-2: oklch(35% 0.014 30);  --color-muted: oklch(49% 0.014 30);  --color-rule: oklch(86% 0.016 35);
  --color-accent: oklch(40.2% 0.159 30.6);  --color-accent-ink: oklch(98% 0.006 45);  --color-focus: oklch(44% 0.2 29);
  --color-band: oklch(19% 0.012 30);  --color-band-ink: oklch(96% 0.008 45);
  --font-display: "Archivo" 800 at font-stretch 87.5%;  --font-body: "Archivo" 400, 600 for strong;
  --radius-card: 6px;  --radius-input: 6px;  --radius-pill: 999px;
}
```
The spacing scale, the type scale, the easings and the durations come from the scaffold and live in `tokens.css`. `site.css` holds every component. Pages carry no `<style>` block and no `style=""` attribute.

## Chrome
- Nav: the floating pill (`.site-header > .container > .pill`). It is identical on every page, and only `class="current" aria-current="page"` moves between pages.
- Footer: the statement footer (`.site-footer`). It is identical on every page.

## Components in site.css
`.section` (`--s`, `--l`, `--well`, `--band`, `--flush-top`) · `.grid` (12 columns, `.span-5/6/7/12`, `.start-7`, `.start-8`) · `.head` (h2 plus one `.lead`) · `.photo` (`--tall` 4:5, `--square`, `--wide` 16:9, `--pano` 21:9) inside a `data-slot` · `.hero-poster` · `.hero-banner` · `.index` (rows that link, with the arrow svg) · `.figures` (a `dl` of real numbers) · `.names` (a list in three columns) · `.people` / `.person` · `.facts` (a `dl` of label and value rows) · `.prose` · `.faq` (`details`) · `table.plain` · `.form` / `.field` / `.form__row` / `.form__help` · `.btn`, `.btn--quiet`, `.textlink`, `.actions` · `.on-dark` on a band or over a photo.

## Copy rules
- No eyebrow or kicker line above a heading. No uppercase or letter-spaced labels. No em or en dashes (use a comma, colon, full stop or parentheses). No arrows glued to link text. No middle-dot strings. Use curly quotes and apostrophes.
- Headings: h1 seven words or fewer, h2 six or fewer. They say what the visitor gets, never a category label.
- The words belong to the owner. A redesign keeps every fact, price, date, duration, name and claim. It tightens only a line that a copy gate names (dashes, eyebrows, glued arrows, a stock opener, a fact repeated four or more times), and lists each change before and after. Long material goes into `.faq` disclosures, `.facts` rows or `table.plain` so each screen holds one idea; it is never deleted. Terms, disclaimers and policy text are never reworded.
- Never invent a number, a quote or a logo.

## Controls
- Primary: a red fill (`.btn`), 6px radius, 48px tall. Use one per screen.
- Secondary: the outlined `.btn--quiet` at the same radius and height, or a `.textlink`.

## Motion
- Character: still. Colour and background transitions only, plus a 4px nudge on the index arrow. Nothing reveals on scroll.

## Exports
`tokens.css` in this project.
