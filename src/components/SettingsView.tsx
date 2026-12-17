import React, { useState } from 'react';
import { Volume2, Check } from 'lucide-react';
import type { ApiKeyStatus, CefrLevel, UserSettings } from '../types';
import {
  PageHeader,
  SegmentedControl,
  ToggleSwitch,
} from './ui/Primitives';

interface SettingsViewProps {
  settings: UserSettings;
  apiKeyStatus: ApiKeyStatus;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onSaveApiKey: (key: string) => Promise<void>;
  onTestVoice: () => void;
  onOpenMobileSidebar: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  apiKeyStatus,
  onUpdateSettings,
  onSaveApiKey,
  onTestVoice,
  onOpenMobileSidebar,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keySavedBanner, setKeySavedBanner] = useState(false);
  const [nameInput, setNameInput] = useState(settings.learnerName);
  const [savingName, setSavingName] = useState(false);

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;
    await onSaveApiKey(apiKeyInput.trim());
    setApiKeyInput('');
    setKeySavedBanner(true);
    setTimeout(() => setKeySavedBanner(false), 2400);
  };

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    setSavingName(true);
    await onUpdateSettings({ learnerName: nameInput.trim() });
    setTimeout(() => setSavingName(false), 900);
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      <PageHeader
        title="Settings"
        subtitle="AI model, workspace appearance, language, and audio preferences"
        onOpenMobileSidebar={onOpenMobileSidebar}
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-7">
          {/* Group 1: AI Model & API Credentials */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
              AI Engine & Credentials
            </h2>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
              {/* API Key Row */}
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Gemini API Key
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Stored server-side in <code className="font-mono-code">.env</code>; never saved in browser storage.
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: apiKeyStatus.configured
                          ? 'var(--brand-emerald)'
                          : 'var(--warn-fg)',
                      }}
                    />
                    {apiKeyStatus.configured
                      ? apiKeyStatus.maskedKey
                      : 'Not configured'}
                  </span>
                </div>

                <form onSubmit={handleSaveKey} className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      apiKeyStatus.configured
                        ? 'Enter a new GEMINI_API_KEY to replace existing key…'
                        : 'Paste your GEMINI_API_KEY from Google AI Studio…'
                    }
                    className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--border-strong)]"
                  />
                  <button
                    type="submit"
                    disabled={!apiKeyInput.trim()}
                    className="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-medium disabled:opacity-35 cursor-pointer"
                  >
                    Update Key
                  </button>
                </form>

                {keySavedBanner ? (
                  <div className="inline-flex items-center gap-1 text-xs text-[var(--diff-add-fg)]">
                    <Check className="w-3.5 h-3.5" /> API key saved to server{' '}
                    <code className="font-mono-code">.env</code>
                  </div>
                ) : null}
              </div>

              {/* Model Selector Row */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Conversation Model
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Select between low-latency Flash-Lite or deeper Gemini 4 tutoring
                  </p>
                </div>
                <select
                  value={settings.preferredModel}
                  onChange={(e) =>
                    onUpdateSettings({ preferredModel: e.target.value })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="gemini-3.5-flash-lite">
                    Gemini 3.5 Flash-Lite (Fastest)
                  </option>
                  <option value="gemini-4-hydrogen">
                    Gemini 4 Hydrogen (Balanced)
                  </option>
                </select>
              </div>

              {/* Offline Fallback Row */}
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Local Tutor Fallback
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Allow offline grammar practice when no Gemini API key is set
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.offlinePracticeFallback}
                  onChange={(checked) =>
                    onUpdateSettings({ offlinePracticeFallback: checked })
                  }
                  label="Local Tutor Fallback"
                />
              </div>
            </div>
          </section>

          {/* Group 2: Workspace & Language */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
              Workspace & Language
            </h2>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
              {/* Theme Row */}
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Appearance
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Choose between dark graphite or warm paper light theme
                  </p>
                </div>
                <SegmentedControl
                  value={settings.theme}
                  onChange={(theme) => onUpdateSettings({ theme })}
                  options={[
                    { value: 'dark', label: 'Dark' },
                    { value: 'light', label: 'Light' },
                  ]}
                />
              </div>

              {/* Learner Name Row */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Display Name
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    How Maya addresses you during conversations
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-40 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    {savingName ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              {/* Daily Goal Row */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Daily Speaking Quota
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Target number of English messages per day
                  </p>
                </div>
                <select
                  value={settings.dailyGoalMessages}
                  onChange={(e) =>
                    onUpdateSettings({
                      dailyGoalMessages: Number(e.target.value),
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value={5}>5 messages / day</option>
                  <option value={10}>10 messages / day</option>
                  <option value={15}>15 messages / day</option>
                  <option value={25}>25 messages / day</option>
                </select>
              </div>

              {/* Hindi Meanings Row */}
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Hindi Vocabulary Glosses
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Show Devanagari Hindi meanings alongside new vocabulary
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.showHindiMeanings}
                  onChange={(checked) =>
                    onUpdateSettings({ showHindiMeanings: checked })
                  }
                  label="Show Hindi meanings"
                />
              </div>
            </div>
          </section>

          {/* Group 3: Adaptive Tutor & Audio */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
              Tutoring & Voice
            </h2>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
              {/* Adaptive Level Toggle */}
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Adaptive CEFR Difficulty
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Gradually adjust English complexity based on your accuracy
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.adaptiveLevel}
                  onChange={(checked) =>
                    onUpdateSettings({ adaptiveLevel: checked })
                  }
                  label="Adaptive CEFR difficulty"
                />
              </div>

              {/* Manual / Current CEFR Level */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Active CEFR Level
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Baseline English difficulty used by Maya
                  </p>
                </div>
                <select
                  value={settings.cefrLevel}
                  onChange={(e) =>
                    onUpdateSettings({ cefrLevel: e.target.value as CefrLevel })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="A1">A1 — Beginner</option>
                  <option value="A2">A2 — Elementary</option>
                  <option value="B1">B1 — Intermediate</option>
                  <option value="B2">B2 — Upper-Intermediate</option>
                  <option value="C1">C1 — Advanced</option>
                </select>
              </div>

              {/* Auto-speak Replies */}
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Speak Partner Replies Automatically
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Read each incoming message from Maya aloud
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoSpeak}
                  onChange={(checked) =>
                    onUpdateSettings({ autoSpeak: checked })
                  }
                  label="Auto-speak replies"
                />
              </div>

              {/* Voice Engine */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Speech Synthesis Engine
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    System neural speech (zero-latency) or Gemini 3.8 Studio TTS
                  </p>
                </div>
                <select
                  value={settings.voiceEngine}
                  onChange={(e) =>
                    onUpdateSettings({
                      voiceEngine: e.target.value as 'browser' | 'gemini',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="browser">System Neural Speech</option>
                  <option value="gemini">Gemini 3.8 Studio TTS</option>
                </select>
              </div>

              {/* Playback Speed & Preview */}
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Playback Speed
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Current rate:{' '}
                    <span className="font-mono-code tabular-nums">
                      {settings.speechRate.toFixed(2)}x
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0.75}
                    max={1.2}
                    step={0.05}
                    value={settings.speechRate}
                    onChange={(e) =>
                      onUpdateSettings({ speechRate: Number(e.target.value) })
                    }
                    className="w-28 accent-[var(--brand-emerald)] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={onTestVoice}
                    className="btn-secondary px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
