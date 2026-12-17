import React from 'react';
import { ArrowUpRight, SquarePen } from 'lucide-react';
import type { ActiveTab, DashboardStats, UserSettings } from '../types';
import { computeSentenceDiff } from '../utils/wordDiff';
import { DiffSentence, PageHeader } from './ui/Primitives';

interface DashboardViewProps {
  stats: DashboardStats;
  settings: UserSettings;
  onNavigate: (tab: ActiveTab) => void;
  onStartNewChat: () => void;
  onOpenMobileSidebar: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  settings,
  onNavigate,
  onStartNewChat,
  onOpenMobileSidebar,
}) => {
  const maxDayMessages = Math.max(
    4,
    ...stats.last7Days.map((d) => d.messagesSent)
  );
  const maxMistakeCat = Math.max(
    1,
    ...stats.commonMistakes.map((c) => c.count)
  );

  const chartPoints = stats.last7Days
    .map((pt, idx) => {
      const x = (idx / Math.max(1, stats.last7Days.length - 1)) * 280 + 10;
      const y = 92 - (Math.min(100, Math.max(0, pt.proficiency)) / 100) * 72;
      return `${x},${y}`;
    })
    .join(' ');

  const metrics: {
    label: string;
    value: string;
    detail: string;
    target: ActiveTab;
  }[] = [
    {
      label: 'Conversations',
      value: String(stats.totalConversations),
      detail: `${stats.totalUserMessages} spoken turns`,
      target: 'history',
    },
    {
      label: 'Grammar Accuracy',
      value: `${stats.accuracyRate}%`,
      detail: `${stats.totalMistakesCorrected} corrections logged`,
      target: 'grammar',
    },
    {
      label: 'Vocabulary',
      value: String(stats.totalVocabLearned),
      detail: `${stats.masteredVocabCount} mastered entries`,
      target: 'vocabulary',
    },
    {
      label: 'Proficiency',
      value: stats.cefrLevel,
      detail: `Score ${stats.proficiencyScore.toFixed(1)} · ${stats.streakDays}d streak`,
      target: 'progress',
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Home Overview"
        subtitle={`Welcome back, ${settings.learnerName} — track your English fluency`}
        dailyGoalMinutes={settings.dailyGoalMessages}
        onBack={() => onNavigate('chat')}
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SquarePen className="w-3.5 h-3.5" />
            <span>Open AI Chat</span>
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Unified Architectural Metrics Ledger */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
            {metrics.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigate(m.target)}
                className="p-4 sm:p-5 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-2">
                  <span className="font-medium">{m.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {m.value}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-1">
                  {m.detail}
                </div>
              </button>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 7-Day Activity Volume */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-baseline justify-between mb-5">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Daily Activity (7 Days)
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Messages spoken vs. error-free sentences
                  </p>
                </div>
                <span className="font-mono-code text-xs text-[var(--text-secondary)] tabular-nums">
                  Today: {stats.today.messagesSent}/{settings.dailyGoalMessages}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4 border-b border-[var(--border-subtle)] pb-2">
                {stats.last7Days.map((day) => {
                  const barHeight =
                    day.messagesSent > 0
                      ? Math.max(
                          10,
                          Math.round((day.messagesSent / maxDayMessages) * 96)
                        )
                      : 4;
                  const cleanHeight =
                    day.messagesSent > 0
                      ? Math.round(
                          (day.cleanMessages / day.messagesSent) * barHeight
                        )
                      : 0;
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span className="font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                        {day.messagesSent > 0 ? day.messagesSent : ''}
                      </span>
                      <div
                        className="w-5 rounded-xs bg-[var(--border-default)] relative overflow-hidden flex items-end"
                        style={{ height: `${barHeight}px` }}
                        title={`${day.date}: ${day.messagesSent} sent, ${day.cleanMessages} accurate`}
                      >
                        {cleanHeight > 0 ? (
                          <div
                            className="w-full bg-[var(--brand-emerald)]"
                            style={{ height: `${cleanHeight}px` }}
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7 gap-3 pt-2 text-center">
                {stats.last7Days.map((day) => (
                  <span
                    key={day.date}
                    className="font-mono-code text-[11px] text-[var(--text-muted)]"
                  >
                    {day.dayLabel}
                  </span>
                ))}
              </div>
            </div>

            {/* Proficiency Trajectory */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Proficiency Trajectory
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    CEFR adaptive index (0–100 scale)
                  </p>
                </div>
                <span className="font-mono-code text-xs font-medium text-[var(--brand-emerald)] tabular-nums">
                  {stats.cefrLevel} · {stats.proficiencyScore.toFixed(1)}
                </span>
              </div>

              <div className="pt-2">
                <svg
                  viewBox="0 0 300 105"
                  className="w-full h-32 overflow-visible"
                >
                  <line
                    x1="10"
                    y1="20"
                    x2="290"
                    y2="20"
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="10"
                    y1="56"
                    x2="290"
                    y2="56"
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="10"
                    y1="92"
                    x2="290"
                    y2="92"
                    stroke="var(--border-default)"
                  />
                  <polyline
                    fill="none"
                    stroke="var(--brand-emerald)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartPoints}
                  />
                  {stats.last7Days.map((pt, idx) => {
                    const x =
                      (idx / Math.max(1, stats.last7Days.length - 1)) * 280 +
                      10;
                    const y =
                      92 -
                      (Math.min(100, Math.max(0, pt.proficiency)) / 100) * 72;
                    return (
                      <circle
                        key={pt.date}
                        cx={x}
                        cy={y}
                        r="3"
                        fill="var(--bg-surface)"
                        stroke="var(--brand-emerald)"
                        strokeWidth="2"
                      />
                    );
                  })}
                </svg>
                <div className="flex justify-between font-mono-code text-[11px] text-[var(--text-muted)] pt-1">
                  {stats.last7Days.map((d) => (
                    <span key={d.date}>{d.dayLabel}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Split: Recurring Grammar Categories & Recent Corrections Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Recurring Grammar Categories (5 cols) */}
            <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Focus Areas
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('grammar')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open log →
                </button>
              </div>

              {stats.commonMistakes.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                  No recurring grammar mistakes recorded yet.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {stats.commonMistakes.map((item) => {
                    const pct = Math.round((item.count / maxMistakeCat) * 100);
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {item.category}
                          </span>
                          <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                            {item.count}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--text-secondary)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Corrections Ledger (7 cols) */}
            <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent Corrections
                </h2>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Latest revisions
                </span>
              </div>

              {stats.recentMistakes.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-10 text-center">
                  Sentence revisions from your conversations will appear here.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {stats.recentMistakes.slice(0, 4).map((m) => {
                    const diff = computeSentenceDiff(
                      m.originalSentence,
                      m.correctedSentence
                    );
                    return (
                      <div key={m.id} className="px-5 py-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-[var(--warn-fg)]">
                            {m.category}
                          </span>
                          <span className="text-[var(--text-muted)] truncate max-w-[180px]">
                            {m.conversationTitle}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          <DiffSentence tokens={diff.originalTokens} mode="del" />
                        </div>
                        <div className="text-xs text-[var(--text-primary)] leading-relaxed">
                          <DiffSentence tokens={diff.correctedTokens} mode="add" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
