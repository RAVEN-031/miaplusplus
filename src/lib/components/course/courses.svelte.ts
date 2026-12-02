import { untrack } from "svelte";

/**
 * Course lines: every course gets a stable hue and a short code, used on
 * every surface the course appears (calendar bars, deadlines, attendance),
 * the way a transit line keeps one colour and one bullet across a network.
 */

/**
 * Hues for the twelve course lines, in slot order so the first courses get the
 * most distinct colours. Orange (20–70) and the accent's blue (240–275) are
 * left out so a course never reads as a state. The warm yellows come last and
 * run at lower chroma, with a muted slate (235) before them.
 */
export const courseHues = [
  210, 150, 340, 290, 190, 0, 130, 315, 170, 235, 110, 85,
] as const;
export const courseChroma = [
  1, 1, 1, 1, 1, 1, 1, 1, 1, 0.6, 0.85, 0.7,
] as const;
const chroma = courseChroma;

const stopwords = new Set([
  "dan",
  "di",
  "ke",
  "dari",
  "untuk",
  "yang",
  "dengan",
  "pada",
  "the",
  "of",
  "and",
  "for",
  "in",
  "to",
  "&",
]);

/** Name used to match the same course across MIA and Classroom. */
export function courseKey(name: string): string {
  return name
    .toLocaleLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b[a-z]{2,}\d{3,}\w*\b/g, " ")
    .replace(/\bkelas\s+\w+\b|\bclass\s+\w+\b/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.codePointAt(0)!;
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export type CourseLine = { hue: number; chroma: number; code: string };

/**
 * Hue slots handed out to the courses on screen, in name order, so up to
 * twelve courses never share a colour. Unregistered names fall back to a hash.
 */
const slots = $state<Record<string, number>>({});

export function registerCourses(names: Iterable<string>) {
  const keys = [...new Set([...names].map((name) => courseKey(name) || name))]
    .filter(Boolean)
    .sort();
  const next = Object.fromEntries(
    keys.map((key, index) => [key, index % courseHues.length]),
  );
  // Untracked: a calling effect depends on the names, never on the slots.
  untrack(() => {
    for (const key of Object.keys(slots)) if (!(key in next)) delete slots[key];
    for (const [key, slot] of Object.entries(next))
      if (slots[key] !== slot) slots[key] = slot;
  });
}

/** Stable line for a course name: same name, same colour and code. */
export function courseLine(name: string): CourseLine {
  const key = courseKey(name) || name;
  const index = slots[key] ?? hash(key) % courseHues.length;
  return {
    hue: courseHues[index],
    chroma: chroma[index],
    code: abbreviate(name),
  };
}

/** "Rekayasa Perangkat Lunak" → "RPL"; "Kewarganegaraan" → "KEW". */
export function abbreviate(name: string): string {
  const words = courseKey(name)
    .split(" ")
    .filter((word) => word && !stopwords.has(word));
  if (!words.length) return name.slice(0, 3).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .map((word) =>
      /^\d+$/.test(word) || /^(i|ii|iii|iv|v|vi)$/.test(word)
        ? word.toUpperCase()
        : word[0].toUpperCase(),
    )
    .join("")
    .slice(0, 4);
}

/** Inline style that gives an element its course line (use with .course-tone). */
export function lineStyle(name: string): string {
  const line = courseLine(name);
  return `--h: ${line.hue}; --cc: ${line.chroma}`;
}
