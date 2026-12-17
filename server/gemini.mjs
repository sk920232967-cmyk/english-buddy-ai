import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRACTICE_SCENARIOS } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '..', '.env');

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

const clientCache = new Map();
function getGenAiClient(apiKey, apiVersion) {
  const cacheKey = `${apiKey}:${apiVersion || 'v1'}`;
  if (!clientCache.has(cacheKey)) {
    clientCache.set(
      cacheKey,
      apiVersion
        ? new GoogleGenAI({ apiKey, httpOptions: { apiVersion } })
        : new GoogleGenAI({ apiKey })
    );
  }
  return clientCache.get(cacheKey);
}

const CORRECTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    suggestedTitle: {
      type: 'string',
      description: 'Short 2 to 4 word title for the topic.',
    },
    hasMistake: {
      type: 'boolean',
      description:
        'True if the message has any grammar, tense, agreement, preposition, article, word-order, or spelling mistake. False if already correct.',
    },
    correctedSentence: {
      type: 'string',
      description:
        'Grammatically corrected version preserving the original sentence structure for clean diff highlighting.',
    },
    grammarCategory: {
      type: 'string',
      enum: [
        'Past Tense',
        'Verb Tense',
        'Subject-Verb Agreement',
        'Prepositions',
        'Articles (a/an/the)',
        'Spelling',
        'Word Order',
        'Verb Form',
        'Plurals & Countability',
        'Pronouns',
        'Word Choice',
        'None',
      ],
    },
    severity: {
      type: 'string',
      enum: ['none', 'minor', 'moderate', 'major'],
    },
    explanation: {
      type: 'string',
      description: 'One concise encouraging sentence explaining the fix.',
    },
    naturalEnglish: {
      type: 'string',
      description: 'A natural, native-like everyday version of the sentence.',
    },
    assessedLevelScore: {
      type: 'integer',
      description:
        'Proficiency score from 15 to 95 (A1: 15-24, A2: 25-43, B1: 44-65, B2: 66-83, C1: 84-95).',
    },
    newVocabulary: {
      type: 'array',
      description: '1 useful English vocabulary word from this turn with Hindi meaning.',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          partOfSpeech: { type: 'string' },
          englishMeaning: { type: 'string' },
          hindiMeaning: {
            type: 'string',
            description: 'Hindi meaning in Devanagari + Roman, e.g. "अवसर (Avsar)".',
          },
          example: { type: 'string' },
        },
        required: ['word', 'partOfSpeech', 'englishMeaning', 'hindiMeaning', 'example'],
      },
    },
  },
  required: [
    'suggestedTitle',
    'hasMistake',
    'correctedSentence',
    'grammarCategory',
    'severity',
    'explanation',
    'naturalEnglish',
    'assessedLevelScore',
    'newVocabulary',
  ],
};

