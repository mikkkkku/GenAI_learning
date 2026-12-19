import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import coursesDataZh from "../data/courses.generated.json";
import coursesDataEn from "../data/courses.en.generated.json";
import { EXERCISES } from "../data/exercises";
import type {
  Bookmark,
  Course,
  Language,
  LastVisited,
  LearningState,
  PracticeSubmission,
} from "../types";

export const STORAGE_KEY = "genai_academy_progress_v1";
export const COURSES: Course[] = coursesDataZh as Course[];
export const COURSES_EN: Course[] = coursesDataEn as Course[];

export function getCourses(lang: Language = "zh"): Course[] {
  return lang === "en" ? COURSES_EN : COURSES;
}

export function createInitialLearningState(): LearningState {
  return {
    version: 1,
    completedTaskIds: {},
    completedCourses: {},
    lastVisited: null,
    bookmarks: [],
    notesByCourse: {},
    practiceRecords: {},
  };
}

export function calculateCourseProgress(
  course: Pick<Course, "id" | "tasks">,
  completedTaskIds: Record<string, string[]>
): { completedCount: number; totalCount: number; percent: number; isCompleted: boolean } {
  const totalCount = course.tasks.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percent: 0, isCompleted: false };
  }
  const validTaskSet = new Set(course.tasks.map((t) => t.id));
  const doneSet = new Set(
    (completedTaskIds[course.id] ?? []).filter((id) => validTaskSet.has(id))
  );
  const completedCount = doneSet.size;
  const percent = Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percent,
    isCompleted: completedCount === totalCount,
  };
}

export function calculateGlobalProgress(
  courses: Array<Pick<Course, "id" | "tasks">>,
  completedTaskIds: Record<string, string[]>,
  practiceRecords: Record<string, PracticeSubmission>
): {
  completedCoursesCount: number;
  totalCoursesCount: number;
  completedTasksCount: number;
  totalTasksCount: number;
  percent: number;
  passedExercisesCount: number;
  totalExercisesCount: number;
} {
  let completedCoursesCount = 0;
  let completedTasksCount = 0;
  let totalTasksCount = 0;

  for (const course of courses) {
    const p = calculateCourseProgress(course, completedTaskIds);
    totalTasksCount += p.totalCount;
    completedTasksCount += p.completedCount;
    if (p.isCompleted) {
      completedCoursesCount += 1;
    }
  }

  const totalCoursesCount = courses.length;
  const percent =
    totalTasksCount > 0
      ? Math.round((completedTasksCount / totalTasksCount) * 100)
      : 0;

  const passedExercisesCount = EXERCISES.filter(
    (ex) => practiceRecords[ex.id]?.passed
  ).length;

  return {
    completedCoursesCount,
    totalCoursesCount,
    completedTasksCount,
    totalTasksCount,
    percent,
    passedExercisesCount,
    totalExercisesCount: EXERCISES.length,
  };
}

export function toggleTaskCompletionState(
  prevState: LearningState,
  course: Pick<Course, "id" | "tasks">,
  taskId: string,
  forceValue?: boolean
): { nextState: LearningState; justCompletedCourse: boolean } {
  const prevIds = prevState.completedTaskIds[course.id] ?? [];
  const exists = prevIds.includes(taskId);
  const shouldComplete = forceValue !== undefined ? forceValue : !exists;

  const nextSet = new Set(prevIds);
  if (shouldComplete) {
    nextSet.add(taskId);
  } else {
    nextSet.delete(taskId);
  }

  const nextTaskIdsMap = {
    ...prevState.completedTaskIds,
    [course.id]: Array.from(nextSet),
  };

  const prevProg = calculateCourseProgress(course, prevState.completedTaskIds);
  const nextProg = calculateCourseProgress(course, nextTaskIdsMap);

  const nextCompletedCourses = { ...prevState.completedCourses };
  if (nextProg.isCompleted && !nextCompletedCourses[course.id]) {
    nextCompletedCourses[course.id] = new Date().toISOString();
  } else if (!nextProg.isCompleted) {
    delete nextCompletedCourses[course.id];
  }

  const justCompletedCourse = !prevProg.isCompleted && nextProg.isCompleted;

  return {
    nextState: {
      ...prevState,
      completedTaskIds: nextTaskIdsMap,
      completedCourses: nextCompletedCourses,
    },
    justCompletedCourse,
  };
}

export function updateCourseNoteState(
  prevState: LearningState,
  courseId: string,
  content: string
): LearningState {
  const trimmedEmpty = content.trim().length === 0;
  const nextNotes = { ...prevState.notesByCourse };

  if (trimmedEmpty && !content) {
    delete nextNotes[courseId];
  } else {
    nextNotes[courseId] = {
      courseId,
      content,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    ...prevState,
    notesByCourse: nextNotes,
  };
}

export function validateBackupPayload(raw: unknown): LearningState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<LearningState>;
  if (
    typeof obj.completedTaskIds !== "object" ||
    obj.completedTaskIds === null ||
    !Array.isArray(obj.bookmarks)
  ) {
    return null;
  }
  return {
    version: 1,
    completedTaskIds: obj.completedTaskIds ?? {},
    completedCourses: obj.completedCourses ?? {},
    lastVisited: obj.lastVisited ?? null,
    bookmarks: obj.bookmarks ?? [],
    notesByCourse: obj.notesByCourse ?? {},
    practiceRecords: obj.practiceRecords ?? {},
  };
}

