<script lang="ts">
  import { locale, serviceMessage, t } from "$lib/i18n/locale.svelte";
  import { page } from "$app/state";
  import { prefersReducedMotion } from "svelte/motion";
  import { MediaQuery } from "svelte/reactivity";
  import { slide } from "svelte/transition";
  import CourseListItem from "$lib/components/course/CourseListItem.svelte";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import SearchField from "$lib/components/ui/SearchField.svelte";
  import { isTyping } from "$lib/workspace/keys";
  import {
    changedLabel,
    filterMaterials,
    isRecent,
    lastChange,
    latestBuckets,
    latestRows,
    materialCount,
    materialLook,
    materialRows,
    rowUpdatedAt,
    sampleMaterials,
    type CourseMaterials,
    type LatestBucket,
    type MaterialRow,
    type MaterialSection,
  } from "$lib/workspace/materials/materials";
  import PageHeader from "$lib/workspace/shell/PageHeader.svelte";
  import SyncNotices from "$lib/workspace/shell/SyncNotices.svelte";
  import { getWorkspace } from "$lib/workspace/workspace.svelte";

  const ws = getWorkspace();
  /** The same width as Presensi, where a detail pane sits beside the list. */
  const wide = new MediaQuery("(min-width: 64rem)");
  $effect(() => ws.ensureMaterials());

  type Selection = "latest" | number;
  const selectionKey = "miaplusplus.materials.selection";
  function savedSelection(): Selection | undefined {
    try {
      const raw = localStorage.getItem(selectionKey);
      if (raw === "latest") return "latest";
      const id = raw ? Number(raw) : NaN;
      return Number.isFinite(id) ? id : undefined;
    } catch {
      return undefined;
    }
  }
  /** On a phone, nothing is open until a course is tapped (as Presensi). */
  let chosen = $state<Selection | null | undefined>(savedSelection());
  let query = $state("");
  let search = $state<HTMLInputElement>();

  // A link to one course (a class's sheet, the command menu) opens it.
  $effect(() => {
    const id = Number(page.url.searchParams.get("course") ?? NaN);
    if (Number.isFinite(id)) chosen = id;
  });

  function toggle(next: Selection) {
    chosen = !wide.current && selected === next ? null : next;
    try {
      if (chosen !== null) localStorage.setItem(selectionKey, String(chosen));
    } catch {
      // Only a convenience; the first course is a fine default.
    }
  }

  const data = $derived(ws.demo ? sampleMaterials() : ws.materials.data);
  const courseName = (course: CourseMaterials) => ws.classroomName(course.name);
  const courses = $derived(data?.courses ?? []);
  /** Courses with something posted, in Classroom's order. */
  const posted = $derived(courses.filter((course) => course.sections.length));
  /** Courses whose lecturers have posted nothing yet. */
  const empty = $derived(courses.filter((course) => !course.sections.length));

  /** The open course or Latest; beside the list, never nothing. */
  const selected = $derived.by((): Selection | null => {
    if (chosen === null)
      return wide.current ? (posted[0]?.id ?? "latest") : null;
    if (chosen === "latest") return "latest";
    if (chosen !== undefined && courses.some((course) => course.id === chosen))
      return chosen;
    return wide.current ? (posted[0]?.id ?? "latest") : null;
  });
  const selectedCourse = $derived(
    typeof selected === "number"
      ? courses.find((course) => course.id === selected)
      : undefined,
  );

  const searching = $derived(query.trim().length > 0);
  const matches = $derived(filterMaterials(posted, query, courseName));
  const matchTotal = $derived(
    matches.reduce((n, course) => n + materialCount(course), 0),
  );
  const latest = $derived(latestBuckets(latestRows(posted), ws.today));
  const total = $derived(posted.reduce((n, c) => n + materialCount(c), 0));
  const newest = $derived(lastChange(posted));
  const loading = $derived(
    !ws.demo && !data && !ws.materials.error && ws.classroomState !== "failed",
  );

  const when = (seconds: number) =>
    changedLabel(seconds, ws.today, locale.language);
  const exact = (seconds: number) =>
    new Intl.DateTimeFormat(locale.language === "id" ? "id-ID" : "en-GB", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(seconds * 1000);

  function summary(count: number, changed: number | null) {
    return changed === null
      ? t(count === 1 ? "{count} item" : "{count} items", { count })
      : t(
          count === 1
            ? "{count} item, last changed {date}"
            : "{count} items, last changed {date}",
          { count, date: when(changed) },
        );
  }

  function bucketTitle(bucket: LatestBucket) {
    if (bucket.id === "recent") return t("Last 7 days");
    if (bucket.id === "earlier") return t("Earlier");
    // Undated means "saved before the course began" only where Classroom
    // gave that course's times.
    return bucket.items.every(({ course }) => course.dated)
      ? t("Before this semester")
      : t("No date");
  }

  /** A section named after its only material says nothing new. */
  function sectionHeading(section: MaterialSection) {
    const title = section.title.trim().toLowerCase();
    return (
      !!title &&
      !(
        section.materials.length === 1 &&
        section.materials[0].name.trim().toLowerCase() === title
      )
    );
  }

  const rowKey = (row: MaterialRow) =>
    row.kind === "set" ? `set-${row.variants[0].material.id}` : row.material.id;

  function onkeydown(event: KeyboardEvent) {
    if (
      event.key === "/" &&
      !isTyping(event) &&
      !ws.keyLeader &&
      !ws.checkInOpen &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      search?.focus();
    }
  }
</script>

<svelte:window {onkeydown} />

<!-- One material, or a set of variants, with where it sits and when it changed. -->
{#snippet item(
  row: MaterialRow,
  course: CourseMaterials | null,
  place: string | null,
)}
  {@const first = row.kind === "set" ? row.variants[0].material : row.material}
  {@const look = materialLook(first)}
  {@const updated = rowUpdatedAt(row)}
  {@const url = row.kind === "single" ? row.material.url : ""}
  {#snippet inside()}
    <span class="glyph"><Icon name={look.icon} size={16} /></span>
    <span class="what">
      <span class="name"
        >{row.kind === "set" ? row.name : row.material.name}</span
      >
      {#if row.kind === "set"}
        <span class="variants">
          {#if row.label}<span class="variant-label">{row.label}</span>{/if}
          {#each row.variants as variant (variant.material.id)}
            {#if variant.material.url}
              <a
                class="variant num"
                href={variant.material.url}
                target="_blank"
                rel="noopener noreferrer"
                onclick={(event) =>
                  ws.openExternal(event, variant.material.url)}
                >{variant.text}</a
              >
            {:else}
              <span class="variant num">{variant.text}</span>
            {/if}
          {/each}
        </span>
      {/if}
      <span class="sub">
        {#if course}<CourseTag name={course.name} size="sm" />{/if}
        {#each [course ? courseName(course) : null, place, t(look.label)].filter(Boolean) as part, index (index)}
          {#if index}<span class="sep" aria-hidden="true">·</span>{/if}
          <span class="part">{part}</span>
        {/each}
      </span>
    </span>
    {#if updated !== null}
      <time
        class="when num"
        class:recent={isRecent(updated, ws.today)}
        datetime={new Date(updated * 1000).toISOString()}
        title={t("Last changed {date}", { date: exact(updated) })}
        >{when(updated)}</time
      >
    {/if}
  {/snippet}
  {#if url}
    <a
      class="item"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onclick={(event) => ws.openExternal(event, url)}
    >
      {@render inside()}
    </a>
  {:else}
    <div class="item" class:set={row.kind === "set"}>{@render inside()}</div>
  {/if}
{/snippet}

<!-- What a selection shows: a course's sections, or every course newest first. -->
{#snippet body(selection: Selection)}
  {#if selection === "latest"}
    {#each latest as bucket (bucket.id)}
      <section class="group" aria-labelledby="bucket-{bucket.id}">
        <h3 id="bucket-{bucket.id}" class="band">
          {bucketTitle(bucket)}<span class="n num"
            >{bucket.items.reduce(
              (sum, { row }) =>
                sum + (row.kind === "set" ? row.variants.length : 1),
              0,
            )}</span
          >
        </h3>
        <ul class="items">
          {#each bucket.items as { course, section, row } (`${course.id}-${rowKey(row)}`)}
            <li>
              {@render item(
                row,
                course,
                sectionHeading(section) ? section.title : null,
              )}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  {:else}
    {@const course = courses.find((entry) => entry.id === selection)}
    {#if course && !course.sections.length}
      <EmptyState
        icon="books"
        title={t("Nothing posted yet")}
        compact
        level={3}
      >
        {t("Materials appear here once your lecturer posts them on Classroom.")}
      </EmptyState>
    {:else if course}
      {#each course.sections as section, index (index)}
        <section class="group">
          {#if sectionHeading(section)}
            <h3 class="band">
              {section.title}<span class="n num"
                >{section.materials.length}</span
              >
            </h3>
          {/if}
          <ul class="items">
            {#each materialRows(section.materials) as row (rowKey(row))}
              <li>{@render item(row, null, null)}</li>
            {/each}
          </ul>
        </section>
      {/each}
    {/if}
  {/if}
{/snippet}

{#snippet results()}
  {#if !matches.length}
    <EmptyState
      icon="magnifying-glass"
      title={t("No materials match")}
      compact
      level={3}
    >
      {t("Nothing in this view matches “{query}”.", { query: query.trim() })}
      {#snippet action()}
        <Button size="sm" variant="secondary" onclick={() => (query = "")}
          >{t("Clear filters")}</Button
        >
      {/snippet}
    </EmptyState>
  {:else}
    {#each matches as course (course.id)}
      <section class="group" aria-labelledby="match-{course.id}">
        <h3 id="match-{course.id}" class="band">
          <CourseTag name={course.name} size="sm" />
          {courseName(course)}<span class="n num">{materialCount(course)}</span>
        </h3>
        <ul class="items">
          {#each course.sections as section, index (index)}
            {#each materialRows(section.materials) as row (rowKey(row))}
              <li>
                {@render item(
                  row,
                  null,
                  sectionHeading(section) ? section.title : null,
                )}
              </li>
            {/each}
          {/each}
        </ul>
      </section>
    {/each}
  {/if}
{/snippet}

<PageHeader title={t("Materials")}>
  {#snippet context()}
    <span class="num"
      >{posted.length
        ? summary(total, newest)
        : t("Course materials from Classroom")}</span
    >
  {/snippet}
  {#snippet actions()}
    {#if ws.demo}<Badge icon="info">{t("Sample data")}</Badge>{/if}
  {/snippet}
</PageHeader>

<div class="frame">
  <div class="content">
    {#if ws.classroomState === "failed"}
      <SyncNotices services={["classroom"]} />
    {:else if ws.materials.error && data}
      <div class="problem" role="status">
        <Icon name="warning-circle" size={14} />
        <span>{serviceMessage(ws.materials.error)}</span>
        <Button
          size="sm"
          variant="ghost"
          icon="arrows-clockwise"
          loading={ws.materials.loading}
          onclick={() => ws.materials.load()}>{t("Try again")}</Button
        >
      </div>
    {/if}

    {#if loading}
      <div
        class="list skeletons"
        role="status"
        aria-label={t("Loading materials")}
      >
        {#each [72, 58, 66, 50] as width (width)}
          <div class="skeleton-row">
            <span class="skeleton" style="width: 2.25rem; height: 1.125rem"
            ></span>
            <span class="skeleton" style="width: {width}%; height: 1rem"></span>
          </div>
        {/each}
      </div>
    {:else if !data}
      {#if ws.classroomState !== "failed"}
        <EmptyState icon="books" title={t("Materials are unavailable")}>
          {ws.materials.error
            ? serviceMessage(ws.materials.error)
            : t("Classroom did not return your courses.")}
          {#snippet action()}
            {#if ws.classroomState === "connected"}
              <Button
                size="sm"
                variant="secondary"
                icon="arrows-clockwise"
                loading={ws.materials.loading}
                onclick={() => ws.materials.load()}>{t("Try again")}</Button
              >
            {/if}
          {/snippet}
        </EmptyState>
      {/if}
    {:else if !posted.length}
      <EmptyState icon="books" title={t("No materials yet")}>
        {data.courses.length
          ? t("None of your courses this semester has materials on Classroom.")
          : t("Classroom lists no courses for this semester.")}
      </EmptyState>
    {:else}
      <div class="master" class:has-detail={wide.current}>
        <section class="courses" aria-label={t("Courses")}>
          <div class="search">
            <SearchField
              bind:value={query}
              bind:ref={search}
              label={t("Filter materials")}
              placeholder={t("Filter by name or course")}
              shortcut="/"
            />
          </div>

          {#if searching && !wide.current}
            <div class="list results">{@render results()}</div>
          {:else}
            <ul class="list">
              <li>
                <CourseListItem
                  title={t("Latest")}
                  active={!searching && selected === "latest"}
                  expanded={wide.current ? undefined : selected === "latest"}
                  onclick={() => toggle("latest")}
                >
                  {#snippet lead()}
                    <span class="lead-icon"
                      ><Icon name="clock" size={14} /></span
                    >
                  {/snippet}
                  {#snippet sub()}{t("All courses, newest first")}{/snippet}
                  {#snippet trail()}<span class="count num">{total}</span
                    >{/snippet}
                </CourseListItem>
                {#if !wide.current && selected === "latest"}
                  <div
                    class="inline-detail"
                    transition:slide={{
                      duration: prefersReducedMotion.current ? 0 : 240,
                    }}
                  >
                    {@render body("latest")}
                  </div>
                {/if}
              </li>
              {#each [...posted, ...empty] as course (course.id)}
                {@const count = materialCount(course)}
                {@const changed = lastChange([course])}
                <li>
                  <CourseListItem
                    name={course.name}
                    title={courseName(course)}
                    active={!searching && selected === course.id}
                    expanded={wide.current ? undefined : selected === course.id}
                    muted={!count}
                    onclick={() => toggle(course.id)}
                  >
                    {#snippet sub()}
                      {#if !count}
                        {t("Nothing posted yet")}
                      {:else if changed !== null}
                        <span class="num"
                          >{t("Last changed {date}", {
                            date: when(changed),
                          })}</span
                        >
                      {/if}
                    {/snippet}
                    {#snippet trail()}
                      {#if count}<span class="count num">{count}</span>{/if}
                    {/snippet}
                  </CourseListItem>
                  {#if !wide.current && selected === course.id}
                    <div
                      class="inline-detail"
                      transition:slide={{
                        duration: prefersReducedMotion.current ? 0 : 240,
                      }}
                    >
                      {@render body(course.id)}
                      {#if course.url}
                        <a
                          class="inline-open"
                          href={course.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onclick={(event) =>
                            ws.openExternal(event, course.url)}
                          >{t("Open in Classroom")}
                          <Icon name="arrow-square-out" size={14} /></a
                        >
                      {/if}
                    </div>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </section>

        {#if wide.current}
          <section class="pane" aria-labelledby="pane-title">
            <header class="pane-head">
              {#if searching}
                <span class="lead-icon"
                  ><Icon name="magnifying-glass" size={14} /></span
                >
                <div class="head-text">
                  <h2 id="pane-title" class="plain">{t("Search results")}</h2>
                  <p class="num">
                    {t(matchTotal === 1 ? "{count} match" : "{count} matches", {
                      count: matchTotal,
                    })}
                  </p>
                </div>
              {:else if selected === "latest"}
                <span class="lead-icon"><Icon name="clock" size={14} /></span>
                <div class="head-text">
                  <h2 id="pane-title" class="plain">{t("Latest")}</h2>
                  <p>{t("All courses, newest first")}</p>
                </div>
              {:else if selectedCourse}
                <CourseTag name={selectedCourse.name} />
                <div class="head-text">
                  <h2 id="pane-title">{courseName(selectedCourse)}</h2>
                  {#if selectedCourse.sections.length}
                    <p class="num">
                      {summary(
                        materialCount(selectedCourse),
                        lastChange([selectedCourse]),
                      )}
                    </p>
                  {/if}
                </div>
                {#if selectedCourse.url}
                  <a
                    class="ext"
                    href={selectedCourse.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onclick={(event) =>
                      ws.openExternal(event, selectedCourse.url)}
                    >{t("Open in Classroom")}
                    <Icon name="arrow-square-out" size={14} /></a
                  >
                {/if}
              {/if}
            </header>
            {#key searching ? "search" : selected}
              <div class="pane-body swap">
                {#if searching}
                  {@render results()}
                {:else if selected !== null}
                  {@render body(selected)}
                {/if}
              </div>
            {/key}
          </section>
        {/if}
      </div>
    {/if}

    <p class="sr-only" aria-live="polite">
      {#if searching}
        {t(matchTotal === 1 ? "{count} match" : "{count} matches", {
          count: matchTotal,
        })}
      {/if}
    </p>
  </div>
</div>

<style>
  /* Presensi's frame: the list on the left, the open course beside it. */
  .frame {
    container-type: inline-size;
  }
  .content {
    display: grid;
    gap: var(--space-4);
    max-width: 128rem;
    padding: var(--space-4) var(--page-gutter) var(--space-8);
  }
  .problem {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .problem span {
    flex: 1;
    min-width: 12rem;
  }
  .master {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--space-5);
  }
  .master.has-detail {
    grid-template-columns: minmax(18rem, 0.9fr) minmax(0, 1.1fr);
  }
  @container (min-width: 72rem) {
    .master.has-detail {
      grid-template-columns: minmax(20rem, 27rem) minmax(0, 1fr);
      column-gap: var(--space-8);
    }
  }
  .courses {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
  }
  .list {
    margin: 0;
    padding: var(--space-1);
    list-style: none;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  /* Search results carry their own bands, edge to edge. */
  .list.results {
    padding: 0;
    overflow: hidden;
  }
  .skeleton-row {
    display: flex;
    gap: var(--space-3);
    padding: var(--space-3);
  }
  .lead-icon {
    display: inline-grid;
    place-items: center;
    flex: none;
    min-width: 2.25rem;
    color: var(--fg-muted);
  }
  .count {
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  /* Not ".inline": Tailwind owns that name as a display utility. */
  .inline-detail {
    margin: var(--space-1) 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .inline-open {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-4);
    border-top: 1px solid var(--line);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .inline-open:hover {
    color: var(--fg);
  }

  .pane {
    min-width: 0;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
    overflow: hidden;
  }
  .pane-head {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-5);
    border-bottom: 1px solid var(--line);
  }
  .pane-head :global(.tag),
  .pane-head .lead-icon {
    margin-top: 0.1875rem;
  }
  .head-text {
    flex: 1;
    min-width: 0;
  }
  /* The serif names the one course a view is about; views keep Geist. */
  .pane-head h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }
  .pane-head h2.plain {
    font-family: var(--font-sans);
    font-size: var(--text-base);
    font-weight: 600;
    letter-spacing: 0;
  }
  .pane-head p {
    margin: var(--space-0-5) 0 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .ext {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--space-1);
    height: 1.75rem;
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .ext:hover {
    background: var(--hover);
    color: var(--fg);
  }
  .swap {
    animation: overlay-in var(--dur-2) var(--ease-out) both;
  }
  .group + .group {
    border-top: 1px solid var(--line);
  }
  .items {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .items li + li {
    border-top: 1px solid var(--line);
  }

  /* A row as Assignments draws one: glyph, what it is, when it changed. */
  .item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-3);
    min-height: 3rem;
    padding: var(--space-2-5) var(--space-4);
    color: var(--fg);
    text-decoration: none;
    transition: background-color var(--dur-1) var(--ease-out);
  }
  a.item:hover {
    background: var(--hover);
  }
  a.item:focus-visible {
    outline-offset: -2px;
  }
  .glyph {
    display: grid;
    align-self: start;
    padding-top: 0.125rem;
    color: var(--fg-muted);
  }
  .what {
    display: grid;
    gap: 0.1875rem;
    min-width: 0;
  }
  .name {
    font-size: var(--text-sm);
    font-weight: 500;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-0-5) var(--space-1-5);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .part {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sep {
    color: var(--fg-faint);
  }
  .variants {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1);
    margin-block: var(--space-0-5);
  }
  .variant-label {
    margin-inline-end: var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .variant {
    padding: 0.0625rem var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-xs);
    color: var(--fg);
    font-size: var(--text-xs);
    font-weight: 500;
    text-decoration: none;
    transition:
      background-color var(--dur-1) var(--ease-out),
      border-color var(--dur-1) var(--ease-out);
  }
  a.variant:hover {
    border-color: var(--line-strong);
    background: var(--hover);
  }
  .when {
    color: var(--fg-muted);
    font-size: var(--text-xs);
    white-space: nowrap;
  }
  .when.recent {
    color: var(--fg);
    font-weight: 500;
  }
  @media (pointer: coarse) {
    .variant {
      display: inline-grid;
      align-items: center;
      min-height: var(--target-touch);
      padding-inline: var(--space-3);
    }
  }
</style>
