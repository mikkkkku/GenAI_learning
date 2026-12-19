export type Language = "zh" | "en";

export type ActiveTab = "courses" | "practice" | "notes" | "bookmarks";

export interface CourseTask {
  id: string;
  order: number;
  title: string;
  markdown: string;
}

export interface Course {
  id: string;
  number: number;
  code: string;
  title: string;
  description: string;
  phaseId: string;
  phaseTitle: string;
  videoUrl: string | null;
  builtInDiagram?: "mistral-moe" | "meta-llama" | null;
  imageCount: number;
  tasks: CourseTask[];
}

export type ExerciseType = "mcq" | "text" | "code";

export interface Exercise {
  id: string;
  courseId: string;
  type: ExerciseType;
  title: string;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  starterTemplate?: string;
  rubric?: string[];
  keywords?: string[];
  referenceAnswer?: string;
}

export interface PracticeSubmission {
  questionId: string;
  courseId: string;
  userAnswer: string;
  selectedOptionIndex?: number;
  passed: boolean;
  score: number;
  mode: "local" | "ai" | "offline";
  summary: string;
  strengths: string[];
  improvements: string[];
  errorHint?: string;
  submittedAt: string;
}

export interface LastVisited {
  courseId: string;
  taskId?: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  courseId: string;
  taskId?: string;
  courseTitle: string;
  taskTitle?: string;
  createdAt: string;
}

export interface CourseNote {
  courseId: string;
  content: string;
  updatedAt: string;
}

export interface LearningState {
  version: number;
  completedTaskIds: Record<string, string[]>;
  completedCourses: Record<string, string>;
  lastVisited: LastVisited | null;
  bookmarks: Bookmark[];
  notesByCourse: Record<string, CourseNote>;
  practiceRecords: Record<string, PracticeSubmission>;
}
