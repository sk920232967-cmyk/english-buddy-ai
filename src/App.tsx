import React, { useCallback, useEffect, useState } from 'react';
import {
  addVocabularyWord,
  ApiRequestError,
  clearConversation,
  completeDailyDrill,
  createConversation,
  deleteVocabularyWord,
  fetchBootstrap,
  fetchConversation,
  patchVocabularyWord,
  removeConversation,
  saveGeminiApiKey,
  saveUserSettings,
  sendChatMessageStream,
} from './api';
import type {
  ActiveTab,
  ApiKeyStatus,
  ConversationDetail,
  ConversationSummary,
  DailyDrill,
  DashboardStats,
  PracticeScenario,
  UserSettings,
  VocabularyItem,
} from './types';
import { Sidebar } from './components/Sidebar';
import { ChatWorkspace } from './components/ChatWorkspace';
import { DashboardView } from './components/DashboardView';
import { DailyPracticeView } from './components/DailyPracticeView';
import { VocabularyView } from './components/VocabularyView';
import {
  EnglishLevelView,
  GrammarProgressView,
  HistoryView,
} from './components/GrammarLevelViews';
import { SettingsView } from './components/SettingsView';
import { BrandLogo } from './components/ui/BrandLogo';
import { speakEnglishText, stopSpeaking } from './utils/speech';

