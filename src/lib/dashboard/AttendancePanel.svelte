<script lang="ts">
  import { untrack } from "svelte";
  import { ExternalLink } from "@lucide/svelte";
  import { Button } from "$lib/ui";
  import { DashboardSource } from "./source.svelte";

  type Course = {
    id_kelas: string | number;
    nama_mk: string;
    nama_kelas: string | null;
    is_wajib_presensi: boolean | null;
  };
  type Stats = {
    hadir: number | null;
    izin: number | null;
    sakit: number | null;
    alpa: number | null;
  };
  type Attendance = { courses: Course[]; stats: Stats | null };

  let {
    connected,
    demo,
    onopen,
  }: {
    connected: boolean;
    demo: boolean;
    onopen: (event: MouseEvent, url: string) => void;
  } = $props();
  const list = new DashboardSource<Attendance>(
    "mia_get_attendance",
    "Presensi",
  );
  const details = new DashboardSource<Attendance>(
    "mia_get_attendance",
    "attendance totals",
  );
  const sample: Course[] = [
    {
      id_kelas: "sample-1",
      nama_mk: "Rekayasa Perangkat Lunak",
      nama_kelas: "A",
      is_wajib_presensi: true,
    },
    {
      id_kelas: "sample-2",
      nama_mk: "Interaksi Manusia dan Komputer",
      nama_kelas: "B",
      is_wajib_presensi: true,
    },
  ];
  const courses = $derived(demo ? sample : list.data?.courses);
  let selected = $state<string>();
  const rows = [
    ["Present", "hadir"],
    ["Excused", "izin"],
    ["Sick", "sakit"],
    ["Absent", "alpa"],
  ] as const;
  const totals = $derived(
    demo ? { hadir: 11, izin: 1, sakit: 0, alpa: 0 } : details.data?.stats,
  );

  $effect(() => {
    if (connected && !demo) untrack(() => void list.load());
    else {
      list.clear();
      details.clear();
      selected = undefined;
    }
  });

  function choose(id: string) {
    const next = selected === id ? undefined : id;
    selected = next;
    details.clear();
    if (next && connected && !demo) void details.load({ classId: next });
  }

  export function refresh() {
    if (!connected || demo) return;
    void list.load();
    if (selected) void details.load({ classId: selected });
  }
</script>

<section aria-labelledby="attendance-heading">
  <header>
    <h2 id="attendance-heading">Attendance</h2>
    {#if !demo}
      <a
        href="https://mia.its.ac.id/presensi/riwayat"
        target="_blank"
        rel="noopener noreferrer"
        onclick={(event) =>
          onopen(event, "https://mia.its.ac.id/presensi/riwayat")}
      >
        Full history in MIA <ExternalLink size={14} aria-hidden="true" />
      </a>
    {/if}
  </header>
  {#if list.error}
    <div class="feedback">
      <p role="status">{list.error}</p>
      <Button variant="secondary" size="sm" onclick={() => list.load()}
        >Retry</Button
      >
    </div>
  {:else if !courses}
    <p role="status">
      {list.loading ? "Loading attendance…" : "Connect MIA to load attendance."}
    </p>
  {:else if !courses.length}
    <p>No courses were returned for the current semester.</p>
  {/if}
  {#each courses ?? [] as course (course.id_kelas)}
    {@const id = String(course.id_kelas)}
    {@const url = `https://mia.its.ac.id/presensi/detail?id_kelas=${encodeURIComponent(id)}&is_riwayat=1`}
    <div class="course">
      <button
        type="button"
        aria-expanded={selected === id}
        onclick={() => choose(id)}
      >
        <strong>{course.nama_mk}</strong>
        <span
          >{course.is_wajib_presensi === false
            ? "Optional attendance"
            : course.nama_kelas
              ? `Class ${course.nama_kelas}`
              : "View attendance"}</span
        >
      </button>
      {#if selected === id}
        {#if totals}
          <dl>
            {#each rows as [label, field]}<div>
                <dt>{label}</dt>
                <dd class="num">{totals[field] ?? "—"}</dd>
              </div>{/each}
          </dl>
        {:else}
          <p role="status">
            {details.error ||
              (details.loading
                ? "Loading attendance totals…"
                : "No totals were returned for this course.")}
          </p>
        {/if}
        {#if !demo}<a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(event) => onopen(event, url)}
            >Open class in MIA <ExternalLink size={14} aria-hidden="true" /></a
          >{/if}
      {/if}
    </div>
  {/each}
</section>

<style>
  header,
  .feedback,
  .course button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem 1rem;
    flex-wrap: wrap;
  }
  header {
    margin-bottom: 0.7rem;
  }
  a {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-height: 2.25rem;
    font-size: var(--text-sm);
  }
  p,
  .course button span,
  dt {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .course {
    border-top: 1px solid var(--border);
  }
  .course button {
    text-align: start;
    width: 100%;
    min-height: 2.75rem;
    padding: 0.6rem 0.15rem;
  }
  .course button:hover {
    background: var(--muted);
  }
  dl {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
    margin: 0.4rem 0;
  }
  dd {
    margin: 0;
    font-weight: 650;
  }
  @media (max-width: 24rem) {
    dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
