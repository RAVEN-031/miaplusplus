/**
 * Hues for the twelve course lines, in slot order so the first courses get the
 * most distinct colours. Orange (20–70) and the accent's blue (240–275) are
 * left out so a course never reads as a state. The warm yellows come last and
 * run at lower chroma, with a muted slate (235) before them.
 *
 * Plain TypeScript so scripts/check-design-tokens.mjs can import it.
 */
export const courseHues = [
  210, 150, 340, 290, 190, 0, 130, 315, 170, 235, 110, 85,
] as const;
export const courseChroma = [
  1, 1, 1, 1, 1, 1, 1, 1, 1, 0.6, 0.85, 0.7,
] as const;
