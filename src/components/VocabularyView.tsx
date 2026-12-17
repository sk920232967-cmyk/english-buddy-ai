import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  Check,
  Volume2,
  Plus,
  Trash2,
  X,
  BookOpen,
} from 'lucide-react';
import type { VocabularyItem } from '../types';
import { Kbd, PageHeader, SegmentedControl } from './ui/Primitives';

interface VocabularyViewProps {
  vocabulary: VocabularyItem[];
  showHindiMeanings: boolean;
  onToggleBookmark: (item: VocabularyItem) => Promise<void>;
  onToggleMastered: (item: VocabularyItem) => Promise<void>;
  onAddWord: (payload: {
    word: string;
    partOfSpeech: string;
    englishMeaning: string;
    hindiMeaning: string;
    exampleSentence: string;
  }) => Promise<void>;
  onDeleteWord: (id: string) => Promise<void>;
  onSpeak: (text: string) => void;
  onOpenMobileSidebar: () => void;
}

export const VocabularyView: React.FC<VocabularyViewProps> = ({
  vocabulary,
  showHindiMeanings,
  onToggleBookmark,
  onToggleMastered,
  onAddWord,
  onDeleteWord,
  onSpeak,
  onOpenMobileSidebar,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<
    'all' | 'learning' | 'mastered' | 'bookmarked'
  >('all');
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newWord, setNewWord] = useState('');
  const [newPos, setNewPos] = useState('noun');
  const [newEnglish, setNewEnglish] = useState('');
  const [newHindi, setNewHindi] = useState('');
  const [newExample, setNewExample] = useState('');

  const filtered = useMemo(() => {
    return vocabulary.filter((item) => {
      if (filter === 'bookmarked' && !item.bookmarked) return false;
      if (filter === 'mastered' && !item.mastered) return false;
      if (filter === 'learning' && item.mastered) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        item.word.toLowerCase().includes(q) ||
        item.englishMeaning.toLowerCase().includes(q) ||
        item.hindiMeaning.toLowerCase().includes(q)
      );
    });
  }, [vocabulary, filter, query]);

  const activeFlashcard =
    filtered.length > 0 ? filtered[cardIndex % filtered.length] : null;

  // Keyboard shortcuts in Flashcard Study Mode
  useEffect(() => {
    if (!flashcardMode || !activeFlashcard || showAddModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => i + 1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setFlipped(false);
        setCardIndex((i) => (i - 1 + filtered.length) % filtered.length);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMastered(activeFlashcard);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flashcardMode, activeFlashcard, filtered.length, onToggleMastered, showAddModal]);

  const handleCreateWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newEnglish.trim()) return;
    await onAddWord({
      word: newWord.trim(),
      partOfSpeech: newPos,
      englishMeaning: newEnglish.trim(),
      hindiMeaning: newHindi.trim(),
      exampleSentence: newExample.trim(),
    });
    setNewWord('');
    setNewEnglish('');
    setNewHindi('');
    setNewExample('');
    setShowAddModal(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Vocabulary"
        subtitle={`${vocabulary.length} collected words and Hindi meanings`}
        onOpenMobileSidebar={onOpenMobileSidebar}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => {
                setFlashcardMode((m) => !m);
                setFlipped(false);
                setCardIndex(0);
              }}
              className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{flashcardMode ? 'Word List' : 'Vocabulary Quiz'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Word</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Search & Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by word, definition, or Hindi meaning…"
                className="w-full pl-8.5 pr-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <SegmentedControl
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: vocabulary.length },
                {
                  value: 'learning',
                  label: 'Learning',
                  count: vocabulary.filter((v) => !v.mastered).length,
                },
                {
                  value: 'mastered',
                  label: 'Mastered',
                  count: vocabulary.filter((v) => v.mastered).length,
                },
                {
                  value: 'bookmarked',
                  label: 'Saved',
                  count: vocabulary.filter((v) => v.bookmarked).length,
                },
              ]}
            />
          </div>

          {/* Index-Card Study Mode */}
          {flashcardMode && activeFlashcard ? (
            <div className="max-w-lg mx-auto py-4 space-y-4">
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 space-y-6">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-mono-code tabular-nums">
                    {(cardIndex % filtered.length) + 1} / {filtered.length}
                  </span>
                  <span className="italic">{activeFlashcard.partOfSpeech}</span>
                </div>

                <div className="py-4 text-center space-y-1.5">
                  <div className="inline-flex items-center gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                      {activeFlashcard.word}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onSpeak(activeFlashcard.word)}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      title="Listen"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {activeFlashcard.phonetic ? (
                    <div className="font-mono-code text-xs text-[var(--text-muted)]">
                      {activeFlashcard.phonetic}
                    </div>
                  ) : null}
                </div>

                {flipped ? (
                  <div className="pt-5 border-t border-[var(--border-subtle)] space-y-2.5 text-center animate-appear">
                    {showHindiMeanings && activeFlashcard.hindiMeaning ? (
                      <div className="hindi-text text-base font-medium text-[var(--brand-emerald)]">
                        {activeFlashcard.hindiMeaning}
                      </div>
                    ) : null}
                    <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                      {activeFlashcard.englishMeaning}
                    </p>
                    {activeFlashcard.exampleSentence ? (
                      <p className="text-xs italic text-[var(--text-muted)]">
                        “{activeFlashcard.exampleSentence}”
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="pt-5 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                    Recall the meaning, then reveal the answer below.
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="btn-secondary px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    {flipped ? 'Hide Answer' : 'Reveal Answer'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleMastered(activeFlashcard)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        activeFlashcard.mastered
                          ? 'bg-[var(--diff-add-bg)] text-[var(--diff-add-fg)] border-[var(--diff-add-border)]'
                          : 'btn-secondary'
                      }`}
                    >
                      {activeFlashcard.mastered ? 'Mastered' : 'Mark Mastered'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 text-[11px] text-[var(--text-muted)]">
                <span>
                  <Kbd>Space</Kbd> Flip
                </span>
                <span>
                  <Kbd>←</Kbd> <Kbd>→</Kbd> Navigate
                </span>
                <span>
                  <Kbd>M</Kbd> Mastered
                </span>
              </div>
            </div>
          ) : null}

          {/* Structured Dictionary Ledger */}
          {!flashcardMode ? (
            filtered.length === 0 ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 px-6 text-center space-y-1.5">
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  No vocabulary entries match this view
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  New words from your conversations are added here automatically,
                  or add a custom entry above.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                {filtered.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-start md:items-center hover:bg-[var(--bg-hover)] transition-colors group"
                  >
                    {/* Col 1: Headword & Pronunciation (3 cols) */}
                    <div className="md:col-span-3 flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.word}
                      </span>
                      <span className="text-[11px] italic text-[var(--text-muted)]">
                        {item.partOfSpeech}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSpeak(item.word)}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title={`Pronounce ${item.word}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      {item.phonetic ? (
                        <div className="w-full font-mono-code text-[11px] text-[var(--text-muted)] -mt-0.5">
                          {item.phonetic}
                        </div>
                      ) : null}
                    </div>

                    {/* Col 2: Definition & Example (5 cols) */}
                    <div className="md:col-span-5 space-y-0.5">
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {item.englishMeaning}
                      </p>
                      {item.exampleSentence ? (
                        <p className="text-[11.5px] italic text-[var(--text-muted)] leading-snug">
                          “{item.exampleSentence}”
                        </p>
                      ) : null}
                    </div>

                    {/* Col 3: Hindi Meaning (2 cols) */}
                    <div className="md:col-span-2">
                      {showHindiMeanings && item.hindiMeaning ? (
                        <span className="hindi-text text-xs font-medium text-[var(--text-secondary)]">
                          {item.hindiMeaning}
                        </span>
                      ) : null}
                    </div>

                    {/* Col 4: Status Actions (2 cols) */}
                    <div className="md:col-span-2 flex items-center md:justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleMastered(item)}
                        className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                          item.mastered
                            ? 'bg-[var(--diff-add-bg)] text-[var(--diff-add-fg)] border-[var(--diff-add-border)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Toggle mastered status"
                      >
                        {item.mastered ? <Check className="w-3 h-3" /> : null}
                        <span>{item.mastered ? 'Mastered' : 'Learn'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(item)}
                        className={`p-1.5 rounded transition-colors cursor-pointer ${
                          item.bookmarked
                            ? 'text-[var(--warn-fg)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Save entry"
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={item.bookmarked ? 'currentColor' : 'none'}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteWord(item.id)}
                        className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--diff-del-fg)] opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}
        </div>
      </div>

      {/* Add Custom Word Dialog */}
      {showAddModal ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateWord}
            className="w-full max-w-md rounded-xl app-popover p-5 space-y-4 animate-appear"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                New Vocabulary Entry
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Word or Phrase
                </label>
                <input
                  type="text"
                  required
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="e.g. articulate"
                  className="w-full px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Part of Speech
                </label>
                <select
                  value={newPos}
                  onChange={(e) => setNewPos(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="noun">noun</option>
                  <option value="verb">verb</option>
                  <option value="adjective">adjective</option>
                  <option value="adverb">adverb</option>
                  <option value="phrase">phrase</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                English Definition
              </label>
              <input
                type="text"
                required
                value={newEnglish}
                onChange={(e) => setNewEnglish(e.target.value)}
                placeholder="Able to express thoughts clearly and effectively"
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Hindi Meaning (Optional)
              </label>
              <input
                type="text"
                value={newHindi}
                onChange={(e) => setNewHindi(e.target.value)}
                placeholder="स्पष्ट वक्ता (Spasht Vakta)"
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Example Usage (Optional)
              </label>
              <input
                type="text"
                value={newExample}
                onChange={(e) => setNewExample(e.target.value)}
                placeholder="She gave an articulate answer during the interview."
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                Save Entry
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
};
