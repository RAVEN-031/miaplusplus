<script lang="ts">
  import { t } from "$lib/i18n/locale.svelte";
  import { Command, Dialog } from "bits-ui";
  import { goto } from "$app/navigation";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import { abbreviate } from "$lib/components/course/courses.svelte";
  import Icon, { type IconName } from "$lib/components/ui/Icon.svelte";
  import Kbd from "$lib/components/ui/Kbd.svelte";
  import { theme } from "$lib/styles/theme.svelte";
  import { eventTimestamp, type AgendaEvent } from "../data";
  import { courseOf, dayLabel } from "$lib/workspace/display-format.svelte";
  import { getWorkspace, sections } from "../workspace.svelte";

  /** Go anywhere, run any action, or find a class or deadline. */
  const ws = getWorkspace();
  let query = $state("");
  let pending: (() => void) | undefined;

  const words = $derived(
    query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean),
  );
  const matches = (text: string) => {
    const value = text.toLocaleLowerCase();
    return words.every((word) => value.includes(word));
  };

  type Action = {
    id: string;
    label: string;
    icon: IconName;
    keys?: string[];
    hidden?: boolean;
    run: () => void;
  };
  const actions = $derived<Action[]>([
    {
      id: "refresh",
      label: t("Refresh data"),
      icon: "arrows-clockwise",
      hidden: !ws.canRefresh,
      run: () => ws.refresh(),
    },
    {
      id: "reconnect",
      label: t("Reconnect services"),
      icon: "plugs-connected",
      hidden: !ws.failedApps.length,
      run: () => ws.reconnect(),
    },
    {
      id: "sidebar",
      label: ws.sidebarCollapsed ? t("Expand sidebar") : t("Collapse sidebar"),
      icon: "sidebar-simple",
      keys: ["["],
      run: () => ws.toggleSidebar(),
    },
    {
      id: "theme-light",
      label: t("Use light appearance"),
      icon: "sun",
      hidden: theme.preference === "light",
      run: () => theme.set("light"),
    },
    {
      id: "theme-dark",
      label: t("Use dark appearance"),
      icon: "moon",
      hidden: theme.preference === "dark",
      run: () => theme.set("dark"),
    },
    {
      id: "theme-system",
      label: t("Match system appearance"),
      icon: "desktop",
      hidden: theme.preference === "system",
      run: () => theme.set("system"),
    },
    {
      id: "shortcuts",
      label: t("Show keyboard shortcuts"),
      icon: "keyboard",
      keys: ["?"],
      run: () => (ws.shortcutsOpen = true),
    },
    ws.demo
      ? {
          id: "leave",
          label: t("Leave sample workspace"),
          icon: "door-open",
          run: () => void goto("/login"),
        }
      : {
          id: "logout",
          label: t("Log out"),
          icon: "sign-out",
          run: () => (ws.logoutOpen = true),
        },
  ]);

  const visiblePages = $derived(
    sections.filter((section) =>
      matches(`${t(section.label)} ${t(section.description)} ${section.label}`),
    ),
  );
  const visibleActions = $derived(
    actions.filter((action) => !action.hidden && matches(action.label)),
  );
  /** With no query, the next few items; with one, every match. */
  const items = $derived.by(() => {
    if (!words.length)
      return ws.events
        .filter((event) => eventTimestamp(event) >= ws.now)
        .slice(0, 5);
    return ws.events
      .filter((event) =>
        matches(
          [
            event.title,
            event.course,
            abbreviate(courseOf(event)),
            event.location,
            event.kind === "class" ? "class" : "deadline assignment due",
            dayLabel(event.date, ws.today),
            event.time,
          ].join(" "),
        ),
      )
      .slice(0, 30);
  });

  function run(action: () => void) {
    pending = action;
    ws.commandOpen = false;
  }

  function openItem(event: AgendaEvent) {
    run(() => ws.openEvent(event));
  }

  $effect(() => {
    if (!ws.commandOpen) query = "";
  });
</script>

