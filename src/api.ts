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

export type ChatTurnResponse = {
  conversation: ConversationDetail;
  conversations: ConversationSummary[];
  settings: UserSettings;
  stats: DashboardStats;
  vocabulary: VocabularyItem[];
  latestCorrection: CorrectionData;
  modelUsed: string;
  mode: string;
};

export type ChatContextPayload = {
  scenarioId?: string;
  title?: string;
  history?: {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    correction: CorrectionData | null;
    createdAt: string;
  }[];
};

export function sendChatMessage(
  conversationId: string,
  message: string,
  context?: ChatContextPayload
): Promise<ChatTurnResponse> {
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

export async function sendChatMessageStream(
  conversationId: string,
  message: string,
  context: ChatContextPayload | undefined,
  callbacks: {
    onCorrection?: (correction: CorrectionData) => void;
    onDelta: (chunk: string) => void;
  }
): Promise<ChatTurnResponse> {
  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId,
      message,
      scenarioId: context?.scenarioId,
      title: context?.title,
      history: context?.history,
    }),
  });

  if (!res.ok || !res.body) {
    return sendChatMessage(conversationId, message, context);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalPayload: ChatTurnResponse | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex = buffer.indexOf('\n\n');
    while (sepIndex !== -1) {
      const rawEvent = buffer.slice(0, sepIndex).trim();
      buffer = buffer.slice(sepIndex + 2);
      sepIndex = buffer.indexOf('\n\n');

      if (!rawEvent.startsWith('data:')) continue;
      const jsonStr = rawEvent.slice(5).trim();
      if (!jsonStr) continue;

      const parsed = JSON.parse(jsonStr);
      if (parsed.type === 'correction' && parsed.correction) {
        callbacks.onCorrection?.(parsed.correction as CorrectionData);
      } else if (parsed.type === 'delta' && parsed.text) {
        callbacks.onDelta(parsed.text);
      } else if (parsed.type === 'done' && parsed.payload) {
        finalPayload = parsed.payload as ChatTurnResponse;
      } else if (parsed.type === 'error') {
        throw new ApiRequestError(
          parsed.error || 'Unable to reach Gemini AI right now.',
          parsed.status || 500,
          parsed.code || 'GEMINI_API_ERROR'
        );
      }
    }
  }

  if (!finalPayload) {
    throw new ApiRequestError('Incomplete stream from server.', 502, 'STREAM_INCOMPLETE');
  }
  return finalPayload;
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
