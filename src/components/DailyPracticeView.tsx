import React, { useState } from 'react';
import { ArrowRight, Check, Volume2, X } from 'lucide-react';
import type {
  DailyDrill,
  DashboardStats,
  PracticeScenario,
  UserSettings,
} from '../types';
import { PageHeader, SegmentedControl } from './ui/Primitives';

interface DailyPracticeViewProps {
  scenarios: PracticeScenario[];
  drills: DailyDrill[];
  stats: DashboardStats;
  settings: UserSettings;
  onStartScenario: (scenarioId: string) => Promise<void>;
  onCompleteDrill: (drillId: string) => Promise<void>;
  onSpeak: (text: string) => void;
  onOpenMobileSidebar: () => void;
}

export const DailyPracticeView: React.FC<DailyPracticeViewProps> = ({
  scenarios,
  drills,
  stats,
  settings,
  onStartScenario,
  onCompleteDrill,
  onSpeak,
  onOpenMobileSidebar,
}) => {
  const [section, setSection] = useState<'all' | 'scenarios' | 'exercises'>(
    'all'
  );
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});

  const completedSet = new Set(stats.today.completedDrills || []);
  const goalPct = Math.min(
    100,
    Math.round(
      (stats.today.messagesSent / Math.max(1, settings.dailyGoalMessages)) * 100
    )
  );

  const handleSelectOption = async (drill: DailyDrill, option: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [drill.id]: option }));
    if (option === drill.correctAnswer && !completedSet.has(drill.id)) {
      await onCompleteDrill(drill.id);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Voice & Daily Practice"
        subtitle="Guided speaking roleplays, pronunciation practice, and grammar drills"
        dailyGoalMinutes={settings.dailyGoalMessages}
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <SegmentedControl
            value={section}
            onChange={setSection}
            options={[
              { value: 'all', label: 'All' },
              {
                value: 'scenarios',
                label: 'Speaking',
                count: scenarios.length,
              },
              {
                value: 'exercises',
                label: 'Drills',
                count: drills.length,
              },
            ]}
          />
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Quiet Progress Summary Strip */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-[220px] flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  Today’s Speaking Quota
                </span>
                <span className="font-mono-code text-[var(--text-secondary)] tabular-nums">
                  {stats.today.messagesSent} of {settings.dailyGoalMessages}{' '}
                  messages
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--brand-emerald)] transition-all duration-300"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>

            <div className="pl-0 sm:pl-6 sm:border-l border-[var(--border-subtle)] flex items-center gap-6 text-xs">
              <div>
                <div className="text-[var(--text-muted)]">Exercises Solved</div>
                <div className="font-mono-code text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {completedSet.size} / {drills.length}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-muted)]">Words Today</div>
                <div className="font-mono-code text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {stats.today.vocabLearned}
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Guided Conversation Scenarios */}
          {section === 'all' || section === 'scenarios' ? (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Speaking Scenarios
                </h2>
                <span className="text-xs text-[var(--text-muted)]">
                  Select a context to begin talking
                </span>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                {scenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {sc.title}
                        </h3>
                        <span className="font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {sc.level}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {sc.category}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {sc.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartScenario(sc.id)}
                      className="btn-secondary shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
                    >
                      <span>Start</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Section 2: Editorial Grammar Worksheet Exercises */}
          {section === 'all' || section === 'exercises' ? (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Sentence Revision Exercises
                </h2>
                <span className="text-xs text-[var(--text-muted)]">
                  Choose the grammatically natural revision
                </span>
              </div>

              <div className="space-y-4">
                {drills.map((drill, idx) => {
                  const chosen = selectedAnswers[drill.id];
                  const isSolved =
                    completedSet.has(drill.id) ||
                    chosen === drill.correctAnswer;
                  const isWrong = Boolean(
                    chosen && chosen !== drill.correctAnswer
                  );

                  return (
                    <div
                      key={drill.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-code text-[var(--text-muted)]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {drill.category}
                          </span>
                          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {drill.level}
                          </span>
                        </div>

                        {isSolved ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--diff-add-fg)]">
                            <Check className="w-3.5 h-3.5" /> Completed
                          </span>
                        ) : null}
                      </div>

                      <div className="px-3.5 py-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-baseline gap-2.5 text-sm">
                        <span className="text-[11px] font-medium text-[var(--diff-del-fg)] shrink-0">
                          Draft
                        </span>
                        <span className="text-[var(--text-secondary)] line-through decoration-[var(--diff-del-fg)]">
                          {drill.incorrect}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {drill.options.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isThisChosen = chosen === opt;
                          const isCorrectOpt = opt === drill.correctAnswer;

                          let rowStyle: React.CSSProperties = {};
                          if ((isThisChosen || isSolved) && isCorrectOpt) {
                            rowStyle = {
                              backgroundColor: 'var(--diff-add-bg)',
                              borderColor: 'var(--diff-add-border)',
                              color: 'var(--diff-add-fg)',
                            };
                          } else if (isThisChosen && !isCorrectOpt) {
                            rowStyle = {
                              backgroundColor: 'var(--diff-del-bg)',
                              borderColor: 'var(--diff-del-border)',
                              color: 'var(--diff-del-fg)',
                            };
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectOption(drill, opt)}
                              style={rowStyle}
                              className="w-full text-left px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[13.5px] text-[var(--text-primary)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                            >
                              <div className="flex items-baseline gap-2.5">
                                <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                                  {letter}.
                                </span>
                                <span>{opt}</span>
                              </div>
                              {isThisChosen && !isCorrectOpt ? (
                                <X className="w-3.5 h-3.5 shrink-0" />
                              ) : null}
                              {(isThisChosen || isSolved) && isCorrectOpt ? (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      {chosen || isSolved ? (
                        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-start justify-between gap-3 text-xs text-[var(--text-secondary)] animate-appear">
                          <p className="leading-relaxed">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {isWrong ? 'Review: ' : 'Explanation: '}
                            </span>
                            {drill.explanation}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSpeak(drill.correctAnswer)}
                            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                            title="Listen to correct sentence"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
};
