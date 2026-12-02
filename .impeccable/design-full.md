---
name: MIA++
description: A graphite workspace that runs an ITS student's day as a departures board.
colors:
  bg: "oklch(0.992 0.002 265)"
  bg-sidebar: "oklch(0.971 0.003 265)"
  surface: "oklch(1 0 0)"
  surface-2: "oklch(0.968 0.003 265)"
  hover: "oklch(0.948 0.004 265)"
  active: "oklch(0.928 0.005 265)"
  line: "oklch(0.915 0.004 265)"
  line-strong: "oklch(0.865 0.005 265)"
  control-edge: "oklch(0.63 0.01 265)"
  fg: "oklch(0.205 0.008 265)"
  fg-muted: "oklch(0.475 0.012 265)"
  fg-faint: "oklch(0.62 0.01 265)"
  primary: "oklch(0.225 0.008 265)"
  primary-hover: "oklch(0.32 0.01 265)"
  primary-on: "oklch(0.99 0.002 265)"
  accent: "oklch(0.55 0.16 258)"
  accent-ink: "oklch(0.5 0.16 258)"
  accent-soft: "oklch(0.962 0.022 255)"
  accent-on: "oklch(1 0 0)"
  ring: "oklch(0.58 0.15 258)"
  danger: "oklch(0.53 0.19 25)"
  danger-on: "oklch(1 0 0)"
  danger-soft: "oklch(0.963 0.022 20)"
  warning: "oklch(0.52 0.11 80)"
  warning-soft: "oklch(0.968 0.04 85)"
  success: "oklch(0.5 0.12 155)"
  success-soft: "oklch(0.963 0.03 155)"
typography:
  display:
    fontFamily: "Geist Serif, ui-serif, Georgia, Times New Roman, serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Geist Serif, ui-serif, Georgia, Times New Roman, serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  lead:
    fontFamily: "Geist Serif, ui-serif, Georgia, Times New Roman, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.011em"
  time:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1
  meta:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  axis:
    fontFamily: "Geist, ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  plate:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  xs: "0.25rem"
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.75rem"
spacing:
  "0-5": "0.125rem"
  "1": "0.25rem"
  "1-5": "0.375rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
  "6": "1.5rem"
  "8": "2rem"
  "10": "2.5rem"
  "12": "3rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-on}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.75rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.75rem"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
  button-ghost:
    textColor: "{colors.fg-muted}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.75rem"
  button-ghost-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.fg}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.danger-on}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.75rem"
  icon-button:
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.sm}"
    size: "2rem"
  icon-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.fg}"
  segmented-track:
    backgroundColor: "{colors.hover}"
    rounded: "{rounded.md}"
    padding: "0.1875rem"
  segmented-option-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "1.625rem"
  toggle-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.sm}"
    height: "1.75rem"
    padding: "0 0.5rem 0 0.375rem"
  badge-neutral:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.xs}"
    height: "1.25rem"
    padding: "0 0.4375rem"
  badge-accent:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.xs}"
    height: "1.25rem"
    padding: "0 0.4375rem"
  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.5rem"
  nav-item:
    textColor: "{colors.fg-muted}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 0.5rem"
  nav-item-current:
    backgroundColor: "{colors.active}"
    textColor: "{colors.fg}"
  room-plate:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    typography: "{typography.plate}"
    rounded: "{rounded.xs}"
    padding: "0.125rem 0.375rem"
  departure-row:
    textColor: "{colors.fg}"
    height: "3.5rem"
    padding: "0.5rem 0.75rem"
  departure-row-next:
    backgroundColor: "{colors.accent-soft}"
  tooltip:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-on}"
    rounded: "{rounded.sm}"
    padding: "0.3125rem 0.5rem"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "1rem"
  overlay:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
---

# Design System: MIA++

## Overview

**Creative North Star: "The Day as a Departures Board"**

MIA++ reads like a station board for a student's day. Classes and deadlines run as rows of time, course line, room plate and live status; the next departure is lit in the accent blue, and the day is drawn to scale above the board with a live now cursor. Today, the five Schedule views, Assignments, Presensi and Record all reuse the same parts: course lines, mono plates, the accent and hairlines on graphite.

The world is quiet and dense like an operations tool. Graphite neutrals sit at hue 265 with almost no chroma, the sidebar sits one tone deeper than the content, and primary actions are set in ink. Colour has two jobs only: the accent (now, next, focus, selection) and the twelve muted course lines. It rejects the category default of a greeting over a grid of equal stat cards.

