<script lang="ts">
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import DayAxis from "$lib/dashboard/DayAxis.svelte";
  import {
    addDays,
    createSampleEvents,
    formatDay,
    jakartaToday,
    mondayOf,
  } from "$lib/dashboard/data";
  import Brand from "$lib/ui/Brand.svelte";
  import { Button } from "$lib/ui";

  const auth = new AuthSession();
  let navigationError = $state("");
  let now = $state(Date.now());
  onMount(() => {
    const stop = auth.mount();
    const timer = setInterval(() => (now = Date.now()), 30_000);
    return () => {
      stop();
      clearInterval(timer);
    };
  });

  const today = $derived(jakartaToday(new Date(now)));
  // The sample week has no Sunday classes, so preview Monday instead.
  const previewDay = $derived(
    new Date(`${today}T12:00:00Z`).getUTCDay() === 0
      ? addDays(mondayOf(today), 7)
      : today,
  );
  const sample = $derived(createSampleEvents(today));

  async function openDashboard() {
    navigationError = "";
    try {
      await goto("/dashboard", { replaceState: true });
    } catch {
      navigationError = "Could not open your dashboard. Try again.";
    }
  }

  $effect(() => {
    if (auth.status.state === "signed_in") void openDashboard();
  });

  const status = $derived(
    navigationError ||
      auth.message ||
      auth.status.message ||
      (auth.status.state === "checking"
        ? "Checking for a saved sign-in…"
        : auth.status.state === "signing_in"
          ? "Finish signing in in the myITS window."
          : ""),
  );
</script>

<svelte:head>
  <title>Sign in · MIA++</title>
  <meta
    name="description"
    content="Sign in to MIA++ with your myITS account."
  />
</svelte:head>

<main class="entry">
  <div class="intro">
    <Brand />
    <section aria-labelledby="login-heading">
      <h1 id="login-heading">Your week at ITS, on one screen.</h1>
      <p class="lede">
        Classes from MIA, deadlines from Classroom and your SKEM progress, drawn
        on one timeline. Sign in once with myITS.
      </p>
      <div class="actions">
        {#if auth.status.state === "signed_in"}
          <Button size="lg" onclick={openDashboard}>Open dashboard</Button>
        {:else if !auth.native && auth.status.state === "signed_out"}
          <Button size="lg" href="/dashboard">See the sample dashboard</Button>
          <p class="hint">
            Signing in works in the desktop app. In a browser you can explore
            sample data.
          </p>
        {:else}
          <Button
            size="lg"
            disabled={auth.busy}
            loading={auth.busy}
            onclick={() => auth.action("auth_start_login")}
          >
            {auth.status.state === "signing_in"
              ? "Waiting for myITS…"
              : auth.status.state === "checking"
                ? "Checking sign-in…"
                : "Sign in with myITS"}
          </Button>
        {/if}
        {#if auth.status.state === "error" && auth.native}
          <Button
            variant="ghost"
            onclick={() => auth.action("auth_forget_session")}
            >Clear saved sign-in</Button
          >
        {:else if auth.status.state === "signing_in"}
          <Button
            variant="ghost"
            onclick={() => auth.action("auth_cancel_login")}
            >Cancel sign-in</Button
          >
        {/if}
      </div>
      <p
        class="status"
        class:error={auth.status.state === "error" || !!navigationError}
        role="status"
      >
        {status}
      </p>
    </section>
    <footer>
      An independent student project. Not affiliated with or endorsed by ITS.
    </footer>
  </div>

  <figure class="preview" aria-labelledby="preview-caption">
    <figcaption id="preview-caption">
      <strong>Sample day</strong>
      <span
        >{formatDay(previewDay, {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}</span
      >
    </figcaption>
    <div class="sheet">
      <DayAxis
        events={sample}
        date={previewDay}
        {now}
        label="Sample schedule with made-up classes and deadlines"
      />
    </div>
  </figure>
</main>

<style>
  .entry {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    min-height: 100dvh;
  }
  .intro {
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: var(--space-8);
    padding: var(--space-8) clamp(var(--space-6), 5vw, var(--space-16));
  }
  section {
    align-self: center;
    max-width: 30rem;
  }
  h1 {
    font-size: var(--text-4xl);
    font-variation-settings: "opsz" 96;
    line-height: 1.05;
    letter-spacing: -0.03em;
  }
  .lede {
    max-width: 40ch;
    margin: var(--space-5) 0 var(--space-8);
    color: var(--muted-foreground);
    font-size: var(--text-lg);
    line-height: 1.55;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }
  .hint {
    flex-basis: 100%;
    max-width: 40ch;
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .status {
    min-height: 1.5rem;
    margin-top: var(--space-4);
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .status.error {
    color: var(--destructive);
  }
  footer {
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .preview {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--space-4);
    margin: 0;
    padding: var(--space-8) clamp(var(--space-6), 4vw, var(--space-12)) 0;
    background: var(--rail);
    background-image:
      radial-gradient(
        ellipse at 100% 0%,
        var(--schedule-glow),
        transparent 65%
      ),
      repeating-radial-gradient(
        ellipse at 115% -15%,
        transparent 0 27px,
        var(--schedule-rule) 28px 29px,
        transparent 30px 45px
      );
    background-blend-mode: soft-light, normal;
    color: var(--rail-ink);
    overflow: hidden;
  }
  figcaption {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
    font-size: var(--text-sm);
  }
  figcaption strong {
    font: 600 var(--text-lg) / 1.2 var(--font-display);
  }
  @media (forced-colors: active) {
    .preview {
      background-image: none;
    }
  }
  figcaption span {
    color: var(--rail-muted);
  }
  .sheet {
    --axis-hour: 3.25rem;
    min-height: 0;
    padding: var(--space-4) var(--space-5) var(--space-6);
    border-radius: var(--radius-panel) var(--radius-panel) 0 0;
    background: var(--surface);
    color: var(--foreground);
    overflow: hidden;
    -webkit-mask-image: linear-gradient(to bottom, #000 93%, transparent);
    mask-image: linear-gradient(to bottom, #000 93%, transparent);
  }
  @media (max-width: 55.99rem) {
    .entry {
      grid-template-columns: minmax(0, 1fr);
    }
    .intro {
      min-height: auto;
      padding: var(--space-6) var(--space-4) var(--space-8);
    }
    section {
      margin-block: var(--space-8) 0;
    }
    h1 {
      font-size: var(--text-3xl);
    }
    .lede {
      font-size: var(--text-md);
    }
    footer {
      grid-row: 3;
    }
    .preview {
      max-height: 34rem;
      padding: var(--space-6) var(--space-4) 0;
    }
  }
  @media (forced-colors: active) {
    .sheet {
      border: 1px solid CanvasText;
      mask-image: none;
    }
  }
</style>
