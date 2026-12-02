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

  it("marks undated work with no opening date as dateless", () => {
    const events = assignmentEvents(
      { deadlines: [], from: 0, through: 0, refreshedAt: 0 },
      {
        statuses: [],
        complete: true,
        undated: [
          { ...base, id: 51, submission: "not_submitted", undated: true },
          {
            ...base,
            id: 52,
            dueAt: 0,
            submission: "not_submitted",
            undated: true,
            dateless: true,
          },
        ],
      },
    );
    expect(events.map((e) => [e.id, !!e.undated, !!e.dateless])).toEqual([
      ["classroom-51", true, false],
      ["classroom-52", true, true],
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
