---
name: MIA++
description: A student's ITS day and week drawn to scale, on one cool blue-paper screen.
colors:
  paper: "oklch(0.975 0.005 255)"
  sheet: "oklch(0.995 0.002 255)"
  mist: "oklch(0.945 0.01 258)"
  ink: "oklch(0.25 0.03 262)"
  ink-muted: "oklch(0.47 0.03 260)"
  hairline: "oklch(0.9 0.012 258)"
  control-edge: "oklch(0.6 0.025 258)"
  sukolilo-blue: "oklch(0.47 0.15 262)"
  on-blue: "oklch(0.99 0.004 255)"
  navy-deep: "oklch(0.3 0.09 264)"
  danger: "oklch(0.52 0.18 27)"
  class-tint: "oklch(0.93 0.04 258)"
  class-ink: "oklch(0.4 0.14 262)"
  class-edge: "oklch(0.55 0.15 262)"
  deadline-tint: "oklch(0.95 0.05 78)"
  deadline-ink: "oklch(0.46 0.11 55)"
  now-amber: "oklch(0.64 0.17 48)"
  on-amber: "oklch(0.2 0.03 50)"
  rail: "oklch(0.3 0.09 264)"
  rail-ink: "oklch(0.97 0.01 255)"
  rail-muted: "oklch(0.83 0.04 258)"
  rail-line: "oklch(0.42 0.08 264)"
  rail-active: "oklch(0.93 0.04 258)"
  rail-active-ink: "oklch(0.27 0.09 264)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontVariation: "\"opsz\" 96"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontVariation: "\"opsz\" 48"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title-sm:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  wordmark:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontVariation: "\"opsz\" 32"
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0"
  time:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.3
    fontFeature: "\"tnum\" 1"
rounded:
  tag: "4px"
  segment: "6px"
  control: "8px"
  panel: "14px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.sukolilo-blue}"
    textColor: "{colors.on-blue}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "40px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "40px"
  button-destructive:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-blue}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  text-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "44px"
  segmented-control:
    backgroundColor: "{colors.mist}"
    rounded: "{rounded.control}"
    padding: "3px"
  segmented-control-item:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.segment}"
    padding: "4px 14px"
    height: "32px"
  segmented-control-item-selected:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
  day-strip-selected:
    backgroundColor: "{colors.sukolilo-blue}"
    textColor: "{colors.on-blue}"
    rounded: "{rounded.control}"
  panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
  class-block:
    backgroundColor: "{colors.class-tint}"
    textColor: "{colors.class-ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  class-block-live:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.class-ink}"
  class-block-ended:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink-muted}"
  deadline-pin:
    backgroundColor: "{colors.deadline-tint}"
    textColor: "{colors.deadline-ink}"
    typography: "{typography.time}"
    rounded: "{rounded.control}"
    padding: "4px 8px"
  deadline-card:
    backgroundColor: "{colors.deadline-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px"
  now-label:
    backgroundColor: "{colors.now-amber}"
    textColor: "{colors.on-amber}"
    typography: "{typography.time}"
    rounded: "{rounded.tag}"
    padding: "0 4px"
  badge-info:
    backgroundColor: "{colors.class-tint}"
    textColor: "{colors.class-ink}"
    rounded: "{rounded.control}"
    padding: "2px 8px"
  rail:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.rail-ink}"
    width: "240px"
  rail-item:
    textColor: "{colors.rail-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "44px"
  rail-item-hover:
    backgroundColor: "{colors.rail-line}"
    textColor: "{colors.rail-ink}"
  rail-item-active:
    backgroundColor: "{colors.rail-active}"
    textColor: "{colors.rail-active-ink}"
---

# Design System: MIA++

## Overview

**Creative North Star: "The Day, Drawn to Scale"**

MIA++ is a student's timetable laid out as a measured drawing. Today's classes sit on a vertical hour axis at their real start and length; deadlines are pinned at their due minute; a burnt-amber now line crosses the axis and the hours above it are washed grey. Everything else on the screen (date heading, week strip, Due soon, Record, Services) is quieter than that axis and exists to explain it. The axis is the signature, and it reappears wherever the product needs to show itself, including the sign-in screen, where a live sample axis stands in for any marketing image.

