import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.VERCEL
  ? '/tmp/english-buddy-data'
  : path.resolve(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'fluentflow.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function todayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function scoreToCefr(score) {
  if (score < 22) return 'A1';
  if (score < 44) return 'A2';
  if (score < 66) return 'B1';
  if (score < 84) return 'B2';
  return 'C1';
}

export const PRACTICE_SCENARIOS = [
  {
    id: 'free-talk',
    title: 'Everyday Free Talk',
    category: 'Casual',
    level: 'A2–B1',
    icon: 'MessageCircle',
    description: 'Relaxed daily conversation about your day, hobbies, friends, and life.',
    openingGreeting:
      "Hey there! I'm Maya, your English speaking partner. How is your day going so far? Tell me something interesting you did recently!",
    promptContext:
      'Casual everyday friendly conversation. Keep things warm, natural, and curious about their daily life, interests, and routines.',
  },
  {
    id: 'college-campus',
    title: 'College & Campus Life',
    category: 'Daily Life',
    level: 'A2',
    icon: 'GraduationCap',
    description: 'Practice talking about classes, professors, exams, projects, and campus friends.',
    openingGreeting:
      "Hi! Ready to chat about college life? Tell me about your classes or what you did on campus recently!",
    promptContext:
      'Talking about college, university classes, assignments, campus hangouts, and future career goals.',
  },
  {
    id: 'coffee-shop',
    title: 'Ordering at a Café',
    category: 'Roleplay',
    level: 'A2',
    icon: 'Coffee',
    description: 'Roleplay ordering drinks, asking about menu items, and making small talk with a barista.',
    openingGreeting:
      "Welcome to Sunrise Café! Good morning! What can I get started for you today — maybe a hot coffee or something cold?",
    promptContext:
      'Roleplay as a friendly barista at Sunrise Café. Take their order naturally, ask follow-up questions about size, milk, snacks, and make friendly small talk.',
  },
  {
    id: 'job-interview',
    title: 'Job Interview Prep',
    category: 'Career',
    level: 'B1–B2',
    icon: 'Briefcase',
    description: 'Build confidence answering interview questions clearly and professionally.',
    openingGreeting:
      "Hello and welcome! Thanks for joining this interview today. Let's start with an easy one — could you tell me a little bit about yourself and what kind of work excites you?",
    promptContext:
      'Roleplay as a supportive, realistic hiring manager conducting a friendly job interview. Ask realistic follow-up questions based on their background and projects.',
  },
  {
    id: 'travel-airport',
    title: 'Travel & Airport Check-in',
    category: 'Travel',
    level: 'A2–B1',
    icon: 'Plane',
    description: 'Practice checking in at the airport, asking for directions, and exploring a new city.',
    openingGreeting:
      "Good afternoon! Welcome to the international check-in desk. Where are you flying to today, and is this trip for vacation or work?",
    promptContext:
      'Roleplay travel and airport check-in, asking about their destination, luggage, seat preference, and travel plans.',
  },
  {
    id: 'weekend-stories',
    title: 'Past Tense Storytelling',
    category: 'Grammar Focus',
    level: 'A2–B1',
    icon: 'Calendar',
    description: 'Master past-tense verbs naturally by sharing stories about yesterday or last weekend.',
    openingGreeting:
      "Hey! Let's talk about the past few days. What did you do yesterday or over the last weekend? Did anything fun happen?",
    promptContext:
      'Encourage the user to talk about past events (yesterday, last weekend, childhood memories, recent trips) so they naturally practice past tense verbs.',
  },
];

