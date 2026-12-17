import React, { useState } from 'react';
import {
  Volume2,
  Search,
  Trash2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Check,
  SquarePen,
} from 'lucide-react';
import type {
  CefrLevel,
  ConversationSummary,
  DashboardStats,
  UserSettings,
} from '../types';
import { computeSentenceDiff } from '../utils/wordDiff';
import { DiffSentence, PageHeader } from './ui/Primitives';

/* -------------------- 1. GRAMMAR LOG VIEW -------------------- */
export const GrammarProgressView: React.FC<{
  stats: DashboardStats;
  onStartGrammarPractice: () => Promise<void>;
  onSpeak: (text: string) => void;
  onOpenMobileSidebar: () => void;
}> = ({ stats, onStartGrammarPractice, onSpeak, onOpenMobileSidebar }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filteredMistakes =
    selectedCategory === 'ALL'
      ? stats.recentMistakes
      : stats.recentMistakes.filter((m) => m.category === selectedCategory);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Grammar"
        subtitle="Sentence revisions and recurring grammar rules"
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <button
            type="button"
            onClick={onStartGrammarPractice}
            className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Practice Past Tense</span>
            <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Metrics Strip */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden">
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[var(--text-muted)] font-medium">
                Accuracy Rate
              </div>
              <div className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums mt-1.5">
                {stats.accuracyRate}%
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Error-free turns spoken
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[var(--text-muted)] font-medium">
                Total Revisions
              </div>
              <div className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums mt-1.5">
                {stats.totalMistakesCorrected}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Across {stats.totalUserMessages} spoken turns
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-[var(--text-muted)] font-medium">
                Primary Focus Rule
              </div>
              <div className="text-lg font-semibold tracking-tight text-[var(--text-primary)] mt-2 truncate">
                {stats.commonMistakes[0]?.category || 'None logged'}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                {stats.commonMistakes[0]
                  ? `${stats.commonMistakes[0].count} occurrences`
                  : 'Speak more to surface patterns'}
              </div>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              All ({stats.recentMistakes.length})
            </button>
            {stats.commonMistakes.map((cat) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => setSelectedCategory(cat.category)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  selectedCategory === cat.category
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {cat.category}{' '}
                <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>

          {/* Revisions Ledger */}
          {filteredMistakes.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 px-6 text-center space-y-1">
              <div className="text-sm font-medium text-[var(--text-primary)]">
                No revisions in this category
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Grammar suggestions from your conversations are logged here
                automatically.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
              {filteredMistakes.map((m) => {
                const diff = computeSentenceDiff(
                  m.originalSentence,
                  m.correctedSentence
                );
                const isExpanded = expandedIds[m.id] ?? true;

                return (
                  <div key={m.id} className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="px-2 py-0.5 rounded border text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--warn-bg)',
                            color: 'var(--warn-fg)',
                            borderColor: 'var(--warn-border)',
                          }}
                        >
                          {m.category}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {m.conversationTitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleExpand(m.id)}
                          className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          title={isExpanded ? 'Collapse note' : 'Expand note'}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] divide-y divide-[var(--border-subtle)] text-[13.5px]">
                      <div className="px-3 py-2 flex items-baseline gap-3">
                        <span className="w-18 shrink-0 text-[11px] font-medium text-[var(--diff-del-fg)]">
                          Original
                        </span>
                        <div className="flex-1 text-[var(--text-secondary)]">
                          <DiffSentence tokens={diff.originalTokens} mode="del" />
                        </div>
                      </div>
                      <div className="px-3 py-2 flex items-baseline justify-between gap-3">
                        <div className="flex items-baseline gap-3 flex-1">
                          <span className="w-18 shrink-0 text-[11px] font-semibold text-[var(--diff-add-fg)]">
                            Corrected
                          </span>
                          <div className="flex-1 text-[var(--text-primary)]">
                            <DiffSentence
                              tokens={diff.correctedTokens}
                              mode="add"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSpeak(m.correctedSentence)}
                          className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                          title="Listen"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="pt-0.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        <p className="leading-relaxed">
                          <span className="font-semibold text-[var(--text-primary)]">
                            Explanation:{' '}
                          </span>
                          {m.explanation}
                        </p>
                        {m.naturalEnglish ? (
                          <span className="text-[var(--text-muted)] shrink-0">
                            Native: “{m.naturalEnglish}”
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------- 2. PROFICIENCY (CEFR) VIEW -------------------- */
const CEFR_LEVELS: {
  level: CefrLevel;
  name: string;
  range: string;
  minScore: number;
  capabilities: string;
}[] = [
  {
    level: 'A1',
    name: 'Beginner',
    range: '0 – 21',
    minScore: 0,
    capabilities:
      'Everyday greetings, personal introductions, and short factual exchanges.',
  },
  {
    level: 'A2',
    name: 'Elementary',
    range: '22 – 43',
    minScore: 22,
    capabilities:
      'Routine conversations on campus life, shopping, hobbies, and recent events.',
  },
  {
    level: 'B1',
    name: 'Intermediate',
    range: '44 – 65',
    minScore: 44,
    capabilities:
      'Connected narratives about travel, work experiences, goals, and opinions.',
  },
  {
    level: 'B2',
    name: 'Upper-Intermediate',
    range: '66 – 83',
    minScore: 66,
    capabilities:
      'Spontaneous discussion, job interviews, idiomatic phrasing, and nuanced arguments.',
  },
  {
    level: 'C1',
    name: 'Advanced',
    range: '84 – 100',
    minScore: 84,
    capabilities:
      'Fluent, well-structured expression across complex professional and social topics.',
  },
];

export const EnglishLevelView: React.FC<{
  stats: DashboardStats;
  settings: UserSettings;
  onStartChat: () => void;
  onOpenMobileSidebar: () => void;
}> = ({ stats, settings, onStartChat, onOpenMobileSidebar }) => {
  const currentTier = CEFR_LEVELS.find((t) => t.level === stats.cefrLevel);

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Learning Progress"
        subtitle="CEFR speaking level and adaptive fluency progression"
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <button
            type="button"
            onClick={onStartChat}
            className="btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Continue Speaking</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Current Assessment Summary */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-[var(--text-muted)] font-medium">
                  Current Assessment
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                    {stats.cefrLevel}
                  </span>
                  <span className="text-base font-medium text-[var(--text-secondary)]">
                    {currentTier?.name}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] max-w-xl pt-1 leading-relaxed">
                  {settings.adaptiveLevel
                    ? 'Adaptive difficulty is active. Maya calibrates vocabulary and sentence structure dynamically as your accuracy and fluency score advance.'
                    : 'Manual level lock is active. You can re-enable automatic level scaling in Settings.'}
                </p>
              </div>

              <div className="text-right">
                <div className="text-xs text-[var(--text-muted)]">
                  Fluency Index
                </div>
                <div className="font-mono-code text-2xl font-semibold text-[var(--brand-emerald)] tabular-nums mt-0.5">
                  {stats.proficiencyScore.toFixed(1)}
                  <span className="text-xs text-[var(--text-muted)] font-normal">
                    {' '}
                    / 100
                  </span>
                </div>
              </div>
            </div>

            {/* Scale Bar */}
            <div className="space-y-2 pt-1">
              <div className="w-full h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--brand-emerald)] transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(2, stats.proficiencyScore))}%`,
                  }}
                />
              </div>
              <div className="grid grid-cols-5 font-mono-code text-[11px] text-[var(--text-muted)]">
                <span>A1 · 0</span>
                <span>A2 · 22</span>
                <span>B1 · 44</span>
                <span>B2 · 66</span>
                <span className="text-right">C1 · 84+</span>
              </div>
            </div>
          </div>

          {/* CEFR Reference Ledger */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            <div className="px-5 py-3 bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              CEFR Reference Scale
            </div>
            {CEFR_LEVELS.map((tier) => {
              const isCurrent = tier.level === stats.cefrLevel;
              const isReached = stats.proficiencyScore >= tier.minScore;

              return (
                <div
                  key={tier.level}
                  className={`px-5 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center ${
                    isCurrent ? 'bg-[var(--bg-active)]' : ''
                  }`}
                >
                  <div className="sm:col-span-3 flex items-center gap-3">
                    <span className="font-mono-code text-sm font-semibold text-[var(--text-primary)] w-7">
                      {tier.level}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {tier.name}
                      </div>
                      <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                        {tier.range} pts
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-7 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {tier.capabilities}
                  </div>

                  <div className="sm:col-span-2 flex sm:justify-end">
                    {isCurrent ? (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                        Current
                      </span>
                    ) : isReached ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Check className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Upcoming
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------- 3. SESSION HISTORY VIEW -------------------- */
export const HistoryView: React.FC<{
  conversations: ConversationSummary[];
  activeConversationId: string;
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => Promise<void>;
  onNewChat: () => void;
  onOpenMobileSidebar: () => void;
}> = ({
  conversations,
  activeConversationId,
  onOpenConversation,
  onDeleteConversation,
  onNewChat,
  onOpenMobileSidebar,
}) => {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = conversations.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.topicLabel.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Chat History"
        subtitle={`${conversations.length} saved conversations`}
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <button
            type="button"
            onClick={onNewChat}
            className="btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SquarePen className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions by title or content…"
              className="w-full pl-8.5 pr-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 px-6 text-center text-xs text-[var(--text-muted)]">
              No saved sessions match your search.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
              {filtered.map((conv) => {
                const isCurrent = conv.id === activeConversationId;
                const isConfirming = confirmDeleteId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div
                      onClick={() => onOpenConversation(conv.id)}
                      className="flex-1 min-w-0 cursor-pointer space-y-1"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {conv.title}
                        </span>
                        {isCurrent ? (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                            Active
                          </span>
                        ) : null}
                        <span className="font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {conv.cefrLevel}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {conv.topicLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {conv.lastMessage}
                      </p>
                      <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                        {conv.messageCount} msgs · {conv.mistakeCount} notes ·{' '}
                        {new Date(conv.updatedAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.id)}
                        className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        Open
                      </button>

                      {isConfirming ? (
                        <button
                          type="button"
                          onClick={async () => {
                            setConfirmDeleteId(null);
                            await onDeleteConversation(conv.id);
                          }}
                          onBlur={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#c93b3b] text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(conv.id)}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--diff-del-fg)] cursor-pointer"
                          title="Delete session"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
