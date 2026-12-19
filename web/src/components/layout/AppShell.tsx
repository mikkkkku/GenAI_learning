import React, { useEffect, useState } from "react";
import { BookOpen, Globe, KeyRound, Menu, X } from "lucide-react";
import type { ActiveTab } from "../../types";
import {
  calculateGlobalProgress,
  getCourses,
  useLearningStore,
} from "../../store/useLearningStore";
import { useLanguage } from "../../i18n/LanguageContext";
import { hasLocalAiKey } from "../../utils/aiConfig";
import { StatusDot } from "../ui/StatusDot";
import { AiConfigModal } from "../ui/AiConfigModal";

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  sidebarContent?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  sidebarContent,
  children,
}) => {
  const { state } = useLearningStore();
  const { lang, toggleLang, t } = useLanguage();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [serverMode, setServerMode] = useState<"ai" | "offline">("offline");
  const [localHasKey, setLocalHasKey] = useState<boolean>(() => hasLocalAiKey());
  const [showServicePopover, setShowServicePopover] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const serviceMode: "ai" | "offline" =
    localHasKey || serverMode === "ai" ? "ai" : "offline";

  const courses = getCourses(lang);
  const global = calculateGlobalProgress(
    courses,
    state.completedTaskIds,
    state.practiceRecords
  );

  useEffect(() => {
    const syncLocalKey = () => setLocalHasKey(hasLocalAiKey());
    window.addEventListener("genai-byok-updated", syncLocalKey);
    window.addEventListener("storage", syncLocalKey);
    return () => {
      window.removeEventListener("genai-byok-updated", syncLocalKey);
      window.removeEventListener("storage", syncLocalKey);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/grade/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean; mode?: "ai" | "offline" } | null) => {
        if (active && data?.mode) {
          setServerMode(data.mode);
        }
      })
      .catch(() => {
        if (active) setServerMode("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: "courses", label: t.nav.courses },
    { id: "practice", label: t.nav.practice },
    { id: "notes", label: t.nav.notes },
    { id: "bookmarks", label: t.nav.bookmarks },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F1E1C] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#E5E3DC] bg-[#FFFFFF]">
        <div className="flex h-full items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-6">
            {sidebarContent && (
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label={t.nav.openMenu}
                className="flex size-10 items-center justify-center rounded-md text-[#6B6860] hover:bg-[#F4F3EF] hover:text-[#1F1E1C] lg:hidden"
              >
                <Menu className="size-5" strokeWidth={1.5} />
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectTab("courses")}
              className="flex items-center gap-2.5 text-left"
            >
              <BookOpen className="size-5 text-[#1F1E1C]" strokeWidth={1.6} />
              <span className="text-[16px] font-semibold tracking-tight text-[#1F1E1C]">
                {t.brand}
              </span>
            </button>

            <nav aria-label="Primary Navigation" className="hidden items-center gap-7 md:flex">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`relative py-5 text-sm transition-colors ${
                      isActive
                        ? "font-semibold text-[#1F1E1C]"
                        : "font-normal text-[#6B6860] hover:text-[#1F1E1C]"
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="animate-panel-reveal absolute inset-x-0 bottom-0 h-[2px] bg-[#C96442]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="relative flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-2 text-[13px] text-[#6B6860] lg:flex tabular-nums">
              <span>
                {t.topbar.globalProgress(
                  global.completedCoursesCount,
                  global.totalCoursesCount,
                  global.percent
                )}
              </span>
            </div>

            {/* Clean Editorial Language Switcher Button (中文 / EN) */}
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.nav.switchLangLabel}
              data-testid="language-toggle-btn"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
            >
              <Globe className="size-3.5 text-[#6B6860]" strokeWidth={1.5} />
              <span className={lang === "zh" ? "font-semibold text-[#1F1E1C]" : "text-[#6B6860]"}>
                中文
              </span>
              <span className="text-[#CBC7BD]">/</span>
              <span className={lang === "en" ? "font-semibold text-[#1F1E1C]" : "text-[#6B6860]"}>
                EN
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowServicePopover((prev) => !prev)}
              className="rounded-md px-2 py-1 transition-colors hover:bg-[#F4F3EF]"
              title={t.topbar.serviceInfoTitle}
            >
              <StatusDot
                variant="muted"
                label={
                  serviceMode === "ai"
                    ? t.topbar.serviceReady
                    : t.topbar.serviceOffline
                }
                className="text-[#6B6860]"
              />
            </button>

            {showServicePopover && (
              <div className="animate-popover-enter absolute right-0 top-13 z-40 w-80 rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-5 text-xs leading-relaxed text-[#6B6860] shadow-md">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-semibold text-[#1F1E1C]">
                    {serviceMode === "ai"
                      ? t.topbar.aiEnabledTitle
                      : t.topbar.aiDisabledTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowServicePopover(false)}
                    aria-label={t.topbar.closeInfo}
                    className="rounded p-1 text-[#6B6860] hover:bg-[#F4F3EF]"
                  >
                    <X className="size-3.5" strokeWidth={1.5} />
                  </button>
                </div>
                {serviceMode === "ai" ? (
                  <p>{t.topbar.aiEnabledDesc}</p>
                ) : (
                  <p>{t.topbar.aiDisabledPrefix}</p>
                )}

                <div className="mt-4 border-t border-[#E5E3DC] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowServicePopover(false);
                      setShowAiModal(true);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#1F1E1C] transition-all duration-150 hover:bg-[#F4F3EF] active:scale-[0.98]"
                  >
                    <KeyRound className="size-3.5 text-[#C96442]" strokeWidth={1.6} />
                    <span>
                      {localHasKey
                        ? t.topbar.manageMyKeyBtn
                        : t.topbar.configureMyKeyBtn}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Bottom-of-Header Nav Strip */}
        <div className="flex items-center justify-around border-t border-[#E5E3DC] bg-[#FFFFFF] px-2 md:hidden">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative px-2 py-2.5 text-xs ${
                  isActive
                    ? "font-semibold text-[#1F1E1C]"
                    : "text-[#6B6860]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 bottom-0 h-[2px] bg-[#C96442]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Body with optional Left Sidebar */}
      <div className="flex flex-1 pt-9 md:pt-0">
        {sidebarContent && (
          <>
            {/* Desktop Sidebar */}
            <aside className="hidden w-72 shrink-0 border-r border-[#E5E3DC] bg-[#FFFFFF] lg:block">
              <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto">
                {sidebarContent}
              </div>
            </aside>

            {/* Mobile Drawer */}
            {mobileNavOpen && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                <div
                  className="animate-backdrop-enter fixed inset-0 bg-[#1F1E1C]/30"
                  onClick={() => setMobileNavOpen(false)}
                />
                <aside className="animate-drawer-enter relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-[#E5E3DC] bg-[#FFFFFF]">
                  <div className="flex h-14 items-center justify-between border-b border-[#E5E3DC] px-4">
                    <span className="text-sm font-semibold text-[#1F1E1C]">
                      {t.nav.mobileTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      aria-label={t.nav.closeMenu}
                      className="flex size-9 items-center justify-center rounded-md text-[#6B6860] hover:bg-[#F4F3EF]"
                    >
                      <X className="size-4" strokeWidth={1.5} />
                    </button>
                  </div>
                  <div
                    className="flex-1 overflow-y-auto"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    {sidebarContent}
                  </div>
                </aside>
              </div>
            )}
          </>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1">{children}</div>
          <footer className="border-t border-[#E5E3DC] bg-[#FAF9F6] px-6 py-5 text-center text-xs leading-relaxed text-[#6B6860]">
            Course materials are sourced from Microsoft&apos;s open-source
            curriculum{" "}
            <a
              href="https://github.com/microsoft/generative-ai-for-beginners"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#1F1E1C] underline underline-offset-3 transition-colors hover:text-[#C96442]"
            >
              generative-ai-for-beginners
            </a>{" "}
            (MIT License, Copyright &copy; Microsoft Corporation). Independent
            study platform, not affiliated with or endorsed by Microsoft.
          </footer>
        </main>
      </div>

      {showAiModal && <AiConfigModal onClose={() => setShowAiModal(false)} />}
    </div>
  );
};
