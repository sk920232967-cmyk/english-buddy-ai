import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Mic,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ActiveTab,
  ApiKeyStatus,
  ConversationDetail,
  DashboardStats,
  PracticeScenario,
  UserSettings,
} from '../types';
import { CorrectionPanel } from './CorrectionPanel';
import { RightProgressRail } from './RightProgressRail';
import { PartnerAvatar, UserAvatar } from './ui/BrandLogo';
import { TopWorkspaceHeader } from './ui/Primitives';
import {
  isWebSpeechSupported,
  startBrowserVoiceInput,
  stopSpeaking,
} from '../utils/speech';
import { transcribeAudio } from '../api';

interface ChatWorkspaceProps {
  conversation: ConversationDetail;
  stats: DashboardStats;
  settings: UserSettings;
  apiKeyStatus: ApiKeyStatus;
  scenarios: PracticeScenario[];
  isSending: boolean;
  errorBanner: { message: string; code?: string } | null;
  onDismissError: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => Promise<void>;
  onNewScenarioChat: (scenarioId: string) => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  onToggleAutoSpeak: () => void;
  onSpeakText: (text: string) => void;
  onOpenSettings: () => void;
  onEnablePracticeTutorAndRetry: (lastDraft: string) => Promise<void>;
  onOpenMobileSidebar: () => void;
}

