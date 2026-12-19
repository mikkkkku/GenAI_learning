import React, { useRef, useState } from "react";
import { ArrowRight, Bookmark, Download, Trash2, Upload } from "lucide-react";
import { getCourses, useLearningStore } from "../store/useLearningStore";
import { useLanguage } from "../i18n/LanguageContext";

interface BookmarksPageProps {
  onOpenCourse: (courseId: string, taskId?: string) => void;
}

export const BookmarksPage: React.FC<BookmarksPageProps> = ({
  onOpenCourse,
}) => {
  const {
    state,
    removeBookmark,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
  } = useLearningStore();
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const lastVisitedCourse = state.lastVisited
    ? courses.find((c) => c.id === state.lastVisited?.courseId)
    : null;
  const lastVisitedTask =
    lastVisitedCourse && state.lastVisited?.taskId
      ? lastVisitedCourse.tasks.find((task) => task.id === state.lastVisited?.taskId)
      : null;

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `genai-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(t.bookmarks.msgExported);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = importBackupJson(text);
      setStatusMessage(ok ? t.bookmarks.msgImported : t.bookmarks.msgInvalid);
    } catch {
      setStatusMessage(t.bookmarks.msgReadError);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 lg:px-10 lg:py-10 space-y-8">
      {/* Last Visited Automatic Bookmark */}
      <section className="rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7">
        <div className="text-xs font-medium text-[#6B6860]">
          {t.bookmarks.autoSectionTitle}
        </div>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {lastVisitedCourse ? (
              <>
                <h2 className="text-lg font-semibold text-[#1F1E1C]">
                  {lastVisitedCourse.code} {lastVisitedCourse.title}
                </h2>
                <p className="mt-1 text-sm text-[#6B6860]">
                  {lastVisitedTask
                    ? `${t.bookmarks.lastReadPrefix}Task ${lastVisitedTask.order} · ${lastVisitedTask.title}`
                    : t.bookmarks.browsedCourse}
                </p>
              </>
            ) : (
              <p className="text-sm text-[#6B6860]">{t.bookmarks.noRecord}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenCourse(
                lastVisitedCourse ? lastVisitedCourse.id : courses[0].id,
                lastVisitedTask?.id
              )
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#C96442] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98]"
          >
            <span>
              {lastVisitedCourse
                ? t.bookmarks.continueLast
                : t.bookmarks.goFirstCourse}
            </span>
            <ArrowRight className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* Manual Bookmarks List */}
      <section className="rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7">
        <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-4">
          <h2 className="text-lg font-semibold text-[#1F1E1C]">
            {t.bookmarks.manualSectionTitle(state.bookmarks.length)}
          </h2>
        </div>

        {state.bookmarks.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6B6860]">
            {t.bookmarks.emptyManual}
          </p>
        ) : (
          <div className="divide-y divide-[#E5E3DC]">
            {state.bookmarks.map((bm) => {
              const matchedCourse = courses.find((c) => c.id === bm.courseId);
              const matchedTask =
                matchedCourse && bm.taskId
                  ? matchedCourse.tasks.find((task) => task.id === bm.taskId)
                  : null;
              const displayCourseTitle = matchedCourse?.title ?? bm.courseTitle;
              const displayTaskTitle = matchedTask
                ? `Task ${matchedTask.order} · ${matchedTask.title}`
                : bm.taskTitle;

              return (
                <div
                  key={bm.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCourse(bm.courseId, bm.taskId)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left group"
                  >
                    <Bookmark
                      className="mt-0.5 size-4 shrink-0 fill-[#C96442] text-[#C96442]"
                      strokeWidth={1.5}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-medium text-[#1F1E1C] group-hover:text-[#C96442]">
                        {displayCourseTitle}
                      </div>
                      {displayTaskTitle && (
                        <div className="mt-0.5 truncate text-xs text-[#6B6860]">
                          {displayTaskTitle}
                        </div>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => removeBookmark(bm.id)}
                    aria-label={t.bookmarks.deleteBookmarkAria}
                    className="flex size-9 shrink-0 items-center justify-center rounded-md text-[#6B6860] hover:bg-[#F4F3EF] hover:text-[#B83B2E]"
                  >
                    <Trash2 className="size-4" strokeWidth={1.5} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Local Backup & Restore */}
      <section className="rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7">
        <h2 className="text-lg font-semibold text-[#1F1E1C]">
          {t.bookmarks.backupTitle}
        </h2>
        <p className="mt-1.5 text-sm text-[#6B6860]">{t.bookmarks.backupDesc}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
          >
            <Download className="size-4 text-[#6B6860]" strokeWidth={1.5} />
            <span>{t.bookmarks.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
          >
            <Upload className="size-4 text-[#6B6860]" strokeWidth={1.5} />
            <span>{t.bookmarks.importJson}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              resetAllProgress();
              setStatusMessage(t.bookmarks.msgReset);
            }}
            className="ml-auto rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#6B6860] transition-all duration-150 hover:bg-[#F4F3EF] hover:text-[#B83B2E] active:scale-[0.98]"
          >
            {t.bookmarks.resetData}
          </button>
        </div>

        {statusMessage && (
          <p className="animate-panel-reveal mt-4 text-xs text-[#2E5B46]">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
};