Frontmatter values are the light theme. [tokens.css](src/lib/styles/tokens.css) redefines the same names for dark (`data-theme="dark"`, chosen as System, Light or Dark), `prefers-contrast: more` and `forced-colors`. [check-design-tokens.mjs](scripts/check-design-tokens.mjs) verifies 408 contrast pairs across light, dark and both high-contrast themes (`bun run check:design`). The live catalog is `/design-system` ([+page.svelte](src/routes/design-system/+page.svelte)).

**Key Characteristics:**
- Graphite, flat and hairline-separated, with the sidebar one tone deeper.
- One calm accent blue (hue 258) for now, next, focus and selection.
- Twelve muted course lines: one hue and one short code per course, everywhere.
- Geist for UI, Geist Mono for plates and keys, tabular figures for every time.
- Time drawn to scale: ribbon segments, Gantt bars and grid blocks sit at their real start and length, and grow there from their start edge.
- Honest data state: sample, connecting, stale and failed are always visible.

## Colors

Graphite carries the structure; colour is spent only on the accent, status and course lines.

### Primary
- **Ink** (`primary`, `primary-hover`, `primary-on`): primary buttons, tooltips, the skip link and checked toggle boxes. Near-black in light and near-white in dark, never a hue.

### Secondary
- **Accent Blue** (`accent`; `accent-ink` for text, `accent-soft` for row tints, `ring` for focus): a calm blue at hue 258 (256 in dark, where `accent-on` is a deep blue-black). It marks the now line and its time label, the now cursors in Timeline and Week, the next and now departure rows, the Next tag, the live dot and its pulse, today's date chip and column or row tint, today's date in Agenda and Presensi, the current semester in Record, deadlines due soon, the text caret, `::selection` and the focus ring. The current place's icon, the `++` of the wordmark and the Today countdown are ink or muted, not accent.

### Tertiary
- **Course Lines** (derived, not fixed tokens): twelve muted hues from [courses.svelte.ts](src/lib/components/course/courses.svelte.ts), in slot order 210, 150, 340, 290, 190, 0, 130, 315, 170, 235, 110 and 85. The first nine run at full line chroma; slot 10 (235) is a muted slate at 0.6, and the warm yellows that close the set run at 0.85 (110) and 0.7 (85). Warm hues 20–70 and the accent's blue (240–275) are left out, so a course never reads as a state. Tones are computed in CSS from the hue and the theme variables `--cf-*`, `--ce-*`, `--ci-*` and `--cs-*` in [tokens.css](src/lib/styles/tokens.css), so no course colour is written out as a literal. Chroma is low in both themes (light: fill 0.026, edge 0.055, ink 0.085, solid 0.1; dark: fill 0.032, edge 0.06, ink 0.055, solid 0.085). Each line has four tones: fill (bar and block backgrounds), edge (borders, flag stems), ink (text on fill) and solid (tags, milestone diamonds). An element takes its line from the `.course-tone` class plus `--h`/`--cc` from `lineStyle(name)`.
- **Status** (`danger`, `warning`, `success`, each with a `-soft` tint): error toasts and the sign-out confirmation, services that need attention (warning is a dark gold at hue 80), and the connected check.

### Neutral
- **Window** (`bg`), **Sidebar** (`bg-sidebar`, one step deeper), **Raised** (`surface`: panels, boards, controls, overlays), **Sunken** (`surface-2`: grid heads, the ribbon track, dialog footers).
- **Hover** (`hover`) and **Selected** (`active`, the sliding sidebar marker).
- **Hairline** (`line`) for dividers and panel edges, **Divider** (`line-strong`) for secondary buttons, chips and plates, **Control Edge** (`control-edge`, 3:1) for inputs and check boxes.
- **Text** (`fg`), **Secondary Text** (`fg-muted`, 4.5:1 on every neutral), **Faint** (`fg-faint`, separators and decorative dots only, never words).

### Named Rules
**The One Accent Rule.** Blue means now, next, focus or selection. It never decorates, never marks a category or a place and never fills a primary button.

**The Line Rule.** A course keeps one hue and one code on every surface. Hues are handed out in name order, so up to twelve courses on screen never collide; course hues never carry status, and status colours never mark a course.

**The Ink Action Rule.** The strongest action on a screen is ink, not colour.

## Typography

**Display Font:** Geist Serif (self-hosted, one 400 weight, with ui-serif and Georgia fallbacks)
**Body Font:** Geist (self-hosted variable, with ui-sans-serif and system-ui fallbacks)
**Label/Mono Font:** Geist Mono (self-hosted variable, with ui-monospace and Consolas fallbacks)

