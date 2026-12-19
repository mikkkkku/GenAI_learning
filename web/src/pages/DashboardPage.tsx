import React from "react";
import { ArrowRight, Bookmark, Terminal } from "lucide-react";
import {
  calculateCourseProgress,
  calculateGlobalProgress,
  getCourses,
  useLearningStore,
} from "../store/useLearningStore";
import { useLanguage } from "../i18n/LanguageContext";
import { StatusDot } from "../components/ui/StatusDot";

interface DashboardPageProps {
  onOpenCourse: (courseId: string, taskId?: string) => void;
  onOpenPractice: (courseId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenCourse,
  onOpenPractice,
}) => {
  const { state } = useLearningStore();
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);

  const global = calculateGlobalProgress(
    courses,
    state.completedTaskIds,
    state.practiceRecords
  );

  const lastVisitedCourse = state.lastVisited
    ? courses.find((c) => c.id === state.lastVisited?.courseId)
    : null;
  const lastVisitedTask =
    lastVisitedCourse && state.lastVisited?.taskId
      ? lastVisitedCourse.tasks.find((tItem) => tItem.id === state.lastVisited?.taskId)
      : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 lg:px-10 lg:py-10">
      {/* Resume Bookmark Banner */}
      <section className="rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-6 sm:px-7 sm:py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <Bookmark
              className="mt-0.5 size-5 shrink-0 text-[#C96442] sm:mt-0"
              strokeWidth={1.6}
            />
            <div>
              {lastVisitedCourse ? (
                <p className="text-[15px] font-medium text-[#1F1E1C]">
                  {t.dashboard.resumePrefix}
                  {lastVisitedCourse.code} {lastVisitedCourse.title}
                  {lastVisitedTask ? (
                    <span className="text-[#6B6860]">
                      {" "}
                      · Task {lastVisitedTask.order} {lastVisitedTask.title}
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="text-[15px] font-medium text-[#1F1E1C]">
                  {t.dashboard.welcomeBanner}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenCourse(
                lastVisitedCourse ? lastVisitedCourse.id : courses[0].id,
                lastVisitedTask?.id
              )
            }
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#C96442] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98]"
          >
            <span>
              {lastVisitedCourse ? t.dashboard.continueBtn : t.dashboard.startFirstBtn}
            </span>
            <ArrowRight className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* Borderless Editorial KPI Row */}
      <section
        aria-label={t.dashboard.kpiSummaryAria}
        className="mt-9 grid grid-cols-2 gap-6 border-b border-[#E5E3DC] pb-8 sm:grid-cols-4"
      >
        <div>
          <div className="text-3xl font-bold tracking-tight text-[#1F1E1C] tabular-nums">
            {global.percent}%
          </div>
          <div className="mt-1 text-xs text-[#6B6860]">
            {t.dashboard.kpiTotalProgress}
          </div>
        </div>
        <div>
          <div className="text-3xl font-bold tracking-tight text-[#1F1E1C] tabular-nums">
            {global.completedCoursesCount}{" "}
            <span className="text-lg font-normal text-[#6B6860]">
              / {global.totalCoursesCount}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B6860]">
            {t.dashboard.kpiCompletedCourses}
          </div>
        </div>
        <div>
          <div className="text-3xl font-bold tracking-tight text-[#1F1E1C] tabular-nums">
            {global.completedTasksCount}{" "}
            <span className="text-lg font-normal text-[#6B6860]">
              / {global.totalTasksCount}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B6860]">
            {t.dashboard.kpiCompletedTasks}
          </div>
        </div>
        <div>
          <div className="text-3xl font-bold tracking-tight text-[#1F1E1C] tabular-nums">
            {global.passedExercisesCount}{" "}
            <span className="text-lg font-normal text-[#6B6860]">
              / {global.totalExercisesCount}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B6860]">
            {t.dashboard.kpiPassedExercises}
          </div>
        </div>
      </section>

      {/* 21 Courses Grouped by Learning Phase */}
      <div className="mt-10 space-y-12">
        {t.dashboard.phases.map((phase) => {
          const phaseCourses = courses.filter((c) => c.phaseId === phase.id);
          const completedInPhase = phaseCourses.filter(
            (c) => calculateCourseProgress(c, state.completedTaskIds).isCompleted
          ).length;

          return (
            <section key={phase.id}>
              <div className="mb-5 flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-bold tracking-tight text-[#1F1E1C]">
                  {phase.title}
                </h2>
                <span className="text-xs text-[#6B6860] tabular-nums">
                  {t.dashboard.phaseMeta(phaseCourses.length, completedInPhase)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {phaseCourses.map((course) => {
                  const prog = calculateCourseProgress(
                    course,
                    state.completedTaskIds
                  );
                  const isInProgress = !prog.isCompleted && prog.completedCount > 0;
                  const statusVariant = prog.isCompleted
                    ? "pass"
                    : isInProgress
                      ? "active"
                      : "idle";
                  const statusLabel = prog.isCompleted
                    ? t.dashboard.statusPass
                    : isInProgress
                      ? t.dashboard.statusActive
                      : t.dashboard.statusIdle;

                  return (
                    <article
                      key={course.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#CBC7BD]"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#6B6860]">
                          <span className="font-mono font-medium">
                            {course.code}
                          </span>
                          <span className="tabular-nums">
                            {t.dashboard.chaptersCount(
                              prog.completedCount,
                              prog.totalCount
                            )}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-[17px] font-semibold leading-snug text-[#1F1E1C]">
                          {course.title}
                        </h3>

                        <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed text-[#6B6860]">
                          {course.description}
                        </p>
                      </div>

                      <div className="mt-6">
                        <div className="flex items-center justify-between">
                          <StatusDot variant={statusVariant} label={statusLabel} />
                          <span className="text-xs font-medium text-[#6B6860] tabular-nums">
                            {prog.percent}%
                          </span>
                        </div>

                        {/* Thin 2px Progress Line */}
                        <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-[#E5E3DC]">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${prog.percent}%`,
                              backgroundColor: prog.isCompleted
                                ? "#2E5B46"
                                : "#C96442",
                            }}
                          />
                        </div>

                        <div className="mt-5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenCourse(course.id)}
                            className={`flex-1 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] ${
                              isInProgress
                                ? "bg-[#C96442] text-[#FFFFFF] hover:bg-[#B55434]"
                                : "border border-[#E5E3DC] bg-[#FFFFFF] text-[#1F1E1C] hover:bg-[#F4F3EF]"
                            }`}
                          >
                            {prog.isCompleted
                              ? t.dashboard.reviewCourse
                              : isInProgress
                                ? t.dashboard.continueCourse
                                : t.dashboard.startCourse}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPractice(course.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
                          >
                            <Terminal className="size-3.5 text-[#6B6860]" strokeWidth={1.6} />
                            <span>{t.dashboard.goPractice}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
