<script lang="ts">
  import { toast } from "svelte-sonner";
  import registry from "virtual:phosphor-icons";
  import AppearanceMenu from "$lib/components/AppearanceMenu.svelte";
  import Brand from "$lib/components/Brand.svelte";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import {
    lineStyle,
    registerCourses,
  } from "$lib/components/course/courses.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import Dialog from "$lib/components/ui/Dialog.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon, { type IconName } from "$lib/components/ui/Icon.svelte";
  import IconButton from "$lib/components/ui/IconButton.svelte";
  import Kbd from "$lib/components/ui/Kbd.svelte";
  import Meter from "$lib/components/ui/Meter.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
  import SearchField from "$lib/components/ui/SearchField.svelte";
  import Segmented from "$lib/components/ui/Segmented.svelte";
  import Sheet from "$lib/components/ui/Sheet.svelte";
  import Spinner from "$lib/components/ui/Spinner.svelte";
  import ToggleChip from "$lib/components/ui/ToggleChip.svelte";

  const surfaces = [
    ["--bg", "Window"],
    ["--bg-sidebar", "Sidebar"],
    ["--surface", "Raised"],
    ["--surface-2", "Sunken"],
    ["--hover", "Hover"],
    ["--active", "Selected"],
    ["--line", "Hairline"],
    ["--line-strong", "Divider"],
    ["--control-edge", "Control edge"],
  ];
  const inks = [
    ["--fg", "Text"],
    ["--fg-muted", "Secondary text"],
    ["--primary", "Primary action"],
    ["--accent", "Accent"],
    ["--accent-soft", "Accent tint"],
    ["--danger", "Danger"],
    ["--warning", "Warning"],
    ["--success", "Success"],
  ];
  const type = [
    ["--text-2xl", "32 / Sign-in headline"],
    ["--text-xl", "24 / Figures"],
    ["--text-lg", "20 / Lead, sheet title"],
    ["--text-md", "16 / Page and panel titles"],
    ["--text-base", "14 / Body, list titles"],
    ["--text-sm", "13 / Controls, secondary"],
    ["--text-xs", "12 / Meta"],
    ["--text-2xs", "11 / Axis labels"],
  ];
  const courses = [
    "Rekayasa Perangkat Lunak",
    "Probabilitas dan Statistika",
    "Jaringan Komputer",
    "Interaksi Manusia dan Komputer",
    "Basis Data Lanjut",
    "Kecerdasan Buatan",
    "Keamanan Informasi",
    "Bahasa Inggris",
  ];
  const names = Object.keys(registry) as IconName[];
  $effect.pre(() => registerCourses(courses));

  let view = $state("week");
  let filter = $state("all");
  let classes = $state(true);
  let deadlines = $state(false);
  let query = $state("");
  let dialog = $state(false);
  let sheet = $state(false);
</script>

<svelte:head><title>Design system · MIA++</title></svelte:head>

