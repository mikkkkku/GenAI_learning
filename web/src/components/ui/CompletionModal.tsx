import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import type { Course } from "../../types";
import { useLanguage } from "../../i18n/LanguageContext";

interface CompletionModalProps {
  course: Course;
  nextCourse: Course | null;
  onClose: () => void;
  onGoToPractice: (courseId: string) => void;
  onGoToNextCourse: (courseId: string) => void;
}

export const CompletionModal: React.FC<CompletionModalProps> = ({
  course,
  nextCourse,
  onClose,
  onGoToPractice,
  onGoToNextCourse,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      try {
        confetti({
          particleCount: 48,
          spread: 58,
          origin: { y: 0.72 },
          colors: ["#C96442", "#2E5B46", "#E5E3DC", "#1F1E1C"],
        });
      } catch {
        // Ignore confetti errors in headless test environments
      }
    }
  }, [course.id]);

  return (
    <div
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1F1E1C]/25 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-modal-title"
    >
      <div className="animate-modal-enter relative w-full max-w-md rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-8 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.completion.closeModal}
          className="absolute right-5 top-5 flex size-9 items-center justify-center rounded-md text-[#6B6860] transition-colors hover:bg-[#F4F3EF] hover:text-[#1F1E1C]"
        >
          <X className="size-4" strokeWidth={1.5} />
        </button>

        <div className="flex flex-col items-start">
          <div className="mb-4 flex size-11 items-center justify-center rounded-full border border-[#E5E3DC] bg-[#FAF9F6] text-[#2E5B46]">
            <CheckCircle2 className="size-6" strokeWidth={1.75} />
          </div>
          <p className="text-xs font-medium tracking-wide text-[#6B6860]">
            {t.completion.badge(course.code)}
          </p>
          <h2
            id="completion-modal-title"
            className="mt-1.5 text-xl font-bold text-[#1F1E1C]"
          >
            {t.completion.title(course.title)}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6860]">
            {t.completion.desc(course.tasks.length)}
          </p>

          <div className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToPractice(course.id);
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C96442] px-4 py-2.5 text-sm font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98]"
            >
              <span>{t.completion.goPractice}</span>
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </button>
            {nextCourse && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToNextCourse(nextCourse.id);
                }}
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
              >
                {t.completion.nextCourse(nextCourse.code)}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
