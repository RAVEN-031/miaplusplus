<script lang="ts">
  import Brand from "$lib/ui/Brand.svelte";
  import { ArrowLeft, ArrowDown } from "@lucide/svelte";
  import { onMount, tick } from "svelte";
  import { dismissToast } from "$lib/ui/feedback.svelte";
  import {
    Button,
    IconButton,
    Icon,
    TextField,
    Textarea,
    Select,
    Checkbox,
    Switch,
    Field,
    Card,
    Badge,
    Tabs,
    TabPanel,
    Dialog,
    toast,
  } from "$lib/ui";

  let theme = $state("system");
  let tab = $state("profile");
  let activeSection = $state("foundations");
  let name = $state("Mahasiswa ITS");
  let email = $state("student@example.com");
  let bio = $state("My classes, assignments, and campus activities.");
  let enabled = $state(true);
  let updates = $state(false);
  let density = $state("comfortable");
  let submitted = $state(false);
  let touched = $state({ name: false, email: false });
  let profileStatus = $state("");
  let notificationStatus = $state("");
  let dialog = $state(false);
  let dialogName = $state("");
  let dialogError = $state("");
  let copied = $state("");
  let tokenValues = $state<Record<string, string>>({});
  const sections = ["Foundations", "Components", "Patterns"];
  const tokens = [
    ["Background", "--background"],
    ["Text", "--foreground"],
    ["Primary", "--primary"],
    ["Now line", "--signal"],
    ["Secondary text", "--muted-foreground"],
    ["Border", "--border"],
  ];
  const nameError = $derived(
    (submitted || touched.name) && !name.trim()
      ? "Enter a display name."
      : undefined,
  );
  const emailError = $derived(
    (submitted || touched.email) && !/^\S+@\S+\.\S+$/.test(email)
      ? "Enter an email address, such as you@example.com."
      : undefined,
  );

  function refreshPalette() {
    const styles = getComputedStyle(document.documentElement);
    tokenValues = Object.fromEntries(
      tokens.map(([, token]) => [token, styles.getPropertyValue(token).trim()]),
    );
  }
  function setTheme(value: string) {
    theme = value;
    try {
      localStorage.setItem("mia-design-system-theme", value);
    } catch {}
    if (value === "system")
      delete document.documentElement.dataset.previewTheme;
    else document.documentElement.dataset.previewTheme = value;
    document.documentElement.dataset.theme =
      value === "system"
        ? matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : value;
    requestAnimationFrame(refreshPalette);
  }
  onMount(() => {
    let stored = "system";
    try {
      stored = localStorage.getItem("mia-design-system-theme") ?? "system";
    } catch {}
    setTheme(["system", "light", "dark"].includes(stored) ? stored : "system");
    const appearance = matchMedia("(prefers-color-scheme: dark)");
    const contrast = matchMedia("(prefers-contrast: more)");
    const forcedColors = matchMedia("(forced-colors: active)");
    const change = () => {
      if (theme === "system") {
        document.documentElement.dataset.theme = appearance.matches
          ? "dark"
          : "light";
        requestAnimationFrame(refreshPalette);
      }
    };
    const refresh = () => requestAnimationFrame(refreshPalette);
    appearance.addEventListener("change", change);
    contrast.addEventListener("change", refresh);
    forcedColors.addEventListener("change", refresh);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) activeSection = entry.target.id;
      },
      { rootMargin: "-5% 0px -65% 0px" },
    );
    document
      .querySelectorAll("main > section[id]")
      .forEach((section) => observer.observe(section));
    return () => {
      appearance.removeEventListener("change", change);
      contrast.removeEventListener("change", refresh);
      forcedColors.removeEventListener("change", refresh);
      observer.disconnect();
      dismissToast();
      delete document.documentElement.dataset.previewTheme;
      document.documentElement.dataset.theme = appearance.matches
        ? "dark"
        : "light";
    };
  });
  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(`var(${token})`);
      toast(`Copied ${token}`);
    } catch {
      copied = `var(${token})`;
      toast("Clipboard unavailable. Select the token below.");
    }
  }
  function resetDemo() {
    const snapshot = { name, email, bio, enabled, updates, density };
    name = "Mahasiswa ITS";
    email = "student@example.com";
    bio = "My classes, assignments, and campus activities.";
    enabled = true;
    updates = false;
    density = "comfortable";
    submitted = false;
    touched = { name: false, email: false };
    profileStatus = "";
    notificationStatus = "";
    toast("Demo preferences reset.", {
      actionLabel: "Undo",
      onAction: () => {
        ({ name, email, bio, enabled, updates, density } = snapshot);
        toast("Previous preferences restored.");
      },
    });
  }
  function editName() {
    dialogName = name;
    dialogError = "";
    dialog = true;
  }
  function applyName() {
    if (!dialogName.trim()) {
      dialogError = "Enter a display name.";
      return;
    }
    name = dialogName.trim();
    profileStatus = "";
    dialog = false;
    toast("Display name updated.");
  }
  async function save(form: HTMLFormElement) {
    submitted = true;
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      profileStatus = "Check the highlighted fields.";
      await tick();
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    profileStatus = "Preferences saved for this session.";
  }
