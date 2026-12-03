<script lang="ts">
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import AppearanceMenu from "$lib/components/AppearanceMenu.svelte";
  import Brand from "$lib/components/Brand.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Spinner from "$lib/components/ui/Spinner.svelte";

  const auth = new AuthSession();
  let navigationError = $state("");

  onMount(() => auth.mount());

  /** Both CC BY-SA: each credit must name the work, author and licence. */
  const photos = [
    {
      theme: "light",
      src: "/images/campus-litbang.webp",
      width: 1400,
      height: 1754,
      alt: "The ITS research tower in Sukolilo, Surabaya, against a pale sky",
      title: "Gedung Litbang ITS",
      source:
        "https://commons.wikimedia.org/wiki/File:Gedung_Litbang_ITS_(34724191986).jpg",
      author: "Ya, saya inBaliTimur",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    },
    {
      theme: "dark",
      src: "/images/campus-library-night.webp",
      width: 1800,
      height: 1048,
      alt: "The ITS library in Sukolilo, Surabaya, lit up at night",
      title: "ITS Library",
      source: "https://commons.wikimedia.org/wiki/File:ITS_Library.jpg",
      author: "Institut Teknologi Sepuluh Nopember",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  ] as const;

  async function openDashboard() {
    navigationError = "";
    try {
      await goto("/dashboard", { replaceState: true });
    } catch {
      navigationError = "Could not open your workspace. Try again.";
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
  const failed = $derived(auth.status.state === "error" || !!navigationError);
  /** A spinner only while something is actually in progress. */
  const working = $derived(!failed && auth.busy);
  const sources = [
    {
      icon: "calendar-dots",
      name: "MIA",
      text: "Timetable, rooms, IPK and SKS",
    },
    { icon: "clipboard-text", name: "Classroom", text: "Assignment deadlines" },
    {
      icon: "graduation-cap",
      name: "Kemahasiswaan",
      text: "SKEM credits and applications",
    },
  ] as const;
</script>

<svelte:head>
  <title>Sign in · MIA++</title>
  <meta
    name="description"
    content="Sign in to MIA++ with your myITS account."
  />
</svelte:head>

<div class="login">
  <main class="access">
    <header class="bar">
      <Brand />
      <AppearanceMenu />
    </header>

    <div class="copy">
      <h1 class="enter" style:--i={0}>
        Your classes, deadlines and record in one place.
      </h1>
      <p class="lede enter" style:--i={1}>
        Sign in once with myITS. MIA++ brings together what MIA, Classroom and
        Kemahasiswaan each show on their own.
      </p>

      <div class="actions enter" style:--i={2}>
        {#if auth.status.state === "signed_in"}
          <Button
            size="lg"
            variant="primary"
            iconRight="arrow-right"
            onclick={openDashboard}>Open your workspace</Button
          >
        {:else if !auth.native && auth.status.state === "signed_out"}
          <Button
            size="lg"
            variant="primary"
            href="/dashboard"
            iconRight="arrow-right">Explore the sample workspace</Button
          >
          <p class="hint">
            Signing in works in the desktop app. In a browser you can look
            around with sample data.
          </p>
        {:else}
          <Button
            size="lg"
            variant="primary"
            loading={auth.busy}
            disabled={auth.busy}
            onclick={() => auth.action("auth_start_login")}
          >
            {auth.status.state === "signing_in"
              ? "Waiting for myITS…"
              : auth.status.state === "checking"
                ? "Checking sign-in…"
                : "Sign in with myITS"}
          </Button>
          {#if auth.status.state === "signing_in"}
            <Button
              size="lg"
              variant="ghost"
              onclick={() => auth.action("auth_cancel_login")}>Cancel</Button
            >
          {:else if auth.status.state === "error" && auth.native}
            <Button
              size="lg"
              variant="ghost"
              onclick={() => auth.action("auth_forget_session")}
              >Clear saved sign-in</Button
            >
          {/if}
        {/if}
      </div>

      {#if status}
        <p class="status" class:failed role={failed ? "alert" : "status"}>
          {#if failed}<Icon
              name="warning-circle"
              weight="fill"
              size={16}
            />{:else if working}<Spinner size={14} />{:else}<Icon
              name="info"
              size={16}
            />{/if}
          {status}
        </p>
      {/if}

      <ul
        class="sources enter"
        style:--i={3}
        aria-label="Where your data comes from"
      >
        {#each sources as source (source.name)}
          <li>
            <Icon name={source.icon} size={16} />
            <span><strong>{source.name}</strong> {source.text}</span>
          </li>
        {/each}
      </ul>
    </div>

    <footer class="foot">
      <p>
        An independent student project, not affiliated with ITS. Sign-in uses
        the official myITS window, and the session stays in your system
        keychain.
      </p>
    </footer>
  </main>

  <!-- The campus, set in the app's graphite: the research tower by day,
       the library by night. Lazy, so only the visible theme's photo loads. -->
  <figure class="campus">
    {#each photos as photo (photo.theme)}
      <img
        class={photo.theme}
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading="lazy"
        decoding="async"
      />
    {/each}
    <figcaption>
      <span class="place">ITS Sukolilo, Surabaya</span>
      {#each photos as photo (photo.theme)}
        <span class="credit {photo.theme}"
          ><a href={photo.source} target="_blank" rel="noopener noreferrer"
            >{photo.title}</a
          >
          by {photo.author},
          <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer"
            >{photo.license}</a
          ></span
        >
      {/each}
    </figcaption>
  </figure>
</div>

<style>
  .login {
    display: grid;
    grid-template-columns: minmax(22rem, 34rem) minmax(0, 1fr);
    min-height: 100dvh;
  }
  .access {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    padding: var(--space-5) var(--space-10) var(--space-6);
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .copy {
    display: grid;
    align-content: center;
    gap: var(--space-5);
    flex: 1;
    max-width: 28rem;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 400;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }
  .lede {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-md);
    line-height: 1.55;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  .hint {
    flex-basis: 100%;
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    background: var(--surface-2);
    color: var(--fg);
    font-size: var(--text-sm);
  }
  .status.failed {
    background: var(--danger-soft);
  }
  .status.failed :global(.icon) {
    color: var(--danger);
  }
  .sources {
    display: grid;
    gap: var(--space-2);
    margin: var(--space-2) 0 0;
    padding: var(--space-4) 0 0;
    border-top: 1px solid var(--line);
    list-style: none;
  }
  .sources li {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2-5, 0.625rem);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .sources li :global(.icon) {
    margin-top: 0.125rem;
    color: var(--fg);
  }
  .sources strong {
    color: var(--fg);
    font-weight: 500;
  }
  .foot p {
    max-width: 30rem;
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    line-height: 1.6;
  }
  .campus {
    position: relative;
    margin: 0;
    overflow: hidden;
    border-left: 1px solid var(--line);
    background: var(--bg-sidebar);
  }
  .campus img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 35%;
    /* Daylight, pulled toward the graphite palette. */
    filter: saturate(0.55) contrast(1.02) brightness(1.02);
  }
  /* A wash in the page's own tones: graphite tint over the sky, and a
     fade into the sign-in column so the photo meets it without a seam. */
  .campus::before,
  .campus::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .campus::before {
    background: oklch(0.55 0.04 265 / 0.12);
    mix-blend-mode: multiply;
  }
  .campus::after {
    background:
      linear-gradient(
        to right,
        color-mix(in oklch, var(--bg) 55%, transparent),
        transparent 28%
      ),
      linear-gradient(
        to top,
        color-mix(in oklch, var(--bg) 85%, transparent),
        transparent 30%
      );
  }
  .campus .dark {
    display: none;
  }
  :global(:root[data-theme="dark"]) .campus .light {
    display: none;
  }
  :global(:root[data-theme="dark"]) .campus .dark {
    display: revert;
  }
  :global(:root[data-theme="dark"]) .campus img.dark {
    display: block;
    object-position: 50% 50%;
    /* The library's amber floodlights, cooled into the graphite palette. */
    filter: grayscale(0.85) brightness(0.85) contrast(1.08);
  }
  :global(:root[data-theme="dark"]) .campus::before {
    background: oklch(0.45 0.08 265 / 0.35);
    mix-blend-mode: color;
  }
  figcaption {
    position: absolute;
    z-index: 1;
    inset: auto var(--space-6) var(--space-5);
    display: grid;
    gap: var(--space-0-5);
    color: var(--fg);
    font-size: var(--text-xs);
  }
  .place {
    font-family: var(--font-display);
    font-size: var(--text-md);
  }
  .credit {
    color: var(--fg-muted);
  }
  .credit a {
    color: inherit;
    text-decoration: underline;
    text-decoration-color: var(--line-strong, var(--line));
    text-underline-offset: 0.15em;
  }
  .credit a:hover {
    color: var(--fg);
  }
  @media (max-width: 63.99rem) {
    .login {
      grid-template-columns: minmax(0, 1fr);
    }
    .access {
      min-height: auto;
      padding: var(--space-4) var(--space-5) var(--space-6);
      gap: var(--space-6);
    }
    .copy {
      max-width: 34rem;
    }
    /* Stacked: a band of the campus under the sign-in column. */
    .campus {
      min-height: 18rem;
      border-left: 0;
      border-top: 1px solid var(--line);
    }
    figcaption {
      inset-inline: var(--space-5);
    }
    /* The library is wide and its lit sign sits low: end the photo above
       the caption so the two never overlap. */
    :global(:root[data-theme="dark"]) .campus img.dark {
      height: calc(100% - 4.5rem);
    }
  }
</style>
