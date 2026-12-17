import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Languages,
  Lightbulb,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type { ChatMessage, CorrectionData } from '../types';
import { computeSentenceDiff } from '../utils/wordDiff';
import { analyzeHelpingVerbs } from '../utils/helpingVerbs';
import { DiffSentence } from './ui/Primitives';

interface CorrectionPanelProps {
  userMessagesWithCorrections: ChatMessage[];
  selectedMessageId: string | null;
  onSelectMessageId: (id: string) => void;
  showHindiMeanings: boolean;
  onSpeak: (text: string) => void;
}

function formatCompactHindi(hindi: string): string {
  if (!hindi) return '';
  // Extract primary Devanagari part before slash or parenthesis so compact column stays crisp
  const beforeParen = hindi.split('(')[0].trim();
  const firstGloss = beforeParen.split('/')[0].trim();
  return firstGloss || hindi;
}

export const CorrectionPanel: React.FC<CorrectionPanelProps> = ({
  userMessagesWithCorrections,
  selectedMessageId,
  onSelectMessageId,
  showHindiMeanings,
  onSpeak,
}) => {
  const [moreDetailsOpen, setMoreDetailsOpen] = useState(false);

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

  const helpingAnalysis = useMemo(() => {
    if (!correction) {
      return {
        helpingVerbs: [],
        highlightedTokens: [],
        grammarExplanation: '',
      };
    }
    return analyzeHelpingVerbs(
      correction.originalSentence,
      correction.helpingVerbs,
      correction.helpingVerbGrammarSummary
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
                Send a message above — instant sentence fixes, natural phrasing,
                and Hindi vocabulary appear here.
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
      className="grammar-correction-card p-4 mt-2 shrink-0 max-h-[265px] overflow-y-auto"
    >
      <div key={activeMessage?.id} className="space-y-3 animate-appear">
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

        {/* Bottom 4-Column Row: Explanation | Natural English | Vocabulary | Helping Verbs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 lg:divide-x divide-[var(--border-default)] pt-0.5">
          {/* Col 1: Explanation */}
          <div className="space-y-1 pr-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400 fill-amber-400/25" />
              <span>Explanation</span>
            </div>
            <p
              className={`text-xs text-[var(--text-secondary)] leading-relaxed ${
                moreDetailsOpen ? '' : 'line-clamp-2'
              }`}
            >
              {correction.explanation}
            </p>
          </div>

          {/* Col 2: Natural English */}
          <div className="space-y-1 lg:pl-3 pr-1">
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
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {correction.naturalEnglish}
            </p>
          </div>

          {/* Col 3: Vocabulary */}
          <div className="space-y-1 lg:pl-3 pr-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              <span>Vocabulary</span>
            </div>
            <div className="space-y-0.5 text-xs text-[var(--text-secondary)]">
              {(correction.newVocabulary || []).slice(0, 2).map((v, i) => (
                <div key={`${v.word}-${i}`} className="truncate">
                  <span className="font-semibold text-[var(--text-primary)] capitalize">
                    {v.word}
                  </span>
                  {showHindiMeanings && v.hindiMeaning ? (
                    <span className="hindi-text text-[var(--text-muted)]">
                      {' '}
                      ({formatCompactHindi(v.hindiMeaning)})
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* Col 4: Helping Verbs (Hindi Translation — all detected verbs) */}
          <div className="space-y-1 lg:pl-3">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Languages className="w-3.5 h-3.5 text-[#20c997]" />
                <span>Helping Verbs</span>
              </div>
              {helpingAnalysis.helpingVerbs.length > 0 ? (
                <span className="font-mono-code text-[10px] px-1.5 py-0.2 rounded bg-[#20c997]/15 text-[#34d399]">
                  {helpingAnalysis.helpingVerbs.length}
                </span>
              ) : null}
            </div>
            {helpingAnalysis.helpingVerbs.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)]">
                No helping verb used
              </p>
            ) : (
              <div className="space-y-0.5 text-xs text-[var(--text-secondary)] max-h-14 overflow-y-auto pr-1">
                {helpingAnalysis.helpingVerbs.map((hv, i) => (
                  <div key={`${hv.verb}-${i}`} className="truncate">
                    <span className="text-[10.5px] text-[var(--text-muted)] mr-1">
                      {i + 1}.
                    </span>
                    <span className="font-semibold text-[#34d399]">
                      {hv.verb}
                    </span>
                    <span className="hindi-text text-[var(--text-muted)]">
                      {' '}
                      – {formatCompactHindi(hv.hindiMeaning)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* View More Details Toggle */}
        <div>
          <button
            type="button"
            onClick={() => setMoreDetailsOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
          >
            {moreDetailsOpen ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Hide Details</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>View More Details</span>
              </>
            )}
          </button>

          {moreDetailsOpen ? (
            <div className="mt-2.5 pt-2.5 border-t border-[var(--border-subtle)] space-y-2 animate-appear">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span>Grammar Category:</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {correction.grammarCategory}
                </span>
              </div>
              {/* Full Helping Verb Translator Breakdown */}
              <div className="rounded-xl p-3 bg-[var(--correction-box-bg)] border border-[var(--border-subtle)] space-y-2 text-xs">
                <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[#20c997]" />
                  <span>Helping Verb Analyzer</span>
                </div>

                <div>
                  <span className="font-semibold text-[var(--text-muted)]">
                    Original Sentence:{' '}
                  </span>
                  <span className="text-[var(--text-primary)] leading-relaxed">
                    {helpingAnalysis.highlightedTokens.map((tok, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 ? ' ' : ''}
                        {tok.isHelpingVerb ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#20c997]/20 text-[#34d399] font-semibold border border-[#20c997]/35">
                            {tok.text}
                          </span>
                        ) : (
                          <span>{tok.text}</span>
                        )}
                      </React.Fragment>
                    ))}
                  </span>
                </div>

                <div>
                  <div className="font-semibold text-[var(--text-muted)] mb-1">
                    Detected Helping Verbs ({helpingAnalysis.helpingVerbs.length}):
                  </div>
                  {helpingAnalysis.helpingVerbs.length === 0 ? (
                    <p className="text-[var(--text-secondary)]">
                      None (this sentence uses only a main verb).
                    </p>
                  ) : (
                    <ol className="space-y-1 pl-1">
                      {helpingAnalysis.helpingVerbs.map((hv, idx) => (
                        <li
                          key={`${hv.verb}-detail-${idx}`}
                          className="flex flex-wrap items-baseline gap-1.5"
                        >
                          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {idx + 1}.
                          </span>
                          <span className="font-bold text-[#34d399] capitalize">
                            {hv.verb}
                          </span>
                          {hv.matchedText &&
                          hv.matchedText.toLowerCase() !== hv.verb.toLowerCase() ? (
                            <span className="text-[11px] text-[var(--text-muted)]">
                              (“{hv.matchedText}”)
                            </span>
                          ) : null}
                          <span className="text-[var(--text-muted)]">–</span>
                          <span className="hindi-text font-medium text-[var(--text-primary)]">
                            {hv.hindiMeaning}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            ({hv.usage})
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {correction.fullHindiTranslation ? (
                  <div>
                    <span className="font-semibold text-[var(--text-muted)]">
                      Full Hindi Translation:{' '}
                    </span>
                    <span className="hindi-text text-[var(--text-primary)] font-medium">
                      {correction.fullHindiTranslation}
                    </span>
                  </div>
                ) : null}

                <div>
                  <span className="font-semibold text-[var(--text-muted)]">
                    Grammar Explanation:{' '}
                  </span>
                  <span className="text-[var(--text-secondary)] leading-relaxed">
                    {helpingAnalysis.grammarExplanation}
                  </span>
                </div>
              </div>
              {correction.newVocabulary &&
              correction.newVocabulary.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {correction.newVocabulary.map((vocab, idx) => (
                    <div
                      key={`${vocab.word}-detail-${idx}`}
                      className="rounded-xl p-2.5 bg-[var(--correction-box-bg)] border border-[var(--border-subtle)] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-[var(--text-primary)]">
                            {vocab.word}
                          </span>
                          <span className="italic text-[11px] text-[var(--text-muted)]">
                            {vocab.partOfSpeech}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSpeak(vocab.word)}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {showHindiMeanings && vocab.hindiMeaning ? (
                        <div className="hindi-text text-[#34d399] font-medium">
                          {vocab.hindiMeaning}
                        </div>
                      ) : null}
                      <p className="text-[var(--text-secondary)]">
                        {vocab.englishMeaning}
                      </p>
                      {vocab.example ? (
                        <p className="italic text-[11px] text-[var(--text-muted)]">
                          “{vocab.example}”
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};
