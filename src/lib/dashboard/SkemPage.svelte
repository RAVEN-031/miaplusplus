<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";

  const statuses = {
    not_started: "Not started",
    unavailable: "Unavailable",
    in_review: "In review",
    approved: "Approved",
    returned: "Needs revision",
    incomplete: "Requirements not met",
    unknown: "Check in StudentConnect",
  };

  type Semester = {
    semester: number;
    status: keyof typeof statuses;
    credits?: number | null;
    ip?: number | null;
  };
  type Progress = {
    credits: number | null;
    target?: number | null;
    ipk: number | null;
    complete: boolean | null;
    currentSemester?: number | null;
    semesters?: Semester[];
    applicationUrl?: string | null;
  };

  let {
    data,
    demo,
    note,
    onopen,
  }: {
    data: Progress | null;
    demo: boolean;
    note: string;
    onopen: (event: MouseEvent, url: string) => void;
  } = $props();

  const sample: Progress = {
    credits: 112.5,
    target: 150,
    ipk: 3.2,
    complete: false,
    currentSemester: 5,
    semesters: [
      { semester: 1, status: "unavailable" },
      { semester: 2, status: "approved", credits: 35, ip: 3.15 },
      { semester: 3, status: "approved", credits: 42, ip: 3.28 },
      { semester: 4, status: "in_review" },
      { semester: 5, status: "not_started" },
      { semester: 6, status: "not_started" },
    ],
  };
  const progress = $derived(demo ? sample : data);
  const semesters = $derived(progress?.semesters ?? []);
  const notStarted = $derived(
    semesters.filter(
      ({ status, semester }) => status === "not_started" && !future(semester),
    ).length,
  );
  function future(semester: number) {
    return (
      progress?.currentSemester != null && semester > progress.currentSemester
    );
  }
  const url = $derived(
    progress?.applicationUrl || "https://kemahasiswaan.its.ac.id/beranda",
  );
  const ratio = $derived(
    progress?.credits != null && progress.target && progress.target > 0
      ? Math.min(1, progress.credits / progress.target)
      : null,
  );
</script>

<section class="progress" aria-labelledby="skem-progress">
  <h2 id="skem-progress">Graduation progress</h2>
  <dl>
    <div>
      <dt>Credits earned</dt>
      <dd class="num">
        {progress?.credits ?? "—"}{#if progress?.target != null}<span>
            / {progress.target}</span
          >{/if}
      </dd>
    </div>
    <div>
      <dt>IPK SKEM</dt>
      <dd class="num">{progress?.ipk?.toFixed(2) ?? "—"}</dd>
    </div>
    <div>
      <dt>Graduation status</dt>
      <dd>
        {progress?.complete == null
          ? "—"
          : progress.complete
            ? "Complete"
            : "In progress"}
      </dd>
    </div>
  </dl>
  {#if ratio != null}
    <div
      class="meter"
      role="meter"
      aria-label="SKEM credit progress"
      aria-valuemin={0}
      aria-valuemax={progress?.target}
      aria-valuenow={Math.min(progress?.credits ?? 0, progress?.target ?? 0)}
      aria-valuetext={`${progress?.credits} of ${progress?.target} credits`}
    >
      <span style:--ratio={ratio}></span>
    </div>
  {/if}
  {#if note}<p class="note" role="status">{note}</p>{/if}
</section>

<section class="applications" aria-labelledby="applications-heading">
  <header>
    <div>
      <h2 id="applications-heading">Semester applications</h2>
      {#if semesters.length}<p>
          {notStarted}
          {notStarted === 1 ? "semester" : "semesters"} not started
        </p>{/if}
    </div>
    {#if !demo}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onclick={(event) => onopen(event, url)}
        >Open StudentConnect <ArrowUpRight size={15} aria-hidden="true" /></a
      >
    {/if}
  </header>
  {#if semesters.length}
    <ul>
      {#each semesters as item (item.semester)}
        {@const upcoming =
          item.status === "not_started" && future(item.semester)}
        <li>
          <div>
            <strong>Semester {item.semester}</strong>
            {#if item.credits != null || item.ip != null}
              <p class="semester-details">
                {item.credits != null
                  ? `${item.credits} credits`
                  : ""}{item.credits != null && item.ip != null
                  ? " · "
                  : ""}{item.ip != null ? `IP ${item.ip.toFixed(2)}` : ""}
              </p>
            {/if}
          </div>
          <span
            class:pending={!upcoming &&
              (item.status === "not_started" ||
                item.status === "returned" ||
                item.status === "incomplete")}
            >{upcoming ? "Upcoming" : statuses[item.status]}</span
          >
        </li>
      {/each}
    </ul>
  {:else}
    <p class="note">
      Semester statuses haven’t been loaded. View your applications in
      StudentConnect.
    </p>
  {/if}
</section>

<style>
  section {
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-panel);
    padding: var(--space-5);
  }
  .applications {
    margin-top: var(--space-4);
  }
  dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
    margin-block: 1rem;
  }
  dt,
  header p,
  .note {
    font-size: var(--text-sm);
    color: var(--muted-foreground);
  }
  .semester-details {
    font-size: var(--text-xs);
    color: var(--muted-foreground);
  }
  dd {
    margin: 0;
    font-size: var(--text-xl);
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  dd span {
    font-size: var(--text-sm);
    color: var(--muted-foreground);
  }
  .meter {
    height: 0.55rem;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 1rem;
    background: var(--muted);
  }
  .meter span {
    height: 100%;
    display: block;
    background: var(--primary);
    transform: scaleX(var(--ratio));
    transform-origin: left;
    transition: transform var(--dur) var(--ease-out);
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.5rem 1rem;
    flex-wrap: wrap;
  }
  header a {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    min-height: 2.5rem;
    font-size: var(--text-sm);
  }
  ul {
    display: grid;
    list-style: none;
    margin: 1rem 0 0;
    padding: 0;
  }
  li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    border-top: 1px solid var(--border);
    padding: 0.75rem 0;
    font-size: var(--text-sm);
  }
  li span {
    text-align: end;
    color: var(--muted-foreground);
  }
  li span.pending {
    color: var(--deadline-ink);
    background: var(--deadline-tint);
    padding: 0.25rem 0.55rem;
    border-radius: 0.35rem;
  }
  .note {
    margin-top: 0.75rem;
  }
  @media (max-width: 31rem) {
    section {
      padding: 0.9rem;
    }
    dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }
  }
</style>