export function getActiveApiKey() {
  if (fs.existsSync(ENV_PATH)) {
    try {
      const envContent = fs.readFileSync(ENV_PATH, 'utf8');
      const match = envContent.match(/^GEMINI_API_KEY=(.*)$/m);
      if (match && match[1].trim()) {
        const diskKey = match[1].trim().replace(/^["']|["']$/g, '');
        process.env.GEMINI_API_KEY = diskKey;
        return diskKey;
      }
    } catch {
      // fallback to process.env
    }
  }
  const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  return key || null;
}

export function getApiKeyStatus() {
  const key = getActiveApiKey();
  if (!key) {
    return { configured: false, maskedKey: null };
  }
  const masked =
    key.length > 10
      ? `${key.slice(0, 4)}••••••••${key.slice(-4)}`
      : '••••••••';
  return { configured: true, maskedKey: masked };
}

export function saveApiKeyToEnv(newKey) {
  const trimmed = String(newKey || '').trim();
  process.env.GEMINI_API_KEY = trimmed;

  if (process.env.VERCEL) {
    return getApiKeyStatus();
  }

  let content = '';
  if (fs.existsSync(ENV_PATH)) {
    content = fs.readFileSync(ENV_PATH, 'utf8');
  }

  if (/^GEMINI_API_KEY=.*$/m.test(content)) {
    content = content.replace(/^GEMINI_API_KEY=.*$/m, `GEMINI_API_KEY=${trimmed}`);
  } else {
    content = `GEMINI_API_KEY=${trimmed}\n${content}`;
  }

  fs.writeFileSync(ENV_PATH, content, 'utf8');
  return getApiKeyStatus();
}

function buildReplySystemInstruction({ cefrLevel, proficiencyScore, scenarioId, learnerName }) {
  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === scenarioId) || PRACTICE_SCENARIOS[0];

  const levelGuidance = {
    A1: 'Use very simple everyday words and short sentences (A1-A2).',
    A2: 'Use friendly, simple everyday English (A2-B1) with clear phrasing.',
    B1: 'Use natural everyday B1 English with common conversational phrases.',
    B2: 'Use fluent B2 conversational English with natural expressions.',
    C1: 'Use natural, nuanced C1 conversational English.',
  }[cefrLevel] || 'Use simple, natural everyday English (A2-B1).';

  return `You are Maya, a warm, friendly English speaking partner talking with ${learnerName || 'a learner'}.
Scenario: ${scenario.promptContext}
Level: ${cefrLevel} (${Math.round(proficiencyScore)}/100). ${levelGuidance}

Rules:
- Reply naturally in 1 to 3 concise conversational sentences and ALWAYS end with ONE engaging follow-up question.
- Never correct grammar or mention mistakes in your reply.
- Speak in English only. EXCEPTION: if the user asks for a meaning or explanation in Hindi (e.g. "Hindi me batao", "iska matlab kya hai"), explain it clearly in simple English AND Hindi (Devanagari + Roman), then ask one friendly English follow-up question.
- Output plain conversational text only (no markdown headings or bullet lists).`;
}

function buildCorrectionInstruction() {
  return `You are an encouraging English grammar analyzer. Analyze the learner's message for grammar, tense, agreement, articles, prepositions, word order, or spelling errors.
- Keep "correctedSentence" close to the original for clean word diffing.
- If Hinglish/Hindi, set hasMistake=true, grammarCategory="Word Choice", and show the natural English equivalent in "correctedSentence" and "naturalEnglish".
- Provide a more native-like phrasing in "naturalEnglish", a 1-sentence "explanation", an integer "assessedLevelScore" (15-95), and 1 useful vocabulary word in "newVocabulary".`;
}

function formatConversationPrompt(messages, latestUserMessage) {
  const recent = (messages || []).slice(-6);
  if (recent.length === 0) return latestUserMessage;
  const lines = recent.map(
    (m) => `${m.role === 'assistant' ? 'Maya' : 'User'}: ${m.content}`
  );
  lines.push(`User: ${latestUserMessage}`);
  return `${lines.join('\n')}\n\nReply directly as Maya to the User's latest message.`;
}

export async function generatePartnerTurn({
  userMessage,
  conversation,
  settings,
  onReplyDelta,
}) {
  const apiKey = getActiveApiKey();

  if (!apiKey) {
    if (settings.offlinePracticeFallback) {
      const offline = generateOfflinePracticeTurn({ userMessage, conversation, settings });
      if (onReplyDelta) onReplyDelta(offline.reply);
      return offline;
    }
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your .env file or connect your key in Settings.'
    );
    err.statusCode = 401;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const model = ALLOWED_CHAT_MODELS.has(settings.preferredModel)
    ? settings.preferredModel
    : 'gemini-3.5-flash-lite';

  const replySystemInstruction = buildReplySystemInstruction({
    cefrLevel: settings.cefrLevel,
    proficiencyScore: settings.proficiencyScore,
    scenarioId: conversation.scenarioId,
    learnerName: settings.learnerName,
  });

  const client = getGenAiClient(apiKey);
  const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';
  const conversationPrompt = formatConversationPrompt(
    conversation.messages,
    userMessage
  );

  // Run conversational reply (streamed when callback provided) AND lean grammar analysis IN PARALLEL
  const replyPromise = (async () => {
    if (onReplyDelta) {
      const stream = await client.interactions.create({
        model,
        system_instruction: replySystemInstruction,
        input: conversationPrompt,
        generation_config: {
          thinking_level: thinkingLevel,
          max_output_tokens: 200,
        },
        store: false,
        stream: true,
      });
      let text = '';
      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          text += event.delta.text;
          onReplyDelta(event.delta.text);
        }
      }
      return text.trim();
    }

    const res = await client.interactions.create({
      model,
      system_instruction: replySystemInstruction,
      input: conversationPrompt,
      generation_config: {
        thinking_level: thinkingLevel,
        max_output_tokens: 200,
      },
      store: false,
    });
    return (res.output_text || '').trim();
  })();

  const correctionPromise = client.interactions.create({
    model: 'gemini-3.5-flash-lite',
    system_instruction: buildCorrectionInstruction(),
    input: userMessage,
    generation_config: {
      thinking_level: 'minimal',
      max_output_tokens: 300,
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: CORRECTION_JSON_SCHEMA,
    },
  });

  const [replyText, corrInteraction] = await Promise.all([
    replyPromise,
    correctionPromise,
  ]);

  if (!replyText) {
    const err = new Error('Gemini returned an empty reply. Please try again.');
    err.statusCode = 502;
    err.code = 'EMPTY_MODEL_OUTPUT';
    throw err;
  }

  let parsedCorr = null;
  const rawCorr = corrInteraction.output_text || '';
  if (rawCorr) {
    try {
      parsedCorr = JSON.parse(rawCorr);
    } catch {
      const cleaned = rawCorr.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      parsedCorr = JSON.parse(cleaned);
    }
  }

  const correction = {
    hasMistake: Boolean(parsedCorr?.hasMistake),
    originalSentence: userMessage,
    correctedSentence: parsedCorr?.correctedSentence || userMessage,
    grammarCategory: parsedCorr?.grammarCategory || 'None',
    severity: parsedCorr?.severity || 'none',
    explanation: parsedCorr?.explanation || 'Clean and clear English!',
    naturalEnglish: parsedCorr?.naturalEnglish || parsedCorr?.correctedSentence || userMessage,
    assessedLevelScore:
      typeof parsedCorr?.assessedLevelScore === 'number'
        ? parsedCorr.assessedLevelScore
        : 40,
    newVocabulary: Array.isArray(parsedCorr?.newVocabulary)
      ? parsedCorr.newVocabulary
      : [],
  };

  return {
    reply: replyText,
    suggestedTitle: parsedCorr?.suggestedTitle || conversation.title,
    correction,
    interactionId: null,
    modelUsed: model,
    mode: 'gemini',
  };
}