export const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus>({
    configured: false,
    maskedKey: null,
  });
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<ConversationDetail | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [vocabulary, setVocabulary] = useState<VocabularyItem[]>([]);
  const [scenarios, setScenarios] = useState<PracticeScenario[]>([]);
  const [dailyDrills, setDailyDrills] = useState<DailyDrill[]>([]);

  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    code?: string;
  } | null>(null);

  const loadInitialState = useCallback(async () => {
    try {
      setLoading(true);
      setBootError(null);
      const data = await fetchBootstrap();
      setSettings(data.settings);
      setApiKeyStatus(data.apiKeyStatus);
      setConversations(data.conversations);
      setActiveConversation(data.activeConversation);
      setStats(data.stats);
      setVocabulary(data.vocabulary);
      setScenarios(data.scenarios);
      setDailyDrills(data.dailyDrills);
    } catch (err: any) {
      setBootError(
        err?.message || 'Could not reach the English Buddy AI local server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialState();
  }, [loadInitialState]);

  useEffect(() => {
    if (settings?.theme) {
      document.documentElement.setAttribute('data-theme', settings.theme);
    }
  }, [settings?.theme]);

  const handleSpeak = useCallback(
    (text: string) => {
      if (!settings) return;
      speakEnglishText(text, {
        engine: settings.voiceEngine,
        rate: settings.speechRate,
        apiKeyConfigured: apiKeyStatus.configured,
      });
    },
    [settings, apiKeyStatus.configured]
  );

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    const res = await saveUserSettings(patch);
    setSettings(res.settings);
    setApiKeyStatus(res.apiKeyStatus);
    if (patch.autoSpeak === false) {
      stopSpeaking();
    }
  };

  const handleSaveApiKey = async (key: string) => {
    const res = await saveGeminiApiKey(key);
    setApiKeyStatus(res.apiKeyStatus);
    if (res.apiKeyStatus.configured) {
      setErrorBanner(null);
    }
  };

  const handleNewConversation = async (scenarioId = 'free-talk') => {
    stopSpeaking();
    setErrorBanner(null);
    const res = await createConversation(scenarioId);
    setActiveConversation(res.conversation);
    setConversations(res.conversations);
    setStats(res.stats);
    setActiveTab('chat');
    if (settings?.autoSpeak && res.conversation.messages[0]) {
      handleSpeak(res.conversation.messages[0].content);
    }
  };

  const handleSelectConversation = async (id: string) => {
    stopSpeaking();
    setErrorBanner(null);
    const res = await fetchConversation(id);
    setActiveConversation(res.conversation);
    setActiveTab('chat');
  };

  const handleClearChat = async () => {
    if (!activeConversation) return;
    stopSpeaking();
    setErrorBanner(null);
    const res = await clearConversation(activeConversation.id);
    setActiveConversation(res.conversation);
    setConversations(res.conversations);
    setStats(res.stats);
  };

  const handleDeleteConversation = async (id: string) => {
    const res = await removeConversation(id);
    setActiveConversation(res.activeConversation);
    setConversations(res.conversations);
    setStats(res.stats);
  };

  const handleSendMessage = async (text: string) => {
    if (!activeConversation) return;
    setErrorBanner(null);
    setIsSending(true);

    const prevConversation = activeConversation;
    const optimisticUserId = `temp-user-${Date.now()}`;
    const optimisticAiId = `temp-ai-${Date.now()}`;
    const nowIso = new Date().toISOString();

    // Immediately show the user's message bubble (zero UI lag)
    setActiveConversation({
      ...prevConversation,
      messages: [
        ...prevConversation.messages,
        {
          id: optimisticUserId,
          conversationId: prevConversation.id,
          role: 'user',
          content: text,
          correction: null,
          createdAt: nowIso,
        },
      ],
    });

    try {
      let streamedText = '';
      const res = await sendChatMessageStream(
        prevConversation.id,
        text,
        {
          scenarioId: prevConversation.scenarioId,
          title: prevConversation.title,
          history: prevConversation.messages.slice(-8),
        },
        {
          onCorrection: (earlyCorrection) => {
            setActiveConversation((curr) => {
              if (!curr || curr.id !== prevConversation.id) return curr;
              return {
                ...curr,
                messages: curr.messages.map((m) =>
                  m.id === optimisticUserId
                    ? { ...m, correction: earlyCorrection }
                    : m
                ),
              };
            });
          },
          onDelta: (chunk) => {
            streamedText += chunk;
            setActiveConversation((curr) => {
              if (!curr || curr.id !== prevConversation.id) return curr;
              const hasAi = curr.messages.some((m) => m.id === optimisticAiId);
              if (!hasAi) {
                return {
                  ...curr,
                  messages: [
                    ...curr.messages,
                    {
                      id: optimisticAiId,
                      conversationId: curr.id,
                      role: 'assistant',
                      content: streamedText,
                      correction: null,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                };
              }
              return {
                ...curr,
                messages: curr.messages.map((m) =>
                  m.id === optimisticAiId ? { ...m, content: streamedText } : m
                ),
              };
            });
          },
        }
      );

      setActiveConversation(res.conversation);
      setConversations(res.conversations);
      setSettings(res.settings);
      setStats(res.stats);
      setVocabulary(res.vocabulary);

      if (res.settings.autoSpeak) {
        const latestAi = [...res.conversation.messages]
          .reverse()
          .find((m) => m.role === 'assistant');
        if (latestAi) {
          speakEnglishText(latestAi.content, {
            engine: res.settings.voiceEngine,
            rate: res.settings.speechRate,
            apiKeyConfigured: apiKeyStatus.configured,
          });
        }
      }
    } catch (err: any) {
      // Roll back optimistic message cleanly so the user can retry
      setActiveConversation(prevConversation);
      const code =
        err instanceof ApiRequestError ? err.code : 'GEMINI_API_ERROR';
      setErrorBanner({
        message:
          err?.message ||
          'Request could not be completed. Check your connection and try again.',
        code,
      });
      throw err;
    } finally {
      setIsSending(false);
    }
  };

  const handleEnablePracticeTutorAndRetry = async (draft: string) => {
    await handleUpdateSettings({ offlinePracticeFallback: true });
    setErrorBanner(null);
    if (draft.trim()) {
      await handleSendMessage(draft.trim());
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size={48} />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Loading English Buddy AI…
          </span>
        </div>
      </div>
    );
  }

  if (bootError || !settings || !activeConversation || !stats) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="max-w-sm w-full app-surface rounded-2xl p-6 space-y-4 text-center">
          <div className="flex justify-center">
            <BrandLogo size={44} />
          </div>
          <h1 className="text-base font-bold text-[var(--text-primary)]">
            Server Unavailable
          </h1>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {bootError}
          </p>
          <button
            type="button"
            onClick={loadInitialState}
            className="btn-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onToggleTheme={() =>
          handleUpdateSettings({
            theme: settings.theme === 'dark' ? 'light' : 'dark',
          })
        }
        stats={stats}
        settings={settings}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {activeTab === 'home' ? (
          <DashboardView
            stats={stats}
            settings={settings}
            onNavigate={setActiveTab}
            onStartNewChat={() => handleNewConversation('free-talk')}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'chat' ? (
          <ChatWorkspace
            conversation={activeConversation}
            stats={stats}
            settings={settings}
            apiKeyStatus={apiKeyStatus}
            scenarios={scenarios}
            isSending={isSending}
            errorBanner={errorBanner}
            onDismissError={() => setErrorBanner(null)}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
            onNewScenarioChat={handleNewConversation}
            onNavigate={setActiveTab}
            onToggleAutoSpeak={() =>
              handleUpdateSettings({ autoSpeak: !settings.autoSpeak })
            }
            onSpeakText={handleSpeak}
            onOpenSettings={() => setActiveTab('settings')}
            onEnablePracticeTutorAndRetry={handleEnablePracticeTutorAndRetry}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'voice' ? (
          <DailyPracticeView
            scenarios={scenarios}
            drills={dailyDrills}
            stats={stats}
            settings={settings}
            onStartScenario={handleNewConversation}
            onCompleteDrill={async (drillId) => {
              const res = await completeDailyDrill(drillId);
              setStats(res.stats);
              setSettings(res.settings);
            }}
            onSpeak={handleSpeak}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'vocabulary' ? (
          <VocabularyView
            vocabulary={vocabulary}
            showHindiMeanings={settings.showHindiMeanings}
            onToggleBookmark={async (item) => {
              const res = await patchVocabularyWord(item.id, {
                bookmarked: !item.bookmarked,
              });
              setVocabulary(res.vocabulary);
              setStats(res.stats);
            }}
            onToggleMastered={async (item) => {
              const res = await patchVocabularyWord(item.id, {
                mastered: !item.mastered,
                incrementReview: true,
              });
              setVocabulary(res.vocabulary);
              setStats(res.stats);
            }}
            onAddWord={async (payload) => {
              const res = await addVocabularyWord(payload);
              setVocabulary(res.vocabulary);
              setStats(res.stats);
            }}
            onDeleteWord={async (id) => {
              const res = await deleteVocabularyWord(id);
              setVocabulary(res.vocabulary);
              setStats(res.stats);
            }}
            onSpeak={handleSpeak}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'grammar' ? (
          <GrammarProgressView
            stats={stats}
            onStartGrammarPractice={() =>
              handleNewConversation('weekend-stories')
            }
            onSpeak={handleSpeak}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'progress' ? (
          <EnglishLevelView
            stats={stats}
            settings={settings}
            onStartChat={() => setActiveTab('chat')}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'history' ? (
          <HistoryView
            conversations={conversations}
            activeConversationId={activeConversation.id}
            onOpenConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onNewChat={() => handleNewConversation('free-talk')}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}

        {activeTab === 'settings' ? (
          <SettingsView
            settings={settings}
            apiKeyStatus={apiKeyStatus}
            onUpdateSettings={handleUpdateSettings}
            onSaveApiKey={handleSaveApiKey}
            onTestVoice={() =>
              handleSpeak(
                "Hello! I'm Maya, your English Buddy AI partner. How was your day today?"
              )
            }
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : null}
      </main>
    </div>
  );
};

export default App;
