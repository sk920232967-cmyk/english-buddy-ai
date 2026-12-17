export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface VocabularySuggestion {
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  englishMeaning: string;
  hindiMeaning: string;
  example: string;
}

export interface HelpingVerbTranslation {
  verb: string;
  matchedText?: string;
  usage: string;
  hindiMeaning: string;
  explanation?: string;
}

export interface CorrectionData {
  hasMistake: boolean;
  originalSentence: string;
  correctedSentence: string;
  grammarCategory: string;
  severity: 'none' | 'minor' | 'moderate' | 'major';
  explanation: string;
  naturalEnglish: string;
  assessedLevelScore?: number;
  newVocabulary: VocabularySuggestion[];
  helpingVerbs?: HelpingVerbTranslation[];
  fullHindiTranslation?: string;
  helpingVerbGrammarSummary?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  correction: CorrectionData | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  scenarioId: string;
  topicLabel: string;
  cefrLevel: CefrLevel;
  messageCount: number;
  mistakeCount: number;
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  id: string;
  title: string;
  scenarioId: string;
  topicLabel: string;
  cefrLevel: CefrLevel;
  geminiInteractionId?: string | null;
  messageCount: number;
  mistakeCount: number;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserSettings {
  learnerName: string;
  cefrLevel: CefrLevel;
  adaptiveLevel: boolean;
  proficiencyScore: number;
  preferredModel: string;
  voiceEngine: 'browser' | 'gemini';
  geminiVoice: string;
  autoSpeak: boolean;
  speechRate: number;
  dailyGoalMessages: number;
  showHindiMeanings: boolean;
  offlinePracticeFallback: boolean;
  theme: 'dark' | 'light';
  streakDays: number;
  lastPracticeDate: string | null;
}

export interface ApiKeyStatus {
  configured: boolean;
  maskedKey: string | null;
}

export interface VocabularyItem {
  id: string;
  word: string;
  partOfSpeech: string;
  phonetic: string;
  englishMeaning: string;
  hindiMeaning: string;
  exampleSentence: string;
  conversationId: string | null;
  bookmarked: boolean;
  mastered: boolean;
  reviewCount: number;
  createdAt: string;
}

export interface MistakeRecord {
  id: string;
  conversationId: string;
  conversationTitle: string;
  category: string;
  severity: string;
  originalSentence: string;
  correctedSentence: string;
  explanation: string;
  naturalEnglish: string;
  createdAt: string;
}

export interface DayStatPoint {
  date: string;
  dayLabel: string;
  messagesSent: number;
  mistakesCorrected: number;
  cleanMessages: number;
  vocabLearned: number;
  proficiency: number;
}

export interface DashboardStats {
  totalConversations: number;
  totalUserMessages: number;
  totalMistakesCorrected: number;
  totalVocabLearned: number;
  masteredVocabCount: number;
  accuracyRate: number;
  proficiencyScore: number;
  cefrLevel: CefrLevel;
  streakDays: number;
  dailyGoalMessages: number;
  today: {
    date: string;
    messagesSent: number;
    mistakesCorrected: number;
    cleanMessages: number;
    vocabLearned: number;
    drillsCompleted: number;
    completedDrills: string[];
  };
  commonMistakes: { category: string; count: number }[];
  recentMistakes: MistakeRecord[];
  last7Days: DayStatPoint[];
}

export interface PracticeScenario {
  id: string;
  title: string;
  category: string;
  level: string;
  icon: string;
  description: string;
  openingGreeting: string;
  promptContext: string;
}

export interface DailyDrill {
  id: string;
  category: string;
  level: string;
  incorrect: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface BootstrapPayload {
  settings: UserSettings;
  apiKeyStatus: ApiKeyStatus;
  conversations: ConversationSummary[];
  activeConversation: ConversationDetail;
  stats: DashboardStats;
  vocabulary: VocabularyItem[];
  scenarios: PracticeScenario[];
  dailyDrills: DailyDrill[];
}

export type ActiveTab =
  | 'home'
  | 'chat'
  | 'voice'
  | 'vocabulary'
  | 'grammar'
  | 'progress'
  | 'history'
  | 'settings';
