import React from 'react';
import { ArrowLeft, Menu, Target } from 'lucide-react';
import type { DiffToken } from '../../utils/wordDiff';
import { UserAvatar } from './BrandLogo';

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer ${
      checked
        ? 'bg-[#5b4cf5] border-[#5b4cf5]'
        : 'bg-[var(--bg-subtle)] border-[var(--border-default)]'
    }`}
  >
    <span
      className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
        checked ? 'translate-x-5.5' : 'translate-x-0.5'
      }`}
    />
  </button>
);

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
              active
                ? 'bg-[#5b4cf5] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' ? (
              <span
                className={`font-mono-code text-[11px] tabular-nums ${
                  active ? 'text-indigo-100' : 'text-[var(--text-muted)]'
                }`}
              >
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export const TopWorkspaceHeader: React.FC<{
  title: string;
  subtitle: string;
  dailyGoalMinutes?: number;
  isOnline?: boolean;
  onBack?: () => void;
  onOpenMobileSidebar: () => void;
  onClickOnlineStatus?: () => void;
  rightSlot?: React.ReactNode;
}> = ({
  title,
  subtitle,
  dailyGoalMinutes = 10,
  isOnline = true,
  onBack,
  onOpenMobileSidebar,
  onClickOnlineStatus,
  rightSlot,
}) => (
  <header className="h-16 shrink-0 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-between gap-4">
    <div className="flex items-center gap-3.5 min-w-0">
      <button
        type="button"
        onClick={onOpenMobileSidebar}
        className="md:hidden w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer shrink-0"
        aria-label="Open menu"
      >
        <Menu className="w-4 h-4" />
      </button>

      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="hidden md:flex w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          title="Back"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      ) : null}

      <div className="min-w-0">
        <h1 className="text-base sm:text-[18px] font-bold tracking-tight text-[var(--text-primary)] truncate">
          {title}
        </h1>
        <p className="text-xs text-[var(--text-muted)] truncate">{subtitle}</p>
      </div>
    </div>

    <div className="flex items-center gap-2.5 shrink-0">
      {rightSlot}

      <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]">
        <Target className="w-3.5 h-3.5 text-rose-400" />
        <span>Daily Goal: {dailyGoalMinutes} min</span>
      </div>

      <button
        type="button"
        onClick={onClickOnlineStatus}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
        title="Gemini AI connection status"
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isOnline ? 'bg-[#20c997] shadow-[0_0_8px_#20c997]' : 'bg-amber-400'
          }`}
        />
        <span>{isOnline ? 'Online' : 'Setup Key'}</span>
      </button>

      <UserAvatar size={36} />
    </div>
  </header>
);

export const PageHeader = TopWorkspaceHeader;

export const DiffSentence: React.FC<{
  tokens: DiffToken[];
  mode: 'del' | 'add';
  className?: string;
}> = ({ tokens, mode, className = '' }) => {
  const tokenClass = mode === 'del' ? 'diff-token-del' : 'diff-token-add';
  return (
    <span className={className}>
      {tokens.map((tok, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 ? ' ' : ''}
          {tok.changed ? (
            <span className={tokenClass}>{tok.text}</span>
          ) : (
            <span>{tok.text}</span>
          )}
        </React.Fragment>
      ))}
    </span>
  );
};

export const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-default)] text-[var(--text-muted)]">
    {children}
  </kbd>
);