**Character:** One neutral grotesque at small sizes and 500–600 weights does the work. The mono is a material, used like an engraved plate, not as a code font. Geist Serif, from the same family, gives page titles and the item in view a calmer, editorial voice; it has one weight and is never bolded. Geist and Geist Mono were set by the user's brief, and Geist Serif came from their later type references.

### Hierarchy
- **Display** (Geist Serif 400, 32px): the sign-in headline only.
- **Heading** (Geist Serif 400, 20px): desktop page titles.
- **Figure** (600, 24px, tabular): countdowns, IPK and attendance figures.
- **Lead** (Geist Serif 400, 24px): the one item a view is about (the Today lead, the selected deadline or course, sheet titles) and phone page titles.
- **Title** (600, 16px): panel and dialog titles; **Time** is the same size, tabular, for departure times.
- **Body** (400, 14px, 1.5): default text; list titles at 500.
- **Control** (500, 13px): buttons, nav items, segmented options, notices and status lines.
- **Meta** (12px): sub-lines, end times, badges, tooltips and toggle chips.
- **Axis** (11px): hour labels, counts, tab-bar labels and the Next tag.
- **Plate** (Geist Mono 500, 12px): room plates. Course codes and keycaps are also Geist Mono.

Sans headings use 600 weight, 1.25 line height, -0.011em tracking and balanced wrapping; serif headings use 400, 1.2 and -0.01em. The scale is fixed rem (11/12/13/14/16/20/24/32) and never fluid.

### Named Rules
**The Tabular Clock Rule.** Every time, date, count and figure uses tabular numerals (`<time>` or `.num`), so columns of times line up like a board.

**The Plate Rule.** Geist Mono appears only on room plates, course codes and keycaps.

**The Serif Title Rule.** Geist Serif, at 400 only, names the page and the one item a view is about; figures, labels and controls stay in Geist.

## Layout

- 4px spacing scale; the page gutter is 24px on desktop and 16px on phones.
- Desktop: a sticky 15rem sidebar that collapses with `[` to a 3.25rem icon rail; between 48rem and 64rem it is always the rail. The page header is a sticky 3.25rem row (translucent window colour with a backdrop blur), with an optional toolbar row beneath ([PageHeader.svelte](src/lib/workspace/shell/PageHeader.svelte)).
- Today: a main column plus a sticky 19rem right rail, up to 82rem wide; the rail stacks under the main column below 72rem.
- Below 48rem: no sidebar. A 3rem top bar (brand, search, account) and a fixed five-tab bottom bar take over ([MobileNav.svelte](src/lib/workspace/shell/MobileNav.svelte)), the page header becomes static with a 20px title, and the event sheet becomes a bottom sheet.
- Breakpoints 40/48/64/80rem come from the Tailwind theme bridge in [app.css](src/lib/styles/app.css). Coarse pointers raise small and medium controls to 40px targets. The layout works at 375px.

## Elevation & Depth

The page is flat. Depth comes from tonal steps (window, the deeper sidebar, raised surfaces, sunken heads) and 1px hairlines. Full shadows belong to what floats above the page. The dark theme uses deeper black shadows with a faint inset light edge.

### Shadow Vocabulary
- **Seat** (`--shadow-xs`): a 1px seat under primary and secondary buttons, the segmented thumb, the sidebar search field and ribbon flags.
- **Popover** (`--shadow-popover`): tooltips, menus, toasts, and a calendar bar or block lifted on hover.
- **Dialog** (`--shadow-dialog`): dialogs, sheets and the command menu, over `--scrim`.

### Named Rules
**The Grounded Page Rule.** Panels, boards and grids never cast a shadow at rest. Anything that does not float is separated by a hairline or a tone.

## Shapes

Four radii: `xs` 4px (tags, plates, badges, keycaps, ribbon segments), `sm` 6px (buttons, inputs, nav items, chips, calendar bars), `md` 8px (menus, notices, the segmented track, large buttons, toasts) and `lg` 12px (panels, boards, calendar frames, dialogs, sheets). Only dots, the meter and today's date chip are fully round. Borders are 1px hairlines, and keycaps have a 1.5px bottom edge. Recurring geometry: the to-scale bar, the round deadline flag with a stem, the rotated milestone diamond, and 135° hatching over time already past.

## Components

All primitives live in [src/lib/components/ui](src/lib/components/ui); course parts are in [src/lib/components/course](src/lib/components/course).