export const DAILY_DRILLS = [
  {
    id: 'drill-1',
    category: 'Past Tense',
    level: 'A2',
    incorrect: 'I am go to the market yesterday evening.',
    options: [
      'I went to the market yesterday evening.',
      'I was go to the market yesterday evening.',
      'I have went to the market yesterday evening.',
    ],
    correctAnswer: 'I went to the market yesterday evening.',
    explanation: 'When you mention a finished past time like "yesterday evening", use the simple past verb "went" without "am".',
  },
  {
    id: 'drill-2',
    category: 'Prepositions',
    level: 'A2',
    incorrect: 'She is married with a software engineer.',
    options: [
      'She is married to a software engineer.',
      'She is married by a software engineer.',
      'She is married for a software engineer.',
    ],
    correctAnswer: 'She is married to a software engineer.',
    explanation: 'In English, we always say "married to someone", not "married with someone".',
  },
  {
    id: 'drill-3',
    category: 'Subject-Verb Agreement',
    level: 'A2',
    incorrect: 'My friend don’t like spicy food very much.',
    options: [
      "My friend doesn't like spicy food very much.",
      "My friend don't likes spicy food very much.",
      "My friend isn't like spicy food very much.",
    ],
    correctAnswer: "My friend doesn't like spicy food very much.",
    explanation: 'For a singular subject ("My friend" = he/she), use "doesn\'t" + base verb ("like").',
  },
  {
    id: 'drill-4',
    category: 'Verb Form',
    level: 'B1',
    incorrect: 'I am looking forward to meet you next week.',
    options: [
      'I am looking forward to meeting you next week.',
      'I am look forward to meet you next week.',
      'I looking forward for meeting you next week.',
    ],
    correctAnswer: 'I am looking forward to meeting you next week.',
    explanation: 'In "look forward to", "to" is a preposition, so it is followed by an -ing verb ("meeting").',
  },
  {
    id: 'drill-5',
    category: 'Articles (a/an/the)',
    level: 'A2',
    incorrect: 'He wants to buy an university textbook today.',
    options: [
      'He wants to buy a university textbook today.',
      'He wants to buy an universities textbook today.',
      'He wants to buy university textbook today.',
    ],
    correctAnswer: 'He wants to buy a university textbook today.',
    explanation: 'Use "a" before "university" because it starts with a consonant "yoo" (/juː/) sound, not a vowel sound.',
  },
];

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      learner_name TEXT NOT NULL DEFAULT 'Learner',
      cefr_level TEXT NOT NULL DEFAULT 'A2',
      adaptive_level INTEGER NOT NULL DEFAULT 1,
      proficiency_score REAL NOT NULL DEFAULT 36.0,
      preferred_model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
      voice_engine TEXT NOT NULL DEFAULT 'browser',
      gemini_voice TEXT NOT NULL DEFAULT 'Kore',
      auto_speak INTEGER NOT NULL DEFAULT 0,
      speech_rate REAL NOT NULL DEFAULT 0.95,
      daily_goal_messages INTEGER NOT NULL DEFAULT 10,
      show_hindi_meanings INTEGER NOT NULL DEFAULT 1,
      offline_practice_fallback INTEGER NOT NULL DEFAULT 0,
      theme TEXT NOT NULL DEFAULT 'dark',
      streak_days INTEGER NOT NULL DEFAULT 1,
      last_practice_date TEXT
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      scenario_id TEXT NOT NULL DEFAULT 'free-talk',
      topic_label TEXT NOT NULL DEFAULT 'Everyday Free Talk',
      cefr_level TEXT NOT NULL DEFAULT 'A2',
      gemini_interaction_id TEXT,
      message_count INTEGER NOT NULL DEFAULT 0,
      mistake_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      correction_json TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vocabulary (
      id TEXT PRIMARY KEY,
      word TEXT NOT NULL UNIQUE COLLATE NOCASE,
      part_of_speech TEXT NOT NULL DEFAULT 'word',
      phonetic TEXT NOT NULL DEFAULT '',
      english_meaning TEXT NOT NULL,
      hindi_meaning TEXT NOT NULL,
      example_sentence TEXT NOT NULL,
      conversation_id TEXT,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      mastered INTEGER NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS grammar_mistakes (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      message_id TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'moderate',
      original_sentence TEXT NOT NULL,
      corrected_sentence TEXT NOT NULL,
      explanation TEXT NOT NULL,
      natural_english TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_stats (
      date TEXT PRIMARY KEY,
      messages_sent INTEGER NOT NULL DEFAULT 0,
      mistakes_corrected INTEGER NOT NULL DEFAULT 0,
      clean_messages INTEGER NOT NULL DEFAULT 0,
      vocab_learned INTEGER NOT NULL DEFAULT 0,
      drills_completed INTEGER NOT NULL DEFAULT 0,
      completed_drills_json TEXT NOT NULL DEFAULT '[]',
      proficiency_snapshot REAL NOT NULL DEFAULT 36.0
    );
  `);

  const settingsRow = db.prepare('SELECT id FROM user_settings WHERE id = 1').get();
  if (!settingsRow) {
    const defaultModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    db.prepare(`
      INSERT INTO user_settings (
        id, learner_name, cefr_level, adaptive_level, proficiency_score,
        preferred_model, voice_engine, gemini_voice, auto_speak, speech_rate,
        daily_goal_messages, show_hindi_meanings, offline_practice_fallback,
        theme, streak_days, last_practice_date
      ) VALUES (1, 'Learner', 'A2', 1, 36.0, ?, 'browser', 'Kore', 0, 0.95, 10, 1, 0, 'dark', 1, ?)
    `).run(defaultModel, todayDateStr());
  }

  // Seed initial active conversation + one sample completed turn if DB is completely empty
  const convCount = db.prepare('SELECT COUNT(*) AS count FROM conversations').get().count;
  if (convCount === 0) {
    seedInitialData();
  }
}

function seedInitialData() {
  const now = new Date();
  const sampleTime1 = new Date(now.getTime() - 1000 * 60 * 45).toISOString();
  const sampleTime2 = new Date(now.getTime() - 1000 * 60 * 44).toISOString();
  const sampleTime3 = new Date(now.getTime() - 1000 * 60 * 43).toISOString();
  const activeTime = now.toISOString();

  // 1. Sample conversation demonstrating the exact user example in history
  const sampleConvId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO conversations (
      id, title, scenario_id, topic_label, cefr_level,
      gemini_interaction_id, message_count, mistake_count, created_at, updated_at
    ) VALUES (?, ?, 'college-campus', 'College & Campus Life', 'A2', NULL, 3, 1, ?, ?)
  `).run(sampleConvId, 'College Day Story (Sample)', sampleTime1, sampleTime3);

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'assistant', ?, NULL, ?)
  `).run(
    crypto.randomUUID(),
    sampleConvId,
    "Hi! Ready to chat about college life? Tell me about your classes or what you did on campus recently!",
    sampleTime1
  );

  const sampleUserMsgId = crypto.randomUUID();
  const sampleCorrection = {
    hasMistake: true,
    originalSentence: 'I am go to college yesterday.',
    correctedSentence: 'I went to college yesterday.',
    grammarCategory: 'Past Tense',
    severity: 'moderate',
    explanation: 'Use "went" instead of "am go" because "yesterday" refers to an action completed in the past.',
    naturalEnglish: 'I went to college yesterday. It was a really good day!',
    newVocabulary: [
      {
        word: 'campus',
        partOfSpeech: 'noun',
        phonetic: '/ˈkæm.pəs/',
        englishMeaning: 'The buildings and grounds of a college or university.',
        hindiMeaning: 'महाविद्यालय परिसर (Mahavidyalaya Parisar)',
        example: 'We walked around the college campus after lunch.',
      },
      {
        word: 'lecture',
        partOfSpeech: 'noun',
        phonetic: '/ˈlek.tʃər/',
        englishMeaning: 'An educational talk given to students in a college class.',
        hindiMeaning: 'व्याख्यान / क्लास (Vyakhyaan)',
        example: 'Our morning lecture on computer science was fascinating.',
      },
    ],
  };

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'user', ?, ?, ?)
  `).run(
    sampleUserMsgId,
    sampleConvId,
    'I am go to college yesterday.',
    JSON.stringify(sampleCorrection),
    sampleTime2
  );

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'assistant', ?, NULL, ?)
  `).run(
    crypto.randomUUID(),
    sampleConvId,
    "Oh, that's nice! What did you do at college yesterday? Did you have any interesting classes or hang out with friends?",
    sampleTime3
  );

  db.prepare(`
    INSERT INTO grammar_mistakes (
      id, conversation_id, message_id, category, severity,
      original_sentence, corrected_sentence, explanation, natural_english, created_at
    ) VALUES (?, ?, ?, 'Past Tense', 'moderate', ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    sampleConvId,
    sampleUserMsgId,
    sampleCorrection.originalSentence,
    sampleCorrection.correctedSentence,
    sampleCorrection.explanation,
    sampleCorrection.naturalEnglish,
    sampleTime2
  );

  for (const vocab of sampleCorrection.newVocabulary) {
    db.prepare(`
      INSERT OR IGNORE INTO vocabulary (
        id, word, part_of_speech, phonetic, english_meaning,
        hindi_meaning, example_sentence, conversation_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      vocab.word,
      vocab.partOfSpeech,
      vocab.phonetic,
      vocab.englishMeaning,
      vocab.hindiMeaning,
      vocab.example,
      sampleConvId,
      sampleTime2
    );
  }

  const today = todayDateStr();
  db.prepare(`
    INSERT OR IGNORE INTO daily_stats (
      date, messages_sent, mistakes_corrected, clean_messages, vocab_learned, drills_completed, completed_drills_json, proficiency_snapshot
    ) VALUES (?, 1, 1, 0, 2, 0, '[]', 36.0)
  `).run(today);

  // 2. Fresh active conversation ready for the user immediately
  createNewConversation('free-talk', activeTime);
}

export function createNewConversation(scenarioId = 'free-talk', customNowIso = null) {
  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === scenarioId) || PRACTICE_SCENARIOS[0];
  const settings = getSettings();
  const nowIso = customNowIso || new Date().toISOString();
  const convId = crypto.randomUUID();

  db.prepare(`
    INSERT INTO conversations (
      id, title, scenario_id, topic_label, cefr_level,
      gemini_interaction_id, message_count, mistake_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, NULL, 1, 0, ?, ?)
  `).run(
    convId,
    scenario.title,
    scenario.id,
    scenario.title,
    settings.cefr_level,
    nowIso,
    nowIso
  );

  const greetingMsgId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'assistant', ?, NULL, ?)
  `).run(greetingMsgId, convId, scenario.openingGreeting, nowIso);

  return getConversationWithMessages(convId);
}