</script>

<svelte:head>
  <title>Design system · MIA++</title>
  <meta
    name="description"
    content="A compact reference for the mia++ design system, built with shadcn-svelte."
  />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to content</a>
<header class="masthead">
  <div class="masthead-inner">
    <Brand />
    <a href="/"><ArrowLeft size={15} aria-hidden="true" /> Student workspace</a>
  </div>
</header>
<div class="catalog">
  <div class="catalog-title">
    <h1>Design system</h1>
    <p>Type, colour and controls for the MIA++ student workspace.</p>
  </div>
  <aside class="catalog-index">
    <nav aria-label="Sections">
      {#each sections as section}<a
          href={"#" + section.toLowerCase()}
          aria-current={activeSection === section.toLowerCase()
            ? "location"
            : undefined}
          onclick={() => (activeSection = section.toLowerCase())}
          >{section}<ArrowDown size={14} aria-hidden="true" /></a
        >{/each}
    </nav>
    <label for="preview-theme">Preview theme</label>
    <Select
      id="preview-theme"
      value={theme}
      onchange={(event) => setTheme(event.currentTarget.value)}
    >
      <option value="system">System</option><option value="light">Light</option
      ><option value="dark">Dark</option>
    </Select>
  </aside>
  <main id="main-content" tabindex="-1">
    <section id="foundations" aria-labelledby="foundations-heading">
      <h2 id="foundations-heading">Foundations</h2>
      <div class="palette">
        {#each tokens as [label, token]}<button
            type="button"
            class="swatch"
            aria-label={"Copy " + token}
            onclick={() => copy(token)}
          >
            <span class="color" style={"background:var(" + token + ")"}
            ></span><span>{label}</span><code>{tokenValues[token] ?? "—"}</code>
          </button>{/each}
      </div>
      {#if copied}<p class="copy-fallback">
          Copy manually: <code>{copied}</code>
        </p>{/if}
      <div class="foundation-details">
        <div>
          <h3>Typography</h3>
          <p class="type-sample">Bricolage Grotesque</p>
          <p class="type-body">
            Atkinson Hyperlegible Next for controls and body text
          </p>
          <code>System mono for values</code>
        </div>
        <div>
          <h3>Spacing</h3>
          <div class="spacing">
            {#each [4, 8, 12, 16, 24, 32, 48] as space}<span
                ><i style={"width:" + space / 16 + "rem"}></i><code
                  >{space}</code
                ></span
              >{/each}
          </div>
        </div>
        <div>
          <h3>Shape</h3>
          <p class="shape-sample">
            <span>8px controls</span><span>14px panels</span>
          </p>
        </div>
      </div>
    </section>

    <section id="components" aria-labelledby="components-heading">
      <h2 id="components-heading">Components</h2>
      <div class="component-grid">
        <Card class="p-5"
          ><h3>Buttons</h3>
          <div class="examples">
            <div class="row">
              <Button onclick={() => toast("Primary action clicked.")}
                >Primary</Button
              ><Button
                variant="secondary"
                onclick={() => toast("Secondary action clicked.")}
                >Secondary</Button
              ><Button
                variant="ghost"
                onclick={() => toast("Ghost action clicked.")}>Ghost</Button
              ><Button variant="destructive" onclick={resetDemo}
                >Reset demo</Button
              >
            </div>
            <div class="row">
              <Button size="sm" onclick={() => toast("Small action clicked.")}
                >Small</Button
              ><Button onclick={() => toast("Default action clicked.")}
                >Default</Button
              ><Button size="lg" onclick={() => toast("Large action clicked.")}
                >Large</Button
              ><IconButton
                label="Show notification"
                onclick={() => toast("This is a notification.")}
                ><Icon name="bell" /></IconButton
              >
            </div>
            <div class="row">
              <Button disabled>Disabled</Button><Button loading>Loading</Button>
            </div>
          </div></Card
        >
        <Card class="p-5"
          ><h3>Fields</h3>
          <div class="examples stack">
            <Field
              id="sample-name"
              label="Input"
              description="A short hint for the field."
              ><TextField
                id="sample-name"
                placeholder="Enter a value"
                aria-describedby="sample-name-description"
              /></Field
            >
            <Field id="sample-textarea" label="Textarea"
              ><Textarea
                id="sample-textarea"
                placeholder="Write something…"
              /></Field
            >
            <TextField
              aria-label="Disabled input example"
              value="Disabled input"
              disabled
            />
          </div></Card
        >
        <Card class="p-5"
          ><h3>Selection</h3>
          <div class="examples stack">
            <Field id="density" label="Select"
              ><Select id="density" bind:value={density}
                ><option value="comfortable">Comfortable</option><option
                  value="compact">Compact</option
                ></Select
              ></Field
            >
            <div class="row">
              <Checkbox bind:checked={updates} label="Checkbox" /><Checkbox
                checked
                disabled
                label="Disabled"
              />
            </div>
            <div class="row">
              <Switch bind:checked={enabled} label="Switch" /><Switch
                checked
                disabled
                label="Disabled"
              />
            </div>
          </div></Card
        >
        <Card class="p-5"
          ><h3>Badges & feedback</h3>
          <div class="examples stack">
            <div class="row">
              <Badge>Default</Badge><Badge tone="info">Available</Badge><Badge
                tone="danger">Needs attention</Badge
              >
            </div>
            <p class="muted">
              Cards group related content. Dialogs focus on one task.
            </p>
            <div class="row">
              <Button variant="secondary" onclick={editName}>Edit name…</Button
              ><Button
                variant="secondary"
                onclick={() =>
                  toast("Notifications stay visible until dismissed.")}
                >Show toast</Button
              >
            </div>
          </div></Card
        >
      </div>
    </section>

    <section id="patterns" aria-labelledby="patterns-heading">
      <h2 id="patterns-heading">Settings pattern</h2>
      <Card class="p-5">
        <Tabs
          bind:value={tab}
          id="preferences"
          label="Preference categories"
          items={[
            { value: "profile", label: "Profile" },
            { value: "notifications", label: "Notifications" },
          ]}
        >
          <TabPanel
            value="profile"
            id="preferences-panel-profile"
            class="settings-body"
          >
            <form
              onsubmit={(event) => {
                event.preventDefault();
                save(event.currentTarget);
              }}
              novalidate
            >
              <div class="form-grid">
                <Field id="name" label="Display name" required error={nameError}
                  ><TextField
                    id="name"
                    bind:value={name}
                    required
                    autocomplete="name"
                    onblur={() => (touched.name = true)}
                    oninput={() => (profileStatus = "")}
                    aria-invalid={!!nameError}
                    aria-describedby={nameError ? "name-error" : undefined}
                  /></Field
                >
                <Field
                  id="email"
                  label="Email address"
                  required
                  error={emailError}
                  ><TextField
                    id="email"
                    type="email"
                    bind:value={email}
                    required
                    autocomplete="email"
                    spellcheck={false}
                    onblur={() => (touched.email = true)}
                    oninput={() => (profileStatus = "")}
                    aria-invalid={!!emailError}
                    aria-describedby={emailError ? "email-error" : undefined}
                  /></Field
                >
                <div class="full-width">
                  <Field id="bio" label="About"
                    ><Textarea
                      id="bio"
                      bind:value={bio}
                      oninput={() => (profileStatus = "")}
                    /></Field
                  >
                </div>
              </div>
              <div class="form-footer">
                <p class="save-status" role="status">
                  {profileStatus || "Demo changes last for this session."}
                </p>
                <div class="row">
                  <Button variant="ghost" onclick={resetDemo}>Reset</Button
                  ><Button type="submit">Save preferences</Button>
                </div>
              </div>
            </form>
          </TabPanel>
          <TabPanel
            value="notifications"
            id="preferences-panel-notifications"
            class="settings-body"
          >
            <div class="stack">
              <Switch
                bind:checked={enabled}
                label="Desktop notifications"
              /><Checkbox bind:checked={updates} label="Product updates" />
              <div class="form-footer">
                <p class="save-status" role="status">
                  {notificationStatus ||
                    "Demo controls only; no system notifications are sent."}
                </p>
                <Button
                  onclick={() =>
                    (notificationStatus =
                      "Notification preferences saved for this session.")}
                  >Save preferences</Button
                >
              </div>
            </div>
          </TabPanel>
        </Tabs>
      </Card>
    </section>

    <details class="usage">
      <summary>Usage example</summary>
      <pre><code
          >{`import { Button, Field, TextField, toast } from '$lib/ui';\n\n<Button onclick={() => toast('Saved.')}>Save</Button>`}</code
        ></pre>
    </details>
  </main>
</div>

<Dialog
  bind:open={dialog}
  title="Edit display name"
  description="Update the name in the settings example."
>
  <form
    onsubmit={(event) => {
      event.preventDefault();
      applyName();
    }}
    novalidate
  >
    <Field
      id="dialog-name"
      label="Display name"
      required
      error={dialogError || undefined}
      ><TextField
        id="dialog-name"
        bind:value={dialogName}
        required
        autocomplete="name"
        oninput={() => (dialogError = "")}
        aria-invalid={!!dialogError}
        aria-describedby={dialogError ? "dialog-name-error" : undefined}
      /></Field
    >
    <div class="dialog-actions">
      <Button variant="secondary" onclick={() => (dialog = false)}
        >Cancel</Button
      ><Button type="submit">Apply name</Button>
    </div>
  </form>
</Dialog>

<style>
  .masthead {
    background: var(--pine);
    color: var(--on-pine);
  }
  .masthead-inner,
  .catalog {
    width: min(100% - 3rem, 78rem);
    margin-inline: auto;
  }
  .masthead-inner {
    min-height: 4rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .masthead-inner a {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    color: inherit;
    font-size: 0.8rem;
    text-decoration: none;
    min-height: 2.75rem;
  }
  .masthead-inner a:hover {
    text-decoration: underline;
  }
  .catalog {
    display: grid;
    grid-template-columns: 10.5rem minmax(0, 1fr);
    column-gap: clamp(1.5rem, 4vw, 4.5rem);
    padding-bottom: 3rem;
  }
  .catalog-title {
    grid-column: 1/-1;
    padding: clamp(1.75rem, 4vw, 3.5rem) 0 1.75rem;
    border-bottom: 1px solid var(--border);
    margin-bottom: 1.75rem;
  }
  h1 {
    font: 400 clamp(2.8rem, 5.5vw, 5.2rem)/1.05 var(--display);
    letter-spacing: -0.035em;
  }
  .catalog-title p {
    color: var(--muted-foreground);
    margin-top: 0.75rem;
    font-size: 0.95rem;
  }
  .catalog-index {
    position: sticky;
    top: 1rem;
    align-self: start;
    min-width: 0;
  }
  nav {
    display: grid;
    gap: 0.2rem;
  }
  nav a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.6rem 0.75rem;
    border-radius: var(--radius-control);
    font-size: 0.85rem;
    text-decoration: none;
    color: var(--muted-foreground);
  }
  nav a :global(svg) {
    visibility: hidden;
  }
  nav a:hover {
    background: var(--muted);
    color: var(--foreground);
  }
  nav a[aria-current] {
    background: var(--accent-soft);
    color: var(--primary);
    font-weight: 600;
  }
  nav a[aria-current] :global(svg) {
    visibility: visible;
  }
  .catalog-index label {
    display: block;
    border-top: 1px solid var(--border);
    margin: 1.25rem 0 0.4rem;
    padding-top: 1rem;
    font-weight: 600;
    font-size: 0.78rem;
  }
  main {
    min-width: 0;
  }
  main:focus {
    outline: none;
  }
  section {
    scroll-margin-top: 1rem;
    margin-bottom: 1.75rem;
  }
  h2 {
    font: 400 1.75rem/1.25 var(--display);
    letter-spacing: -0.035em;
    margin-bottom: 1rem;
  }
  h3 {
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .palette {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.45rem;
  }
  .swatch {
    display: grid;
    gap: 0.25rem;
    text-align: start;
    min-width: 0;
    background: transparent;
    border: 0;
    padding: 0;
    border-radius: var(--radius-control);
    font-size: 0.8125rem;
  }
  .color {
    height: clamp(4rem, 7vw, 6.5rem);
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    margin-bottom: 0.25rem;
  }
  .swatch:hover .color {
    border-color: var(--primary);
  }
  .swatch:active .color {
    outline: 2px solid var(--primary);
    outline-offset: -3px;
  }
  .swatch code {
    color: var(--muted-foreground);
    overflow-wrap: anywhere;
  }
  .foundation-details {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr) minmax(0, 0.85fr);
    gap: 1.25rem;
    padding: 1rem 0;
    border-bottom: 1px solid var(--border);
    margin-top: 1rem;
  }
  .foundation-details h3 {
    color: var(--muted-foreground);
    font-size: 0.75rem;
    margin-bottom: 0.5rem;
  }
  .type-sample {
    font: 400 2.25rem/1.2 var(--display);
    letter-spacing: -0.04em;
  }
  .type-body {
    font-size: 0.8rem;
    margin: 0.35rem 0;
  }
  .foundation-details code {
    color: var(--muted-foreground);
  }
  .spacing {
    display: flex;
    align-items: start;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .spacing > span {
    display: grid;
    gap: 0.5rem;
    justify-items: start;
  }
  .spacing i {
    display: block;
    height: 0.375rem;
    background: var(--primary);
  }
  .shape-sample {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    font-size: 0.75rem;
  }
  .shape-sample span {
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    padding: 0.5rem 0.625rem;
  }
  .shape-sample span + span {
    border-radius: var(--radius-panel);
  }
  .component-grid :global(.card),
  #patterns :global(.card) {
    background: var(--surface);
  }
  .component-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
  .examples {
    margin-top: 1rem;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    flex-wrap: wrap;
  }
  .examples > .row + .row {
    margin-top: 0.875rem;
  }
  .stack {
    display: grid;
    gap: 0.875rem;
  }
  .muted,
  .save-status {
    color: var(--muted-foreground);
    font-size: 0.8125rem;
  }
  .form-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  .full-width {
    grid-column: 1/-1;
  }
  :global(.settings-body) {
    padding-top: 1rem;
  }
  .form-footer {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    margin-top: 1rem;
  }
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.625rem;
    flex-wrap: wrap;
    margin-top: 1.25rem;
  }
  .usage {
    font-size: 0.8125rem;
    border-top: 1px solid var(--border);
    padding-top: 1rem;
  }
  summary {
    cursor: pointer;
    color: var(--muted-foreground);
    width: fit-content;
    min-height: 2rem;
  }
  summary:hover {
    color: var(--foreground);
  }
  pre {
    background: var(--muted);
    border-radius: var(--radius-control);
    padding: 1rem;
    margin-top: 0.75rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .copy-fallback {
    padding: 0.5rem 0;
    font-size: 0.8125rem;
    user-select: all;
  }
  @media (max-width: 58rem) {
    .catalog {
      grid-template-columns: minmax(0, 1fr);
    }
    .catalog-index {
      position: static;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }
    .catalog-index label {
      margin: 0 0 0 auto;
      padding: 0;
      border: 0;
    }
    nav {
      display: flex;
      gap: 0.15rem;
    }
    nav a {
      gap: 0.3rem;
    }
  }
  @media (max-width: 40rem) {
    .masthead-inner,
    .catalog {
      width: calc(100% - 2rem);
    }
    .catalog-title {
      margin-bottom: 1rem;
    }
    .catalog-index label {
      margin-left: 0;
    }
    .catalog-index nav {
      flex-basis: 100%;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    nav a {
      justify-content: center;
      padding: 0.55rem 0.15rem;
      font-size: 0.8rem;
    }
    nav a :global(svg) {
      display: none;
    }

    .foundation-details,
    .component-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .palette {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .color {
      height: 3.5rem;
    }
  }
  @media (pointer: coarse) {
    nav a,
    summary {
      min-height: 2.75rem;
    }
  }
</style>