<div class="page">
  <header class="top">
    <Brand />
    <span class="title">Design system</span>
    <AppearanceMenu />
  </header>

  <main>
    <section>
      <h2>Surfaces and ink</h2>
      <p class="lead">
        Graphite neutrals separate the window, sidebar and raised surfaces by
        tone. One signal colour marks now, next and focus. Primary actions are
        set in ink.
      </p>
      <div class="swatches">
        {#each [...surfaces, ...inks] as [token, label] (token)}
          <div class="swatch">
            <span class="chip" style:background={`var(${token})`}></span>
            <span class="name">{label}</span>
            <code>{token}</code>
          </div>
        {/each}
      </div>
    </section>

    <section>
      <h2>Course lines</h2>
      <p class="lead">
        Each course keeps one hue and one code on every surface: bars, blocks,
        deadlines and attendance. Hues are assigned in name order, so up to
        twelve courses never share a colour.
      </p>
      <div class="lines">
        {#each courses as course (course)}
          <div class="line-row course-tone" style={lineStyle(course)}>
            <CourseTag name={course} />
            <span class="block">{course}</span>
            <span class="pin"><Icon name="flag" weight="fill" size={12} /></span
            >
          </div>
        {/each}
      </div>
    </section>

    <section>
      <h2>Type</h2>
      <p class="lead">
        Geist for everything, Geist Mono for room codes and keys, tabular
        figures for times.
      </p>
      <div class="type">
        {#each type as [token, label] (token)}
          <div class="type-row">
            <span style:font-size={`var(${token})`}
              >Rekayasa Perangkat Lunak 07:30</span
            >
            <code>{label}</code>
          </div>
        {/each}
      </div>
    </section>

    <section>
      <h2>Icons</h2>
      <p class="lead">
        Phosphor only. Regular for controls, fill for the current place and live
        status, duotone for empty states, bold for the check mark. 16 compact,
        20 navigation, 24 prominent.
      </p>
      <div class="icons">
        {#each names as name (name)}
          <span class="glyph" title={name}><Icon {name} size={20} /></span>
        {/each}
      </div>
      <div class="weights">
        <span><Icon name="calendar-dots" size={24} /> Regular</span>
        <span><Icon name="calendar-dots" size={24} weight="fill" /> Fill</span>
        <span
          ><Icon name="calendar-dots" size={24} weight="duotone" /> Duotone</span
        >
        <span><Icon name="check" size={24} weight="bold" /> Bold</span>
      </div>
    </section>

    <section>
      <h2>Actions</h2>
      <div class="row">
        <Button variant="primary">Primary</Button>
        <Button>Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="danger" icon="sign-out">Log out</Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div class="row">
        <Button size="sm" icon="arrows-clockwise">Small</Button>
        <Button size="lg" variant="primary" iconRight="arrow-right"
          >Large</Button
        >
        <IconButton
          icon="sidebar-simple"
          label="Collapse sidebar"
          keys={["["]}
        />
        <IconButton
          icon="magnifying-glass"
          label="Search"
          keys={["Ctrl", "K"]}
        />
        <Kbd keys={["G", "T"]} />
        <Spinner />
      </div>
    </section>

    <section>
      <h2>Selection and filters</h2>
      <div class="row">
        <Segmented
          bind:value={view}
          label="View"
          options={[
            { value: "timeline", label: "Timeline" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
        />
        <ToggleChip bind:pressed={classes}>Classes</ToggleChip>
        <ToggleChip bind:pressed={deadlines}>Deadlines</ToggleChip>
      </div>
      <div class="row">
        <Segmented
          bind:value={filter}
          variant="tabs"
          label="Filter"
          options={[
            { value: "all", label: "All", count: 12 },
            { value: "upcoming", label: "Upcoming", count: 5 },
            { value: "past", label: "Passed", count: 7 },
          ]}
        />
        <div style="width: 16rem">
          <SearchField
            bind:value={query}
            label="Filter"
            placeholder="Filter assignments"
            shortcut="/"
          />
        </div>
      </div>
    </section>

    <section>
      <h2>Status</h2>
      <div class="row">
        <Badge>Neutral</Badge>
        <Badge tone="accent" dot>Due in 3 h</Badge>
        <Badge tone="success" icon="seal-check">Approved</Badge>
        <Badge tone="warning" dot>Not started</Badge>
        <Badge tone="danger" dot>Needs revision</Badge>
      </div>
      <div class="stack">
        <Notice tone="warning">
          Classroom needs to reconnect before deadlines can load.
          {#snippet action()}<Button size="sm" icon="arrows-clockwise"
              >Reconnect</Button
            >{/snippet}
        </Notice>
        <Notice tone="neutral"
          >Your regular MIA timetable is placed on the current week only.</Notice
        >
        <Meter
          value={108}
          max={144}
          label="SKS earned"
          valueText="108 of 144 SKS"
        />
        <div class="skeleton-demo">
          <span class="skeleton" style="width: 40%; height: 1rem"></span>
          <span class="skeleton" style="width: 70%; height: 1rem"></span>
        </div>
      </div>
      <div class="empty-frame">
        <EmptyState icon="calendar-check" title="Nothing due">
          No upcoming Classroom deadlines in the next six weeks.
        </EmptyState>
      </div>
    </section>

    <section>
      <h2>Overlays</h2>
      <div class="row">
        <Button onclick={() => (dialog = true)}>Open dialog</Button>
        <Button onclick={() => (sheet = true)}>Open sheet</Button>
        <Button onclick={() => toast.success("Data refreshed.")}
          >Show toast</Button
        >
        <Button
          onclick={() =>
            toast.error("Could not open the link in your browser.", {
              description:
                "Check that a default browser is set, then try again.",
            })}>Show error toast</Button
        >
      </div>
    </section>
  </main>
</div>

<Dialog
  bind:open={dialog}
  title="Log out of MIA++?"
  description="This ends your myITS session on this device."
>
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (dialog = false)}>Cancel</Button>
    <Button variant="danger" onclick={() => (dialog = false)}>Log out</Button>
  {/snippet}
</Dialog>

<Sheet bind:open={sheet} title="Probabilitas dan Statistika">
  {#snippet header()}<CourseTag name="Probabilitas dan Statistika" /> Class{/snippet}
  <p class="lead">A sheet peeks at one item without leaving the page.</p>
</Sheet>

<style>
  .page {
    min-height: 100dvh;
  }
  .top {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: 3.25rem;
    padding: 0 var(--space-6);
    border-bottom: 1px solid var(--line);
    background: var(--bg);
  }
  .title {
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .top :global(:last-child) {
    margin-inline-start: auto;
  }
  main {
    display: grid;
    gap: var(--space-10);
    max-width: 64rem;
    padding: var(--space-8) var(--space-6) var(--space-12);
  }
  section {
    display: grid;
    gap: var(--space-4);
  }
  h2 {
    margin: 0;
    font-size: var(--text-md);
  }
  .lead {
    max-width: 65ch;
    margin: calc(var(--space-2) * -1) 0 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: var(--space-3);
  }
  .swatch {
    display: grid;
    gap: var(--space-1);
    font-size: var(--text-xs);
  }
  .chip {
    height: 3rem;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
  }
  .name {
    font-weight: 500;
  }
  code {
    color: var(--fg-muted);
    font-size: var(--text-2xs);
  }
  .lines {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
    gap: var(--space-2);
  }
  .line-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .block {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    padding: var(--space-1-5) var(--space-2);
    border: 1px solid var(--course-edge);
    border-radius: var(--radius-sm);
    background: var(--course-fill);
    color: var(--course-ink);
    font-size: var(--text-xs);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pin {
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border: 1px solid var(--course-edge);
    border-radius: 50%;
    color: var(--course-ink);
  }
  .type {
    display: grid;
    border-top: 1px solid var(--line);
  }
  .type-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--line);
  }
  .type-row span {
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .icons {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(2.5rem, 1fr));
    gap: var(--space-1);
  }
  .glyph {
    display: grid;
    place-items: center;
    height: 2.5rem;
    border-radius: var(--radius-sm);
    color: var(--fg-muted);
  }
  .glyph:hover {
    background: var(--hover);
    color: var(--fg);
  }
  .weights,
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }
  .weights span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
  }
  .stack {
    display: grid;
    gap: var(--space-3);
    max-width: 40rem;
  }
  .skeleton-demo {
    display: grid;
    gap: var(--space-2);
  }
  .empty-frame {
    max-width: 40rem;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
</style>