export function getSettings() {
  const row = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
  return {
    learnerName: row.learner_name,
    cefrLevel: row.cefr_level,
    adaptiveLevel: Boolean(row.adaptive_level),
    proficiencyScore: Number(row.proficiency_score.toFixed(1)),
    preferredModel: row.preferred_model,
    voiceEngine: row.voice_engine,
    geminiVoice: row.gemini_voice,
    autoSpeak: Boolean(row.auto_speak),
    speechRate: row.speech_rate,
    dailyGoalMessages: row.daily_goal_messages,
    showHindiMeanings: Boolean(row.show_hindi_meanings),
    offlinePracticeFallback: Boolean(row.offline_practice_fallback),
    theme: row.theme,
    streakDays: row.streak_days,
    lastPracticeDate: row.last_practice_date,
    cefr_level: row.cefr_level,
  };
}

export function updateSettings(patch) {
  const current = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
  const next = {
    learner_name: patch.learnerName ?? current.learner_name,
    cefr_level: patch.cefrLevel ?? current.cefr_level,
    adaptive_level:
      patch.adaptiveLevel !== undefined
        ? patch.adaptiveLevel
          ? 1
          : 0
        : current.adaptive_level,
    preferred_model: patch.preferredModel ?? current.preferred_model,
    voice_engine: patch.voiceEngine ?? current.voice_engine,
    gemini_voice: patch.geminiVoice ?? current.gemini_voice,
    auto_speak:
      patch.autoSpeak !== undefined ? (patch.autoSpeak ? 1 : 0) : current.auto_speak,
    speech_rate: patch.speechRate ?? current.speech_rate,
    daily_goal_messages: patch.dailyGoalMessages ?? current.daily_goal_messages,
    show_hindi_meanings:
      patch.showHindiMeanings !== undefined
        ? patch.showHindiMeanings
          ? 1
          : 0
        : current.show_hindi_meanings,
    offline_practice_fallback:
      patch.offlinePracticeFallback !== undefined
        ? patch.offlinePracticeFallback
          ? 1
          : 0
        : current.offline_practice_fallback,
    theme: patch.theme ?? current.theme,
  };

  db.prepare(`
    UPDATE user_settings SET
      learner_name = ?,
      cefr_level = ?,
      adaptive_level = ?,
      preferred_model = ?,
      voice_engine = ?,
      gemini_voice = ?,
      auto_speak = ?,
      speech_rate = ?,
      daily_goal_messages = ?,
      show_hindi_meanings = ?,
      offline_practice_fallback = ?,
      theme = ?
    WHERE id = 1
  `).run(
    next.learner_name,
    next.cefr_level,
    next.adaptive_level,
    next.preferred_model,
    next.voice_engine,
    next.gemini_voice,
    next.auto_speak,
    next.speech_rate,
    next.daily_goal_messages,
    next.show_hindi_meanings,
    next.offline_practice_fallback,
    next.theme
  );

  return getSettings();
}