export async function synthesizeGeminiSpeech({ text, voice = 'Kore' }) {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is required for Gemini Studio TTS.');
    err.statusCode = 401;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: String(text).slice(0, 1200),
            annotations: [
              {
                type: 'speech_metadata',
                style: 'warm, friendly, clear conversational English partner',
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice }],
    },
  });

  const audioPart = interaction.output_audio;
  if (!audioPart?.data) {
    const err = new Error('No audio generated by Gemini TTS.');
    err.statusCode = 502;
    throw err;
  }

  return {
    audioBase64: audioPart.data,
    mimeType: audioPart.mime_type || 'audio/wav',
  };
}

export async function transcribeGeminiAudio({ audioBase64, mimeType = 'audio/webm' }) {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is required for server audio transcription.');
    err.statusCode = 401;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  // Strip codec parameters such as "audio/webm;codecs=opus" -> "audio/webm"
  const cleanMimeType =
    String(mimeType || 'audio/webm')
      .split(';')[0]
      .trim() || 'audio/webm';

  // Primary: gemini-3.5-transcribe on v1beta
  try {
    const aiBeta = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1beta' },
    });
    const interaction = await aiBeta.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'audio',
              mime_type: cleanMimeType,
              data: audioBase64,
            },
          ],
        },
      ],
    });

    const text = (interaction.output_text || '').trim();
    return { transcript: text };
  } catch (primaryErr) {
    console.warn(
      'gemini-3.5-transcribe fallback to gemini-3.5-flash-lite:',
      primaryErr?.message || primaryErr
    );
    const ai = new GoogleGenAI({ apiKey });
    const fallback = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'audio',
              mime_type: cleanMimeType,
              data: audioBase64,
            },
            {
              type: 'text',
              text: 'Transcribe the spoken words in this audio verbatim. Return ONLY the spoken words with no extra commentary. If no speech is audible, return an empty string.',
            },
          ],
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
    });
    return {
      transcript: (fallback.output_text || '').trim(),
    };
  }
}

