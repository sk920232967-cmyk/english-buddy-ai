import React from 'react';
import {
  Home,
  MessageSquare,
  Mic,
  BookOpen,
  ShieldCheck,
  TrendingUp,
  History,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveTab, DashboardStats, UserSettings } from '../types';
import { BrandLogo, TrophyBadgeIcon } from './ui/BrandLogo';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleTheme: () => void;
  stats: DashboardStats;
  settings: UserSettings;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onToggleTheme,
  stats,
  settings,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    {
      id: 'chat',
      label: 'AI Conversation',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    { id: 'voice', label: 'Voice Practice', icon: <Mic className="w-4 h-4" /> },
    {
      id: 'vocabulary',
      label: 'Vocabulary',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'grammar',
      label: 'Grammar',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'progress',
      label: 'Learning Progress',
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      id: 'history',
      label: 'Chat History',
      icon: <History className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const goalPct = Math.max(
    18,
    Math.min(
      100,
      Math.round(
        (stats.today.messagesSent / Math.max(1, settings.dailyGoalMessages)) *
          100
      ) || Math.round(stats.proficiencyScore)
    )
  );

  const isDark = settings.theme === 'dark';

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/55 md:hidden"
          onClick={onCloseMobile}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[218px] xl:w-[236px] shrink-0 flex flex-col app-sidebar select-none transition-transform duration-200 md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Close Button */}
        <div className="md:hidden flex justify-end px-3 pt-3">
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Centered Open-Book Brand Header */}
        <div className="pt-5 pb-4 px-4 flex flex-col items-center text-center">
          <BrandLogo size={54} />
          <h1 className="mt-2 text-[17px] font-bold tracking-tight text-[var(--text-primary)]">
            English Buddy AI
          </h1>
          <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
            Learn • Practice • Improve
          </p>
        </div>

        {/* 8 Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-1 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all cursor-pointer ${
                  active
                    ? 'nav-pill-active font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-medium'
                }`}
              >
                <span className={active ? 'text-white' : 'text-[var(--text-muted)]'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Keep Going! Trophy Motivation Card */}
        <div className="px-3.5 pt-2 pb-3 space-y-3.5">
          <div className="rounded-2xl p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center gap-2.5">
              <TrophyBadgeIcon size={28} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-400">
                  Keep Going!
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  You&apos;re doing great!
                </div>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${goalPct}%`,
                  background:
                    'linear-gradient(90deg, #a5b4fc 0%, #6366f1 60%, #5b4cf5 100%)',
                }}
              />
            </div>
          </div>

          {/* Bottom Light / Dark Theme Pill Switch */}
          <div className="flex items-center justify-center gap-2.5 pb-1 text-xs">
            <button
              type="button"
              onClick={() => {
                if (isDark) onToggleTheme();
              }}
              className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                !isDark
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Light</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Toggle dark mode"
              onClick={onToggleTheme}
              className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-[#5b4cf5] p-0.5 transition-colors cursor-pointer shadow-inner"
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  isDark ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isDark) onToggleTheme();
              }}
              className={`cursor-pointer transition-colors ${
                isDark
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              Dark
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
