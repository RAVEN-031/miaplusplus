---
version: 1
slug: "src-routes-app-dashboard-page-svelte"
primary_target: "src/routes/(app)/dashboard/+page.svelte"
related_targets: ["src/routes/login/+page.svelte","src/routes/(app)/schedule/+page.svelte","src/routes/(app)/assignments/+page.svelte","src/routes/(app)/presensi/+page.svelte","src/routes/(app)/record/+page.svelte"]
---

# Workspace and sign-in

Scope: the signed-in workspace (`/dashboard` Today, `/schedule`, `/assignments`, `/presensi`, `/record`, all Operate) and `/login` (Operate: one task, sign in). Audience and job: see PRODUCT.md. Tasks: know what's next, where, and what's due; plan the week; check attendance and progress. States: sample (browser), connecting, connected, failed per service, stale refresh, empty day, empty filter.

## Direction contract

THESIS: The day as a departures board. Today's classes and deadlines run as rows of time, course line, room plate and live status, with the next departure lit in the accent blue and the day drawn to scale above it. This refuses the category default of a greeting plus a grid of equal stat cards.

OWN-WORLD: Graphite neutrals (hue 265, near-zero chroma), sidebar one tone deeper than the content, ink-set primary buttons, one calm blue accent (hue 258) for now, next, focus and selection; no orange anywhere. Twelve muted course "line" hues give every course one colour and one short code (RPL, IMK) on every surface. Geist for text, Geist Mono for room plates and keys, tabular figures for times. Hairline borders, 4/6/8/12 radii, shadows only on overlays. Motion: classes grow from their start to their real length, lists rise in a capped stagger, periods slide the way you travel; reduced motion keeps fades and drops movement.

STORY: Within a second the student sees what is on now or next, where, and what is due. They open any item in a side peek with its source link, switch to Schedule to plan (Timeline/Gantt, Week, Day, Month, Agenda), work through Assignments, check Presensi per course, and read IPK, SKS and SKEM in Record.

FIRST VIEWPORT: Desktop has a collapsible graphite sidebar (Search ⌘K, five places, sync status, account). Today's main column holds the lead panel (current or next class with countdown, then the to-scale day ribbon with the now cursor), the departures board, then Tomorrow with a link to plan the week in Schedule; the right rail holds Due this week, Announcements and Attendance. Today ends at tomorrow: the week belongs to Schedule and academic progress to Record. Phones get a slim top bar, the same column stacked, and a five-tab bottom bar. Login: sign-in column left, a credited ITS campus photo right, one per theme and graded into the graphite palette: Gedung Litbang ITS in muted daylight for light mode (CC BY-SA 2.0), the ITS Library at night, its amber light cooled, for dark mode (CC BY-SA 4.0).

FORM: Transit departure board, candidate 4 of 7 on the grounded list, seed:cf00c75080998ff9.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