interface LearningContextValue {
  state: LearningState;
  justCompletedCourseId: string | null;
  clearJustCompletedCourse: () => void;
  toggleTask: (courseId: string, taskId: string, forceValue?: boolean) => void;
  completeAllTasksInCourse: (courseId: string) => void;
  setLastVisited: (visited: Omit<LastVisited, "updatedAt">) => void;
  toggleBookmark: (
    courseId: string,
    courseTitle: string,
    taskId?: string,
    taskTitle?: string
  ) => void;
  removeBookmark: (bookmarkId: string) => void;
  isBookmarked: (courseId: string, taskId?: string) => boolean;
  updateCourseNote: (courseId: string, content: string) => void;
  clearCourseNote: (courseId: string) => void;
  savePracticeRecord: (submission: PracticeSubmission) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => boolean;
  resetAllProgress: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function loadPersistedState(): LearningState {
  if (typeof window === "undefined") return createInitialLearningState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialLearningState();
    const parsed = validateBackupPayload(JSON.parse(raw));
    return parsed ?? createInitialLearningState();
  } catch {
    return createInitialLearningState();
  }
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<LearningState>(loadPersistedState);
  const [justCompletedCourseId, setJustCompletedCourseId] = useState<
    string | null
  >(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const clearJustCompletedCourse = useCallback(() => {
    setJustCompletedCourseId(null);
  }, []);

  const toggleTask = useCallback(
    (courseId: string, taskId: string, forceValue?: boolean) => {
      const course = COURSES.find((c) => c.id === courseId);
      if (!course) return;
      setState((prev) => {
        const { nextState, justCompletedCourse } = toggleTaskCompletionState(
          prev,
          course,
          taskId,
          forceValue
        );
        if (justCompletedCourse) {
          setTimeout(() => setJustCompletedCourseId(courseId), 0);
        }
        return nextState;
      });
    },
    []
  );

  const completeAllTasksInCourse = useCallback((courseId: string) => {
    const course = COURSES.find((c) => c.id === courseId);
    if (!course) return;
    setState((prev) => {
      const prevProg = calculateCourseProgress(course, prev.completedTaskIds);
      const allIds = course.tasks.map((t) => t.id);
      const nextState: LearningState = {
        ...prev,
        completedTaskIds: {
          ...prev.completedTaskIds,
          [courseId]: allIds,
        },
        completedCourses: {
          ...prev.completedCourses,
          [courseId]: prev.completedCourses[courseId] || new Date().toISOString(),
        },
      };
      if (!prevProg.isCompleted) {
        setTimeout(() => setJustCompletedCourseId(courseId), 0);
      }
      return nextState;
    });
  }, []);

  const setLastVisited = useCallback(
    (visited: Omit<LastVisited, "updatedAt">) => {
      setState((prev) => ({
        ...prev,
        lastVisited: {
          ...visited,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const toggleBookmark = useCallback(
    (
      courseId: string,
      courseTitle: string,
      taskId?: string,
      taskTitle?: string
    ) => {
      const targetId = taskId ? `${courseId}::${taskId}` : courseId;
      setState((prev) => {
        const exists = prev.bookmarks.some((b) => b.id === targetId);
        if (exists) {
          return {
            ...prev,
            bookmarks: prev.bookmarks.filter((b) => b.id !== targetId),
          };
        }
        const nextBookmark: Bookmark = {
          id: targetId,
          courseId,
          taskId,
          courseTitle,
          taskTitle,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          bookmarks: [nextBookmark, ...prev.bookmarks],
        };
      });
    },
    []
  );

  const removeBookmark = useCallback((bookmarkId: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== bookmarkId),
    }));
  }, []);

  const isBookmarked = useCallback(
    (courseId: string, taskId?: string) => {
      const targetId = taskId ? `${courseId}::${taskId}` : courseId;
      return state.bookmarks.some((b) => b.id === targetId);
    },
    [state.bookmarks]
  );

  const updateCourseNote = useCallback((courseId: string, content: string) => {
    setState((prev) => updateCourseNoteState(prev, courseId, content));
  }, []);

  const clearCourseNote = useCallback((courseId: string) => {
    setState((prev) => {
      const nextNotes = { ...prev.notesByCourse };
      delete nextNotes[courseId];
      return {
        ...prev,
        notesByCourse: nextNotes,
      };
    });
  }, []);

  const savePracticeRecord = useCallback((submission: PracticeSubmission) => {
    setState((prev) => ({
      ...prev,
      practiceRecords: {
        ...prev.practiceRecords,
        [submission.questionId]: submission,
      },
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string) => {
    try {
      const validated = validateBackupPayload(JSON.parse(jsonText));
      if (!validated) return false;
      setState(validated);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAllProgress = useCallback(() => {
    setState(createInitialLearningState());
    setJustCompletedCourseId(null);
  }, []);

  const value = useMemo<LearningContextValue>(
    () => ({
      state,
      justCompletedCourseId,
      clearJustCompletedCourse,
      toggleTask,
      completeAllTasksInCourse,
      setLastVisited,
      toggleBookmark,
      removeBookmark,
      isBookmarked,
      updateCourseNote,
      clearCourseNote,
      savePracticeRecord,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
    }),
    [
      state,
      justCompletedCourseId,
      clearJustCompletedCourse,
      toggleTask,
      completeAllTasksInCourse,
      setLastVisited,
      toggleBookmark,
      removeBookmark,
      isBookmarked,
      updateCourseNote,
      clearCourseNote,
      savePracticeRecord,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
    ]
  );

  return React.createElement(
    LearningContext.Provider,
    { value },
    children
  );
};

export function useLearningStore(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error("useLearningStore must be used inside LearningProvider");
  }
  return ctx;
}