export function listConversations() {
  const rows = db
    .prepare(`
      SELECT
        c.*,
        (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
      FROM conversations c
      ORDER BY c.updated_at DESC
    `)
    .all();

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    scenarioId: r.scenario_id,
    topicLabel: r.topic_label,
    cefrLevel: r.cefr_level,
    messageCount: r.message_count,
    mistakeCount: r.mistake_count,
    lastMessage: r.last_message || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function getConversationWithMessages(conversationId) {
  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ?')
    .get(conversationId);
  if (!conv) return null;

  const msgRows = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(conversationId);

  const messages = msgRows.map((m) => ({
    id: m.id,
    conversationId: m.conversation_id,
    role: m.role,
    content: m.content,
    correction: m.correction_json ? JSON.parse(m.correction_json) : null,
    createdAt: m.created_at,
  }));

  return {
    id: conv.id,
    title: conv.title,
    scenarioId: conv.scenario_id,
    topicLabel: conv.topic_label,
    cefrLevel: conv.cefr_level,
    geminiInteractionId: conv.gemini_interaction_id,
    messageCount: conv.message_count,
    mistakeCount: conv.mistake_count,
    createdAt: conv.created_at,
    updatedAt: conv.updated_at,
    messages,
  };
}

/**
 * Ensures a conversation exists in the local SQLite store (critical for
 * stateless serverless containers where /tmp resets on cold starts).
 */
export function ensureConversationExists({
  conversationId,
  scenarioId = 'free-talk',
  title,
  history = [],
}) {
  const existing = getConversationWithMessages(conversationId);
  if (existing) return existing;

  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === scenarioId) || PRACTICE_SCENARIOS[0];
  const settings = getSettings();
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO conversations (
      id, title, scenario_id, topic_label, cefr_level,
      gemini_interaction_id, message_count, mistake_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, NULL, ?, 0, ?, ?)
  `).run(
    conversationId,
    title || scenario.title,
    scenario.id,
    scenario.title,
    settings.cefr_level,
    Array.isArray(history) && history.length > 0 ? history.length : 1,
    nowIso,
    nowIso
  );

  if (Array.isArray(history) && history.length > 0) {
    history.forEach((m, idx) => {
      const ts = new Date(Date.now() - (history.length - idx) * 1000).toISOString();
      db.prepare(`
        INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        m.id || crypto.randomUUID(),
        conversationId,
        m.role === 'user' ? 'user' : 'assistant',
        String(m.content || ''),
        m.correction ? JSON.stringify(m.correction) : null,
        m.createdAt || ts
      );
    });
  } else {
    db.prepare(`
      INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
      VALUES (?, ?, 'assistant', ?, NULL, ?)
    `).run(crypto.randomUUID(), conversationId, scenario.openingGreeting, nowIso);
  }

  return getConversationWithMessages(conversationId);
}