// Built-in Offline Practice Fallback (used ONLY when GEMINI_API_KEY is absent AND user explicitly opts in)
const OFFLINE_VOCAB_POOL = [
  {
    word: 'confident',
    partOfSpeech: 'adjective',
    phonetic: '/ˈkɒn.fɪ.dənt/',
    englishMeaning: 'Feeling sure about your own ability to do things well.',
    hindiMeaning: 'आत्मविश्वासी (Aatmavishwasi)',
    example: 'Practicing every day makes me feel confident in English.',
  },
  {
    word: 'routine',
    partOfSpeech: 'noun',
    phonetic: '/ruːˈtiːn/',
    englishMeaning: 'The usual order and way in which you regularly do things.',
    hindiMeaning: 'दिनचर्या (Dincharya)',
    example: 'Morning exercise is an important part of my daily routine.',
  },
  {
    word: 'opportunity',
    partOfSpeech: 'noun',
    phonetic: '/ˌɒp.əˈtjuː.nə.ti/',
    englishMeaning: 'A good chance or situation that makes it possible to do something.',
    hindiMeaning: 'अवसर / मौका (Avsar)',
    example: 'This project is a great opportunity to learn new skills.',
  },
  {
    word: 'fascinating',
    partOfSpeech: 'adjective',
    phonetic: '/ˈfæs.ɪ.neɪ.tɪŋ/',
    englishMeaning: 'Extremely interesting and engaging.',
    hindiMeaning: 'बेहद दिलचस्प (Behad Dilchasp)',
    example: 'I watched a fascinating documentary last night.',
  },
  {
    word: 'improve',
    partOfSpeech: 'verb',
    phonetic: '/ɪmˈpruːv/',
    englishMeaning: 'To get better or make something better.',
    hindiMeaning: 'सुधार करना (Sudhaar Karna)',
    example: 'Speaking out loud helps improve your pronunciation quickly.',
  },
  {
    word: 'exhausted',
    partOfSpeech: 'adjective',
    phonetic: '/ɪɡˈzɔː.stɪd/',
    englishMeaning: 'Extremely tired after working hard.',
    hindiMeaning: 'बहुत थका हुआ (Bahut Thaka Hua)',
    example: 'I was exhausted after finishing all my college assignments.',
  },
];

