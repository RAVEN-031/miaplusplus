<script lang="ts">
  import Badge from "$lib/components/ui/Badge.svelte";
  import CountUp from "$lib/components/ui/CountUp.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Meter from "$lib/components/ui/Meter.svelte";
  import {
    skemSample,
    skemStatuses,
    type SkemSemester,
  } from "$lib/workspace/data";
  import GradeChange from "$lib/workspace/record/GradeChange.svelte";
  import IpsChart from "$lib/workspace/record/IpsChart.svelte";
  import {
    academicRecord,
    ipkMaximum,
    ipsSummary,
  } from "$lib/workspace/record/record";
  import Planner from "$lib/workspace/record/Planner.svelte";
  import TranscriptPanel from "$lib/workspace/record/TranscriptPanel.svelte";
  import ClassroomGrades from "$lib/workspace/record/ClassroomGrades.svelte";
  import { settings } from "$lib/workspace/settings.svelte";
  import PageHeader from "$lib/workspace/shell/PageHeader.svelte";
  import SyncNotices from "$lib/workspace/shell/SyncNotices.svelte";
  import { getWorkspace } from "$lib/workspace/workspace.svelte";

  const ws = getWorkspace();
  $effect(() => ws.ensureSkem());

  const record = $derived(academicRecord(ws.demo, ws.progress, ws.history));
  const summary = $derived(
    record.points.length > 1 ? ipsSummary(record.points) : null,
  );
  /** "75% · 36 to go" for a quantity toward its target. */
  function progress(value: number, target: number) {
    const left = Math.max(0, target - value);
    return {
      percent: Math.min(100, Math.round((value / target) * 100)),
      left: Number.isInteger(left) ? String(left) : left.toFixed(1),
    };
  }
  const recordLoading = $derived(
    !ws.demo &&
      !ws.mia &&
      (ws.academic.loading || ws.miaState === "checking" || !ws.miaState),
  );
  const skem = $derived(ws.demo ? skemSample : ws.skem.data);
  const skemLoading = $derived(
    !ws.demo &&
      !skem &&
      (ws.skem.loading || ws.skemState === "checking" || !ws.skemState),
  );
  const semesters = $derived(skem?.semesters ?? []);
  const skemUrl = $derived(
    skem?.applicationUrl || "https://kemahasiswaan.its.ac.id/beranda",
  );

  function upcoming(item: SkemSemester) {
    return (
      item.status === "not_started" &&
      skem?.currentSemester != null &&
      item.semester > skem.currentSemester
    );
  }
  function tone(item: SkemSemester) {
    if (upcoming(item)) return "neutral" as const;
    switch (item.status) {
      case "approved":
        return "success" as const;
      case "not_started":
        return "warning" as const;
      case "returned":
      case "incomplete":
        return "danger" as const;
      case "in_review":
        return "accent" as const;
      default:
        return "neutral" as const;
    }
  }
  const pending = $derived(
    semesters.filter((item) => item.status === "not_started" && !upcoming(item))
      .length,
  );
</script>

