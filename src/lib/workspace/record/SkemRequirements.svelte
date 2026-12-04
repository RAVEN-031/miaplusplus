<script lang="ts">
  import { t } from "$lib/i18n/locale.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import type { SkemRequirement } from "../data";

  /**
   * "Status Kelulusan SKEM Anda": each SKEM graduation requirement and
   * whether Kemahasiswaan counts it as met. Unmet ones come first.
   */
  let { requirements }: { requirements: SkemRequirement[] } = $props();

  const ordered = $derived(
    [...requirements].sort((a, b) => Number(a.met) - Number(b.met)),
  );
  const met = $derived(requirements.filter((item) => item.met).length);
  /** While some are unmet, the met ones fold into one row. */
  let showMet = $state(false);
  const folded = $derived(!showMet && met > 0 && met < requirements.length);
  const shown = $derived(
    folded ? ordered.filter((item) => !item.met) : ordered,
  );
</script>

<section class="status" aria-labelledby="skem-status-title">
  <h3 id="skem-status-title">
    {t("Graduation requirements")}
    <span class="count num"
      >{t("{met} of {total} met", { met, total: requirements.length })}</span
    >
  </h3>
  <ul>
    {#each shown as item (item.label)}
      <li class:met={item.met}>
        <Icon
          name={item.met ? "check-circle" : "x-circle"}
          weight={item.met ? "fill" : "regular"}
          size={16}
        />
        <span class="text">
          <span class="label">{item.label}</span>
          {#if item.hint}<span class="hint">{item.hint}</span>{/if}
        </span>
        <span class="state">{item.met ? t("Done") : t("Not yet")}</span>
      </li>
    {/each}
    {#if folded}
      <li class="met">
        <Icon name="check-circle" weight="fill" size={16} />
        <button type="button" class="more" onclick={() => (showMet = true)}
          >{t(
            met === 1
              ? "Show {count} met requirement"
              : "Show {count} met requirements",
            { count: met },
          )}</button
        >
        <span class="state">{t("Done")}</span>
      </li>
    {/if}
  </ul>
  <p class="note">
    {t("Kemahasiswaan only counts portfolios already submitted as SKEM.")}
  </p>
</section>

<style>
  .status {
    display: grid;
    gap: var(--space-2);
  }
  h3 {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .count {
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 400;
  }
  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--space-2);
    padding: var(--space-1-5) 0;
    border-top: 1px solid var(--line);
    font-size: var(--text-sm);
  }
  li:first-child {
    border-top: 0;
  }
  li > :global(svg) {
    margin-top: 0.125rem;
    color: var(--danger);
  }
  li.met > :global(svg) {
    color: var(--success);
  }
  .text {
    display: grid;
    gap: 0.125rem;
    min-width: 0;
  }
  .hint {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .state {
    color: var(--danger);
    font-size: var(--text-xs);
    font-weight: 600;
  }
  .met .state {
    color: var(--fg-muted);
    font-weight: 400;
  }
  .more {
    justify-self: start;
    min-height: 1.5rem;
    padding: 0;
    text-align: start;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 0.2em;
    border: 0;
    background: none;
    color: var(--fg-muted);
    font: inherit;
    font-size: var(--text-xs);
    cursor: pointer;
  }
  .more:hover {
    color: var(--fg);
    text-decoration-color: currentColor;
  }
  .note {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
</style>
