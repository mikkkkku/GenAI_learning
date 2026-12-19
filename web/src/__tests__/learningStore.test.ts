import { describe, expect, it } from "vitest";
import {
  calculateCourseProgress,
  calculateGlobalProgress,
  createInitialLearningState,
  getCourses,
  toggleTaskCompletionState,
  updateCourseNoteState,
  validateBackupPayload,
} from "../store/useLearningStore";
import { getAllExercises } from "../data/exercises";

describe("learningStore logic", () => {
  const sampleCourseA = {
    id: "01-introduction-to-genai",
    tasks: [
      { id: "01-task-1", order: 1, title: "A", markdown: "" },
      { id: "01-task-2", order: 2, title: "B", markdown: "" },
    ],
  };

  const sampleCourseB = {
    id: "04-prompt-engineering-fundamentals",
    tasks: [
      { id: "04-task-1", order: 1, title: "C", markdown: "" },
      { id: "04-task-2", order: 2, title: "D", markdown: "" },
    ],
  };

  it("calculates single course progress and triggers completion at 100%", () => {
    let state = createInitialLearningState();
    const first = toggleTaskCompletionState(state, sampleCourseA, "01-task-1", true);
    state = first.nextState;
    expect(first.justCompletedCourse).toBe(false);
    expect(calculateCourseProgress(sampleCourseA, state.completedTaskIds).percent).toBe(50);

    const second = toggleTaskCompletionState(state, sampleCourseA, "01-task-2", true);
    state = second.nextState;
    expect(second.justCompletedCourse).toBe(true);
    const prog = calculateCourseProgress(sampleCourseA, state.completedTaskIds);
    expect(prog.percent).toBe(100);
    expect(prog.isCompleted).toBe(true);
  });

  it("calculates global 21-course style summary accurately", () => {
    let state = createInitialLearningState();
    state = toggleTaskCompletionState(state, sampleCourseA, "01-task-1", true).nextState;
    state = toggleTaskCompletionState(state, sampleCourseA, "01-task-2", true).nextState;
    state = toggleTaskCompletionState(state, sampleCourseB, "04-task-1", true).nextState;

    const global = calculateGlobalProgress(
      [sampleCourseA, sampleCourseB],
      state.completedTaskIds,
      state.practiceRecords
    );
    expect(global.completedCoursesCount).toBe(1);
    expect(global.totalCoursesCount).toBe(2);
    expect(global.completedTasksCount).toBe(3);
    expect(global.totalTasksCount).toBe(4);
    expect(global.percent).toBe(75);
  });

  it("keeps notes strictly independent per course and preserves them in backup", () => {
    let state = createInitialLearningState();
    state = updateCourseNoteState(state, "01-introduction-to-genai", "# 第1课笔记\nToken很重要");
    state = updateCourseNoteState(state, "04-prompt-engineering-fundamentals", "Few-shot要点");

    expect(state.notesByCourse["01-introduction-to-genai"]?.content).toContain("Token很重要");
    expect(state.notesByCourse["04-prompt-engineering-fundamentals"]?.content).toBe("Few-shot要点");

    const serialized = JSON.stringify(state);
    const restored = validateBackupPayload(JSON.parse(serialized));
    expect(restored).not.toBeNull();
    expect(restored?.notesByCourse["01-introduction-to-genai"]?.content).toContain("Token很重要");
    expect(restored?.notesByCourse["04-prompt-engineering-fundamentals"]?.content).toBe("Few-shot要点");
  });

  it("provides aligned 21 courses and 63 exercises in both zh and en", () => {
    const zhCourses = getCourses("zh");
    const enCourses = getCourses("en");
    expect(zhCourses).toHaveLength(21);
    expect(enCourses).toHaveLength(21);
    expect(zhCourses.map((c) => c.id)).toEqual(enCourses.map((c) => c.id));

    const zhExercises = getAllExercises("zh");
    const enExercises = getAllExercises("en");
    expect(zhExercises).toHaveLength(63);
    expect(enExercises).toHaveLength(63);
    expect(zhExercises.map((e) => e.id)).toEqual(enExercises.map((e) => e.id));
  });
});
