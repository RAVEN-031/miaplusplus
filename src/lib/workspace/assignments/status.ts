import type { IconName } from "$lib/components/ui/Icon.svelte";
import type { ActivityKind, AgendaEvent, Submission } from "../data";

export const activityLabels: Record<ActivityKind, string> = {
  assign: "Assignment",
  quiz: "Quiz",
  forum: "Forum",
  lesson: "Lesson",
  workshop: "Workshop",
  other: "Activity",
};

/** Written out, because "Quiz" does not pluralise by adding an s. */
export const activityPlurals: Record<ActivityKind, string> = {
  assign: "Assignments",
  quiz: "Quizzes",
  forum: "Forums",
  lesson: "Lessons",
  workshop: "Workshops",
  other: "Activities",
};

export const activityIcons: Record<ActivityKind, IconName> = {
  assign: "clipboard-text",
  quiz: "list-checks",
  forum: "chats",
  lesson: "book-open",
  workshop: "users-three",
  other: "circle",
};

export type StatusBadge = {
  label: string;
  tone: "neutral" | "danger" | "warning" | "success";
};

/**
 * A badge for the student's own submission. Shown only when Classroom
 * reported it; an unknown status shows nothing rather than a guess.
 */
export function submissionBadge(
  submission: Submission | undefined,
  passed: boolean,
): StatusBadge | null {
  switch (submission) {
    case "submitted":
      return { label: "Submitted", tone: "success" };
    case "draft":
      return { label: "Draft, not submitted", tone: "warning" };
    case "not_submitted":
      return { label: "Not submitted", tone: passed ? "danger" : "neutral" };
    case "nothing_to_submit":
      return { label: "Nothing to submit", tone: "neutral" };
    default:
      return null;
  }
}

/** Whether the student may still have something to do for this deadline. */
export function stillOpen(event: AgendaEvent): boolean {
  return (
    event.submission !== "submitted" && event.submission !== "nothing_to_submit"
  );
}
