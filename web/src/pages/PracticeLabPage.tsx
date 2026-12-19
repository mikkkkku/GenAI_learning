import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { getAllExercises, getExercisesByCourse } from "../data/exercises";
import { getCourses, useLearningStore } from "../store/useLearningStore";
import { useLanguage } from "../i18n/LanguageContext";
import { hasLocalAiKey, loadLocalAiConfig } from "../utils/aiConfig";
import type { Exercise, ExerciseType, PracticeSubmission } from "../types";
import { StatusDot } from "../components/ui/StatusDot";

interface PracticeLabPageProps {
  initialCourseId?: string;
}

type FilterType = "all" | ExerciseType;

export const PracticeLabPage: React.FC<PracticeLabPageProps> = ({
  initialCourseId,
}) => {
  const { state, savePracticeRecord } = useLearningStore();
  const { lang, t } = useLanguage();
  const courses = getCourses(lang);
  const allExercises = useMemo(() => getAllExercises(lang), [lang]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourseId && courses.some((c) => c.id === initialCourseId)
      ? initialCourseId
      : courses[0].id
  );
  const [filterType, setFilterType] = useState<FilterType>("all");

  const courseExercises = useMemo(
    () => getExercisesByCourse(selectedCourseId, lang),
    [selectedCourseId, lang]
  );

  const filteredExercises = useMemo(() => {
    if (filterType === "all") return courseExercises;
    return courseExercises.filter((ex) => ex.type === filterType);
  }, [courseExercises, filterType]);

  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(
    () => courseExercises[0]?.id ?? allExercises[0].id
  );

  useEffect(() => {
    if (initialCourseId && courses.some((c) => c.id === initialCourseId)) {
      setSelectedCourseId(initialCourseId);
    }
  }, [initialCourseId, courses]);

  useEffect(() => {
    if (!filteredExercises.some((ex) => ex.id === selectedQuestionId)) {
      if (filteredExercises[0]) {
        setSelectedQuestionId(filteredExercises[0].id);
      }
    }
  }, [filteredExercises, selectedQuestionId]);

  const activeQuestion: Exercise =
    filteredExercises.find((q) => q.id === selectedQuestionId) ??
    courseExercises[0] ??
    allExercises[0];

  const existingRecord = state.practiceRecords[activeQuestion.id];

  const [selectedOption, setSelectedOption] = useState<number | null>(
    existingRecord?.selectedOptionIndex ?? null
  );
  const [draftAnswer, setDraftAnswer] = useState<string>(
    existingRecord?.userAnswer ?? activeQuestion.starterTemplate ?? ""
  );
  const [isGrading, setIsGrading] = useState(false);
  const [showReference, setShowReference] = useState(false);

  useEffect(() => {
    const rec = state.practiceRecords[activeQuestion.id];
    setSelectedOption(rec?.selectedOptionIndex ?? null);
    setDraftAnswer(rec?.userAnswer ?? activeQuestion.starterTemplate ?? "");
    setShowReference(false);
  }, [activeQuestion.id, activeQuestion.starterTemplate, state.practiceRecords]);

  const coursePassedCount = courseExercises.filter(
    (ex) => state.practiceRecords[ex.id]?.passed
  ).length;

  const handleSubmitMcq = () => {
    if (selectedOption === null || activeQuestion.correctOptionIndex === undefined) {
      return;
    }
    const isCorrect = selectedOption === activeQuestion.correctOptionIndex;
    const submission: PracticeSubmission = {
      questionId: activeQuestion.id,
      courseId: activeQuestion.courseId,
      userAnswer: activeQuestion.options?.[selectedOption] ?? "",
      selectedOptionIndex: selectedOption,
      passed: isCorrect,
      score: isCorrect ? 100 : 0,
      mode: "local",
      summary: isCorrect
        ? t.practice.mcqPassSummary
        : t.practice.mcqFailSummary(activeQuestion.correctOptionIndex + 1),
      strengths: isCorrect
        ? [activeQuestion.explanation || t.practice.mcqFallbackPass]
        : [],
      improvements: isCorrect
        ? []
        : [activeQuestion.explanation || t.practice.mcqFallbackFail],
      submittedAt: new Date().toISOString(),
    };
    savePracticeRecord(submission);
  };

  const handleSubmitOpenEnded = async () => {
    if (!draftAnswer.trim() || activeQuestion.type === "mcq") return;
    setIsGrading(true);
    try {
      const localAi = loadLocalAiConfig();
      const customConfig = hasLocalAiKey(localAi) ? localAi : undefined;
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: activeQuestion.courseId,
          questionId: activeQuestion.id,
          questionType: activeQuestion.type,
          language: lang,
          prompt: activeQuestion.prompt,
          rubric: activeQuestion.rubric ?? [],
          keywords: activeQuestion.keywords ?? [],
          referenceAnswer: activeQuestion.referenceAnswer ?? "",
          userAnswer: draftAnswer,
          customConfig,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const submission: PracticeSubmission = {
        questionId: activeQuestion.id,
        courseId: activeQuestion.courseId,
        userAnswer: draftAnswer,
        passed: Boolean(data.passed),
        score: typeof data.score === "number" ? data.score : 60,
        mode: data.mode === "ai" ? "ai" : "offline",
        summary: data.summary || t.practice.defaultGradedSummary,
        strengths: Array.isArray(data.strengths) ? data.strengths : [],
        improvements: Array.isArray(data.improvements) ? data.improvements : [],
        errorHint: data.errorHint,
        submittedAt: new Date().toISOString(),
      };
      savePracticeRecord(submission);
    } catch {
      const submission: PracticeSubmission = {
        questionId: activeQuestion.id,
        courseId: activeQuestion.courseId,
        userAnswer: draftAnswer,
        passed: false,
        score: 0,
        mode: "offline",
        summary: t.practice.networkErrorSummary,
        strengths: [],
        improvements: [t.practice.networkErrorTip],
        submittedAt: new Date().toISOString(),
      };
      savePracticeRecord(submission);
    } finally {
      setIsGrading(false);
    }
  };

  const handleMarkSelfPass = () => {
    if (!existingRecord) return;
    savePracticeRecord({
      ...existingRecord,
      passed: true,
      score: Math.max(existingRecord.score, 85),
      summary: t.practice.selfPassSummary,
      submittedAt: new Date().toISOString(),
    });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next =
        draftAnswer.substring(0, start) + "  " + draftAnswer.substring(end);
      setDraftAnswer(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const lineCount = Math.max(8, draftAnswer.split("\n").length);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      {/* Left Question Navigator Panel */}
      <aside className="w-full shrink-0 border-b border-[#E5E3DC] bg-[#FFFFFF] p-6 lg:w-80 lg:border-b-0 lg:border-r">
        <div>
          <label htmlFor="practice-course-select" className="sr-only">
            {t.practice.selectCourseLabel}
          </label>
          <select
            id="practice-course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2.5 text-[13.5px] font-medium text-[#1F1E1C] transition-colors hover:border-[#CBC7BD]"
          >
            {courses.map((c) => {
              const exs = getExercisesByCourse(c.id, lang);
              const passed = exs.filter(
                (q) => state.practiceRecords[q.id]?.passed
              ).length;
              return (
                <option key={c.id} value={c.id}>
                  {t.practice.courseOption(c.code, c.title, passed, exs.length)}
                </option>
              );
            })}
          </select>
          <p className="mt-2 px-0.5 text-xs text-[#6B6860] tabular-nums">
            {t.practice.coursePassedSummary(
              coursePassedCount,
              courseExercises.length
            )}
          </p>
        </div>

        {/* Clean Plain-Text Filter Tabs */}
        <div className="mt-6 flex items-center gap-4 border-b border-[#E5E3DC] pb-2.5 text-[13px]">
          {(
            [
              { id: "all", label: t.practice.filterAll },
              { id: "mcq", label: t.practice.filterMcq },
              { id: "text", label: t.practice.filterText },
              { id: "code", label: t.practice.filterCode },
            ] as Array<{ id: FilterType; label: string }>
          ).map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`relative pb-1 transition-colors ${
                  active
                    ? "font-semibold text-[#1F1E1C]"
                    : "text-[#6B6860] hover:text-[#1F1E1C]"
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-[#C96442]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Question List */}
        <div className="mt-4 divide-y divide-[#E5E3DC]">
          {filteredExercises.length === 0 ? (
            <p className="py-6 text-xs text-[#6B6860]">
              {t.practice.emptyFilter}
            </p>
          ) : (
            filteredExercises.map((q, index) => {
              const rec = state.practiceRecords[q.id];
              const isSelected = q.id === activeQuestion.id;
              const dotVariant = rec?.passed
                ? "pass"
                : q.type !== "mcq" && isSelected
                  ? "active"
                  : "idle";
              const dotLabel = rec?.passed
                ? t.practice.statusPassed
                : q.type !== "mcq"
                  ? t.practice.statusAi
                  : t.practice.statusIdle;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(q.id)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-4 text-left transition-colors ${
                    isSelected ? "bg-[#F4F3EF]" : "hover:bg-[#FAF9F6]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] text-[#6B6860]">
                      Q{index + 1} · {t.practice.typeLabels[q.type]}
                    </div>
                    <div
                      className={`mt-1 truncate text-[13.5px] ${
                        isSelected
                          ? "font-semibold text-[#1F1E1C]"
                          : "font-medium text-[#1F1E1C]"
                      }`}
                    >
                      {q.title}
                    </div>
                  </div>

                  <StatusDot
                    variant={dotVariant}
                    label={dotLabel}
                    className="shrink-0"
                  />
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Spacious Practice Workspace */}
      <div className="flex-1 bg-[#FAF9F6] px-6 py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-4xl space-y-7">
          {/* Question & Editor Card */}
          <section
            key={activeQuestion.id}
            className="animate-panel-reveal rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7 sm:p-8"
          >
            <div className="text-xs font-medium text-[#6B6860]">
              {activeQuestion.id.toUpperCase()} ·{" "}
              {t.practice.typeLabels[activeQuestion.type]}
            </div>
            <h2 className="mt-2 text-[19px] font-semibold leading-relaxed text-[#1F1E1C]">
              {activeQuestion.prompt}
            </h2>

            {activeQuestion.type === "mcq" && activeQuestion.options ? (
              <div className="mt-6 space-y-3">
                {activeQuestion.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  return (
                    <button
                      key={`${activeQuestion.id}-opt-${idx}`}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`flex w-full items-start gap-3.5 rounded-lg border px-4 py-3.5 text-left text-[14.5px] leading-relaxed transition-colors ${
                        isPicked
                          ? "border-[#C96442] bg-[#F4F3EF] font-medium text-[#1F1E1C]"
                          : "border-[#E5E3DC] bg-[#FFFFFF] text-[#1F1E1C] hover:bg-[#FAF9F6]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border ${
                          isPicked
                            ? "border-[#C96442] bg-[#C96442]"
                            : "border-[#B8B4AB]"
                        }`}
                      >
                        {isPicked && (
                          <span className="size-1.5 rounded-full bg-[#FFFFFF]" />
                        )}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}

                <div className="flex items-center justify-end pt-3">
                  <button
                    type="button"
                    onClick={handleSubmitMcq}
                    disabled={selectedOption === null}
                    className="rounded-lg bg-[#C96442] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {t.practice.submitMcq}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                {/* Warm Gray Monospace Editor with Line Numbers */}
                <div className="flex overflow-hidden rounded-lg border border-[#E5E3DC] bg-[#F4F3EF]">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-[#E5E3DC] px-3.5 py-4 text-right font-mono text-[13px] leading-[1.65] text-[#9A958C] tabular-nums"
                  >
                    {Array.from({ length: lineCount }, (_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <textarea
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    onKeyDown={handleEditorKeyDown}
                    rows={Math.max(9, Math.min(18, lineCount + 1))}
                    spellCheck={false}
                    aria-label={t.practice.editorAria}
                    placeholder={t.practice.editorPlaceholder}
                    className="font-mono-editor w-full resize-y bg-transparent p-4 text-[13.5px] leading-[1.65] text-[#1F1E1C] placeholder:text-[#9A958C] focus:outline-none"
                  />
                </div>

                {/* Action Toolbar */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftAnswer(activeQuestion.starterTemplate ?? "")
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
                    >
                      <RotateCcw className="size-3.5 text-[#6B6860]" strokeWidth={1.5} />
                      <span>{t.practice.resetTemplate}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowReference((prev) => !prev)}
                      aria-expanded={showReference}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
                    >
                      <span>
                        {showReference ? t.practice.hideRef : t.practice.showRef}
                      </span>
                      <ChevronDown
                        className={`size-3.5 text-[#6B6860] transition-transform duration-200 ${
                          showReference ? "rotate-180" : ""
                        }`}
                        strokeWidth={1.5}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmitOpenEnded}
                    disabled={isGrading || !draftAnswer.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C96442] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isGrading && (
                      <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                    )}
                    <span>
                      {isGrading ? t.practice.grading : t.practice.submitAi}
                    </span>
                  </button>
                </div>

                {/* Collapsible Reference Answer */}
                {activeQuestion.referenceAnswer && (
                  <div
                    className="accordion-content"
                    data-open={showReference ? "true" : "false"}
                    aria-hidden={!showReference}
                  >
                    <div className="accordion-inner">
                      <div className="mt-5 border-t border-[#E5E3DC] pt-5">
                        <div className="text-xs font-semibold text-[#1F1E1C]">
                          {t.practice.refTitle}
                        </div>
                        {activeQuestion.rubric && activeQuestion.rubric.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13.5px] leading-relaxed text-[#6B6860]">
                            {activeQuestion.rubric.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        )}
                        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#F4F3EF] p-4 font-mono text-[13px] leading-[1.65] text-[#1F1E1C]">
                          {activeQuestion.referenceAnswer}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Editorial Diagnostic Result Card */}
          {existingRecord && (
            <section
              key={`${existingRecord.questionId}-${existingRecord.submittedAt}`}
              className="animate-panel-reveal rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7 sm:p-8"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-4">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-[40px] font-semibold leading-none tracking-tight text-[#1F1E1C]">
                      {existingRecord.score}
                    </span>
                    <span className="text-base text-[#6B6860]">/ 100</span>
                  </div>

                  <StatusDot
                    variant={existingRecord.passed ? "pass" : "active"}
                    label={
                      existingRecord.passed
                        ? t.practice.diagPassed
                        : t.practice.diagNeedsWork
                    }
                  />
                </div>

                {existingRecord.mode === "offline" && !existingRecord.passed && (
                  <button
                    type="button"
                    onClick={handleMarkSelfPass}
                    className="rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#1F1E1C] transition-colors hover:bg-[#F4F3EF]"
                  >
                    {t.practice.markSelfPass}
                  </button>
                )}
              </div>

              {existingRecord.summary && (
                <p className="mt-4 text-[14.5px] leading-relaxed text-[#1F1E1C]">
                  {existingRecord.summary}
                </p>
              )}

              {existingRecord.errorHint && (
                <p className="mt-2 text-xs text-[#6B6860]">
                  {existingRecord.errorHint}
                </p>
              )}

              <div className="mt-6 space-y-5 border-t border-[#E5E3DC] pt-5">
                {existingRecord.strengths.length > 0 && (
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#1F1E1C]">
                      {t.practice.strengthsTitle}
                    </h3>
                    <div className="mt-1.5 space-y-1 text-[14.5px] leading-[1.7] text-[#1F1E1C]">
                      {existingRecord.strengths.map((item, idx) => (
                        <p key={idx}>{item}</p>
                      ))}
                    </div>
                  </div>
                )}

                {existingRecord.improvements.length > 0 && (
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#1F1E1C]">
                      {t.practice.improvementsTitle}
                    </h3>
                    <div className="mt-1.5 space-y-1 text-[14.5px] leading-[1.7] text-[#6B6860]">
                      {existingRecord.improvements.map((item, idx) => (
                        <p key={idx}>{item}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
