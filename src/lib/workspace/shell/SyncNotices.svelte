<script lang="ts">
  import Button from "$lib/components/ui/Button.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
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
    function stale(error: string, data: unknown) {
      return error && data
        ? error + " Showing the last successful refresh."
        : error;
    }

    if (services.includes("classroom")) {
      if (ws.classroomState === "failed")
        list.push({
          id: "classroom",
          message: "Classroom needs to reconnect before deadlines can load.",
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else {
        addRetry(
          "classroom",
          stale(ws.classroom.error, ws.timeline),
          ws.classroomBusy,
          () => ws.loadClassroom(),
        );
        addRetry(
          "submissions",
          stale(
            ws.classroomSubmissions.error,
            ws.classroomSubmissions.updatedAt !== null,
          ),
          ws.classroomBusy,
          () => ws.retryClassroom("submissions"),
        );
        addRetry(
          "finished",
          stale(
            ws.classroomFinished.error,
            ws.classroomFinished.updatedAt !== null,
          ),
          ws.classroomBusy,
          () => ws.retryClassroom("finished"),
        );
      }
    }
    if (services.includes("mia") || services.includes("attendance")) {
      if (ws.miaState === "failed")
        list.push({
          id: "mia",
          message: "MIA needs to reconnect before your classes can load.",
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else {
        if (services.includes("mia"))
          addRetry(
            "mia",
            stale(ws.timetable.error, ws.courses),
            ws.timetable.loading,
            () => ws.timetable.load(),
          );
        if (services.includes("attendance"))
          addRetry(
            "attendance",
            stale(ws.attendance.error, ws.attendance.data) ||
              (ws.incompleteAttendance
                ? "Attendance totals are incomplete."
                : ""),
            ws.attendance.loading,
            () => ws.loadAttendance(),
          );
        if (services.includes("progress"))
          addRetry(
            "progress",
            stale(ws.academicProgress.error, ws.progress),
            ws.academicProgress.loading,
            () => ws.academicProgress.load(),
          );
        if (services.includes("history"))
          addRetry(
            "history",
            stale(ws.historyError, ws.history),
            ws.record.loading,
            () => ws.record.load(),
          );
        if (services.includes("week"))
          addRetry(
            "week",
            stale(ws.week.error, ws.week.updatedAt !== null),
            ws.week.loading,
            () => ws.week.load(),
          );
      }
    }
    if (services.includes("skem") && ws.skemRequired !== false) {
      if (ws.skemState === "failed")
        list.push({
          id: "skem",
          message: "Kemahasiswaan needs to reconnect before SKEM can load.",
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else
        addRetry(
          "skem",
          stale(ws.skem.error, ws.skem.data),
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
            >{notice.reconnect ? "Reconnect" : "Try again"}</Button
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
