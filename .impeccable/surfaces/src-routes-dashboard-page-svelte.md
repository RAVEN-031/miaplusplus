---
version: 1
slug: "src-routes-dashboard-page-svelte"
primary_target: "src/routes/dashboard/+page.svelte"
related_targets: ["src/routes/login/+page.svelte"]
---

# Dashboard and sign-in

Scope: `/dashboard` (Operate) and `/login` (Operate: one task, sign in). Audience and job: see PRODUCT.md. Task: know what's next, where, and what's due; plan the week. States: sample (browser), connecting, connected, failed per service, stale refresh, empty day.

## Direction contract

THESIS: The student's day, drawn to scale. Today's classes sit on a vertical hour axis at their real start and length, with a live now line and deadlines pinned at their due time. This replaces the category default of a greeting header plus a grid of equal stat cards and list cards.

OWN-WORLD: A cool, blue-tinted paper ground (OKLCH, hue about 258) with one "Sukolilo blue" accent for classes, actions and focus. A pale class tint with a full-border class edge. Amber deadline tint and ink, and a burnt-amber now line. Bricolage Grotesque for headings and the wordmark only; Atkinson Hyperlegible Next for everything else, with tabular figures for times. Radii are 8 for controls and 14 for panels. Surfaces are separated by tone, not shadow. No eyebrows, uppercase labels, middle-dot meta strings or arrow-suffixed buttons.

STORY: Within a second the student sees where they are in the day, which class is next and where, and what's due. They open any block for details and the source link, switch to Week to plan, and see Record and Services in a quiet side column.

FIRST VIEWPORT: Desktop has a navy rail on the left, the shell's committed colour field (wordmark, Today, Week, Due, Record, Services, then Account at the bottom). The centre column holds the date heading, a Day/Week segmented control, the week strip and prev/Today/next controls, then the hour axis filling the rest of the height with the now line visible. The right column holds Due soon, then Record. Mobile has a bottom tab bar with all five sections, Account (or Leave sample) in the page header, and the axis full width under the date heading. Login: the left column holds the wordmark, a headline and the primary "Sign in with myITS" button; the right column holds a live sample DayAxis labelled as sample.

FORM: The time axis is item 1 of 1 on the list: a calendar day view treated as the product's signature. seed: none (pinned). Pinned in the user-approved plan: "Direction: 'The day, drawn to scale' … A vertical hour axis shows today's classes as blocks at their real times and lengths, with a live now line moving down it."

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
