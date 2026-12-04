import type { IconName } from "$lib/components/ui/Icon.svelte";
import type { ActivityKind, AgendaEvent, Submission } from "../data";
import type { Message } from "../../i18n/messages";

export const activityLabels: Record<ActivityKind, Message> = {
  assign: "Assignment",
  quiz: "Quiz",
  forum: "Forum",
  lesson: "Lesson",
  workshop: "Workshop",
  other: "Activity",
};

/** Written out, because "Quiz" does not pluralise by adding an s. */
export const activityPlurals: Record<ActivityKind, Message> = {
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
  label: Message;
  tone: "neutral" | "danger" | "warning" | "success";
};

/**
 * A badge for the student's own submission. Shown only when Classroom
 * reported it; an unknown status shows nothing rather than a guess.
 */
export function submissionBadge(
  submission: Submission | undefined,
  passed: boolean,
  activity?: AgendaEvent["activity"],
): StatusBadge | null {
  switch (submission) {
    case "submitted":
      // A quiz is "submitted" once Classroom shows a finished attempt.
      return {
        label: activity === "quiz" ? "Finished" : "Submitted",
        tone: "success",
      };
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

/** Classroom shows the work handed in: a submitted assignment or a finished
 *  quiz attempt. Shown struck through, as done. */
export function isFinished(event: AgendaEvent): boolean {
  return event.kind === "deadline" && event.submission === "submitted";
}

/** Whether the student may still have something to do for this deadline. */
export function stillOpen(event: AgendaEvent): boolean {
  return (
    event.submission !== "submitted" && event.submission !== "nothing_to_submit"
  );
}
