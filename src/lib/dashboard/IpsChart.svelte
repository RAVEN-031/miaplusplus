<script lang="ts">
  let {
    points,
  }: {
    points: { label: string; ips: number }[];
  } = $props();

  const width = 240;
  const height = 72;
  const inset = 5;
  const grades = [4, 3, 2, 1, 0];
  const y = (ips: number) => inset + ((4 - ips) / 4) * (height - 2 * inset);
  const plotted = $derived(
    points.map((point, index) => ({
      ...point,
      x:
        points.length === 1
          ? width - inset
          : inset + (index / (points.length - 1)) * (width - 2 * inset),
      y: y(point.ips),
    })),
  );
  let hovered = $state<number | null>(null);
  let focused = $state<number | null>(null);
  const activeIndex = $derived(hovered ?? focused);
  const active = $derived(
    activeIndex == null ? undefined : plotted[activeIndex],
  );

  const percent = (x: number) => (x / width) * 100;
  function midpoint(first: number, second: number) {
    return percent((plotted[first].x + plotted[second].x) / 2);
  }
</script>

{#if plotted.length}
  <div class="chart">
    <div class="scale num" aria-hidden="true">
      {#each grades as grade}<span>{grade}</span>{/each}
    </div>
    <div class="plot">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`IPS by semester, on a scale from 0 to 4. ${points.map((point) => `${point.label}: ${point.ips.toFixed(2)}`).join("; ")}`}
      >
        {#each grades as grade}
          <line
            class="gridline"
            x1={0}
            x2={width}
            y1={y(grade)}
            y2={y(grade)}
          />
        {/each}
        {#if plotted.length > 1}
          <polyline points={plotted.map(({ x, y }) => `${x},${y}`).join(" ")} />
        {/if}
        {#each plotted as { x, y, label, ips }, index}
          <circle
            cx={x}
            cy={y}
            r={index === activeIndex ? 4 : 3}
            class:active={index === activeIndex}
            ><title>{label}: {ips.toFixed(2)}</title></circle
          >
        {/each}
      </svg>
      {#each plotted as point, index (point.label)}
        <button
          type="button"
          class="hit"
          style:left={`${index === 0 ? 0 : midpoint(index - 1, index)}%`}
          style:right={`${index === plotted.length - 1 ? 0 : 100 - midpoint(index, index + 1)}%`}
          aria-label={`${point.label}, IPS ${point.ips.toFixed(2)}`}
          onpointerenter={() => (hovered = index)}
          onpointerleave={() => (hovered = null)}
          onfocus={() => (focused = index)}
          onblur={() => (focused = null)}
          onclick={() => (focused = index)}
        ></button>
      {/each}
      {#if active}
        <div
          class="value"
          style:--position={`${percent(active.x)}%`}
          aria-hidden="true"
        >
          {active.label} <strong class="num">{active.ips.toFixed(2)}</strong>
        </div>
      {/if}
    </div>
    <div class="labels" aria-hidden="true">
      {#if points.length > 1}<span>{points[0].label}</span>{/if}
      <span>{points.at(-1)?.label}</span>
    </div>
  </div>
{/if}

<style>
  .chart {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 0.45rem;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .scale {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    line-height: 1;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .plot {
    position: relative;
  }
  .hit {
    position: absolute;
    inset-block: 0;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: crosshair;
  }
  .hit:focus-visible {
    z-index: 1;
    outline-offset: -2px;
  }
  .value {
    position: absolute;
    z-index: 2;
    bottom: calc(100% + 0.25rem);
    left: clamp(4.25rem, var(--position), calc(100% - 4.25rem));
    transform: translateX(-50%);
    padding: 0.25rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--surface);
    color: var(--foreground);
    white-space: nowrap;
    pointer-events: none;
  }
  .gridline {
    stroke: var(--border);
    vector-effect: non-scaling-stroke;
  }
  polyline {
    fill: none;
    stroke: var(--primary);
    stroke-width: 2;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
  circle {
    fill: var(--surface);
    stroke: var(--primary);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  circle.active {
    fill: var(--primary);
  }
  .labels {
    grid-column: 2;
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }
  .labels :only-child {
    margin-inline-start: auto;
  }
</style>
