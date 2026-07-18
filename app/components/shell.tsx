"use client";

import { Bell, History, LayoutDashboard, LineChart, Search, Wallet } from "lucide-react";
import type { ReactNode } from "react";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: LineChart, label: "Markets", active: false },
  { icon: Wallet, label: "Wallet", active: false },
  { icon: History, label: "Activity", active: false },
];

/**
 * superFinance.com app shell: dark icon sidebar + white header bar + slate body.
 */
export function Shell({
  headerRight,
  sidebarBottom,
  children,
}: {
  headerRight?: ReactNode;
  sidebarBottom?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh bg-slate-50 font-sans text-slate-900">
      <aside className="flex w-16 shrink-0 flex-col items-center gap-2 bg-slate-900 py-4">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500">
          <div className="h-3.5 w-3.5 rounded-full bg-white" />
        </div>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.label}
            className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
              item.active
                ? "bg-indigo-500/20 text-indigo-300"
                : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
            }`}
          >
            <item.icon size={18} />
          </button>
        ))}
        <div className="mt-auto flex flex-col items-center gap-3">{sidebarBottom}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-10 flex h-14 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-slate-900">
              superFinance<span className="text-indigo-500">.com</span>
            </span>
          </div>

          <div className="hidden flex-1 justify-center md:flex">
            <div className="flex w-full max-w-sm items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5">
              <Search size={14} className="shrink-0 text-slate-400" />
              <input
                type="text"
                placeholder="Search markets…"
                className="w-full bg-transparent text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3 md:ml-0">
            <button
              type="button"
              title="Notifications"
              className="relative rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <Bell size={16} />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
            </button>
            {headerRight}
          </div>
        </header>
        <div className="relative flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
