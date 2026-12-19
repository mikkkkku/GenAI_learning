import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, KeyRound, X } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";
import {
  AI_PROVIDER_PRESETS,
  clearLocalAiConfig,
  loadLocalAiConfig,
  saveLocalAiConfig,
  type LocalAiConfig,
} from "../../utils/aiConfig";

interface AiConfigModalProps {
  onClose: () => void;
}

export const AiConfigModal: React.FC<AiConfigModalProps> = ({ onClose }) => {
  const { t } = useLanguage();
  const [form, setForm] = useState<LocalAiConfig>(() => loadLocalAiConfig());
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveLocalAiConfig(form);
    onClose();
  };

  const handleClear = () => {
    clearLocalAiConfig();
    setForm({
      baseUrl: "https://api.openai.com/v1",
      apiKey: "",
      model: "gpt-4o-mini",
    });
    onClose();
  };

  const modal = (
    <div
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1F1E1C]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-config-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative w-full max-w-lg rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-7 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.aiConfig.close}
          className="absolute right-5 top-5 flex size-9 items-center justify-center rounded-md text-[#6B6860] transition-colors hover:bg-[#F4F3EF] hover:text-[#1F1E1C]"
        >
          <X className="size-4" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-2.5">
          <KeyRound className="size-5 text-[#C96442]" strokeWidth={1.6} />
          <h2
            id="ai-config-modal-title"
            className="text-lg font-bold text-[#1F1E1C]"
          >
            {t.aiConfig.title}
          </h2>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#6B6860]">
          {t.aiConfig.privacyNote}
        </p>

        {/* Quick Provider Presets */}
        <div className="mt-5">
          <div className="text-xs font-medium text-[#6B6860]">
            {t.aiConfig.presetsLabel}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {AI_PROVIDER_PRESETS.map((preset) => {
              const isSelected =
                form.baseUrl.trim() === preset.baseUrl &&
                form.model.trim() === preset.model;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      baseUrl: preset.baseUrl,
                      model: preset.model,
                    }))
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                    isSelected
                      ? "border-[#C96442] bg-[#F4F3EF] text-[#1F1E1C]"
                      : "border-[#E5E3DC] bg-[#FFFFFF] text-[#6B6860] hover:bg-[#FAF9F6] hover:text-[#1F1E1C]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="byok-base-url"
              className="block text-xs font-medium text-[#1F1E1C]"
            >
              {t.aiConfig.baseUrlLabel}
            </label>
            <input
              id="byok-base-url"
              type="url"
              required
              value={form.baseUrl}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, baseUrl: e.target.value }))
              }
              placeholder="https://api.openai.com/v1"
              className="mt-1.5 w-full rounded-lg border border-[#E5E3DC] bg-[#F4F3EF] px-3.5 py-2.5 font-mono text-xs text-[#1F1E1C] placeholder:text-[#9A958C]"
            />
          </div>

          <div>
            <label
              htmlFor="byok-api-key"
              className="block text-xs font-medium text-[#1F1E1C]"
            >
              {t.aiConfig.apiKeyLabel}
            </label>
            <div className="relative mt-1.5">
              <input
                id="byok-api-key"
                type={showKey ? "text" : "password"}
                value={form.apiKey}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, apiKey: e.target.value }))
                }
                placeholder="sk-..."
                autoComplete="off"
                className="w-full rounded-lg border border-[#E5E3DC] bg-[#F4F3EF] py-2.5 pl-3.5 pr-10 font-mono text-xs text-[#1F1E1C] placeholder:text-[#9A958C]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? t.aiConfig.hideKey : t.aiConfig.showKey}
                className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded text-[#6B6860] hover:text-[#1F1E1C]"
              >
                {showKey ? (
                  <EyeOff className="size-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="size-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="byok-model"
              className="block text-xs font-medium text-[#1F1E1C]"
            >
              {t.aiConfig.modelLabel}
            </label>
            <input
              id="byok-model"
              type="text"
              required
              value={form.model}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, model: e.target.value }))
              }
              placeholder="gpt-4o-mini"
              className="mt-1.5 w-full rounded-lg border border-[#E5E3DC] bg-[#F4F3EF] px-3.5 py-2.5 font-mono text-xs text-[#1F1E1C] placeholder:text-[#9A958C]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-5">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#6B6860] transition-colors hover:bg-[#F4F3EF] hover:text-[#B83B2E]"
            >
              {t.aiConfig.clearBtn}
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#1F1E1C] hover:bg-[#F4F3EF]"
              >
                {t.aiConfig.cancelBtn}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#C96442] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-all duration-150 hover:bg-[#B55434] active:scale-[0.98]"
              >
                {t.aiConfig.saveBtn}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === "undefined") return modal;
  return createPortal(modal, document.body);
};