export function clearConversationMessages(conversationId) {
  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ?')
    .get(conversationId);
  if (!conv) return null;

  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === conv.scenario_id) || PRACTICE_SCENARIOS[0];
  const nowIso = new Date().toISOString();

  db.prepare('DELETE FROM messages WHERE conversation_id = ?').run(conversationId);
  db.prepare('DELETE FROM grammar_mistakes WHERE conversation_id = ?').run(conversationId);

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'assistant', ?, NULL, ?)
  `).run(crypto.randomUUID(), conversationId, scenario.openingGreeting, nowIso);

  db.prepare(`
    UPDATE conversations
    SET gemini_interaction_id = NULL,
        message_count = 1,
        mistake_count = 0,
        title = ?,
        updated_at = ?
    WHERE id = ?
  `).run(scenario.title, nowIso, conversationId);

  return getConversationWithMessages(conversationId);
}

export function deleteConversation(conversationId) {
  db.prepare('DELETE FROM conversations WHERE id = ?').run(conversationId);
  const remaining = listConversations();
  if (remaining.length === 0) {
    return createNewConversation('free-talk');
  }
  return getConversationWithMessages(remaining[0].id);
}

export function recordTurn({
  conversationId,
  userMessage,
  aiReply,
  correction,
  newInteractionId,
  suggestedTitle,
}) {
  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ?')
    .get(conversationId);
  if (!conv) throw new Error('Conversation not found');

  const userTimestamp = new Date().toISOString();
  const aiTimestamp = new Date(Date.now() + 15).toISOString();
  const userMsgId = crypto.randomUUID();
  const aiMsgId = crypto.randomUUID();

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'user', ?, ?, ?)
  `).run(userMsgId, conversationId, userMessage, JSON.stringify(correction), userTimestamp);

  db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, correction_json, created_at)
    VALUES (?, ?, 'assistant', ?, NULL, ?)
  `).run(aiMsgId, conversationId, aiReply, aiTimestamp);

  const hasMistake = Boolean(correction?.hasMistake);
  if (hasMistake) {
    db.prepare(`
      INSERT INTO grammar_mistakes (
        id, conversation_id, message_id, category, severity,
        original_sentence, corrected_sentence, explanation, natural_english, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      conversationId,
      userMsgId,
      correction.grammarCategory || 'Grammar & Phrasing',
      correction.severity || 'moderate',
      correction.originalSentence || userMessage,
      correction.correctedSentence || userMessage,
      correction.explanation || '',
      correction.naturalEnglish || correction.correctedSentence || userMessage,
      userTimestamp
    );
  }

  let newVocabInserted = 0;
  if (Array.isArray(correction?.newVocabulary)) {
    for (const v of correction.newVocabulary) {
      if (!v?.word || !v?.englishMeaning) continue;
      const info = db
        .prepare(`
          INSERT OR IGNORE INTO vocabulary (
            id, word, part_of_speech, phonetic, english_meaning,
            hindi_meaning, example_sentence, conversation_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          crypto.randomUUID(),
          String(v.word).trim(),
          v.partOfSpeech || 'word',
          v.phonetic || '',
          v.englishMeaning,
          v.hindiMeaning || '',
          v.example || '',
          conversationId,
          userTimestamp
        );
      if (info.changes > 0) {
        newVocabInserted += 1;
      }
    }
  }

  // Update adaptive proficiency score & streak
  const settingsRow = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
  let nextScore = settingsRow.proficiency_score;
  const wordCount = userMessage.trim().split(/\s+/).filter(Boolean).length;

  if (typeof correction?.assessedLevelScore === 'number') {
    // Smooth exponential moving average + bonus for clean multi-word sentences
    const cleanBonus = !hasMistake && wordCount >= 5 ? 0.7 : hasMistake ? -0.15 : 0.25;
    nextScore = nextScore * 0.88 + correction.assessedLevelScore * 0.12 + cleanBonus;
  } else {
    nextScore += !hasMistake && wordCount >= 4 ? 0.6 : 0.15;
  }
  nextScore = Math.max(12, Math.min(98, nextScore));

  const nextCefr = settingsRow.adaptive_level
    ? scoreToCefr(nextScore)
    : settingsRow.cefr_level;

  const today = todayDateStr();
  let nextStreak = settingsRow.streak_days || 1;
  if (settingsRow.last_practice_date && settingsRow.last_practice_date !== today) {
    const prev = new Date(`${settingsRow.last_practice_date}T00:00:00`);
    const curr = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) nextStreak += 1;
    else if (diffDays > 1) nextStreak = 1;
  }

  db.prepare(`
    UPDATE user_settings
    SET proficiency_score = ?,
        cefr_level = ?,
        streak_days = ?,
        last_practice_date = ?
    WHERE id = 1
  `).run(nextScore, nextCefr, nextStreak, today);

  // Update daily stats
  db.prepare(`
    INSERT INTO daily_stats (
      date, messages_sent, mistakes_corrected, clean_messages, vocab_learned, drills_completed, completed_drills_json, proficiency_snapshot
    ) VALUES (?, 1, ?, ?, ?, 0, '[]', ?)
    ON CONFLICT(date) DO UPDATE SET
      messages_sent = messages_sent + 1,
      mistakes_corrected = mistakes_corrected + excluded.mistakes_corrected,
      clean_messages = clean_messages + excluded.clean_messages,
      vocab_learned = vocab_learned + excluded.vocab_learned,
      proficiency_snapshot = excluded.proficiency_snapshot
  `).run(
    today,
    hasMistake ? 1 : 0,
    hasMistake ? 0 : 1,
    newVocabInserted,
    nextScore
  );

  // Auto-title conversation on first user message if still using default title
  let nextTitle = conv.title;
  if (conv.message_count <= 1 && suggestedTitle) {
    nextTitle = suggestedTitle.slice(0, 48);
  }

  db.prepare(`
    UPDATE conversations
    SET title = ?,
        cefr_level = ?,
        gemini_interaction_id = ?,
        message_count = message_count + 2,
        mistake_count = mistake_count + ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    nextTitle,
    nextCefr,
    newInteractionId || conv.gemini_interaction_id,
    hasMistake ? 1 : 0,
    aiTimestamp,
    conversationId
  );

  return {
    conversation: getConversationWithMessages(conversationId),
    settings: getSettings(),
  };
}

export function listVocabulary() {
  return db
    .prepare('SELECT * FROM vocabulary ORDER BY bookmarked DESC, created_at DESC')
    .all()
    .map((v) => ({
      id: v.id,
      word: v.word,
      partOfSpeech: v.part_of_speech,
      phonetic: v.phonetic,
      englishMeaning: v.english_meaning,
      hindiMeaning: v.hindi_meaning,
      exampleSentence: v.example_sentence,
      conversationId: v.conversation_id,
      bookmarked: Boolean(v.bookmarked),
      mastered: Boolean(v.mastered),
      reviewCount: v.review_count,
      createdAt: v.created_at,
    }));
}

export function updateVocabularyItem(id, patch) {
  const row = db.prepare('SELECT * FROM vocabulary WHERE id = ?').get(id);
  if (!row) return null;
  const bookmarked =
    patch.bookmarked !== undefined ? (patch.bookmarked ? 1 : 0) : row.bookmarked;
  const mastered =
    patch.mastered !== undefined ? (patch.mastered ? 1 : 0) : row.mastered;
  const reviewCount =
    patch.incrementReview ? row.review_count + 1 : row.review_count;

  db.prepare(`
    UPDATE vocabulary
    SET bookmarked = ?, mastered = ?, review_count = ?
    WHERE id = ?
  `).run(bookmarked, mastered, reviewCount, id);

  return listVocabulary().find((item) => item.id === id);
}

export function addCustomVocabulary({
  word,
  partOfSpeech = 'word',
  phonetic = '',
  englishMeaning,
  hindiMeaning = '',
  exampleSentence = '',
}) {
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO vocabulary (
      id, word, part_of_speech, phonetic, english_meaning,
      hindi_meaning, example_sentence, bookmarked, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(word) DO UPDATE SET
      english_meaning = excluded.english_meaning,
      hindi_meaning = CASE WHEN excluded.hindi_meaning != '' THEN excluded.hindi_meaning ELSE vocabulary.hindi_meaning END,
      example_sentence = CASE WHEN excluded.example_sentence != '' THEN excluded.example_sentence ELSE vocabulary.example_sentence END
  `).run(
    id,
    word.trim(),
    partOfSpeech,
    phonetic,
    englishMeaning,
    hindiMeaning,
    exampleSentence,
    nowIso
  );
  return listVocabulary();
}

export function deleteVocabularyItem(id) {
  db.prepare('DELETE FROM vocabulary WHERE id = ?').run(id);
  return listVocabulary();
}

export function recordDrillCompletion(drillId) {
  const today = todayDateStr();
  const settings = getSettings();
  let row = db.prepare('SELECT * FROM daily_stats WHERE date = ?').get(today);
  if (!row) {
    db.prepare(`
      INSERT INTO daily_stats (
        date, messages_sent, mistakes_corrected, clean_messages, vocab_learned, drills_completed, completed_drills_json, proficiency_snapshot
      ) VALUES (?, 0, 0, 0, 0, 0, '[]', ?)
    `).run(today, settings.proficiencyScore);
    row = db.prepare('SELECT * FROM daily_stats WHERE date = ?').get(today);
  }

  const completed = JSON.parse(row.completed_drills_json || '[]');
  if (!completed.includes(drillId)) {
    completed.push(drillId);
    const nextScore = Math.min(98, settings.proficiencyScore + 0.5);
    db.prepare(`
      UPDATE daily_stats
      SET drills_completed = ?, completed_drills_json = ?, proficiency_snapshot = ?
      WHERE date = ?
    `).run(completed.length, JSON.stringify(completed), nextScore, today);

    db.prepare('UPDATE user_settings SET proficiency_score = ?, cefr_level = ? WHERE id = 1').run(
      nextScore,
      settings.adaptiveLevel ? scoreToCefr(nextScore) : settings.cefrLevel
    );
  }

  return getDashboardStats();
}

export function getDashboardStats() {
  const settings = getSettings();
  const totalConversations = db
    .prepare('SELECT COUNT(*) AS count FROM conversations')
    .get().count;
  const totalUserMessages = db
    .prepare("SELECT COUNT(*) AS count FROM messages WHERE role = 'user'")
    .get().count;
  const totalMistakesCorrected = db
    .prepare('SELECT COUNT(*) AS count FROM grammar_mistakes')
    .get().count;
  const totalVocabLearned = db
    .prepare('SELECT COUNT(*) AS count FROM vocabulary')
    .get().count;
  const masteredVocabCount = db
    .prepare('SELECT COUNT(*) AS count FROM vocabulary WHERE mastered = 1')
    .get().count;

  const commonMistakes = db
    .prepare(`
      SELECT category, COUNT(*) AS count
      FROM grammar_mistakes
      GROUP BY category
      ORDER BY count DESC
      LIMIT 8
    `)
    .all();

  const recentMistakes = db
    .prepare(`
      SELECT gm.*, c.title AS conversation_title
      FROM grammar_mistakes gm
      LEFT JOIN conversations c ON c.id = gm.conversation_id
      ORDER BY gm.created_at DESC
      LIMIT 25
    `)
    .all()
    .map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      conversationTitle: m.conversation_title || 'Conversation',
      category: m.category,
      severity: m.severity,
      originalSentence: m.original_sentence,
      correctedSentence: m.corrected_sentence,
      explanation: m.explanation,
      naturalEnglish: m.natural_english,
      createdAt: m.created_at,
    }));

  const today = todayDateStr();
  const todayRow = db
    .prepare('SELECT * FROM daily_stats WHERE date = ?')
    .get(today) || {
    date: today,
    messages_sent: 0,
    mistakes_corrected: 0,
    clean_messages: 0,
    vocab_learned: 0,
    drills_completed: 0,
    completed_drills_json: '[]',
    proficiency_snapshot: settings.proficiencyScore,
  };

  // Build 7-day history timeline
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
    const row = db.prepare('SELECT * FROM daily_stats WHERE date = ?').get(key);
    last7Days.push({
      date: key,
      dayLabel: label,
      messagesSent: row ? row.messages_sent : 0,
      mistakesCorrected: row ? row.mistakes_corrected : 0,
      cleanMessages: row ? row.clean_messages : 0,
      vocabLearned: row ? row.vocab_learned : 0,
      proficiency: row
        ? Number(row.proficiency_snapshot.toFixed(1))
        : Number(settings.proficiencyScore.toFixed(1)),
    });
  }

  const accuracyRate =
    totalUserMessages > 0
      ? Math.max(
          0,
          Math.round(
            ((totalUserMessages - totalMistakesCorrected) / totalUserMessages) * 100
          )
        )
      : 100;

  return {
    totalConversations,
    totalUserMessages,
    totalMistakesCorrected,
    totalVocabLearned,
    masteredVocabCount,
    accuracyRate,
    proficiencyScore: settings.proficiencyScore,
    cefrLevel: settings.cefrLevel,
    streakDays: settings.streakDays,
    dailyGoalMessages: settings.dailyGoalMessages,
    today: {
      date: todayRow.date,
      messagesSent: todayRow.messages_sent,
      mistakesCorrected: todayRow.mistakes_corrected,
      cleanMessages: todayRow.clean_messages,
      vocabLearned: todayRow.vocab_learned,
      drillsCompleted: todayRow.drills_completed,
      completedDrills: JSON.parse(todayRow.completed_drills_json || '[]'),
    },
    commonMistakes,
    recentMistakes,
    last7Days,
  };
}
