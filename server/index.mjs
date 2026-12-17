import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  initDb,
  getSettings,
  updateSettings,
  listConversations,
  getConversationWithMessages,
  ensureConversationExists,
  createNewConversation,
  clearConversationMessages,
  deleteConversation,
  recordTurn,
  listVocabulary,
  updateVocabularyItem,
  addCustomVocabulary,
  deleteVocabularyItem,
  getDashboardStats,
  recordDrillCompletion,
  PRACTICE_SCENARIOS,
  DAILY_DRILLS,
} from './db.mjs';
import {
  getApiKeyStatus,
  saveApiKeyToEnv,
  generatePartnerTurn,
  synthesizeGeminiSpeech,
  transcribeGeminiAudio,
} from './gemini.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

initDb();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Health & Initial Bootstrap Endpoint
app.get('/api/bootstrap', (_req, res) => {
  try {
    const settings = getSettings();
    const conversations = listConversations();
    const activeConversation =
      conversations.length > 0
        ? getConversationWithMessages(conversations[0].id)
        : createNewConversation('free-talk');
    const stats = getDashboardStats();
    const vocabulary = listVocabulary();
    const apiKeyStatus = getApiKeyStatus();

    res.json({
      settings,
      apiKeyStatus,
      conversations: listConversations(),
      activeConversation,
      stats,
      vocabulary,
      scenarios: PRACTICE_SCENARIOS,
      dailyDrills: DAILY_DRILLS,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load application state.' });
  }
});

// Settings & Secure Server-Side API Key Management
app.get('/api/settings', (_req, res) => {
  res.json({
    settings: getSettings(),
    apiKeyStatus: getApiKeyStatus(),
  });
});

app.put('/api/settings', (req, res) => {
  try {
    const updated = updateSettings(req.body || {});
    res.json({
      settings: updated,
      apiKeyStatus: getApiKeyStatus(),
    });
  } catch (err) {
    console.error('Settings update error:', err);
    res.status(400).json({ error: 'Could not update settings.' });
  }
});

app.post('/api/settings/api-key', (req, res) => {
  try {
    const { apiKey } = req.body || {};
    if (typeof apiKey !== 'string') {
      return res.status(400).json({ error: 'apiKey string is required.' });
    }
    const status = saveApiKeyToEnv(apiKey);
    res.json({ apiKeyStatus: status });
  } catch (err) {
    console.error('Save API key error:', err);
    res.status(500).json({ error: 'Failed to save API key to server .env file.' });
  }
});

// Conversations CRUD
app.get('/api/conversations', (_req, res) => {
  res.json({ conversations: listConversations() });
});

app.post('/api/conversations', (req, res) => {
  try {
    const { scenarioId = 'free-talk' } = req.body || {};
    const conversation = createNewConversation(scenarioId);
    res.status(201).json({
      conversation,
      conversations: listConversations(),
      stats: getDashboardStats(),
    });
  } catch (err) {
    console.error('Create conversation error:', err);
    res.status(500).json({ error: 'Could not start a new conversation.' });
  }
});

app.get('/api/conversations/:id', (req, res) => {
  const conv = getConversationWithMessages(req.params.id);
  if (!conv) {
    return res.status(404).json({ error: 'Conversation not found.' });
  }
  res.json({ conversation: conv });
});

app.post('/api/conversations/:id/clear', (req, res) => {
  const cleared = clearConversationMessages(req.params.id);
  if (!cleared) {
    return res.status(404).json({ error: 'Conversation not found.' });
  }
  res.json({
    conversation: cleared,
    conversations: listConversations(),
    stats: getDashboardStats(),
  });
});

app.delete('/api/conversations/:id', (req, res) => {
  const nextActive = deleteConversation(req.params.id);
  res.json({
    activeConversation: nextActive,
    conversations: listConversations(),
    stats: getDashboardStats(),
  });
});

// Main Chat + Live Grammar Correction Turn
app.post('/api/chat', async (req, res) => {
  try {
    const { conversationId, message, scenarioId, title, history } = req.body || {};
    if (!conversationId || !message || !String(message).trim()) {
      return res.status(400).json({ error: 'Please enter a message to send.' });
    }

    const cleanMessage = String(message).trim();
    const conversation = ensureConversationExists({
      conversationId,
      scenarioId,
      title,
      history,
    });

    const settings = getSettings();
    const aiTurn = await generatePartnerTurn({
      userMessage: cleanMessage,
      conversation,
      settings,
    });

    const saved = recordTurn({
      conversationId,
      userMessage: cleanMessage,
      aiReply: aiTurn.reply,
      correction: aiTurn.correction,
      newInteractionId: aiTurn.interactionId,
      suggestedTitle: aiTurn.suggestedTitle,
    });

    res.json({
      conversation: saved.conversation,
      conversations: listConversations(),
      settings: saved.settings,
      stats: getDashboardStats(),
      vocabulary: listVocabulary(),
      latestCorrection: aiTurn.correction,
      modelUsed: aiTurn.modelUsed,
      mode: aiTurn.mode,
    });
  } catch (err) {
    console.error('Chat API error:', err);
    const status =
      err?.statusCode ||
      err?.status ||
      (String(err?.message || '').includes('429') ? 429 : 500);

    let friendlyMessage =
      err?.message || 'Unable to reach Gemini AI right now. Please try again.';
    if (
      String(friendlyMessage).includes('API_KEY_INVALID') ||
      String(friendlyMessage).includes('API key not valid')
    ) {
      friendlyMessage =
        'Your Gemini API key appears invalid. Please check GEMINI_API_KEY in Settings or your .env file.';
    } else if (status === 429) {
      friendlyMessage =
        'Gemini API rate limit reached. Please wait a few seconds and send your message again.';
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: friendlyMessage,
      code: err?.code || 'GEMINI_API_ERROR',
    });
  }
});

// Streaming Chat + Parallel Live Grammar Correction (SSE)
app.post('/api/chat/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const writeEvent = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const { conversationId, message, scenarioId, title, history } = req.body || {};
    if (!conversationId || !message || !String(message).trim()) {
      writeEvent({ type: 'error', error: 'Please enter a message to send.', code: 'BAD_REQUEST' });
      return res.end();
    }

    const cleanMessage = String(message).trim();
    const conversation = ensureConversationExists({
      conversationId,
      scenarioId,
      title,
      history,
    });

    const settings = getSettings();
    const aiTurn = await generatePartnerTurn({
      userMessage: cleanMessage,
      conversation,
      settings,
      onCorrectionReady: (correction) => {
        writeEvent({ type: 'correction', correction });
      },
      onReplyDelta: (chunk) => {
        writeEvent({ type: 'delta', text: chunk });
      },
    });

    const saved = recordTurn({
      conversationId,
      userMessage: cleanMessage,
      aiReply: aiTurn.reply,
      correction: aiTurn.correction,
      newInteractionId: aiTurn.interactionId,
      suggestedTitle: aiTurn.suggestedTitle,
    });

    writeEvent({
      type: 'done',
      payload: {
        conversation: saved.conversation,
        conversations: listConversations(),
        settings: saved.settings,
        stats: getDashboardStats(),
        vocabulary: listVocabulary(),
        latestCorrection: aiTurn.correction,
        modelUsed: aiTurn.modelUsed,
        mode: aiTurn.mode,
      },
    });
    res.end();
  } catch (err) {
    console.error('Chat stream error:', err);
    const status =
      err?.statusCode ||
      err?.status ||
      (String(err?.message || '').includes('429') ? 429 : 500);

    let friendlyMessage =
      err?.message || 'Unable to reach Gemini AI right now. Please try again.';
    if (
      String(friendlyMessage).includes('API_KEY_INVALID') ||
      String(friendlyMessage).includes('API key not valid')
    ) {
      friendlyMessage =
        'Your Gemini API key appears invalid. Please check GEMINI_API_KEY in Settings or your .env file.';
    } else if (status === 429) {
      friendlyMessage =
        'Gemini API rate limit reached. Please wait a few seconds and send your message again.';
    }

    writeEvent({
      type: 'error',
      error: friendlyMessage,
      code: err?.code || 'GEMINI_API_ERROR',
      status,
    });
    res.end();
  }
});