The world is a cool, blue-tinted paper (hue about 258 in OKLCH) with one saturated "Sukolilo blue" for classes, actions, focus and the current date, and one warm family, amber, that means only "due" or "now". A deep navy rail on the left is the shell's single committed field of colour. Surfaces are separated by tone and hairlines, not shadows. Type is two voices: Bricolage Grotesque, a characterful grotesque with optical sizes, for headings and the wordmark; Atkinson Hyperlegible Next, built for low-vision legibility, for everything a student reads at a glance, with tabular figures for every time.

Density is calm-practical: a laptop-at-a-lecture-hall glance must answer "what's next, where, what's due" in about a second, so labels are sentence case, meta is short, and nothing decorative competes with the axis.

**Key Characteristics:**
- A proportional hour axis (one hour = 3.25 to 4rem) is the primary layout device for any single day.
- Cool blue-grey paper, one blue, one amber family, one navy rail.
- Tone-separated flat surfaces; shadows only for overlays and two small state cues.
- Bricolage for headings only; Atkinson with tabular figures for all interface text.
- Light, dark, high-contrast and forced-colours themes are all first-class and contrast-verified.

## Colors

A cool, low-chroma blue-paper neutral family carrying one confident blue and one warm amber signal, with every pair verified to WCAG 2.2 AA by `scripts/check-design-tokens.mjs`. OKLCH is canonical; colours are authored as CSS custom properties in `src/lib/styles/system.css` and every neutral leans toward hue 255 to 262.

### Primary
- **Sukolilo Blue** (`--primary`, `--action`): the one accent. Primary buttons, links, the selected day in the week strip, today's date numeral, the `++` in the wordmark, the focus ring and the caret. In dark mode it lifts to a pale periwinkle so it still reads as the same voice on navy-black.
- **Navy Deep** (`--primary-deep`): the darkest blue, the anchor of the rail and of scrims.

### Secondary
- **Class Tint / Class Edge / Class Ink** (`--class-tint`, `--class-edge`, `--class-ink`): the class family. A pale blue fill, a full 1px border in a mid blue, and a deep blue for times and room codes. Also used for info badges, the current week column wash and text selection.

### Tertiary
- **Deadline Tint / Deadline Ink** (`--deadline-tint`, `--deadline-ink`): pale amber paper and a brown-amber ink, used only for assignment deadlines: pins on the axis, Due soon cards, due rows in Week.
- **Now Amber** (`--signal`, ink `--signal-ink`): a burnt amber reserved for the live now line and its time label, the due dots in the week strip and the attention dot on Account.
- **Danger** (`--destructive`): past-due headings and cards, service failures and destructive buttons.

### Neutral
- **Paper** (`--background`): the page ground, a barely blue off-white.
- **Sheet** (`--surface`): panels, cards, dialogs and the selected segment; slightly lighter than Paper so a panel separates by tone.
- **Mist** (`--muted`): segmented-control track, hover fills, ended classes and the elapsed-hours wash.
- **Ink / Ink Muted** (`--foreground`, `--muted-foreground`): body text and secondary text (hour labels, course names, captions).
- **Hairline** (`--border`): dividers, hour rules and panel borders.
- **Control Edge** (`--control-border`): 3:1 boundaries for inputs, secondary buttons and header controls.
- **Rail family** (`--rail`, `--rail-ink`, `--rail-muted`, `--rail-line`, `--rail-active`, `--rail-active-ink`): the navy navigation field, its text, its dividers and its pale-blue active pill.

### Named Rules
**The One Blue Rule.** Sukolilo blue marks a class, an action, focus or "today". It is never used as decoration, as a heading colour or as a background wash outside the class family.

**The Amber Means Due Rule.** Amber tint and ink appear only on deadlines. The burnt-amber signal appears only on the now line, due dots and the attention dot. If something is warm, a student should be able to read it as "due" or "now".

**The One Field Rule.** Navy is the shell's single committed colour field: the rail on the dashboard and the preview panel on sign-in. Content areas stay on Paper and Sheet.

**The Every-Theme Rule.** A new colour role is not done until it has a light value, a dark value, a `prefers-contrast: more` override where it draws a boundary, a forced-colours system-colour mapping, and a passing run of `scripts/check-design-tokens.mjs`.

