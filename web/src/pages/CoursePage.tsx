import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import {
  Bookmark,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FileEdit,
  Terminal,
} from "lucide-react";
import {
  calculateCourseProgress,
  getCourses,
  useLearningStore,
} from "../store/useLearningStore";
import { useLanguage } from "../i18n/LanguageContext";
import { StatusDot } from "../components/ui/StatusDot";
import { BuiltInDiagram } from "../components/ui/BuiltInDiagrams";
import { ImageLightbox } from "../components/ui/ImageLightbox";

interface CoursePageProps {
  courseId: string;
  initialTaskId?: string;
  autoScrollToTask?: boolean;
  onSelectCourse: (courseId: string) => void;
  onOpenPractice: (courseId: string) => void;
  onOpenNotes: (courseId: string) => void;
}

const CodeBlockWithCopy: React.FC<{
  className?: string;
  copyLabel: string;
  copiedLabel: string;
  children?: React.ReactNode;
}> = ({ className, copyLabel, copiedLabel, children }) => {
  const [copied, setCopied] = useState(false);
  const text = String(children ?? "").replace(/\n$/, "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-lg border border-[#E5E3DC] bg-[#F4F3EF]">
      <div className="flex items-center justify-between border-b border-[#E5E3DC] px-4 py-2 text-xs text-[#6B6860]">
        <span className="font-mono">
          {className ? className.replace("language-", "") : "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs text-[#6B6860] transition-colors hover:bg-[#E5E3DC]/50 hover:text-[#1F1E1C]"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-[#2E5B46]" strokeWidth={1.75} />
              <span className="text-[#2E5B46]">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" strokeWidth={1.5} />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13.5px] leading-[1.65] text-[#1F1E1C]">
        <code className={className}>{text}</code>
      </pre>
    </div>
  );
};

export const CoursePage: React.FC<CoursePageProps> = ({
  courseId,
  initialTaskId,
  autoScrollToTask = false,
  onSelectCourse,
  onOpenPractice,
  onOpenNotes,
}) => {
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);
  const course = courses.find((c) => c.id === courseId) ?? courses[0];

  const {
    state,
    toggleTask,
    completeAllTasksInCourse,
    setLastVisited,
    toggleBookmark,
    isBookmarked,
  } = useLearningStore();

  const prog = calculateCourseProgress(course, state.completedTaskIds);
  const completedSet = new Set(state.completedTaskIds[course.id] ?? []);

  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(
    null
  );

  useEffect(() => {
    const firstIncomplete =
      course.tasks.find((task) => !completedSet.has(task.id)) ?? course.tasks[0];
    const targetTaskId =
      initialTaskId && course.tasks.some((task) => task.id === initialTaskId)
        ? initialTaskId
        : firstIncomplete?.id;

    if (targetTaskId) {
      setExpandedTaskIds({ [targetTaskId]: true });
      setLastVisited({ courseId: course.id, taskId: targetTaskId });
    } else {
      setLastVisited({ courseId: course.id });
    }

    if (targetTaskId && (Boolean(initialTaskId) || autoScrollToTask)) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(`task-section-${targetTaskId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 150);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id, initialTaskId, autoScrollToTask]);

  const toggleExpand = (taskId: string) => {
    const nextOpen = !expandedTaskIds[taskId];
    setExpandedTaskIds((prev) => ({ ...prev, [taskId]: nextOpen }));
    if (nextOpen) {
      setLastVisited({ courseId: course.id, taskId });
    }
  };

  const handleMarkDoneAndAdvance = (taskId: string, index: number) => {
    const wasDone = completedSet.has(taskId);
    toggleTask(course.id, taskId, !wasDone);
    if (!wasDone) {
      const nextTask = course.tasks[index + 1];
      if (nextTask) {
        setExpandedTaskIds((prev) => ({
          ...prev,
          [taskId]: false,
          [nextTask.id]: true,
        }));
        setLastVisited({ courseId: course.id, taskId: nextTask.id });
      }
    }
  };

  const courseBookmarked = isBookmarked(course.id);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 lg:px-10 lg:py-10">
      {/* Course Header */}
      <header className="border-b border-[#E5E3DC] pb-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium tracking-wide text-[#6B6860]">
              {t.course.lessonLabel(course.code, course.phaseTitle)}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1F1E1C] sm:text-[28px]">
              {course.title}
            </h1>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-md">
            <div className="flex items-center justify-between text-xs text-[#6B6860] tabular-nums">
              <span>
                {t.course.progressLabel(
                  prog.percent,
                  prog.completedCount,
                  prog.totalCount
                )}
              </span>
              {prog.isCompleted && (
                <StatusDot variant="pass" label={t.course.statusPassed} />
              )}
            </div>
            <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[#E5E3DC]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${prog.percent}%`,
                  backgroundColor: prog.isCompleted ? "#2E5B46" : "#C96442",
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleBookmark(course.id, course.title)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] ${
                courseBookmarked
                  ? "border-[#C96442]/40 bg-[#F4F3EF] text-[#1F1E1C]"
                  : "border-[#E5E3DC] bg-[#FFFFFF] text-[#1F1E1C] hover:bg-[#F4F3EF]"
              }`}
            >
              <Bookmark
                className={`size-4 ${
                  courseBookmarked ? "fill-[#C96442] text-[#C96442]" : "text-[#6B6860]"
                }`}
                strokeWidth={1.5}
              />
              <span>
                {courseBookmarked ? t.course.bookmarked : t.course.bookmark}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNotes(course.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
            >
              <FileEdit className="size-4 text-[#6B6860]" strokeWidth={1.5} />
              <span>{t.course.writeNotes}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPractice(course.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
            >
              <Terminal className="size-4 text-[#6B6860]" strokeWidth={1.5} />
              <span>{t.course.goPractice}</span>
            </button>

            {course.videoUrl && (
              <a
                href={course.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#6B6860] transition-all duration-150 hover:bg-[#F4F3EF] hover:text-[#1F1E1C] active:scale-[0.98]"
              >
                <span>{t.course.videoLink}</span>
                <ExternalLink className="size-3.5" strokeWidth={1.5} />
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Built-in Diagram for Courses 20 / 21 */}
      {course.builtInDiagram && <BuiltInDiagram type={course.builtInDiagram} />}

      {/* Collapsible Textbook Task Cards */}
      <div className="mt-8 space-y-5">
        {course.tasks.map((task, idx) => {
          const isDone = completedSet.has(task.id);
          const isOpen = Boolean(expandedTaskIds[task.id]);
          const taskBookmarked = isBookmarked(course.id, task.id);

          return (
            <section
              key={task.id}
              id={`task-section-${task.id}`}
              className="scroll-mt-24 overflow-hidden rounded-xl border border-[#E5E3DC] bg-[#FFFFFF]"
            >
              <button
                type="button"
                onClick={() => toggleExpand(task.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#FAF9F6]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChevronRight
                    className={`size-4 shrink-0 text-[#6B6860] transition-transform duration-200 ${
                      isOpen ? "rotate-90" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className="truncate text-[16px] font-semibold text-[#1F1E1C]">
                    Task {task.order} · {task.title}
                  </span>
                </div>

                <div className="shrink-0">
                  <StatusDot
                    variant={isDone ? "pass" : "idle"}
                    label={isDone ? t.course.taskDone : t.course.taskTodo}
                  />
                </div>
              </button>

              <div
                className="accordion-content"
                data-open={isOpen ? "true" : "false"}
                aria-hidden={!isOpen}
              >
                <div className="accordion-inner">
                  <div className="border-t border-[#E5E3DC] px-6 py-7 sm:px-8">
                    <div className="textbook-prose">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw, rehypeSanitize]}
                        components={{
                          pre({ children }) {
                            const child = React.Children.toArray(children)[0] as
                              | React.ReactElement<{
                                  className?: string;
                                  children?: React.ReactNode;
                                }>
                              | undefined;
                            if (child && child.props) {
                              return (
                                <CodeBlockWithCopy
                                  className={child.props.className}
                                  copyLabel={t.course.copyCode}
                                  copiedLabel={t.course.copied}
                                >
                                  {child.props.children}
                                </CodeBlockWithCopy>
                              );
                            }
                            return <pre>{children}</pre>;
                          },
                          img({ src, alt }) {
                            if (!src) return null;
                            return (
                              <span className="my-6 block">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImg({ src, alt: alt || task.title })
                                  }
                                  className="group block w-full overflow-hidden rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] p-2 text-left transition-colors hover:border-[#CBC7BD]"
                                >
                                  <img
                                    src={src}
                                    alt={alt || task.title}
                                    loading="lazy"
                                    className="mx-auto h-auto max-h-[720px] w-auto max-w-full rounded object-contain"
                                  />
                                  {alt && (
                                    <span className="mt-2 block text-center text-xs text-[#6B6860]">
                                      {alt} ({t.course.clickToZoom})
                                    </span>
                                  )}
                                </button>
                              </span>
                            );
                          },
                          a({ href, children }) {
                            if (href && href.startsWith("#/course/")) {
                              const targetId = href.replace("#/course/", "");
                              return (
                                <button
                                  type="button"
                                  onClick={() => onSelectCourse(targetId)}
                                  className="text-[#C96442] underline underline-offset-3 hover:text-[#B55434]"
                                >
                                  {children}
                                </button>
                              );
                            }
                            return (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {children}
                              </a>
                            );
                          },
                        }}
                      >
                        {task.markdown}
                      </ReactMarkdown>
                    </div>

                    {/* Task Bottom Action Bar */}
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-5">
                      <button
                        type="button"
                        onClick={() => handleMarkDoneAndAdvance(task.id, idx)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13.5px] font-medium transition-all duration-150 active:scale-[0.98] ${
                          isDone
                            ? "border border-[#E5E3DC] bg-[#F4F3EF] text-[#1F1E1C] hover:bg-[#EAE8E1]"
                            : "bg-[#C96442] text-[#FFFFFF] hover:bg-[#B55434]"
                        }`}
                      >
                        <Check
                          className={`size-4 ${
                            isDone ? "text-[#2E5B46]" : "text-[#FFFFFF]"
                          }`}
                          strokeWidth={1.75}
                        />
                        <span>
                          {isDone
                            ? t.course.markUndo
                            : idx < course.tasks.length - 1
                              ? t.course.markNext
                              : t.course.markLast}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark(
                            course.id,
                            course.title,
                            task.id,
                            `Task ${task.order} · ${task.title}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] text-[#6B6860] transition-all duration-150 hover:bg-[#F4F3EF] hover:text-[#1F1E1C] active:scale-[0.98]"
                      >
                        <Bookmark
                          className={`size-3.5 ${
                            taskBookmarked
                              ? "fill-[#C96442] text-[#C96442]"
                              : "text-[#6B6860]"
                          }`}
                          strokeWidth={1.5}
                        />
                        <span>
                          {taskBookmarked
                            ? t.course.taskBookmarked
                            : t.course.taskBookmark}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Course Navigation */}
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E3DC] pt-6">
        {!prog.isCompleted ? (
          <button
            type="button"
            onClick={() => completeAllTasksInCourse(course.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-[13.5px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
          >
            <Check className="size-4 text-[#2E5B46]" strokeWidth={1.75} />
            <span>{t.course.markCourseAllDone}</span>
          </button>
        ) : (
          <StatusDot variant="pass" label={t.course.allTasksPassed} />
        )}

        <div className="flex items-center gap-3">
          {course.number > 1 && (
            <button
              type="button"
              onClick={() => onSelectCourse(courses[course.number - 2].id)}
              className="rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-[13.5px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
            >
              {t.course.prevCourse}
            </button>
          )}
          {course.number < courses.length && (
            <button
              type="button"
              onClick={() => onSelectCourse(courses[course.number].id)}
              className="rounded-lg bg-[#C96442] px-4 py-2 text-[13.5px] font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98]"
            >
              {t.course.nextCourse(courses[course.number].code)}
            </button>
          )}
        </div>
      </footer>

      {lightboxImg && (
        <ImageLightbox
          src={lightboxImg.src}
          alt={lightboxImg.alt}
          onClose={() => setLightboxImg(null)}
        />
      )}
    </div>
  );
};
