
"use client";

import {
  Bell,
  Crown,
  Menu,
  Moon,
  Search,
  Sun,
} from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onUpgradeClick?: () => void;
  onNotificationsClick?: () => void;
  isDarkTheme?: boolean;
  onToggleTheme?: () => void;
  unreadCount?: number;
}

export function Header({
  onToggleSidebar,
  searchQuery = "",
  onSearchChange,
  onUpgradeClick,
  onNotificationsClick,
  isDarkTheme = true,
  onToggleTheme,
  unreadCount = 1,
}: HeaderProps) {
  const dark = isDarkTheme;

  return (
    <header
      className={`sticky top-0 z-30 flex h-[72px] w-full shrink-0 items-center justify-between gap-3 border-b px-4 transition-colors duration-300 md:px-6 ${
        dark
          ? "border-white/[0.09] bg-[#11101f] text-white"
          : "border-slate-200 bg-white text-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
      }`}
    >
      {/* LEFT: Menu + Search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">

        {/* Mobile Menu */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Open navigation menu"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors md:hidden ${
            dark
              ? "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white"
              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Search */}
        <div
          className={`relative flex h-10 w-full max-w-[440px] items-center rounded-xl border px-3.5 transition-all duration-200 focus-within:ring-2 ${
            dark
              ? "border-white/[0.10] bg-white/[0.045] focus-within:border-violet-400/50 focus-within:ring-violet-500/10"
              : "border-slate-200 bg-slate-50 focus-within:border-violet-400 focus-within:bg-white focus-within:ring-violet-500/10"
          }`}
        >
          <Search
            className={`mr-3 h-[17px] w-[17px] shrink-0 ${
              dark ? "text-slate-400" : "text-slate-500"
            }`}
          />

          <input
            type="search"
            value={searchQuery}
            onChange={(e) =>
              onSearchChange?.(e.target.value)
            }
            placeholder="Search experiments, courses..."
            aria-label="Search"
            className={`w-full min-w-0 bg-transparent text-[13px] outline-none placeholder:text-[12px] ${
              dark
                ? "text-white placeholder:text-slate-500"
                : "text-slate-800 placeholder:text-slate-400"
            }`}
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange?.("")}
              aria-label="Clear search"
              className={`ml-2 shrink-0 text-xs ${
                dark
                  ? "text-slate-400 hover:text-white"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* RIGHT: Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">

        {/* Notifications */}
        <button
          type="button"
          onClick={onNotificationsClick}
          aria-label={`Notifications: ${unreadCount} unread`}
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
            dark
              ? "text-slate-300 hover:bg-white/[0.08] hover:text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Bell
            className="h-[19px] w-[19px]"
            strokeWidth={1.9}
          />

          {unreadCount > 0 && (
            <>
              <span
                className={`absolute right-[9px] top-[8px] h-2 w-2 rounded-full bg-violet-500 ring-2 ${
                  dark ? "ring-[#11101f]" : "ring-white"
                }`}
              />
              {unreadCount > 0 && (
                <span className="sr-only">
                  {unreadCount} unread notifications
                </span>
              )}
            </>
          )}
        </button>

        {/* Upgrade */}
        <button
          type="button"
          onClick={onUpgradeClick}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 text-[12px] font-semibold text-white shadow-md shadow-violet-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg sm:px-4 sm:text-[13px]"
        >
          <Crown className="h-4 w-4 fill-amber-300 text-amber-300" />
          <span className="hidden xs:inline">Upgrade</span>
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            dark ? "Switch to light mode" : "Switch to dark mode"
          }
          title={dark ? "Light mode" : "Dark mode"}
          className={`group flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 ${
            dark
              ? "border-white/[0.10] bg-white/[0.045] text-amber-300 hover:border-amber-300/30 hover:bg-amber-300/10"
              : "border-slate-200 bg-slate-50 text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50"
          }`}
        >
          {dark ? (
            <Sun
              className="h-[18px] w-[18px] transition-transform duration-300 group-hover:rotate-45"
              strokeWidth={1.9}
            />
          ) : (
            <Moon
              className="h-[18px] w-[18px] transition-transform duration-300 group-hover:-rotate-12"
              strokeWidth={1.9}
            />
          )}
        </button>
      </div>
    </header>
  );
}