### Buttons
- **Shape:** 6px radius (8px at `lg`), with heights of 28, 32 and 40px for `sm`, `md` and `lg`.
- **Variants:** primary (ink, seat shadow), secondary (the default: raised surface, Divider border), ghost (muted text) and danger (sign-out confirmation). Hover moves to `primary-hover` or the Hover tint. A press scales the button to 0.98, disabled is 50% opacity, and `loading` swaps the icon for a spinner with `aria-busy`. An `accent` variant exists in the primitive, but only the catalog shows it; no product surface uses it.
- **IconButton:** a square ghost button (24, 32 or 40px). Its required label is also its tooltip, which shows any shortcut keys.

### Chips
- **Segmented:** single choice as a radio group with arrow keys, in `pill` (Hover track, raised thumb) or `tabs` (2px ink underline) style. The indicator slides to the chosen option.
- **ToggleChip:** an on/off filter. A box that fills with ink and a bold check carries the state, not colour alone; the check pops in. Schedule's Classes and Deadlines filters use it.
- **Badge:** 20px tall, Meta at 500, in neutral, accent, danger, warning or success on `-soft` tints, with an optional dot or 12px icon.
- **CourseTag:** the line bullet, a code such as RPL, IMK or KEW in Geist Mono semibold on the line's solid tone. A code is the initials of significant words (Indonesian and English stopwords dropped, numerals and roman numerals kept, at most four letters), or the first three letters of a one-word name.

### Cards / Containers
- **Panels and boards:** raised surface, hairline, 12px radius, 16px padding, no shadow. The Today rail separates blocks with hairlines, not boxes.
- **Notice:** an inline status line with an 8px radius, a `-soft` tint with a 22% tone border, a fill-weight icon and one recovery action (Reconnect or Try again).
- **EmptyState:** a duotone icon (32px, or 24px compact), a title, one sentence of why, and one action.

### Inputs / Fields
- **SearchField:** 32px tall, Control Edge border, 6px radius and a 14px magnifier, with an optional key hint. Escape clears it.
- **Focus:** fields turn the border `ring` with a 3px glow at 18%. Everything else gets a 2px `ring` outline at a 2px offset on `:focus-visible`.

### Navigation
- **Places** ([workspace.svelte.ts](src/lib/workspace/workspace.svelte.ts)): Today `/dashboard`, Schedule `/schedule` (Timeline/Gantt, Week, Day, Month, Agenda), Assignments `/assignments`, Presensi `/presensi` and Record `/record`.
- **Sidebar** ([Sidebar.svelte](src/lib/workspace/shell/Sidebar.svelte)): brand, search (Ctrl/⌘K), the five places, then sync status and account. Items are 32px in muted Control type; the current place gets a sliding Selected marker and a fill icon in ink. Assignments shows how many are due in seven days, and the rail shows tooltips with keys.
- **Tab bar (phones):** the five places, with 20px icons over 11px labels; the current icon is fill and ink.
- **Shortcuts** (the workspace layout, `src/routes/(app)/+layout.svelte`): Ctrl/⌘K opens the command menu; G then T, S, A, P or R goes to a place; `[` toggles the sidebar; `?` lists shortcuts. Schedule adds T (today), J/K (previous and next) and L/W/D/M/A (views); Assignments adds `/` to focus search.
- **Event details** open in a 26rem side sheet ([Sheet.svelte](src/lib/components/ui/Sheet.svelte)), which becomes a bottom sheet below 48rem.

### Departures Board
[Departures.svelte](src/lib/workspace/today/Departures.svelte) has Time, Course, Room and Status columns, with 56px rows separated by hairlines. The time uses Time type with the end time beneath, then the course tag, title and sub-line, the room plate, and a right-aligned status. The next row gets the `accent-soft` tint, a Next tag and `accent-ink` status. The now row gets the same tint, a live dot with a 3px halo that pulses twice, and a 2px accent elapsed bar along its bottom edge. Done rows fade to 55% opacity. Deadlines carry a fill flag and read "Due in …", then "Passed". Below 40rem, status moves under the course. A `dense` variant serves rails.

### Day Ribbon and Time Grids
- [DayRibbon.svelte](src/lib/workspace/today/DayRibbon.svelte): a 36px sunken track with hour ticks. Classes are course-tone segments at their real start and length, labelled by room in mono. Deadlines are round flags on stems, past time is hatched, and a 2px accent now cursor carries the time.
- [Timeline.svelte](src/lib/workspace/schedule/Timeline.svelte) (Gantt): one row per day with hours across, bars in lanes, deadline milestones as diamonds, today's row tinted, and an accent now line with a dot.
- [WeekGrid.svelte](src/lib/workspace/schedule/WeekGrid.svelte) (Week and Day): hours down, a due strip above, blocks in lanes, and today's date in an accent chip.