// Gemini TTS & Audio Transcription
app.post('/api/tts', async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'Text is required for voice synthesis.' });
    }
    const settings = getSettings();
    const result = await synthesizeGeminiSpeech({
      text: String(text).trim(),
      voice: settings.geminiVoice || 'Kore',
    });
    res.json(result);
  } catch (err) {
    console.error('Gemini TTS error:', err);
    res.status(err?.statusCode || 500).json({
      error: err?.message || 'Gemini voice synthesis failed.',
      code: err?.code || 'TTS_ERROR',
    });
  }
});

app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType } = req.body || {};
    if (!audioBase64) {
      return res.status(400).json({ error: 'audioBase64 is required.' });
    }
    const result = await transcribeGeminiAudio({ audioBase64, mimeType });
    res.json(result);
  } catch (err) {
    console.error('Gemini Transcribe error:', err);
    res.status(err?.statusCode || 500).json({
      error: err?.message || 'Audio transcription failed.',
      code: err?.code || 'TRANSCRIBE_ERROR',
    });
  }
});

// Vocabulary Endpoints
app.get('/api/vocabulary', (_req, res) => {
  res.json({ vocabulary: listVocabulary() });
});

app.post('/api/vocabulary', (req, res) => {
  const { word, englishMeaning } = req.body || {};
  if (!word || !englishMeaning) {
    return res
      .status(400)
      .json({ error: 'Word and English meaning are required.' });
  }
  const vocabulary = addCustomVocabulary(req.body);
  res.status(201).json({
    vocabulary,
    stats: getDashboardStats(),
  });
});

app.patch('/api/vocabulary/:id', (req, res) => {
  const item = updateVocabularyItem(req.params.id, req.body || {});
  if (!item) {
    return res.status(404).json({ error: 'Vocabulary word not found.' });
  }
  res.json({
    item,
    vocabulary: listVocabulary(),
    stats: getDashboardStats(),
  });
});

app.delete('/api/vocabulary/:id', (req, res) => {
  const vocabulary = deleteVocabularyItem(req.params.id);
  res.json({
    vocabulary,
    stats: getDashboardStats(),
  });
});

// Progress & Daily Drills
app.get('/api/stats', (_req, res) => {
  res.json({ stats: getDashboardStats() });
});

app.post('/api/drills/:id/complete', (req, res) => {
  const stats = recordDrillCompletion(req.params.id);
  res.json({
    stats,
    settings: getSettings(),
  });
});

// Serve static frontend in production (non-Vercel standalone server)
if (!process.env.VERCEL) {
  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3001;
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`English Buddy AI Backend running at http://127.0.0.1:${PORT}`);
  });
}

export default app;