function generateOfflinePracticeTurn({ userMessage, conversation }) {
  const original = userMessage.trim();
  let corrected = original;
  let hasMistake = false;
  let category = 'None';
  let severity = 'none';
  let explanation =
    'Great job! Your sentence is clear and grammatically sound. Keep expressing yourself naturally!';

  // Rule-based checks for common ESL patterns
  const rules = [
    {
      regex: /\bI\s+am\s+go\b/gi,
      testPast: /\b(yesterday|last\s+\w+|ago)\b/i,
      apply: (str, hasPast) =>
        str.replace(/\bI\s+am\s+go\b/gi, hasPast ? 'I went' : 'I am going'),
      catPast: 'Past Tense',
      catPres: 'Verb Form',
      expPast:
        'Use "I went" instead of "I am go" when talking about something that happened in the past.',
      expPres:
        'After "I am", use the -ing form ("I am going") for right now, or "I go" for regular habits.',
    },
    {
      regex: /\b(I|we|they|you|he|she)\s+(go|eat|see|buy|make|take|come|meet|do)\b(?=.*\b(yesterday|last\s+night|last\s+week|last\s+weekend|last\s+year|\d+\s+days?\s+ago)\b)/gi,
      mapVerb: {
        go: 'went',
        eat: 'ate',
        see: 'saw',
        buy: 'bought',
        make: 'made',
        take: 'took',
        come: 'came',
        meet: 'met',
        do: 'did',
      },
    },
  ];

  // 1. "I am go..."
  if (rules[0].regex.test(corrected)) {
    const hasPast = rules[0].testPast.test(corrected);
    corrected = rules[0].apply(corrected, hasPast);
    hasMistake = true;
    category = hasPast ? rules[0].catPast : rules[0].catPres;
    severity = 'moderate';
    explanation = hasPast ? rules[0].expPast : rules[0].expPres;
  }

  // 2. Present verb with yesterday / last week
  if (!hasMistake && /\b(yesterday|last\s+night|last\s+week|last\s+weekend|ago)\b/i.test(corrected)) {
    const verbMap = rules[1].mapVerb;
    const replaced = corrected.replace(
      /\b(I|we|they|you|he|she)\s+(go|eat|see|buy|make|take|come|meet|do)\b/gi,
      (_, subj, v) => `${subj} ${verbMap[v.toLowerCase()] || v}`
    );
    if (replaced !== corrected) {
      corrected = replaced;
      hasMistake = true;
      category = 'Past Tense';
      severity = 'moderate';
      explanation =
        'Because you are talking about a finished past time (like "yesterday" or "last week"), use the past-tense form of the verb.';
    }
  }

  // 3. "didn't went / didn't ate / didn't saw"
  const didntPast = [
    [/\bdidn't\s+went\b/gi, "didn't go"],
    [/\bdid\s+not\s+went\b/gi, 'did not go'],
    [/\bdidn't\s+ate\b/gi, "didn't eat"],
    [/\bdidn't\s+saw\b/gi, "didn't see"],
    [/\bdidn't\s+came\b/gi, "didn't come"],
    [/\bdidn't\s+knew\b/gi, "didn't know"],
  ];
  for (const [rx, rep] of didntPast) {
    if (rx.test(corrected)) {
      corrected = corrected.replace(rx, rep);
      hasMistake = true;
      category = 'Past Tense';
      severity = 'moderate';
      explanation =
        'After "didn\'t" (did not), always use the base verb (like "go" or "eat"), because "did" already shows the past tense.';
    }
  }

  // 4. Subject-verb agreement ("he don't", "she have", "my friend like")
  const svaFixes = [
    [/\b(he|she|it)\s+don't\b/gi, (_, s) => `${s} doesn't`],
    [/\b(he|she|it)\s+have\b/gi, (_, s) => `${s} has`],
    [/\bmy\s+(friend|brother|sister|father|mother|teacher)\s+don't\b/gi, (_, n) => `my ${n} doesn't`],
  ];
  for (const [rx, rep] of svaFixes) {
    if (rx.test(corrected)) {
      corrected = corrected.replace(rx, rep);
      hasMistake = true;
      category = 'Subject-Verb Agreement';
      severity = 'moderate';
      explanation =
        'With singular subjects like "he", "she", or "my friend", use "doesn\'t" or "has".';
    }
  }

  // 5. Common prepositions & idioms
  const prepFixes = [
    [/\bmarried\s+with\b/gi, 'married to', 'Prepositions', 'In English, we say "married to someone", not "married with".'],
    [/\bdiscuss\s+about\b/gi, 'discuss', 'Prepositions', 'The verb "discuss" already means "talk about", so you don\'t need "about" after it.'],
    [/\blooking\s+forward\s+to\s+meet\b/gi, 'looking forward to meeting', 'Verb Form', 'Use an -ing verb ("meeting") after "looking forward to".'],
    [/\ban\s+university\b/gi, 'a university', 'Articles (a/an/the)', 'Use "a" before "university" because it begins with a "yoo" consonant sound.'],
    [/\binformations\b/gi, 'information', 'Plurals & Countability', '"Information" is an uncountable noun in English, so it never takes an "-s".'],
    [/\bchildrens\b/gi, 'children', 'Plurals & Countability', '"Children" is already the plural of "child", so no "-s" is needed.'],
  ];
  for (const [rx, rep, cat, exp] of prepFixes) {
    if (rx.test(corrected)) {
      corrected = corrected.replace(rx, rep);
      hasMistake = true;
      category = cat;
      severity = 'minor';
      explanation = exp;
    }
  }

  // Capitalize standalone "i" and leading character if needed
  if (/\bi\b/.test(corrected)) {
    corrected = corrected.replace(/\bi\b/g, 'I');
    if (!hasMistake) {
      hasMistake = true;
      category = 'Spelling';
      severity = 'minor';
      explanation = 'Always capitalize the pronoun "I" in English.';
    }
  }
  if (corrected.length > 0 && /^[a-z]/.test(corrected)) {
    corrected = corrected[0].toUpperCase() + corrected.slice(1);
  }
  if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
    corrected = `${corrected}.`;
  }

  const naturalEnglish = hasMistake
    ? `${corrected} It felt really good!`
    : `${corrected} I really enjoyed it.`;

  // Pick 2 relevant vocab items deterministically rotated by turn count
  const offset = (conversation.messages?.length || 0) % OFFLINE_VOCAB_POOL.length;
  const vocab1 = OFFLINE_VOCAB_POOL[offset];
  const vocab2 = OFFLINE_VOCAB_POOL[(offset + 1) % OFFLINE_VOCAB_POOL.length];

  // Contextual friendly reply
  const lower = original.toLowerCase();
  let reply =
    "That sounds really interesting! Tell me more about it — what was your favorite part, and how did you feel afterward?";
  if (lower.includes('college') || lower.includes('class') || lower.includes('study')) {
    reply =
      "Oh, that's nice! What did you do at college? Did you have an interesting lecture or spend time with your friends?";
  } else if (lower.includes('coffee') || lower.includes('tea') || lower.includes('food') || lower.includes('eat')) {
    reply =
      "Yum, that sounds delicious! Do you usually prefer going out to cafés, or do you enjoy making things at home?";
  } else if (lower.includes('work') || lower.includes('job') || lower.includes('interview') || lower.includes('project')) {
    reply =
      "That sounds like meaningful work! What part of your work or project excites you the most right now?";
  } else if (lower.includes('movie') || lower.includes('music') || lower.includes('book') || lower.includes('watch')) {
    reply =
      "Oh, I love that! What kind of stories or genres do you usually enjoy the most in your free time?";
  } else if (lower.includes('hello') || lower.includes('hi ') || lower === 'hi' || lower.includes('hey')) {
    reply =
      "Hey! So happy to chat with you today! How has your day been going so far? Anything fun planned?";
  }

  return {
    reply,
    suggestedTitle:
      corrected.replace(/[.!?]+$/, '').split(/\s+/).slice(0, 5).join(' ') ||
      conversation.title,
    correction: {
      hasMistake,
      originalSentence: original,
      correctedSentence: corrected,
      grammarCategory: category,
      severity,
      explanation,
      naturalEnglish,
      assessedLevelScore: hasMistake ? 35 : 46,
      newVocabulary: [vocab1, vocab2],
    },
    interactionId: null,
    modelUsed: 'offline-practice-tutor',
    mode: 'offline-fallback',
  };
}
