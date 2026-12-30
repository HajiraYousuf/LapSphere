
"use client";

import {
  LayoutDashboard,
  FlaskConical,
  BookOpen,
  Bot,
  TrendingUp,
  Trophy,
  User,
  Settings,
  LogOut,
  X,
  Sparkles,
  Zap,
  ChevronRight,
} from "lucide-react";

export type NavSection =
  | "dashboard"
  | "experiments"
  | "physics"
  | "courses"
  | "tutor"
  | "progress"
  | "leaderboard"
  | "profile"
  | "settings";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  studentName?: string;
  studentRole?: string;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "experiments", label: "Chemistry Lab", icon: FlaskConical },
  { id: "physics", label: "Physics Lab", icon: Zap },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "tutor", label: "AI Tutor", icon: Bot, badge: "AI" },
  { id: "progress", label: "My Progress", icon: TrendingUp },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "profile", label: "My Profile", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  isOpen,
  onClose,
  activeSection,
  onSelectSection,
  studentName = "Hajira Yousuf",
  studentRole = "Student",
}: SidebarProps) {
  const initial = studentName.trim().charAt(0).toUpperCase() || "S";

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[264px] flex-col border-r border-white/[0.12] bg-[#11111f] text-slate-200 shadow-2xl shadow-black/20 transition-transform duration-300 ease-out lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.10] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-950/40">
              <FlaskConical className="h-[21px] w-[21px] text-white" />
            </div>

            <div>
              <h1 className="text-[15px] font-bold tracking-tight text-white">
                LabSphere
              </h1>
              <p className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-400">
                VIRTUAL SCIENCE LAB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Independently Scrollable Navigation */}
        <nav
          className="sidebar-navigation min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-6"
          aria-label="Main navigation"
        >
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>

          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSection(item.id);
                    onClose();
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-[11px] text-left transition-all duration-200 ${
                    isActive
                      ? "bg-violet-500/[0.17] text-white ring-1 ring-inset ring-violet-400/20"
                      : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  {isActive && (
                    <span className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-violet-400" />
                  )}

                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                        isActive
                          ? "bg-violet-400/20 text-violet-200"
                          : "text-slate-400 group-hover:bg-white/[0.08] group-hover:text-white"
                      }`}
                    >
                      <Icon
                        className="h-[17px] w-[17px]"
                        strokeWidth={1.8}
                      />
                    </span>

                    <span className="text-[12px] font-medium tracking-[0.01em]">
                      {item.label}
                    </span>
                  </span>

                  {item.badge ? (
                    <span className="flex items-center gap-1 rounded-md border border-violet-300/25 bg-violet-400/15 px-1.5 py-1 text-[9px] font-bold text-violet-200">
                      <Sparkles className="h-2.5 w-2.5" />
                      {item.badge}
                    </span>
                  ) : isActive ? (
                    <ChevronRight className="h-3.5 w-3.5 text-violet-200" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Fixed Footer */}
        <div className="shrink-0 border-t border-white/[0.12] bg-[#11111f] p-3.5">
          <div className="mb-3 rounded-xl border border-white/[0.10] bg-gradient-to-br from-white/[0.07] to-violet-400/[0.07] p-3">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              <span className="text-[10px] font-semibold text-slate-100">
                Explore & Learn
              </span>
            </div>

            <p className="text-[10px] leading-relaxed text-slate-400">
              Learn science through interactive experiments.
            </p>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.10] bg-white/[0.045] p-2.5 transition hover:bg-white/[0.07]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-violet-300/30 bg-gradient-to-br from-violet-500/40 to-indigo-500/30 text-xs font-bold text-white">
              {initial}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-white">
                {studentName}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                {studentRole}
              </p>
            </div>

            <button
              type="button"
              title="Log Out"
              aria-label="Log out"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Scrollbar Styling */}
      <style jsx global>{`
        .sidebar-navigation {
          scrollbar-width: thin;
          scrollbar-color: #a1a1aa #292938;
        }

        .sidebar-navigation::-webkit-scrollbar {
          width: 6px;
        }

        .sidebar-navigation::-webkit-scrollbar-track {
          background: #292938;
          border-radius: 10px;
        }

        .sidebar-navigation::-webkit-scrollbar-thumb {
          background: #a1a1aa;
          border-radius: 10px;
          border: 1px solid #292938;
        }

        .sidebar-navigation::-webkit-scrollbar-thumb:hover {
          background: #e4e4e7;
        }
      `}</style>
    </>
  );
}
