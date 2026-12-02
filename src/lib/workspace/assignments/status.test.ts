import { describe, expect, it } from "vitest";
import {
  assignmentEvents,
  formatJakartaTime,
  type ClassroomTimeline,
} from "../data";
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

describe("assignmentEvents merging", () => {
  const base = {
    title: "T",
    course: "C",
    dueAt: 1_796_000_000,
    url: "https://classroom.its.ac.id/mod/assign/view.php?id=3",
    kind: "assign" as const,
  };
  it("applies statuses, then adds undated and finished work once each", () => {
    const events = assignmentEvents(
      {
        deadlines: [{ ...base, id: 1, submission: "unknown" }],
        from: 0,
        through: 0,
        refreshedAt: 0,
      },
      {
        statuses: [{ id: 1, submission: "submitted" }],
        complete: true,
        undated: [
          {
            ...base,
            id: 1_000_000_000_051,
            submission: "not_submitted",
            undated: true,
          },
        ],
      },
      {
        finished: [
          { ...base, id: 2, submission: "submitted" },
          { ...base, id: 1, submission: "submitted" },
        ],
        complete: true,
      },
    );
    expect(events.map((e) => [e.id, e.submission, !!e.undated])).toEqual([
      ["classroom-1", "submitted", false],
      ["classroom-1000000000051", "not_submitted", true],
      ["classroom-2", "submitted", false],
    ]);
  });

  it("dates undated work by the week of its section's meeting", () => {
    const undated = (id: number, meeting?: number) => ({
      ...base,
      id,
      submission: "not_submitted" as const,
      undated: true,
      meeting,
    });
    const events = assignmentEvents(
      { deadlines: [], from: 0, through: 0, refreshedAt: 0 },
      {
        statuses: [],
        complete: true,
        undated: [undated(51, 15), undated(52, 9), undated(53)],
      },
      null,
      // Meeting 15 is on Wednesday 9 December; meeting 9 is unknown.
      (course, meeting) =>
        course === "C" && meeting === 15 ? "2026-12-09" : undefined,
    );
    expect(events.map((e) => [e.date, e.time])).toEqual([
      ["2026-12-13", "23:59"],
      // Unknown meetings and no section keep Classroom's own date.
      ["2026-11-30", formatJakartaTime(new Date(base.dueAt * 1000))],
      ["2026-11-30", formatJakartaTime(new Date(base.dueAt * 1000))],
    ]);
  });

  it("works with only the timeline", () => {
    const events = assignmentEvents({
      deadlines: [{ ...base, id: 5, submission: "unknown" }],
      from: 0,
      through: 0,
      refreshedAt: 0,
    });
    expect(events[0].submission).toBe("unknown");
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
    };
    const [event] = assignmentEvents(timeline);
    expect(event.id).toBe("classroom-7");
    expect(event.activity).toBe("quiz");
    expect(event.submission).toBe("not_applicable");
    expect(stillOpen(event)).toBe(true);
    expect(stillOpen({ ...event, submission: "submitted" })).toBe(false);
  });
});
