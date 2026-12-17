import React, { useMemo } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type { ChatMessage, CorrectionData } from '../types';
import { computeSentenceDiff } from '../utils/wordDiff';
import { DiffSentence } from './ui/Primitives';

interface CorrectionPanelProps {
  userMessagesWithCorrections: ChatMessage[];
  selectedMessageId: string | null;
  onSelectMessageId: (id: string) => void;
  showHindiMeanings?: boolean;
  onSpeak: (text: string) => void;
}

export const CorrectionPanel: React.FC<CorrectionPanelProps> = ({
  userMessagesWithCorrections,
  selectedMessageId,
  onSelectMessageId,
  onSpeak,
}) => {
  const totalCount = userMessagesWithCorrections.length;

  const currentIndex = useMemo(() => {
    if (totalCount === 0) return -1;
    if (!selectedMessageId) return totalCount - 1;
    const found = userMessagesWithCorrections.findIndex(
      (m) => m.id === selectedMessageId
    );
    return found >= 0 ? found : totalCount - 1;
  }, [userMessagesWithCorrections, selectedMessageId, totalCount]);

  const activeMessage =
    currentIndex >= 0 ? userMessagesWithCorrections[currentIndex] : null;
  const correction: CorrectionData | null = activeMessage?.correction || null;

  const diff = useMemo(() => {
    if (!correction) return null;
    return computeSentenceDiff(
      correction.originalSentence,
      correction.correctedSentence
    );
  }, [correction]);

  if (!correction) {
    return (
      <section
        aria-label="Grammar Correction"
        className="grammar-correction-card px-4 py-3 mt-2 shrink-0"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#20c997] text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Grammar Correction
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Send a message above — instant sentence fixes and natural
                phrasing appear here.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#20c997]/18 text-[#20c997] border border-[#20c997]/30 shrink-0">
            Ready
          </span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Grammar Correction"
      className="grammar-correction-card p-4 mt-2 shrink-0"
    >
      <div key={`${currentIndex}-${correction.originalSentence}`} className="space-y-3 animate-appear">
        {/* Top Row: Title + Turn Switcher + Corrected! Badge */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#20c997] text-white flex items-center justify-center shadow-sm shadow-[#20c997]/35 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
            </span>
            <h2 className="text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
              Grammar Correction
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {totalCount > 1 ? (
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-[var(--bg-canvas)]/60 border border-[var(--border-subtle)] px-1.5 py-0.5 text-xs">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={() =>
                    onSelectMessageId(
                      userMessagesWithCorrections[currentIndex - 1].id
                    )
                  }
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                  title="Previous turn"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-code text-[11px] text-[var(--text-secondary)] px-1 tabular-nums">
                  {currentIndex + 1}/{totalCount}
                </span>
                <button
                  type="button"
                  disabled={currentIndex >= totalCount - 1}
                  onClick={() =>
                    onSelectMessageId(
                      userMessagesWithCorrections[currentIndex + 1].id
                    )
                  }
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                  title="Next turn"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}

            <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-[#20c997]/18 text-[#34d399] border border-[#20c997]/35">
              <Check className="w-3 h-3 stroke-[2.6]" />
              <span>
                {correction.hasMistake ? 'Corrected!' : 'Perfect!'}
              </span>
            </span>
          </div>
        </div>

        {/* Middle Row: Your Sentence  -->  Correct Sentence */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Left Box: Your Sentence */}
          <div className="flex-1 rounded-xl px-3.5 py-2.5 border border-[var(--border-default)] bg-[var(--correction-box-bg)]">
            <div className="text-[11.5px] font-semibold text-rose-400/90 mb-1">
              Your Sentence
            </div>
            <div className="flex items-start gap-2 text-[13.5px] text-[var(--text-primary)] leading-snug">
              {correction.hasMistake ? (
                <span className="w-4.5 h-4.5 mt-0.5 rounded-full bg-rose-500/25 text-rose-400 flex items-center justify-center shrink-0">
                  <X className="w-3 h-3 stroke-[2.6]" />
                </span>
              ) : (
                <span className="w-4.5 h-4.5 mt-0.5 rounded-full bg-[#20c997]/25 text-[#34d399] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[2.6]" />
                </span>
              )}
              <div className="flex-1">
                {correction.hasMistake && diff ? (
                  <DiffSentence tokens={diff.originalTokens} mode="del" />
                ) : (
                  <span>{correction.originalSentence}</span>
                )}
              </div>
            </div>
          </div>

          <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0 hidden md:block" />

          {/* Right Box: Correct Sentence */}
          <div className="flex-1 rounded-xl px-3.5 py-2.5 border border-[var(--border-default)] bg-[var(--correction-box-bg)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                Correct Sentence
              </span>
              <button
                type="button"
                onClick={() => onSpeak(correction.correctedSentence)}
                className="text-[var(--text-muted)] hover:text-[#34d399] transition-colors cursor-pointer"
                title="Listen to correct sentence"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-start gap-2 text-[13.5px] text-[var(--text-primary)] leading-snug">
              <span className="w-4.5 h-4.5 mt-0.5 rounded-full bg-[#20c997] text-white flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 stroke-[2.8]" />
              </span>
              <div className="flex-1">
                {correction.hasMistake && diff ? (
                  <DiffSentence tokens={diff.correctedTokens} mode="add" />
                ) : (
                  <span>{correction.correctedSentence}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Natural English Section */}
        <div className="rounded-xl px-3.5 py-2.5 border border-[var(--border-subtle)] bg-[var(--correction-box-bg)] space-y-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>Natural English</span>
            </div>
            <button
              type="button"
              onClick={() => onSpeak(correction.naturalEnglish)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Listen to natural phrasing"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
            {correction.naturalEnglish}
          </p>
        </div>
      </div>
    </section>
  );
};