<Dialog.Root
  bind:open={ws.commandOpen}
  onOpenChangeComplete={(open) => {
    if (open) return;
    const next = pending;
    pending = undefined;
    next?.();
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="ui-scrim" />
    <Dialog.Content class="ui-dialog top command" style="--dialog-width: 38rem">
      <Dialog.Title class="sr-only">{t("Command menu")}</Dialog.Title>
      <Dialog.Description class="sr-only"
        >{t(
          "Go to a page, run an action, or find a class or deadline.",
        )}</Dialog.Description
      >
      <Command.Root shouldFilter={false} loop label={t("Command menu")}>
        <div class="input">
          <Icon name="magnifying-glass" size={18} />
          <Command.Input
            bind:value={query}
            placeholder={t("Search classes, deadlines, pages and actions…")}
          />
          <Kbd keys={["Esc"]} />
        </div>
        <Command.List class="results">
          <Command.Viewport>
            {#if items.length}
              <Command.Group value="schedule">
                <Command.GroupHeading class="group-heading"
                  >{words.length
                    ? t("Schedule")
                    : t("Coming up")}</Command.GroupHeading
                >
                <Command.GroupItems>
                  {#each items as event (event.id)}
                    <Command.Item
                      value={"event-" + event.id}
                      class="item"
                      onSelect={() => openItem(event)}
                    >
                      <CourseTag name={courseOf(event)} size="sm" />
                      <span class="main">
                        <span class="title">{event.title}</span>
                        <span class="meta num"
                          >{event.kind === "class" ? "" : t("Due ")}{dayLabel(
                            event.date,
                            ws.today,
                          )}, {event.time}{event.location
                            ? ` · ${event.location}`
                            : ""}</span
                        >
                      </span>
                      <Icon
                        name={event.kind === "class"
                          ? "calendar-blank"
                          : "flag"}
                        size={14}
                        class="kind"
                      />
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>
            {/if}
            {#if visiblePages.length}
              <Command.Group value="pages">
                <Command.GroupHeading class="group-heading"
                  >{t("Go to")}</Command.GroupHeading
                >
                <Command.GroupItems>
                  {#each visiblePages as section (section.id)}
                    <Command.Item
                      value={"page-" + section.id}
                      class="item"
                      onSelect={() => run(() => void goto(section.href))}
                    >
                      <Icon name={section.icon} size={16} />
                      <span class="main"
                        ><span class="title">{t(section.label)}</span><span
                          class="meta">{t(section.description)}</span
                        ></span
                      >
                      <Kbd keys={["G", section.key]} />
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>
            {/if}
            {#if visibleActions.length}
              <Command.Group value="actions">
                <Command.GroupHeading class="group-heading"
                  >{t("Actions")}</Command.GroupHeading
                >
                <Command.GroupItems>
                  {#each visibleActions as action (action.id)}
                    <Command.Item
                      value={"action-" + action.id}
                      class="item"
                      onSelect={() => run(action.run)}
                    >
                      <Icon name={action.icon} size={16} />
                      <span class="main"
                        ><span class="title">{action.label}</span></span
                      >
                      {#if action.keys}<Kbd keys={action.keys} />{/if}
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>
            {/if}
            <Command.Empty class="empty">
              <Icon name="magnifying-glass" weight="duotone" size={28} />
              <span
                >{t("No classes, deadlines or actions match “{query}”.", {
                  query: query.trim(),
                })}</span
              >
            </Command.Empty>
          </Command.Viewport>
        </Command.List>
      </Command.Root>
      <footer class="foot">
        <span><Kbd keys={["↑", "↓"]} /> {t("Move")}</span>
        <span><Kbd keys={["Enter"]} /> {t("Open")}</span>
        {#if ws.demo}<span class="sample">{t("Sample data")}</span>{/if}
      </footer>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  :global(.command) {
    display: flex;
    flex-direction: column;
    overflow: hidden !important;
  }
  .input {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: 3.25rem;
    padding: 0 var(--space-4);
    border-bottom: 1px solid var(--line);
    color: var(--fg-muted);
  }
  .input :global(input) {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--fg);
    font: 400 var(--text-base) / 1 var(--font-sans);
  }
  :global(.command .results) {
    max-height: min(26rem, 56dvh);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-1) var(--space-2) var(--space-2);
    scroll-padding-block: var(--space-6) var(--space-2);
  }
  :global(.command .group-heading) {
    padding: var(--space-3) var(--space-2) var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  :global(.command .item) {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 2.5rem;
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm);
    color: var(--fg);
    cursor: pointer;
  }
  :global(.command .item > .icon) {
    color: var(--fg-muted);
  }
  :global(.command .item[data-selected]) {
    background: var(--hover);
  }
  :global(.command .item[data-selected] > .icon) {
    color: var(--fg);
  }
  .main {
    display: grid;
    flex: 1;
    min-width: 0;
  }
  .title,
  .meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title {
    font-size: var(--text-sm);
  }
  .meta {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  :global(.command .empty) {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    padding: var(--space-8) var(--space-4);
    color: var(--fg-muted);
    font-size: var(--text-sm);
    text-align: center;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-2) var(--space-4);
    border-top: 1px solid var(--line);
    background: var(--surface-2);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .foot span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1-5);
  }
  .sample {
    margin-inline-start: auto;
  }
</style>
