import type {
  ApiKeyStatus,
  BootstrapPayload,
  ConversationDetail,
  ConversationSummary,
  CorrectionData,
  DashboardStats,
  UserSettings,
  VocabularyItem,
} from './types';

export class ApiRequestError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiRequestError(
      data?.error || `Request failed with status ${res.status}`,
      res.status,
      data?.code || 'API_ERROR'
    );
  }
  return data as T;
}

export function fetchBootstrap(): Promise<BootstrapPayload> {
  return requestJson<BootstrapPayload>('/api/bootstrap');
}

export function sendChatMessage(
  conversationId: string,
  message: string,
  context?: {
    scenarioId?: string;
    title?: string;
    history?: {
      id: string;
      role: 'user' | 'assistant';
      content: string;
      correction: CorrectionData | null;
      createdAt: string;
    }[];
  }
): Promise<{
  conversation: ConversationDetail;
  conversations: ConversationSummary[];
  settings: UserSettings;
  stats: DashboardStats;
  vocabulary: VocabularyItem[];
  latestCorrection: CorrectionData;
  modelUsed: string;
  mode: string;
}> {
  return requestJson('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      conversationId,
      message,
      scenarioId: context?.scenarioId,
      title: context?.title,
      history: context?.history,
    }),
  });
}

export function createConversation(scenarioId = 'free-talk'): Promise<{
  conversation: ConversationDetail;
  conversations: ConversationSummary[];
  stats: DashboardStats;
}> {
  return requestJson('/api/conversations', {
    method: 'POST',
    body: JSON.stringify({ scenarioId }),
  });
}

export function fetchConversation(id: string): Promise<{
  conversation: ConversationDetail;
}> {
  return requestJson(`/api/conversations/${id}`);
}

export function clearConversation(id: string): Promise<{
  conversation: ConversationDetail;
  conversations: ConversationSummary[];
  stats: DashboardStats;
}> {
  return requestJson(`/api/conversations/${id}/clear`, {
    method: 'POST',
  });
}

export function removeConversation(id: string): Promise<{
  activeConversation: ConversationDetail;
  conversations: ConversationSummary[];
  stats: DashboardStats;
}> {
  return requestJson(`/api/conversations/${id}`, {
    method: 'DELETE',
  });
}

export function saveUserSettings(patch: Partial<UserSettings>): Promise<{
  settings: UserSettings;
  apiKeyStatus: ApiKeyStatus;
}> {
  return requestJson('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export function saveGeminiApiKey(apiKey: string): Promise<{
  apiKeyStatus: ApiKeyStatus;
}> {
  return requestJson('/api/settings/api-key', {
    method: 'POST',
    body: JSON.stringify({ apiKey }),
  });
}

export function addVocabularyWord(payload: {
  word: string;
  partOfSpeech?: string;
  phonetic?: string;
  englishMeaning: string;
  hindiMeaning?: string;
  exampleSentence?: string;
}): Promise<{
  vocabulary: VocabularyItem[];
  stats: DashboardStats;
}> {
  return requestJson('/api/vocabulary', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function patchVocabularyWord(
  id: string,
  patch: {
    bookmarked?: boolean;
    mastered?: boolean;
    incrementReview?: boolean;
  }
): Promise<{
  item: VocabularyItem;
  vocabulary: VocabularyItem[];
  stats: DashboardStats;
}> {
  return requestJson(`/api/vocabulary/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteVocabularyWord(id: string): Promise<{
  vocabulary: VocabularyItem[];
  stats: DashboardStats;
}> {
  return requestJson(`/api/vocabulary/${id}`, {
    method: 'DELETE',
  });
}

export function completeDailyDrill(drillId: string): Promise<{
  stats: DashboardStats;
  settings: UserSettings;
}> {
  return requestJson(`/api/drills/${drillId}/complete`, {
    method: 'POST',
  });
}

export function synthesizeSpeech(text: string): Promise<{
  audioBase64: string;
  mimeType: string;
}> {
  return requestJson('/api/tts', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function transcribeAudio(
  audioBase64: string,
  mimeType: string
): Promise<{ transcript: string }> {
  return requestJson('/api/transcribe', {
    method: 'POST',
    body: JSON.stringify({ audioBase64, mimeType }),
  });
}
