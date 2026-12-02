import { describe, expect, it } from "vitest";
import { assignmentEvents, type ClassroomTimeline } from "../data";
import { stillOpen, submissionBadge } from "./status";

describe("submissionBadge", () => {
  it("only labels statuses Classroom reported", () => {
    expect(submissionBadge("submitted", true)?.label).toBe("Submitted");
    expect(submissionBadge("not_submitted", false)?.tone).toBe("neutral");
    expect(submissionBadge("not_submitted", true)?.tone).toBe("danger");
    expect(submissionBadge("draft", false)?.tone).toBe("warning");
    expect(submissionBadge("unknown", true)).toBeNull();
    expect(submissionBadge("not_applicable", true)).toBeNull();
    expect(submissionBadge(undefined, true)).toBeNull();
  });
});

describe("assignmentEvents", () => {
  it("carries the activity kind and submission onto events", () => {
    const timeline: ClassroomTimeline = {
      deadlines: [
        {
          id: 7,
          title: "Quiz 1",
          course: "Stats",
          dueAt: 1_796_000_000,
          url: "https://classroom.its.ac.id/mod/quiz/view.php?id=3",
          kind: "quiz",
          submission: "not_applicable",
        },
      ],
      from: 0,
      through: 0,
      refreshedAt: 0,
      complete: true,
    };
    const [event] = assignmentEvents(timeline);
    expect(event.id).toBe("classroom-7");
    expect(event.activity).toBe("quiz");
    expect(event.submission).toBe("not_applicable");
    expect(stillOpen(event)).toBe(true);
    expect(stillOpen({ ...event, submission: "submitted" })).toBe(false);
  });
});
