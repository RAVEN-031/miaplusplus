<script lang="ts">
  import { serviceMessage, t } from "$lib/i18n/locale.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
  import { formatJakartaTime } from "../data";
  import { getWorkspace } from "../workspace.svelte";

  /**
   * Per-service problems for the sources this page shows, each with the one
   * action that recovers it. Data that loaded earlier stays visible.
   */
  type Service =
    | "classroom"
    | "mia"
    | "skem"
    | "attendance"
    | "progress"
    | "history"
    | "week";
  let { services }: { services: Service[] } = $props();
  const ws = getWorkspace();

  const notices = $derived.by(() => {
    if (ws.demo) return [];
    const list: {
      id: string;
      message: string;
      reconnect: boolean;
      busy: boolean;
      retry: () => void;
    }[] = [];
    const reconnectBusy = ws.auth.busy || ws.connecting;
    function addRetry(
      id: string,
      message: string,
      busy: boolean,
      retry: () => void,
    ) {
      if (message) list.push({ id, message, busy, retry, reconnect: false });
    }
    /** The error, and how old the data still on screen is. */
    function stale(error: string, updatedAt: number | null) {
      error = serviceMessage(error);
      if (!error || updatedAt === null) return error;
      const time = formatJakartaTime(new Date(updatedAt));
      return ws.today === jakartaDay(updatedAt)
        ? t("{error} Showing data from {time}.", { error, time })
        : t("{error} Showing older data.", { error });
    }
    function oldest(times: (number | null)[]) {
      const known = times.filter((time) => time !== null);
      return known.length ? Math.min(...known) : null;
    }
    function jakartaDay(time: number) {
      return new Date(time + 7 * 3_600_000).toISOString().slice(0, 10);
    }

    if (services.includes("classroom")) {
      if (ws.classroomState === "failed")
        list.push({
          id: "classroom",
          message: t("Classroom needs to reconnect before deadlines can load."),
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else {
        addRetry(
          "classroom",
          stale(ws.classroom.error, ws.classroom.updatedAt),
          ws.classroomBusy,
          () => ws.loadClassroom(),
        );
        // Submission statuses and finished work are one job to the student.
        const detail = [ws.classroomSubmissions, ws.classroomFinished].filter(
          (source) => source.error,
        );
        if (!ws.classroom.error && detail.length)
          addRetry(
            "submissions",
            stale(
              detail.length > 1
                ? t(
                    "Some submission statuses and finished work could not be loaded.",
                  )
                : detail[0].error,
              oldest(detail.map((source) => source.updatedAt)),
            ),
            ws.classroomBusy,
            () => {
              if (ws.classroomSubmissions.error)
                void ws.retryClassroom("submissions");
              if (ws.classroomFinished.error)
                void ws.retryClassroom("finished");
            },
          );
      }
    }
    if (services.includes("mia") || services.includes("attendance")) {
      if (ws.miaState === "failed")
        list.push({
          id: "mia",
          message: t("MIA needs to reconnect before your classes can load."),
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else {
        if (services.includes("mia"))
          addRetry(
            "mia",
            stale(ws.timetable.error, ws.timetable.updatedAt),
            ws.timetable.loading,
            () => ws.timetable.load(),
          );
        if (services.includes("attendance"))
          addRetry(
            "attendance",
            stale(ws.attendance.error, ws.attendance.updatedAt) ||
              (ws.incompleteAttendance
                ? t("Attendance totals are incomplete.")
                : ""),
            ws.attendance.loading,
            () => ws.loadAttendance(),
          );
        if (services.includes("progress"))
          addRetry(
            "progress",
            stale(ws.academicProgress.error, ws.academicProgress.updatedAt),
            ws.academicProgress.loading,
            () => ws.academicProgress.load(),
          );
        if (services.includes("history"))
          addRetry(
            "history",
            stale(ws.historyError, ws.record.updatedAt),
            ws.record.loading,
            () => ws.record.load(),
          );
        if (services.includes("week"))
          addRetry(
            "week",
            stale(ws.week.error, ws.week.updatedAt),
            ws.week.loading,
            () => ws.week.load(),
          );
      }
    }
    if (services.includes("skem") && ws.skemRequired !== false) {
      if (ws.skemState === "failed")
        list.push({
          id: "skem",
          message: t("Kemahasiswaan needs to reconnect before SKEM can load."),
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else
        addRetry(
          "skem",
          stale(ws.skem.error, ws.skem.updatedAt),
          ws.skem.loading,
          () => ws.skem.load(),
        );
    }
    return list;
  });
</script>

{#if notices.length}
  <div class="notices">
    {#each notices as notice (notice.id)}
      <Notice tone="warning">
        {notice.message}
        {#snippet action()}
          <Button
            size="sm"
            variant="secondary"
            icon="arrows-clockwise"
            loading={notice.busy}
            onclick={notice.retry}
            >{notice.reconnect ? t("Reconnect") : t("Try again")}</Button
          >
        {/snippet}
      </Notice>
    {/each}
  </div>
{/if}

<style>
  .notices {
    display: grid;
    gap: var(--space-2);
  }
</style>