## Typography

**Display Font:** Bricolage Grotesque (with ui-sans-serif, system-ui, Segoe UI)
**Body Font:** Atkinson Hyperlegible Next (with ui-sans-serif, system-ui, Segoe UI, Helvetica, Arial)
**Label/Mono Font:** ui-monospace stack, used only for code in the design-system page

**Character:** Bricolage brings a slightly quirky, optical-sized grotesque voice to the few words that orient the student (Today, the date heading, section names, the wordmark). Atkinson Hyperlegible Next, with its distinct letterforms and tabular figures, carries every time, room code, course name and button, so a glance never misreads 08:00 as 09:00. Both are self-hosted variable fonts (weights 200 to 800) in `static/fonts`.

Scale: 13 / 14 / 16 / 18 / 22 / 28 / 40 / 56 px (`--text-xs` to `--text-4xl`).

### Hierarchy
- **Display** (600, 3.5rem, 1.05, opsz 96, -0.03em): the sign-in headline only; drops to 2.5rem below 56rem.
- **Headline** (600, 2.5rem, 1.15, opsz 48, -0.02em): the agenda's date heading ("Today", a weekday) and the default page `h1`.
- **Title** (600, 1.375rem, 1.15, -0.02em): section headings in the side column (Due soon, Record) and the dashboard page heading. Dialog titles use 1.75rem in the same face.
- **Title small** (600, 1.125rem, 1.15): `h3` sub-sections such as SKEM, and week-strip numerals in Week.
- **Wordmark** (700, 1.25rem, 1, opsz 32, -0.03em): "MIA++" beside the app icon; `++` takes Sukolilo blue (rail-muted on navy).
- **Body** (400, 1rem, 1.5): running copy; ledes cap at 40ch, notes at 60 to 65ch.
- **Body small** (400 to 600, 0.875rem): course names, captions, dt labels, button text.
- **Label** (600, 0.875rem, 1.3, Atkinson, 0 tracking, sentence case): sub-group headings inside panels (Past due, Next 7 days, Due after 18:00), tabs and rail items.
- **Time** (700, 0.8125rem, tabular figures): every clock time, hour label, due time and the now label.

### Named Rules
**The Two Voices Rule.** Bricolage is for headings and the wordmark only. Small group headings inside a panel switch to Atkinson Label, never a smaller Bricolage.

**The Tabular Time Rule.** Every time and every number (hours, IPK, SKS) uses tabular figures (`time` and `.num` set `font-variant-numeric: tabular-nums`), so columns of times align.

**The Sentence Case Rule.** No uppercase labels, no letter-spaced eyebrows above headings, no middle-dot meta strings. Meta is a short sentence or a pair of separate spans spaced by a gap.

## Layout

**The Drawn-to-Scale Rule.** A single day is shown on a proportional hour axis: class blocks are positioned and sized by real start and duration (`top = hour × start`, `height = hour × span`), overlapping classes split into lanes, deadlines pin at their due minute in a right-hand column (min 8.5rem or 34%), and the now line sits at the true current minute. Never render a day as equal-height list cards.

