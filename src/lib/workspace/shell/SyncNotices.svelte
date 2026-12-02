<script lang="ts">
  import Button from "$lib/components/ui/Button.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
  import { getWorkspace } from "../workspace.svelte";

  /**
   * Per-service problems for the sources this page shows, each with the one
   * action that recovers it. Data that loaded earlier stays visible.
   */
  let {
    services,
  }: { services: ("classroom" | "mia" | "skem" | "attendance")[] } = $props();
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
    if (services.includes("classroom")) {
      if (ws.classroomState === "failed")
        list.push({
          id: "classroom",
          message: "Classroom needs to reconnect before deadlines can load.",
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else if (ws.classroom.error)
        list.push({
          id: "classroom",
          message:
            ws.classroom.error +
            (ws.timeline ? " Showing the last successful refresh." : ""),
          reconnect: false,
          busy: ws.classroom.loading,
          retry: () => ws.classroom.load(),
        });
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
      else if (
        services.includes("mia") &&
        (ws.academic.error || ws.scheduleError)
      )
        list.push({
          id: "mia",
          message:
            (ws.academic.error || ws.scheduleError) +
            (ws.courses && ws.academic.error
              ? " Showing the last successful refresh."
              : ""),
          reconnect: false,
          busy: ws.academic.loading,
          retry: () => ws.academic.load(),
        });
      else if (services.includes("attendance") && ws.attendance.error)
        list.push({
          id: "attendance",
          message: ws.attendance.error,
          reconnect: false,
          busy: ws.attendance.loading,
          retry: () => ws.attendance.load(),
        });
    }
    if (services.includes("skem")) {
      if (ws.skemState === "failed")
        list.push({
          id: "skem",
          message: "Kemahasiswaan needs to reconnect before SKEM can load.",
          reconnect: true,
          busy: reconnectBusy,
          retry: () => ws.reconnect(),
        });
      else if (ws.skem.error)
        list.push({
          id: "skem",
          message: ws.skem.error,
          reconnect: false,
          busy: ws.skem.loading,
          retry: () => ws.skem.load(),
        });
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