<PageHeader title="Record">
  {#snippet context()}<span>Academic progress from MIA and Kemahasiswaan</span
    >{/snippet}
  {#snippet actions()}
    {#if ws.demo}<Badge icon="info">Sample data</Badge>{/if}
  {/snippet}
</PageHeader>

<div class="content">
  <SyncNotices services={["mia", "skem"]} />

  <div class="columns">
    <section class="panel" aria-labelledby="academic-title">
      <header class="panel-head">
        <h2 id="academic-title">Academic record</h2>
        <span class="source">MIA</span>
      </header>
      {#if recordLoading}
        <div
          class="skeletons"
          role="status"
          aria-label="Loading academic record"
        >
          {#each [1, 2, 3] as row (row)}<span
              class="skeleton"
              style="height: 1.25rem"
            ></span>{/each}
          <span class="skeleton" style="height: 8rem"></span>
        </div>
      {:else}
        <div class="body">
          <div class="figures-col">
            <dl class="sheet">
              <div>
                <dt>IPK</dt>
                <dd class="num">
                  <strong
                    >{#if record.ipk != null}<CountUp
                        value={record.ipk}
                        decimals={2}
                      />{:else}—{/if}</strong
                  >
                  <span class="of">of {ipkMaximum.toFixed(2)}</span>
                </dd>
              </div>
              <div class="with-meter">
                <dt>SKS earned</dt>
                <dd class="num">
                  <strong
                    >{#if record.earned != null}<CountUp
                        value={record.earned}
                      />{:else}—{/if}</strong
                  >
                  <span class="of">of {settings.creditTarget}</span>
                </dd>
                {#if record.earned != null}
                  {@const sks = progress(record.earned, settings.creditTarget)}
                  <div class="meter">
                    <Meter
                      value={record.earned}
                      max={settings.creditTarget}
                      label="SKS earned"
                      valueText={`${record.earned} of ${settings.creditTarget} SKS`}
                    />
                  </div>
                  <p class="meter-note num">
                    <span>{sks.percent}% earned</span>
                    <span
                      >{sks.left === "0"
                        ? "Reference reached"
                        : `${sks.left} SKS to go`}</span
                    >
                  </p>
                {/if}
              </div>
              {#if record.taken != null}
                <div>
                  <dt>SKS taken</dt>
                  <dd class="num">
                    <strong><CountUp value={record.taken} /></strong>
                  </dd>
                </div>
              {/if}
            </dl>
            {#if ws.progressError}<p class="note">{ws.progressError}</p>{/if}
          </div>
          {#if record.points.length}
            <IpsChart
              points={record.points}
              ipk={record.ipk}
              title="IPS by semester"
              height={200}
            >
              {#snippet footer()}
                {#if summary}
                  <dl class="ips-facts">
                    <div>
                      <dt>Latest</dt>
                      <dd>
                        <span class="fact num"
                          >{summary.latest.ips.toFixed(2)}</span
                        >
                        {#if summary.change != null && summary.previous}
                          <GradeChange
                            change={summary.change}
                            from={summary.previous.term}
                          />
                        {/if}
                      </dd>
                    </div>
                    {#each [{ label: "Best", point: summary.best }, { label: "Lowest", point: summary.lowest }] as fact (fact.label)}
                      <div>
                        <dt>{fact.label}</dt>
                        <dd>
                          <span class="fact num"
                            >{fact.point.ips.toFixed(2)}</span
                          >
                          <span class="term num"
                            ><span aria-hidden="true">S{fact.point.term}</span
                            ><span class="sr-only"
                              >in semester {fact.point.term}</span
                            ></span
                          >
                        </dd>
                      </div>
                    {/each}
                  </dl>
                {/if}
              {/snippet}
            </IpsChart>
          {:else}
            <div class="chart-empty">
              <h3>IPS by semester</h3>
              <p class="note">
                {ws.history
                  ? "No semester grades yet."
                  : "Semester grades are unavailable."}
              </p>
            </div>
          {/if}
        </div>
      {/if}
    </section>

    <section class="panel" aria-labelledby="plan-title">
      <header class="panel-head">
        <h2 id="plan-title">Planning</h2>
        {#if ws.demo}<span class="source">Sample</span>{:else}<span
            class="source">From MIA figures</span
          >{/if}
      </header>
      {#if recordLoading}
        <div class="skeletons" role="status" aria-label="Loading planning">
          <span class="skeleton" style="height: 6rem"></span>
        </div>
      {:else}
        <Planner
          ipk={record.ipk}
          earned={record.earned}
          semesters={record.points.length}
        />
      {/if}
    </section>

    <section class="panel" aria-labelledby="transcript-title">
      <header class="panel-head">
        <h2 id="transcript-title">Transcript</h2>
        <span class="source">{ws.demo ? "Sample" : "MIA"}</span>
      </header>
      <TranscriptPanel />
    </section>

    <section class="panel" aria-labelledby="cgrades-title">
      <header class="panel-head">
        <h2 id="cgrades-title">Classroom grades</h2>
        <span class="source">{ws.demo ? "Sample" : "Classroom"}</span>
      </header>
      <ClassroomGrades />
    </section>

    <section class="panel" aria-labelledby="skem-title">
      <header class="panel-head">
        <h2 id="skem-title">SKEM</h2>
        <span class="source">Kemahasiswaan</span>
        {#if !ws.demo}
          <a
            class="ext"
            href={skemUrl}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(event) => ws.openExternal(event, skemUrl)}
            >StudentConnect <Icon name="arrow-square-out" size={14} /></a
          >
        {/if}
      </header>
      {#if skemLoading}
        <div class="skeletons" role="status" aria-label="Loading SKEM">
          {#each [1, 2, 3] as row (row)}<span
              class="skeleton"
              style="height: 1.25rem"
            ></span>{/each}
          <span class="skeleton" style="height: 8rem"></span>
        </div>
      {:else if !skem}
        <EmptyState icon="graduation-cap" title="SKEM is unavailable" compact>
          {ws.skemState === "failed"
            ? "Reconnect Kemahasiswaan to load your SKEM credits."
            : "Kemahasiswaan did not return SKEM progress. Try again from the notice above."}
        </EmptyState>
      {:else}
        <div class="body">
          <dl class="sheet">
            <div class="with-meter">
              <dt>Credits</dt>
              <dd class="num">
                <strong
                  >{#if skem.credits != null}<CountUp
                      value={skem.credits}
                      decimals={Number.isInteger(skem.credits) ? 0 : 1}
                    />{:else}—{/if}</strong
                >
                {#if skem.target != null}<span class="of">of {skem.target}</span
                  >{/if}
              </dd>
              {#if skem.credits != null && skem.target}
                {@const credits = progress(skem.credits, skem.target)}
                <div class="meter">
                  <Meter
                    value={skem.credits}
                    max={skem.target}
                    label="SKEM credits"
                    valueText={`${skem.credits} of ${skem.target} credits`}
                  />
                </div>
                <p class="meter-note num">
                  <span>{credits.percent}% earned</span>
                  <span
                    >{credits.left === "0"
                      ? "Target reached"
                      : `${credits.left} credits to go`}</span
                  >
                </p>
              {/if}
            </div>
            <div>
              <dt>IPK SKEM</dt>
              <dd class="num">
                <strong
                  >{#if skem.ipk != null}<CountUp
                      value={skem.ipk}
                      decimals={2}
                    />{:else}—{/if}</strong
                >
              </dd>
            </div>
            <div>
              <dt>Graduation requirement</dt>
              <dd>
                {#if skem.complete == null}—{:else if skem.complete}<Badge
                    tone="success"
                    icon="seal-check">Complete</Badge
                  >{:else}<Badge tone="neutral" dot>In progress</Badge>{/if}
              </dd>
            </div>
          </dl>

          <div class="applications">
            <h3>
              Semester applications
              {#if pending}<span class="pending">{pending} not started</span
                >{/if}
            </h3>
            {#if semesters.length}
              <table>
                <thead>
                  <tr>
                    <th scope="col">Semester</th>
                    <th scope="col" class="r">Credits</th>
                    <th scope="col" class="r">IP</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {#each semesters as item, index (item.semester)}
                    <tr
                      class="enter"
                      style:--i={index + 3}
                      class:current={item.semester === skem.currentSemester}
                    >
                      <th scope="row" class="num">
                        {item.semester}
                        {#if item.semester === skem.currentSemester}<span
                            class="now">Current</span
                          >{/if}
                      </th>
                      <td class="r num">{item.credits ?? "—"}</td>
                      <td class="r num">{item.ip?.toFixed(2) ?? "—"}</td>
                      <td>
                        <Badge tone={tone(item)} dot
                          >{upcoming(item)
                            ? "Upcoming"
                            : skemStatuses[item.status]}</Badge
                        >
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            {:else}
              <p class="note">
                Semester statuses are unavailable. View your applications in
                StudentConnect.
              </p>
            {/if}
          </div>
        </div>
      {/if}
    </section>
  </div>
</div>

<style>
  .content {
    display: grid;
    gap: var(--space-4);
    max-width: 128rem;
    padding: var(--space-4) var(--page-gutter) 0;
  }
  /* Each panel follows its own width: figures beside the chart or table
     once there is room, stacked otherwise. */
  .panel {
    container-type: inline-size;
  }
  .body,
  .figures-col {
    display: grid;
    gap: var(--space-5);
    align-content: start;
  }
  @container (min-width: 44rem) {
    .body {
      grid-template-columns: minmax(14rem, 0.8fr) minmax(0, 1.2fr);
      align-items: start;
      gap: var(--space-8);
    }
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }
  .panel {
    display: grid;
    align-content: start;
    gap: var(--space-5);
    padding: var(--space-4) var(--space-5) var(--space-5);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .panel-head {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
  }
  .panel-head h2 {
    margin: 0;
    font-size: var(--text-md);
  }
  .source {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .ext {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin-inline-start: auto;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .ext:hover {
    color: var(--fg);
  }
  .skeletons {
    display: grid;
    gap: var(--space-3);
  }
  .sheet {
    display: grid;
    margin: 0;
    border-top: 1px solid var(--line);
  }
  .sheet > div {
    animation: rise-in 320ms var(--ease-out) both;
  }
  .sheet > div:nth-child(2) {
    animation-delay: 40ms;
  }
  .sheet > div:nth-child(3) {
    animation-delay: 80ms;
  }
  .sheet > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--line);
  }
  dt {
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  dd {
    margin: 0;
    text-align: end;
  }
  dd strong {
    font-size: var(--text-xl);
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .of {
    margin-inline-start: var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .meter {
    grid-column: 1 / -1;
  }
  .meter-note {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    grid-column: 1 / -1;
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .chart-empty {
    display: grid;
    gap: var(--space-2);
  }
  .ips-facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-8);
    margin: var(--space-1) 0 0;
    padding-top: var(--space-3);
    border-top: 1px solid var(--line);
  }
  .ips-facts > div {
    display: grid;
    gap: var(--space-1);
  }
  .ips-facts dt {
    font-size: var(--text-xs);
  }
  .ips-facts dd {
    display: flex;
    align-items: center;
    gap: var(--space-1-5);
    text-align: start;
  }
  .fact {
    font-size: var(--text-md);
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .term {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  h3 {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .pending {
    color: var(--warning);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .note {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .applications {
    display: grid;
    gap: var(--space-2);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--text-sm);
  }
  thead th {
    padding: var(--space-1-5) var(--space-2);
    border-bottom: 1px solid var(--line);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
    text-align: start;
  }
  tbody th,
  td {
    padding: var(--space-2);
    border-bottom: 1px solid var(--line);
    text-align: start;
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  tbody th {
    font-weight: 600;
  }
  .r {
    text-align: end;
  }
  tr.current {
    background: var(--surface-2);
  }
  .now {
    margin-inline-start: var(--space-1-5);
    color: var(--accent-ink);
    font-size: var(--text-2xs);
    font-weight: 500;
  }
  @media (max-width: 63.99rem) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 30rem) {
    .panel {
      padding: var(--space-4);
    }
  }
</style>
