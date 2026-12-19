import React, { useState } from "react";
import {
  LearningProvider,
  calculateCourseProgress,
  getCourses,
  useLearningStore,
} from "./store/useLearningStore";
import { LanguageProvider, useLanguage } from "./i18n/LanguageContext";
import type { ActiveTab } from "./types";
import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { CoursePage } from "./pages/CoursePage";
import { PracticeLabPage } from "./pages/PracticeLabPage";
import { NotesPage } from "./pages/NotesPage";
import { BookmarksPage } from "./pages/BookmarksPage";
import { CompletionModal } from "./components/ui/CompletionModal";
import { StatusDot } from "./components/ui/StatusDot";

const CourseSidebar: React.FC<{
  selectedCourseId: string | null;
  onSelectOverview: () => void;
  onSelectCourse: (courseId: string) => void;
}> = ({ selectedCourseId, onSelectOverview, onSelectCourse }) => {
  const { state } = useLearningStore();
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);

  return (
    <div className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onSelectOverview}
          className={`text-xs font-semibold tracking-wide transition-colors ${
            selectedCourseId === null
              ? "text-[#C96442]"
              : "text-[#6B6860] hover:text-[#1F1E1C]"
          }`}
        >
          {t.nav.allCoursesOverview}
        </button>
      </div>

      <div className="space-y-1">
        {courses.map((course) => {
          const prog = calculateCourseProgress(course, state.completedTaskIds);
          const isActive = selectedCourseId === course.id;
          const variant = prog.isCompleted
            ? "pass"
            : prog.completedCount > 0
              ? "active"
              : "idle";

          return (
            <button
              key={course.id}
              type="button"
              onClick={() => onSelectCourse(course.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? "bg-[#F4F3EF] font-semibold text-[#1F1E1C]"
                  : "text-[#1F1E1C] hover:bg-[#FAF9F6]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-xs text-[#6B6860]">
                  {course.code}
                </span>
                <span className="truncate text-[13px]">{course.title}</span>
              </div>
              <StatusDot
                variant={variant}
                label={`${prog.percent}%`}
                className="shrink-0 tabular-nums"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

const MainApp: React.FC = () => {
  const { lang } = useLanguage();
  const courses = getCourses(lang);

  const [activeTab, setActiveTab] = useState<ActiveTab>("courses");
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [targetTaskId, setTargetTaskId] = useState<string | undefined>(undefined);
  const [autoScrollToTask, setAutoScrollToTask] = useState<boolean>(false);
  const [practiceCourseId, setPracticeCourseId] = useState<string>(courses[0].id);
  const [notesCourseId, setNotesCourseId] = useState<string>(courses[0].id);

  const { justCompletedCourseId, clearJustCompletedCourse } = useLearningStore();

  const openCourse = (
    courseId: string,
    taskId?: string,
    shouldScrollToTask: boolean = false
  ) => {
    setSelectedCourseId(courseId);
    setTargetTaskId(taskId);
    setAutoScrollToTask(shouldScrollToTask || Boolean(taskId));
    setActiveTab("courses");
  };

  const openPractice = (courseId: string) => {
    setPracticeCourseId(courseId);
    setActiveTab("practice");
  };

  const openNotes = (courseId: string) => {
    setNotesCourseId(courseId);
    setActiveTab("notes");
  };

  const completedCourseObj = justCompletedCourseId
    ? courses.find((c) => c.id === justCompletedCourseId) ?? null
    : null;
  const nextCourseObj =
    completedCourseObj && completedCourseObj.number < courses.length
      ? courses[completedCourseObj.number]
      : null;

  const viewKey =
    activeTab === "courses"
      ? `${lang}:courses:${selectedCourseId ?? "dashboard"}`
      : `${lang}:${activeTab}`;

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === "courses") {
            setSelectedCourseId(null);
            setTargetTaskId(undefined);
          }
        }}
        sidebarContent={
          activeTab === "courses" ? (
            <CourseSidebar
              selectedCourseId={selectedCourseId}
              onSelectOverview={() => setSelectedCourseId(null)}
              onSelectCourse={(id) => openCourse(id)}
            />
          ) : undefined
        }
      >
        <div key={viewKey} className="animate-page-enter">
          {activeTab === "courses" &&
            (selectedCourseId ? (
              <CoursePage
                courseId={selectedCourseId}
                initialTaskId={targetTaskId}
                autoScrollToTask={autoScrollToTask}
                onSelectCourse={(id) => openCourse(id)}
                onOpenPractice={openPractice}
                onOpenNotes={openNotes}
              />
            ) : (
              <DashboardPage
                onOpenCourse={openCourse}
                onOpenPractice={openPractice}
              />
            ))}

          {activeTab === "practice" && (
            <PracticeLabPage initialCourseId={practiceCourseId} />
          )}

          {activeTab === "notes" && (
            <NotesPage
              initialCourseId={notesCourseId}
              onOpenCourse={(id) => openCourse(id)}
            />
          )}

          {activeTab === "bookmarks" && (
            <BookmarksPage
              onOpenCourse={(courseId, taskId) =>
                openCourse(courseId, taskId, true)
              }
            />
          )}
        </div>
      </AppShell>

      {completedCourseObj && (
        <CompletionModal
          course={completedCourseObj}
          nextCourse={nextCourseObj}
          onClose={clearJustCompletedCourse}
          onGoToPractice={openPractice}
          onGoToNextCourse={(id) => openCourse(id)}
        />
      )}
    </>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <LearningProvider>
        <MainApp />
      </LearningProvider>
    </LanguageProvider>
  );
}

export default App;