### Icons
Phosphor only, through `<Icon>` ([Icon.svelte](src/lib/components/ui/Icon.svelte)), with names and weights registered in [phosphor-icons.mjs](scripts/phosphor-icons.mjs) and geometry inlined at build time from Phosphor's official core package. Use regular by default, fill for the current place and live status, duotone for empty states, and bold only for the check mark and the loading notch. Sizes: 16px by default, 20px for navigation (sidebar and tab bar), 24–32px for empty states, and 12–14px inside badges, flags and small controls.

### Motion
The grammar lives in the "Motion grammar" section of [app.css](src/lib/styles/app.css); overlay keyframes are applied in [overlays.css](src/lib/styles/overlays.css).

- **Reduced motion by distance.** Every distance is multiplied by `--move`, which is 1 by default and 0 under `prefers-reduced-motion`. Movement disappears; fades and colour feedback remain. Under reduced motion, transitions keep only colour, background-color, border-color, opacity, box-shadow and outline-color, the skeleton and pulses stop, and staggered entrances lose their delays.
- **Time drawn to scale (the focal moment).** A class block reveals from its start edge to its real length with a clip-path inset, at full opacity so its label is never squashed. Horizontal bars and ribbon segments (`.grow-x`) take 480ms and vertical blocks (`.grow-y`) 420ms, each delayed 60ms + min(i, 8) × 30ms with `backwards` fill. Deadlines land after the classes (`.drop-in`, 320ms, delayed 200ms + min(i, 8) × 30ms). Now cursors land in place with a fade and a 6px drop and no scale (`.cursor-in`). The whole sequence settles within about 800ms.
- **Lists** (`.enter`): rows rise 6px over 320ms, staggered 32ms × min(i, 10).
- **Live:** the live dot (`.pulse`) and the now heads pulse twice over 1.6s, then hold still.
- **Schedule periods** slide in from 0.4 opacity and 20px in the direction of travel. Stepping periods does not regrow blocks; switching views does.
- **Figures** count up over 700ms with a Svelte `Tween` ([CountUp.svelte](src/lib/components/ui/CountUp.svelte)); under reduced motion the duration is 0 and assistive technology reads only the final value.
- **The IPS line** draws with stroke-dashoffset, each semester's point lands as the line reaches it, and the wash under it and the IPK reference fade in after.
- **Controls:** buttons press to 0.98 scale; filter-chip checks pop in.
- **Routes** fly in 6px over 220ms.
- **Overlays** pop in (tooltips, menus, dialogs), and sheets slide in from their edge (the right, or the bottom on phones); under reduced motion both are a fade.
- **Hover and state** keep the duration scale: 100ms (hover and colour), 160ms (overlay entry, notices) and 240ms (indicators, sidebar width, sheet entry) on `--ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`); `--ease-in-out` handles sheet exit and the skeleton sweep. The segmented and sidebar indicators slide between choices, and live measures (meter fill, now cursor, elapsed bar) glide.

## Do's and Don'ts

### Do:
- **Do** give every course mark (tag, bar, block, flag, swatch) its line through `.course-tone` and `lineStyle(name)`, and call `registerCourses` with the courses on screen.
- **Do** use tokens through CSS variables or the Tailwind bridge (`bg-surface`, `text-fg-muted`), add each new colour pair to `check-design-tokens.mjs`, and keep `bun run check:design` passing.
- **Do** set every time and figure in tabular numerals and every room in a mono plate.
- **Do** register an icon name and weight in `phosphor-icons.mjs` before using it.
- **Do** draw one value per semester as straight segments with a point per semester, never a smoothed curve; mark a reference such as the IPK with a dashed line named in the legend, and label only the latest, best and lowest values (the hover card and the screen-reader table carry the rest).
- **Do** pair every colour state with text or a glyph (the Next tag, the check box, the live dot with "In progress") so it survives forced colours.
- **Do** label sample data as sample, call an elapsed deadline "Passed", and say when data is stale along with how to recover.
- **Do** multiply every motion distance by `--move`, so reduced motion keeps the fade and drops the movement.

### Don't:
- **Don't** use the accent blue for decoration, categories, charts, navigation or primary buttons.
- **Don't** give a course a hue in the accent's blue range (240–275) or the warm range 20–70.
- **Don't** colour a course with a status colour or a status with a course hue.
- **Don't** put a shadow on a resting panel, board or grid; use a hairline or a tone.
- **Don't** add type sizes, radii or durations outside the scales and the motion grammar, or type that scales with the viewport.
- **Don't** use icons from another set, an icon font or emoji.
- **Don't** write "Overdue". Show "Not submitted" or "Submitted" only when Classroom reported the assignment's status (read from the assignment page); when it did not, show no status rather than a guess.