- **Hour height:** 4rem by default, 3.5rem inside the dashboard panel and on phones, 3.25rem in Week and the sign-in preview. Hour gutter 3.25rem (2.75rem under 40rem). Hours before now carry a translucent Mist wash.
- **Week:** a 2.75rem hour gutter plus seven equal columns with 2px gaps on the same proportional axis; the current day column carries a half-transparent class tint.
- **Dashboard shell:** a 15rem navy rail plus a main column capped at 92rem with 24/32px padding. Inside, a workspace grid of the agenda panel and a 21rem side column (Due soon, then Record, then Services), gap 40px, side column sticky. Side sections are divided by a hairline and 32px padding, not boxed.
- **Responsive:** below 80rem the rail collapses to a 5.5rem icon rail with short labels under icons and the side column narrows to 18rem; below 64rem the side column moves under the agenda as an auto-fit grid; below 48rem the rail becomes a fixed bottom tab bar (respecting the safe-area inset), Account moves to the page header, and main padding is 20/16px. Usable at 375px.
- **Sign-in:** two columns (1fr / 1.1fr): wordmark, headline, lede and primary action on Paper; a navy panel holding a live sample axis on a Sheet whose bottom fades out. Stacks below 56rem.
- **Rhythm:** a 4px spacing scale (4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Panels pad 24px (16px on phones); stacked list items gap 8px; rows pad 8px 12px.
- **Targets:** controls are at least 40px tall, 44px on coarse pointers.

## Elevation & Depth

The system is flat and tone-layered. Paper sits under Sheet panels with a 1px hairline; Mist marks tracks, hover and past time; the navy rail is a field, not a raised layer. Shadows are reserved for things that really float, plus two small state cues.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 1px 2px oklch(0.25 0.03 262 / 8%), 0 16px 48px oklch(0.25 0.03 262 / 18%)`; dark: `0 1px 2px oklch(0 0 0 / 30%), 0 16px 48px oklch(0 0 0 / 45%)`): dialogs and popovers only, over a solid scrim of `oklch(0.2 0.03 262 / 55%)`.
- **Selected segment** (`0 0 0 1px var(--border), 0 1px 2px oklch(0.25 0.03 262 / 8%)`): the active item of a segmented control.
- **Live class** (`0 2px 8px oklch(0.47 0.15 262 / 14%)`): the class happening now, together with a 2px class edge on Sheet.

### Named Rules
**The Tone Not Shadow Rule.** Panels, cards, rows and pins never carry a resting shadow. Separate them with a Sheet-on-Paper step, a hairline or a tint.

## Shapes

Two radii do almost all the work: gently rounded controls (8px) and softer panels (14px). Small items inside dense grids (week blocks, week due chips, segmented-control items) tighten to 6px; the now-line time label is a 4px tag. The now-line head and the week-strip dots are circles. Borders are 1px; a live class doubles its edge to 2px. Class blocks always carry a full border on all four sides, never a coloured left stripe. The sign-in preview sheet rounds only its top corners and fades out at the bottom via a mask. Icons are Lucide outline icons at 16 to 20px, inheriting text colour.

## Components

The component philosophy is quiet and exact: controls are plain and well-sized, and the expressive moments (blue classes, amber deadlines, the now line) all live on the axis.

### Buttons
- **Shape:** gently rounded (8px), min height 40px (32px small, 48px large), 10px 16px padding, Atkinson 600.
- **Primary:** Sukolilo blue fill with near-white text. Used once per view for the main action ("Sign in with myITS", "See the sample dashboard").
- **Secondary:** Sheet fill, Control Edge border, Ink text (Today, Leave sample, Account in the phone header).
- **Ghost / Icon:** transparent, 40px square, for prev/next and icon actions; always with an accessible label.
- **Destructive:** Danger fill.
- **Hover / Focus:** colour transitions at 120ms on the ease-out curve; focus is a 2px Sukolilo blue outline offset 3px (rail-ink on the navy rail). Loading buttons show an inline spinner and `aria-busy`.
- **Text links as buttons:** "Show 1 more" and inline actions are blue, 600 to 700 weight, with a 1px underline offset 0.2em.

### Segmented Control
- **Style:** a Mist track (8px radius, 3px padding) holding Atkinson 600 0.875rem items (6px radius, 32px tall). The selected item becomes Sheet with a hairline ring and Ink text; unselected items are Ink Muted and darken on hover. Used for Day / Week.

### Week Strip
- Seven day buttons (initial over a numeral). Today's numeral is blue; the selected day fills Sukolilo blue with near-white text; a small dot below marks days with classes and a larger burnt-amber dot marks days with something due. Paired with prev / Today / next controls.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** Sheet on Paper; info tone uses Class Tint with no border.
- **Shadow Strategy:** none (see Tone Not Shadow).
- **Border:** 1px Hairline; danger tone uses a Danger border.
- **Internal Padding:** 24px (16px on phones).

### Inputs / Fields
- **Style:** Paper fill, Control Edge border, 8px radius, 44px min height, 10px 12px padding, 0.875rem text.
- **Focus:** 2px Sukolilo blue outline offset 3px.
- **Error / Disabled:** errors in Danger text below the field; disabled controls use a not-allowed cursor.

### Badges
- 8px radius, 2px 8px padding, Atkinson 600 0.8125rem, sentence case. Default is outlined; info is Class Tint with Class Ink; danger uses Danger.

### Navigation (Rail)
- A sticky full-height navy field, 240px wide: wordmark, then Today, Week, Due, Record and Services as 44px items (icon plus Atkinson 600 0.875rem in Rail Muted), then Account pinned at the bottom above a Rail Line divider. Hover fills Rail Line with Rail Ink text; the current item is a pale blue pill (Rail Active) with deep navy text. At mid widths it becomes an 88px icon rail with labels under icons; on phones a fixed bottom tab bar with all five sections. An attention dot in burnt amber, ringed in the rail colour, marks Account when a service needs reconnecting.

### Day Axis (signature)
- **Hour rules:** Hairline rules with tabular Ink Muted labels in a left gutter.
- **Class block:** Class Tint fill, full 1px Class Edge border, 8px radius, 8px 12px padding; title in Ink 700 0.875rem (two lines max), time and room in Class Ink 600 0.8125rem with a map-pin icon. Hover mixes 14% of the edge into the fill. Short classes collapse to one line.
- **Live class:** Sheet fill, 2px Class Edge, the live-class glow.
- **Ended class:** Mist fill, Hairline border, Ink Muted text.
- **Deadline pin:** Deadline Tint, a half-transparent Deadline Ink border that goes solid on hover, 8px radius, "Due 12:00" in Deadline Ink 700 over a one-line Ink title. Deadlines outside the visible hours list below the axis as due rows.
- **Now line:** a 2px burnt-amber rule with a 0.7rem circular head and a 4px-radius amber tag holding the time in tabular 700; dashed when now falls outside the visible hours. It moves with a 320ms ease-out transform.
- **Empty day:** a Paper-on-Sheet note with a short sentence and next steps, never a blank axis.

### Due List
- Deadline cards (Deadline Tint, 12px padding, 8px radius, faint Deadline Ink border): due time in Deadline Ink 700 0.8125rem, assignment title in Ink 600, course in Ink Muted 0.8125rem. Past-due cards switch to a Danger-tinted fill, Danger border and a Danger group heading.

### Record and Services
- Definition rows split by hairlines: label in Ink Muted 0.875rem on the left, value in Ink 700 tabular on the right with "of 129 taken" in muted 400. Service links are two-line rows (name, description) with an outward-arrow icon for links that leave the app; hover fills Mist and turns the name blue.

### Dialog
- Sheet, 1px Hairline, 14px radius, Overlay shadow over the navy scrim; Bricolage 600 1.75rem title above a hairline. Used for class and deadline details (a definition list plus the source link) and Account.

## Do's and Don'ts

### Do:
- **Do** draw any single day on the proportional hour axis, with classes at their real time and length, deadlines pinned at their due minute and a live now line.
- **Do** keep Sukolilo blue (`--primary`) to classes, actions, focus and today, and amber to deadlines and now.
- **Do** separate surfaces by tone: Sheet panels on Paper with a 1px Hairline, Mist for tracks and past time.
- **Do** use 8px radius for controls and 14px for panels; 6px only inside dense week grids.
- **Do** set every time and number in Atkinson with tabular figures.
- **Do** give every new colour role light, dark, high-contrast and forced-colours values and re-run `scripts/check-design-tokens.mjs` (4.5:1 text, 3:1 boundaries).
- **Do** label sample data as sample wherever it appears, including the sign-in preview.
- **Do** keep controls at 40px minimum height, 44px on coarse pointers, with a 2px focus outline offset 3px.

### Don't:
- **Don't** replace the axis with a greeting header plus a grid of equal stat cards or list cards.
- **Don't** add resting shadows to panels, cards, rows or pins; the overlay shadow is for dialogs and popovers.
- **Don't** use Bricolage below title size or for interface labels; small headings inside panels are Atkinson 600.
- **Don't** use uppercase labels, letter-spaced eyebrows above headings, middle-dot meta strings, or buttons with a trailing arrow glyph. An outward-arrow icon on a link that leaves the app is allowed.
- **Don't** mark classes with a thick coloured left stripe; class blocks carry a full 1px border.
- **Don't** introduce a second accent hue or use warm colours for anything that is not due or now.
- **Don't** bring back the retired pine, cream or Gloock serif look.
