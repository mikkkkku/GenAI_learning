import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUpRight, Download, Search, Trash2 } from "lucide-react";
import { getCourses, useLearningStore } from "../store/useLearningStore";
import { useLanguage } from "../i18n/LanguageContext";
import { StatusDot } from "../components/ui/StatusDot";

interface NotesPageProps {
  initialCourseId?: string;
  onOpenCourse: (courseId: string) => void;
}

export const NotesPage: React.FC<NotesPageProps> = ({
  initialCourseId,
  onOpenCourse,
}) => {
  const { state, updateCourseNote, clearCourseNote } = useLearningStore();
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourseId && courses.some((c) => c.id === initialCourseId)
      ? initialCourseId
      : courses[0].id
  );
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "with-notes">("all");
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    if (initialCourseId && courses.some((c) => c.id === initialCourseId)) {
      setSelectedCourseId(initialCourseId);
    }
  }, [initialCourseId, courses]);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0];
  const currentNote = state.notesByCourse[activeCourse.id];
  const noteContent = currentNote?.content ?? "";

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const hasNote = Boolean(state.notesByCourse[course.id]?.content.trim());
      if (filterMode === "with-notes" && !hasNote) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          course.title.toLowerCase().includes(q) ||
          course.code.includes(q)
        );
      }
      return true;
    });
  }, [courses, filterMode, query, state.notesByCourse]);

  const totalNotesCount = Object.values(state.notesByCourse).filter(
    (n) => n.content.trim().length > 0
  ).length;

  const handleDownloadMarkdown = () => {
    const header = `# ${activeCourse.code} ${activeCourse.title} · ${t.notes.exportHeadingSuffix}\n\n`;
    const blob = new Blob([header + noteContent], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeCourse.id}-note.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formattedUpdatedTime = currentNote?.updatedAt
    ? new Date(currentNote.updatedAt).toLocaleTimeString(
        lang === "en" ? "en-US" : "zh-CN",
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      )
    : null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      {/* Left Independent Course Note Switcher */}
      <aside className="w-full shrink-0 border-b border-[#E5E3DC] bg-[#FFFFFF] p-5 lg:w-72 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-[#6B6860]">
            {t.notes.sidebarTitle(totalNotesCount)}
          </h2>
        </div>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#9A958C]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.notes.searchPlaceholder}
            aria-label={t.notes.searchAria}
            className="w-full rounded-lg border border-[#E5E3DC] bg-[#F4F3EF] py-2 pl-8 pr-3 text-xs text-[#1F1E1C] placeholder:text-[#9A958C]"
          />
        </div>

        {/* Plain-text Filter Tabs */}
        <div className="mt-4 flex items-center gap-5 border-b border-[#E5E3DC] pb-2 text-xs">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`relative pb-1 ${
              filterMode === "all"
                ? "font-semibold text-[#1F1E1C]"
                : "text-[#6B6860] hover:text-[#1F1E1C]"
            }`}
          >
            {t.notes.filterAll}
            {filterMode === "all" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-[#C96442]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("with-notes")}
            className={`relative pb-1 ${
              filterMode === "with-notes"
                ? "font-semibold text-[#1F1E1C]"
                : "text-[#6B6860] hover:text-[#1F1E1C]"
            }`}
          >
            {t.notes.filterWithNotes}
            {filterMode === "with-notes" && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-[#C96442]"
              />
            )}
          </button>
        </div>

        <div className="mt-2 max-h-[64vh] space-y-0.5 overflow-y-auto pr-1">
          {filteredCourses.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6B6860]">
              {t.notes.emptyList}
            </p>
          ) : (
            filteredCourses.map((course) => {
              const isSelected = course.id === activeCourse.id;
              const hasContent = Boolean(
                state.notesByCourse[course.id]?.content.trim()
              );
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setSelectedCourseId(course.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isSelected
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
                    variant={hasContent ? "pass" : "idle"}
                    label={hasContent ? t.notes.statusSaved : t.notes.statusEmpty}
                    className="shrink-0"
                  />
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Spacious Notion-like Paper Editor */}
      <div className="flex-1 bg-[#FAF9F6] px-6 py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-4xl">
          <div
            key={activeCourse.id}
            className="animate-panel-reveal rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E3DC] pb-5">
              <div>
                <div className="flex items-center gap-2.5 text-xs text-[#6B6860]">
                  <span className="font-mono">
                    {t.notes.headerLabel(activeCourse.code)}
                  </span>
                  {formattedUpdatedTime && (
                    <span>{t.notes.autoSaved(formattedUpdatedTime)}</span>
                  )}
                </div>
                <h1 className="mt-1.5 text-xl font-bold text-[#1F1E1C]">
                  {activeCourse.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Plain-text Edit/Preview Toggle */}
                <div className="flex items-center gap-4 border-r border-[#E5E3DC] pr-4 text-[13px]">
                  <button
                    type="button"
                    onClick={() => setEditorMode("edit")}
                    className={
                      editorMode === "edit"
                        ? "font-semibold text-[#C96442]"
                        : "text-[#6B6860] hover:text-[#1F1E1C]"
                    }
                  >
                    {t.notes.editTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("preview")}
                    className={
                      editorMode === "preview"
                        ? "font-semibold text-[#C96442]"
                        : "text-[#6B6860] hover:text-[#1F1E1C]"
                    }
                  >
                    {t.notes.previewTab}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCourse(activeCourse.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
                >
                  <span>{t.notes.openCourse}</span>
                  <ArrowUpRight className="size-3.5 text-[#6B6860]" strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  disabled={!noteContent.trim()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98] disabled:opacity-45"
                >
                  <Download className="size-3.5 text-[#6B6860]" strokeWidth={1.5} />
                  <span>{t.notes.exportMd}</span>
                </button>

                {noteContent.trim() && (
                  <button
                    type="button"
                    onClick={() => clearCourseNote(activeCourse.id)}
                    aria-label={t.notes.clearNoteAria}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#6B6860] hover:bg-[#F4F3EF] hover:text-[#B83B2E]"
                  >
                    <Trash2 className="size-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            {editorMode === "edit" ? (
              <div key="edit" className="animate-panel-reveal mt-6">
                <textarea
                  key={activeCourse.id}
                  value={noteContent}
                  onChange={(e) =>
                    updateCourseNote(activeCourse.id, e.target.value)
                  }
                  rows={16}
                  aria-label={t.notes.textareaAria(activeCourse.code)}
                  placeholder={t.notes.textareaPlaceholder(activeCourse.title)}
                  className="w-full resize-y rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] p-5 text-[15px] leading-[1.8] text-[#1F1E1C] placeholder:text-[#9A958C]"
                />
                <div className="mt-3 flex items-center justify-between text-xs text-[#6B6860] tabular-nums">
                  <span>{t.notes.markdownHint}</span>
                  <span>{t.notes.charCount(noteContent.length)}</span>
                </div>
              </div>
            ) : (
              <div
                key="preview"
                className="animate-panel-reveal mt-6 min-h-[320px] rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] p-6"
              >
                {noteContent.trim() ? (
                  <div className="textbook-prose">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {noteContent}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-sm text-[#6B6860]">
                    {t.notes.emptyPreview}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
