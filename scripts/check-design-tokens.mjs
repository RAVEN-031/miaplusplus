import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const css = readFileSync(
  new URL("../src/lib/styles/system.css", import.meta.url),
  "utf8",
);
// Colour tokens are authored as hex or oklch(L C H).
const properties = (block) =>
  Object.fromEntries(
    [
      ...block.matchAll(
        /(--[\w-]+):\s*(#[\da-f]{3,8}\b|oklch\(\s*[\d.]+%?\s+[\d.]+\s+[\d.]+\s*\))/gi,
      ),
    ].map((m) => [m[1], m[2]]),
  );
const light = properties(css.match(/:root\s*\{([^}]+)\}/)[1]);
const dark = {
  ...light,
  ...properties(css.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]),
};
const highContrast = css.slice(css.indexOf("@media (prefers-contrast: more)"));
const highLight = {
  ...light,
  ...properties(highContrast.match(/:root\s*\{([^}]+)\}/)[1]),
};
const highDark = {
  ...dark,
  ...properties(
    highContrast.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1],
  ),
};

const clamp = (x) => Math.min(1, Math.max(0, x));
// Linear-light sRGB channels for a hex or OKLCH colour (gamut-clipped).
function linearRgb(value) {
  if (value.startsWith("#")) {
    let hex = value.slice(1);
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
    return hex
      .slice(0, 6)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  }
  const [l, c, h] = value
    .slice(6, -1)
    .trim()
    .split(/\s+/)
    .map((part) =>
      part.endsWith("%") ? parseFloat(part) / 100 : parseFloat(part),
    );
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map(clamp);
}
function luminance(value) {
  const c = linearRgb(value);
  return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
}
const contrast = (a, b) =>
  (Math.max(luminance(a), luminance(b)) + 0.05) /
  (Math.min(luminance(a), luminance(b)) + 0.05);

function check(theme, name, fg, bg, minimum, label) {
  assert.ok(theme[fg] && theme[bg], `${name}: ${fg} and ${bg} must be defined`);
  const ratio = contrast(theme[fg], theme[bg]);
  assert.ok(
    ratio >= minimum,
    `${name}: ${label ?? `${fg} on ${bg}`} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`,
  );
  return ratio;
}

for (const [name, theme] of Object.entries({
  light,
  dark,
  highLight,
  highDark,
})) {
  for (const bg of ["--background", "--surface", "--muted"])
    for (const fg of ["--foreground", "--muted-foreground", "--destructive"])
      check(theme, name, fg, bg, 4.5);
  for (const bg of ["--background", "--surface"]) {
    check(theme, name, "--control-border", bg, 3, "control border");
    check(theme, name, "--primary", bg, 4.5, `primary text on ${bg}`);
  }
  check(theme, name, "--primary-foreground", "--primary", 4.5);
  check(theme, name, "--action-foreground", "--action", 4.5, "action labels");
  check(theme, name, "--muted-foreground", "--schedule-paper", 4.5);
  check(theme, name, "--deadline-ink", "--surface", 3, "deadline chart bars");
  check(theme, name, "--class-ink", "--muted", 3, "SKS meter fill");
  // Agenda surfaces: class blocks, deadline pins and the now marker.
  check(theme, name, "--class-ink", "--class-tint", 4.5);
  check(theme, name, "--foreground", "--class-tint", 4.5);
  check(theme, name, "--deadline-ink", "--deadline-tint", 4.5);
  check(theme, name, "--foreground", "--deadline-tint", 4.5);
  check(theme, name, "--signal-ink", "--signal", 4.5, "now label");
  for (const bg of ["--background", "--surface"]) {
    check(theme, name, "--class-edge", bg, 3, `class edge on ${bg}`);
    check(theme, name, "--signal", bg, 3, `now line on ${bg}`);
  }
  // A finished class keeps a visible edge on the elapsed-time shade.
  check(
    theme,
    name,
    "--control-border",
    "--muted",
    3,
    "past class edge on shade",
  );
  // Navigation rail.
  check(theme, name, "--rail-ink", "--rail", 4.5);
  check(theme, name, "--rail-muted", "--rail", 4.5);
  check(theme, name, "--rail-active-ink", "--rail-active", 4.5);
  const primary = contrast(theme["--primary"], theme["--primary-foreground"]);
  console.log(
    `${name}: text >=4.5:1; boundaries >=3:1; agenda surfaces pass; primary ${primary.toFixed(2)}:1`,
  );
}
