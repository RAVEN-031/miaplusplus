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