const STARTER_PROMPTS = [
  'I go to college yesterday.',
  'Today I had a very busy morning, so I am relaxing now.',
  'Can we practice English for a job interview?',
];

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  conversation,
  stats,
  settings,
  apiKeyStatus,
  scenarios,
  isSending,
  errorBanner,
  onDismissError,
  onSendMessage,
  onClearChat,
  onNewScenarioChat,
  onNavigate,
  onToggleAutoSpeak,
  onSpeakText,
  onOpenSettings,
  onEnablePracticeTutorAndRetry,
  onOpenMobileSidebar,
}) => {
  const [input, setInput] = useState('');
  const [lastFailedInput, setLastFailedInput] = useState('');
  const [selectedCorrectionMsgId, setSelectedCorrectionMsgId] = useState<
    string | null
  >(null);
  const [showQuickPopover, setShowQuickPopover] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognizerRef = useRef<{ stop: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const webSpeechFailedRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const userMessagesWithCorrections = useMemo(
    () =>
      conversation.messages.filter(
        (m) => m.role === 'user' && m.correction !== null
      ),
    [conversation.messages]
  );

  useEffect(() => {
    if (userMessagesWithCorrections.length > 0) {
      const latest =
        userMessagesWithCorrections[userMessagesWithCorrections.length - 1];
      setSelectedCorrectionMsgId(latest.id);
    } else {
      setSelectedCorrectionMsgId(null);
    }
  }, [conversation.id, userMessagesWithCorrections.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages.length, isSending]);

  const clearRecordingTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecordingSeconds(0);
  };

  const stopVoiceInput = () => {
    clearRecordingTimer();
    if (recognizerRef.current) {
      recognizerRef.current.stop();
      recognizerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const startMediaRecorderVoiceInput = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ].find((m) =>
        typeof MediaRecorder.isTypeSupported === 'function'
          ? MediaRecorder.isTypeSupported(m)
          : false
      );

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        clearRecordingTimer();
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);

        const rawMime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunks, { type: rawMime });
        if (blob.size < 400) {
          setVoiceError('No voice captured. Tap the mic and speak clearly.');
          return;
        }

        setIsTranscribing(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const dataUrl = String(reader.result || '');
            const base64 = dataUrl.split(',')[1];
            if (!base64) {
              setIsTranscribing(false);
              return;
            }
            const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
            const { transcript } = await transcribeAudio(base64, cleanMime);
            if (transcript && transcript.trim()) {
              setInput((prev) =>
                prev.trim()
                  ? `${prev.trim()} ${transcript.trim()}`
                  : transcript.trim()
              );
              inputRef.current?.focus();
            } else {
              setVoiceError('Could not hear clear speech. Please try again.');
            }
          } catch (err: any) {
            setVoiceError(err?.message || 'Unable to transcribe voice.');
          } finally {
            setIsTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsListening(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      clearRecordingTimer();
      setIsListening(false);
      if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setVoiceError('No microphone found on this computer.');
      } else if (
        err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError'
      ) {
        setVoiceError('Microphone permission blocked by browser.');
      } else {
        setVoiceError('Could not access microphone.');
      }
    }
  };

  const toggleVoiceInput = async () => {
    setVoiceError(null);
    if (isListening) {
      stopVoiceInput();
      return;
    }
    if (isTranscribing) return;

    stopSpeaking();

    if (
      apiKeyStatus.configured ||
      webSpeechFailedRef.current ||
      !isWebSpeechSupported()
    ) {
      await startMediaRecorderVoiceInput();
      return;
    }

    const baseText = input.trim();
    const ctrl = startBrowserVoiceInput({
      onTranscript: (spoken) => {
        setInput(baseText ? `${baseText} ${spoken}` : spoken);
      },
      onError: async (msg) => {
        if (/network|service-not-allowed/i.test(msg)) {
          webSpeechFailedRef.current = true;
          recognizerRef.current = null;
          setIsListening(false);
          await startMediaRecorderVoiceInput();
          return;
        }
        setVoiceError(msg);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
        recognizerRef.current = null;
      },
    });
    if (ctrl) {
      recognizerRef.current = ctrl;
      setIsListening(true);
    } else {
      await startMediaRecorderVoiceInput();
    }
  };

  const handleSend = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || isSending) return;

    if (isListening) {
      stopVoiceInput();
    }

    setLastFailedInput(textToSend);
    setInput('');
    try {
      await onSendMessage(textToSend);
    } catch {
      setInput(textToSend);
    }
  };

  const isOnline = apiKeyStatus.configured || settings.offlinePracticeFallback;

  return (
    <div className="flex-1 flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]">
      {/* Top Header Bar Matching Mockup */}
      <TopWorkspaceHeader
        title="AI Conversation"
        subtitle="Chat naturally and improve your English"
        dailyGoalMinutes={settings.dailyGoalMessages}
        isOnline={isOnline}
        onBack={() => onNavigate('home')}
        onOpenMobileSidebar={onOpenMobileSidebar}
        onClickOnlineStatus={onOpenSettings}
        rightSlot={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNewScenarioChat('free-talk')}
              className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="New conversation"
              aria-label="New conversation"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleAutoSpeak}
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                settings.autoSpeak
                  ? 'bg-[#5b4cf5]/20 border-[#5b4cf5]/50 text-indigo-300'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title={
                settings.autoSpeak
                  ? 'AI Voice Replies: On'
                  : 'AI Voice Replies: Off'
              }
              aria-label="Toggle AI voice replies"
            >
              {settings.autoSpeak ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setConfirmClear((c) => !c)}
                className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400 transition-colors cursor-pointer"
                title="Clear chat"
                aria-label="Clear chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {confirmClear ? (
                <div className="absolute right-0 mt-2 w-52 rounded-xl app-popover p-3 z-50 space-y-2.5">
                  <p className="text-xs text-[var(--text-primary)]">
                    Clear messages in this chat?
                  </p>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2.5 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setConfirmClear(false);
                        await onClearChat();
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500 text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        }
      />

      {/* Main Workspace Body: Center Chat + Grammar Card | Right Progress Rail */}
      <div className="flex-1 flex gap-5 px-4 sm:px-6 py-4 min-h-0 overflow-hidden">
        {/* Center Column */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Messages Scroll Stream */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            {errorBanner ? (
              <div className="rounded-xl p-3.5 border border-amber-500/35 bg-amber-500/10 flex items-start gap-3 animate-appear">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-2">
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                    {errorBanner.message}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Connect API Key
                    </button>
                    {errorBanner.code === 'MISSING_API_KEY' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const draft = input.trim() || lastFailedInput;
                          setInput('');
                          await onEnablePracticeTutorAndRetry(draft);
                        }}
                        className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        Use Offline Tutor
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={onDismissError}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-1 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {conversation.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSelected = isUser && msg.id === selectedCorrectionMsgId;
              const timeStr = new Date(msg.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              if (!isUser) {
                return (
                  <div
                    key={msg.id}
                    className="flex items-start gap-3 animate-appear group"
                  >
                    <PartnerAvatar size={42} />
                    <div
                      className="max-w-[82%] sm:max-w-[76%] rounded-2xl px-4 py-3 border relative"
                      style={{
                        backgroundColor: 'var(--msg-partner-bg)',
                        borderColor: 'var(--msg-partner-border)',
                      }}
                    >
                      <p className="text-[14.5px] leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
                        {msg.content}
                      </p>
                      <div className="flex items-center justify-end gap-2 mt-1.5">
                        <button
                          type="button"
                          onClick={() => onSpeakText(msg.content)}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Listen"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                          {timeStr}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className="flex items-center justify-end gap-3 animate-appear"
                >
                  <div
                    onClick={() => {
                      if (msg.correction) setSelectedCorrectionMsgId(msg.id);
                    }}
                    className={`max-w-[80%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 text-white shadow-md transition-all ${
                      msg.correction ? 'cursor-pointer' : ''
                    } ${isSelected ? 'ring-2 ring-indigo-300/60' : ''}`}
                    style={{ background: 'var(--msg-user-gradient)' }}
                    title={
                      msg.correction
                        ? 'Click to view in Grammar Correction box'
                        : undefined
                    }
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                      <span className="text-[10px] text-indigo-100/80 tabular-nums shrink-0 self-end">
                        {timeStr}
                      </span>
                    </div>
                  </div>
                  <UserAvatar size={36} />
                </div>
              );
            })}

            {/* AI Typing Bubble (shown until first streaming chunk arrives) */}
            {isSending &&
            !conversation.messages.some((m) => m.id.startsWith('temp-ai-')) ? (
              <div className="flex items-center gap-3 animate-appear">
                <PartnerAvatar size={42} />
                <div
                  className="rounded-2xl px-4 py-3 border flex items-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--msg-partner-bg)',
                    borderColor: 'var(--msg-partner-border)',
                  }}
                >
                  <span className="typing-dot-clean" />
                  <span className="typing-dot-clean" />
                  <span className="typing-dot-clean" />
                </div>
              </div>
            ) : null}

            {/* Starter Chips on Brand-New Session */}
            {conversation.messages.length <= 1 && !isSending ? (
              <div className="pl-13 pt-1 flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="text-xs px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    “{prompt}”
                  </button>
                ))}
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          {/* Grammar Correction Card (Directly Below Chat Stream) */}
          <CorrectionPanel
            userMessagesWithCorrections={userMessagesWithCorrections}
            selectedMessageId={selectedCorrectionMsgId}
            onSelectMessageId={setSelectedCorrectionMsgId}
            showHindiMeanings={settings.showHindiMeanings}
            onSpeak={onSpeakText}
          />

          {/* Bottom Pill Composer Matching Mockup */}
          <div className="pt-3 shrink-0 relative">
            {voiceError ? (
              <div className="text-xs text-rose-400 pb-1.5 px-2">
                {voiceError}
              </div>
            ) : null}

            {/* Quick Scenario / Prompt Popover from Paperclip Button */}
            {showQuickPopover ? (
              <div className="absolute bottom-16 left-0 w-72 rounded-2xl app-popover p-2.5 z-50 space-y-1 animate-appear">
                <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Switch Conversation Topic
                </div>
                {scenarios.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setShowQuickPopover(false);
                      onNewScenarioChat(sc.id);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                      <span>{sc.title}</span>
                      <span className="text-[10px] text-indigo-400">
                        {sc.level}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {sc.description}
                    </p>
                  </button>
                ))}
              </div>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] focus-within:border-[var(--border-strong)] px-3 py-2 flex items-center gap-2.5 transition-colors"
            >
              <button
                type="button"
                onClick={() => setShowQuickPopover((s) => !s)}
                className="w-9 h-9 rounded-full hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer"
                title="Switch speaking topic"
                aria-label="Switch speaking topic"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening
                    ? `Recording voice (0:${String(recordingSeconds).padStart(
                        2,
                        '0'
                      )}) — click red button to finish...`
                    : isTranscribing
                    ? 'Transcribing your speech with Gemini AI...'
                    : 'Type your message...'
                }
                className="flex-1 bg-transparent border-0 outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />

              {/* Circular Purple Microphone Button */}
              <button
                type="button"
                disabled={isTranscribing}
                onClick={toggleVoiceInput}
                className={`h-10 rounded-full flex items-center justify-center gap-1.5 text-white transition-all shrink-0 cursor-pointer shadow-md ${
                  isListening
                    ? 'bg-rose-500 hover:bg-rose-600 px-3.5 animate-pulse'
                    : 'w-10 bg-[#5b4cf5] hover:bg-[#6c5ef7]'
                }`}
                title={
                  isListening
                    ? 'Stop & transcribe voice'
                    : 'Voice input'
                }
                aria-label="Voice input"
              >
                {isListening ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span className="font-mono-code text-xs font-bold tabular-nums">
                      0:{String(recordingSeconds).padStart(2, '0')}
                    </span>
                  </>
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {/* Circular Purple Paper-Plane Send Button */}
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                className="w-10 h-10 rounded-full bg-[#6d5bf7] hover:bg-[#7d6df9] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:cursor-not-allowed shadow-md"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Progress & Quick Learning Column Matching Mockup */}
        <RightProgressRail
          stats={stats}
          onNavigate={onNavigate}
          onStartScenario={onNewScenarioChat}
          onContinueChallenge={() => {
            if (stats.today.messagesSent < 2) {
              inputRef.current?.focus();
            } else if (stats.today.drillsCompleted < 1) {
              onNavigate('voice');
            } else {
              onNavigate('vocabulary');
            }
          }}
        />
      </div>
    </div>
  );
};
