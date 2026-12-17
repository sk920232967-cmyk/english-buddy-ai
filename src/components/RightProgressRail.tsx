import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  Clock,
  MessageSquare,
  PlaySquare,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { ActiveTab, CefrLevel, DashboardStats } from '../types';

interface RightProgressRailProps {
  stats: DashboardStats;
  onNavigate: (tab: ActiveTab) => void;
  onStartScenario: (scenarioId: string) => Promise<void>;
  onContinueChallenge: () => void;
}

const LEVEL_NAMES: Record<CefrLevel, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper-Intermediate',
  C1: 'Advanced',
};

export const RightProgressRail: React.FC<RightProgressRailProps> = ({
  stats,
  onNavigate,
  onStartScenario,
  onContinueChallenge,
}) => {
  const pct = Math.min(100, Math.max(8, Math.round(stats.proficiencyScore)));
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  // Estimate practice time cleanly from spoken turns
  const totalMinutes = Math.max(5, stats.totalUserMessages * 3);
  const practiceTimeLabel =
    totalMinutes >= 60
      ? `${(totalMinutes / 60).toFixed(1)} hrs`
      : `${totalMinutes} min`;

  const challenges = [
    {
      id: 'c1',
      label: 'Have a 5-min conversation',
      done: stats.today.messagesSent >= 2,
    },
    {
      id: 'c2',
      label: 'Learn 5 new words',
      done: stats.today.vocabLearned >= 5 || stats.totalVocabLearned >= 5,
    },
    {
      id: 'c3',
      label: 'Correct 3 mistakes',
      done:
        stats.today.mistakesCorrected >= 3 || stats.today.drillsCompleted >= 1,
    },
  ];
  const doneChallenges = challenges.filter((c) => c.done).length;

  return (
    <aside className="hidden lg:flex w-[266px] xl:w-[298px] shrink-0 flex-col gap-3.5 overflow-y-auto pr-0.5">
      {/* Card 1: Your Progress */}
      <div className="rounded-2xl p-4 app-surface space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Your Progress
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="text-[11.5px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            View Details →
          </button>
        </div>

        {/* Circular Donut Ring + English Level */}
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
              <circle
                cx="38"
                cy="38"
                r={radius}
                fill="none"
                stroke="var(--border-default)"
                strokeWidth="7"
              />
              <circle
                cx="38"
                cy="38"
                r={radius}
                fill="none"
                stroke="#20c997"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-base font-extrabold text-[var(--text-primary)] tabular-nums">
              {pct}%
            </span>
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)]">
              English Level
            </div>
            <div className="text-xl font-extrabold text-[var(--text-primary)] leading-tight mt-0.5">
              {stats.cefrLevel}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              ({LEVEL_NAMES[stats.cefrLevel]})
            </div>
          </div>
        </div>

        {/* 2x2 Mini Stats */}
        <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex items-start gap-2">
            <MessageSquare className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {stats.totalConversations}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Conversations
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <span className="w-4 h-4 rounded-full bg-[#20c997] text-white flex items-center justify-center mt-0.5 shrink-0">
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {stats.accuracyRate}%
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Accuracy
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {stats.totalVocabLearned}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                New Words
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {practiceTimeLabel}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Practice Time
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Daily Challenge */}
      <div className="rounded-2xl p-4 app-surface space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-rose-400" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Daily Challenge
            </h3>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--bg-surface-2)] text-amber-400 tabular-nums">
            {doneChallenges} / {challenges.length}
          </span>
        </div>

        <div className="space-y-2">
          {challenges.map((ch) => (
            <div key={ch.id} className="flex items-center gap-2.5 text-xs">
              {ch.done ? (
                <span className="w-4.5 h-4.5 rounded-full bg-[#20c997] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[2.8]" />
                </span>
              ) : (
                <span className="w-4.5 h-4.5 rounded-full border border-[var(--border-default)] shrink-0" />
              )}
              <span
                className={
                  ch.done
                    ? 'text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-secondary)]'
                }
              >
                {ch.label}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onContinueChallenge}
          className="w-full btn-primary rounded-xl py-2 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-[#5b4cf5]/25"
        >
          <span>Continue Challenge</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Card 3: Quick Learning */}
      <div className="rounded-2xl p-4 app-surface space-y-2.5">
        <div className="flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Quick Learning
          </h3>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onStartScenario('free-talk')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <PlaySquare className="w-3.5 h-3.5 text-sky-400" />
            <span>Daily Conversation</span>
          </button>

          <button
            type="button"
            onClick={() => onStartScenario('job-interview')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400" />
            <span>Interview Practice</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vocabulary')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-yellow-400" />
            <span>Vocabulary Quiz</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
