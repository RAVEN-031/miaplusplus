<script lang="ts">
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import { ArrowRight, MapPin } from "@lucide/svelte";
  import Brand from "$lib/ui/Brand.svelte";
  import { Button } from "$lib/ui";

  const auth = new AuthSession();
  let navigationError = $state("");
  onMount(() => auth.mount());

  async function openDashboard() {
    navigationError = "";
    try {
      await goto("/dashboard", { replaceState: true });
    } catch {
      navigationError = "Could not open your dashboard. Please try again.";
    }
  }

  $effect(() => {
    if (auth.status.state === "signed_in") void openDashboard();
  });
</script>

<svelte:head>
  <title>Sign in · MIA++</title>
  <meta name="description" content="Sign in to MIA++ with your ITS account." />
</svelte:head>

<main class="entry">
  <div class="entry-body">
    <header><Brand /></header>
    <section aria-labelledby="login-heading">
      <h1 id="login-heading">Your study desk<span>.</span></h1>
      <p class="description">
        Your class timetable, Classroom deadlines and academic progress at ITS,
        together in one place.
      </p>
      <div class="actions">
        {#if auth.status.state === "signed_in"}
          <Button size="lg" onclick={openDashboard}
            >Open dashboard <ArrowRight aria-hidden="true" /></Button
          >
        {:else if !auth.native && auth.status.state === "signed_out"}
          <Button size="lg" href="/dashboard"
            >View sample dashboard <ArrowRight aria-hidden="true" /></Button
          >
          <p class="hint">
            Sign in with myITS in the desktop app to see your own schedule.
          </p>
        {:else}
          <Button
            size="lg"
            disabled={auth.busy}
            loading={auth.busy}
            onclick={() => auth.action("auth_start_login")}
          >
            Sign in with myITS {#if !auth.busy}<ArrowRight
                aria-hidden="true"
              />{/if}
          </Button>
        {/if}
        {#if auth.status.state === "error" && auth.native}
          <Button
            variant="ghost"
            onclick={() => auth.action("auth_forget_session")}
            >Reset saved sign-in</Button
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
        {navigationError ||
          auth.message ||
          auth.status.message ||
          (auth.status.state === "checking"
            ? "Checking your saved session…"
            : auth.status.state === "signing_in"
              ? "Continue in the ITS sign-in window."
              : "")}
      </p>
    </section>
    <footer>Independent student project</footer>
  </div>
  <figure>
    <picture>
      <source
        media="(prefers-color-scheme: dark)"
        srcset="/its-library-evening.webp"
      />
      <img
        src="/its-library.webp"
        alt="The ITS central library in Surabaya"
        width="1023"
        height="614"
      />
    </picture>
    <figcaption>
      <span><MapPin size={14} aria-hidden="true" /> Sukolilo, Surabaya</span>
      <strong>ITS Library</strong>
      <a href="/its-library-credit.txt" target="_blank" rel="noreferrer"
        >Photo credit</a
      >
    </figcaption>
  </figure>
</main>

<style>
  .entry {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: clamp(1.5rem, 4vw, 4rem);
    max-width: 100rem;
    margin: auto;
    padding: clamp(1rem, 2.1vw, 2rem);
    min-height: 100dvh;
  }
  .entry-body {
    display: grid;
    grid-template-rows: auto 1fr auto;
    padding: clamp(0.75rem, 3vw, 3rem);
    min-width: 0;
  }
  section {
    align-self: center;
    max-width: 32rem;
    margin-block: 3rem;
  }
  h1 {
    font: 400 clamp(3.65rem, 6.5vw, 6.7rem)/1.04 var(--display);
    letter-spacing: -0.035em;
    text-wrap: balance;
  }
  h1 span {
    color: var(--primary);
  }
  .description {
    max-width: 31ch;
    margin: 1.15rem 0 1.8rem;
    color: var(--muted-foreground);
    font-size: clamp(0.95rem, 1.3vw, 1.15rem);
    line-height: 1.6;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.85rem;
  }
  .actions :global(.mia-button) {
    justify-content: space-between;
    gap: 1.75rem;
  }
  .hint,
  .status,
  footer {
    font-size: 0.8rem;
    color: var(--muted-foreground);
  }
  .hint {
    max-width: 35ch;
    flex-basis: 100%;
  }
  .status:not(:empty) {
    margin-top: 1rem;
    padding-left: 0.7rem;
    border-left: 2px solid var(--primary);
  }
  .error {
    color: var(--destructive);
  }
  footer {
    border-top: 1px solid var(--border);
    padding-top: 1rem;
  }
  figure {
    margin: 0;
    position: relative;
    isolation: isolate;
    min-width: 0;
    overflow: hidden;
    border-radius: var(--radius-panel);
    background: var(--pine);
    color: var(--on-pine);
  }
  figure img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 52% 50%;
    filter: saturate(0.78);
  }
  figure::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      0deg,
      rgba(8, 31, 23, 0.96) 0%,
      rgba(8, 31, 23, 0.78) 17%,
      transparent 48%
    );
    pointer-events: none;
  }
  figcaption {
    position: absolute;
    inset: auto clamp(1.25rem, 3vw, 3.5rem) clamp(1.25rem, 3vw, 3.5rem);
    z-index: 1;
    display: grid;
    gap: 0.4rem;
    color: #fff;
  }
  figcaption span {
    display: flex;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.8rem;
  }
  figcaption strong {
    font: 400 clamp(2.1rem, 4.5vw, 5rem)/1.15 var(--display);
    letter-spacing: -0.04em;
  }
  figcaption a {
    justify-self: start;
    color: inherit;
    font-size: 0.75rem;
    text-underline-offset: 3px;
    text-decoration: underline;
  }
  @media (max-width: 42.99rem) {
    .entry {
      grid-template-columns: minmax(0, 1fr);
      min-height: 100dvh;
      grid-template-rows: auto 1fr;
      gap: 0.75rem;
      padding: 1rem;
    }
    .entry-body {
      padding: 0.45rem 0.25rem 0.6rem;
    }
    section {
      margin: 2.35rem 0 1.75rem;
    }
    h1 {
      font-size: clamp(3.2rem, 11vw, 4.5rem);
    }
    .description {
      margin: 0.8rem 0 1.2rem;
    }
    figure {
      min-height: 13rem;
    }
    figure img {
      object-position: 50% 52%;
    }
  }
  @media (prefers-color-scheme: dark) {
    figure img {
      object-position: 60% 50%;
    }
  }
  @media (forced-colors: active) {
    figure figcaption {
      background: Canvas;
      color: CanvasText;
      padding: 0.5rem;
    }
  }
</style>
