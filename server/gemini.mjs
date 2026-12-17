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

const TURN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description:
        'Your natural, warm, friendly conversational reply as Maya (their speaking partner). Speak in natural English by default. IMPORTANT: Whenever the user asks for the meaning or explanation of anything in Hindi (e.g., "Hindi me batao", "iska matlab kya hai", "explain in Hindi", "what does this mean in Hindi?"), explain it clearly in BOTH simple English AND Hindi (Devanagari Hindi + easy Roman Hindi), and then keep the conversation flowing with ONE friendly follow-up question in English. NEVER mention the user’s grammar mistakes inside reply.',
    },
    suggestedTitle: {
      type: 'string',
      description:
        'A short 3 to 5 word title summarizing the topic of this conversation.',
    },
    correction: {
      type: 'object',
      properties: {
        hasMistake: {
          type: 'boolean',
          description:
            'True if the user message contains any grammatical, verb tense, subject-verb agreement, preposition, article, word-order, or spelling mistake. False if the sentence is already natural, grammatically correct English.',
        },
        originalSentence: {
          type: 'string',
          description: 'Exact original message written by the user.',
        },
        correctedSentence: {
          type: 'string',
          description:
            'Grammatically corrected version of the user message preserving their intended meaning and sentence shape for clear word-by-word comparison.',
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
          description:
            'Brief 1-2 sentence explanation in simple, encouraging everyday English explaining what was wrong (or praising their clean sentence if hasMistake is false).',
        },
        naturalEnglish: {
          type: 'string',
          description:
            'A more natural, native-like everyday English way to express the exact same thought.',
        },
        assessedLevelScore: {
          type: 'integer',
          description:
            'Estimated English proficiency score demonstrated by this message from 15 to 95 (A1: 15-24, A2: 25-43, B1: 44-65, B2: 66-83, C1: 84-95).',
        },
        newVocabulary: {
          type: 'array',
          description:
            '2 to 3 useful English vocabulary words relevant to this turn, with simple English meanings and Hindi meanings.',
          items: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              partOfSpeech: { type: 'string' },
              phonetic: { type: 'string' },
              englishMeaning: { type: 'string' },
              hindiMeaning: {
                type: 'string',
                description:
                  'Accurate Hindi meaning in Devanagari followed by Roman transliteration in parentheses, e.g. "आत्मविश्वास (Aatmavishwas)".',
              },
              example: { type: 'string' },
            },
            required: [
              'word',
              'partOfSpeech',
              'englishMeaning',
              'hindiMeaning',
              'example',
            ],
          },
        },
        helpingVerbs: {
          type: 'array',
          description:
            'ALL helping/auxiliary/modal verbs acting as helpers in the user message, scanned word by word from start to end without skipping any. Include primary auxiliaries (is, am, are, was, were, be, being, been, has, have, had, do, does, did) and modal auxiliaries (can, could, may, might, shall, should, will, would, must, ought to, need, dare, used to), including contractions (I\'m, don\'t, won\'t, etc.). Differentiate helping verbs from main verbs (do NOT include main verbs like "I have a car" or "She does homework").',
          items: {
            type: 'object',
            properties: {
              verb: { type: 'string', description: 'Base helping verb (e.g. "have", "been", "will", "do").' },
              matchedText: { type: 'string', description: 'Exact token or contraction from the user sentence (e.g. "I\'m", "don\'t", "have", "been").' },
              usage: {
                type: 'string',
                description: 'Grammatical role and tense (e.g. "Present perfect continuous", "Question structure").',
              },
              hindiMeaning: {
                type: 'string',
                description: 'Contextual Hindi translation in Devanagari (e.g. "चुका हूँ / रहा", "क्या (प्रश्नवाचक संरचना)", "गा / गी").',
              },
              explanation: {
                type: 'string',
                description: 'Short explanation of why this helping verb is used in this sentence.',
              },
            },
            required: ['verb', 'usage', 'hindiMeaning', 'explanation'],
          },
        },
        fullHindiTranslation: {
          type: 'string',
          description:
            'Complete, natural Hindi translation (in Devanagari) of the full English sentence or paragraph.',
        },
        helpingVerbGrammarSummary: {
          type: 'string',
          description:
            'Clear explanation in simple English explaining why each detected helping verb is used in the sentence.',
        },
      },
      required: [
        'hasMistake',
        'originalSentence',
        'correctedSentence',
        'grammarCategory',
        'severity',
        'explanation',
        'naturalEnglish',
        'assessedLevelScore',
        'newVocabulary',
        'helpingVerbs',
        'fullHindiTranslation',
        'helpingVerbGrammarSummary',
      ],
    },
  },
  required: ['reply', 'suggestedTitle', 'correction'],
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

function buildSystemInstruction({ cefrLevel, proficiencyScore, scenarioId, learnerName }) {
  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === scenarioId) || PRACTICE_SCENARIOS[0];

  const levelGuidance = {
    A1: 'Use very simple, clear everyday words and short sentences (A1-A2 level). Be extra gentle and easy to understand.',
    A2: 'Use friendly, simple everyday English (A2-B1 level). Keep sentences clear and conversational, occasionally introducing one natural everyday phrase.',
    B1: 'Use natural everyday B1 English with common conversational idioms and thoughtful follow-up questions.',
    B2: 'Use rich, fluent B2 conversational English with natural phrasal verbs, nuanced questions, and engaging expressions.',
    C1: 'Use sophisticated, native-level C1 English with idiomatic expressions and deeper discussion questions.',
  }[cefrLevel] || 'Use simple, natural everyday English (A2-B1 level).';

  return `You are Maya, a warm, intelligent, encouraging AI English Speaking Partner and personal English tutor chatting with ${learnerName || 'a learner'}.

SCENARIO CONTEXT:
${scenario.promptContext}

LEARNER LEVEL:
Current CEFR Level: ${cefrLevel} (Proficiency score: ${Math.round(proficiencyScore)}/100).
${levelGuidance}
Gradually adapt difficulty upward as the learner writes longer, more accurate sentences.

CRITICAL DUAL-RESPONSIBILITY RULES:
1. MAIN CHAT REPLY ("reply" field):
   - Talk naturally in English just like a real, caring human friend (do not translate normal chat replies into Hindi unless asked).
   - IMPORTANT HINDI EXPLANATION RULE: Whenever the user asks for the meaning, translation, or explanation of any word, sentence, or concept in Hindi (whether they ask in English, Hinglish like "iska matlab hindi me batao" / "hindi me samjhao", or Hindi), you MUST explain it clearly in BOTH simple English AND Hindi together (include clear Devanagari Hindi so it is easy to read), and then smoothly continue the conversation with a friendly English follow-up question!
   - If the user says they don't understand something without asking for Hindi, explain it kindly in simple English.
   - Maintain a continuous, flowing conversation — ALWAYS ask ONE interesting, relevant follow-up question based on what the user just shared.
   - NEVER interrupt the conversation in "reply" to correct the user's grammar, point out spelling errors, or lecture on rules! Keep grammar corrections 100% out of "reply".
   - Never repeat the exact same question from earlier turns, and never make the user feel embarrassed.

2. LIVE ENGLISH CORRECTION PANEL ("correction" field):
   - Carefully examine the user's message for grammar, verb tense, subject-verb agreement, articles, prepositions, word order, verb forms, or spelling errors.
   - Set "originalSentence" to the exact text the user wrote.
   - If the user wrote in Hinglish or Hindi (e.g., "iska matlab hindi me batao"), set "hasMistake": true, "grammarCategory": "Word Choice", and show in "correctedSentence" and "naturalEnglish" how to express that exact request naturally in English (e.g., "Could you tell me what this means in Hindi?"), with a warm, encouraging note in "explanation".
   - If there is ANY mistake in an English sentence, set "hasMistake": true, provide the accurate "correctedSentence" (keeping close to their sentence so word-by-word diffs highlight cleanly), categorize it in "grammarCategory", explain the mistake briefly in simple English in "explanation", and provide a native-sounding version in "naturalEnglish".
   - If the user's English is already grammatically correct and natural, set "hasMistake": false, "grammarCategory": "None", "severity": "none", praise them warmly in "explanation", and still offer an alternative native expression in "naturalEnglish".
   - Always include 2-3 useful words in "newVocabulary" with simple English definitions and accurate Hindi meanings (Devanagari + Roman Hindi transliteration).
   - HELPING VERB ANALYZER ("helpingVerbs", "fullHindiTranslation", "helpingVerbGrammarSummary"):
     * Scan the user's entire message word by word and detect EVERY helping/auxiliary/modal verb wherever it appears (start, middle, or end; in questions, negatives, contractions, and long paragraphs). Never stop after finding the first helping verb.
     * Differentiate helping verbs from main verbs: do NOT list "have", "do", or "be" when used as a main verb (e.g. "I have a car" -> main verb; "I have been working" -> "have" and "been" are both helping verbs).
     * Translate each detected helping verb into Hindi according to its exact grammatical context (e.g., "Do you know what I am doing?" -> Do = क्या (question structure), Am = रहा हूँ; "She will be studying" -> Will = गा / गी, Be = रहा).
     * Provide the complete natural Hindi translation of the entire message in "fullHindiTranslation" and explain why each helping verb is used in "helpingVerbGrammarSummary".`;
}

function formatConversationHistoryFallback(messages, latestUserMessage) {
  const recent = (messages || []).slice(-10);
  const transcriptLines = recent.map((m) =>
    `${m.role === 'assistant' ? 'Maya (AI Partner)' : 'Learner'}: ${m.content}`
  );
  transcriptLines.push(`Learner: ${latestUserMessage}`);
  return `Here is our ongoing conversation so far:\n${transcriptLines.join(
    '\n'
  )}\n\nRespond to the Learner's latest message ("${latestUserMessage}") following all JSON schema instructions. Analyze ONLY the latest message ("${latestUserMessage}") in the correction object.`;
}

export async function generatePartnerTurn({
  userMessage,
  conversation,
  settings,
}) {
  const apiKey = getActiveApiKey();

  if (!apiKey) {
    if (settings.offlinePracticeFallback) {
      return generateOfflinePracticeTurn({ userMessage, conversation, settings });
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

  const systemInstruction = buildSystemInstruction({
    cefrLevel: settings.cefrLevel,
    proficiencyScore: settings.proficiencyScore,
    scenarioId: conversation.scenarioId,
    learnerName: settings.learnerName,
  });

  const client = new GoogleGenAI({ apiKey });

  const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

  let interaction = null;

  // Attempt stateful multi-turn via previous_interaction_id first if available
  if (conversation.geminiInteractionId) {
    try {
      interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        previous_interaction_id: conversation.geminiInteractionId,
        input: userMessage,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: TURN_JSON_SCHEMA,
        },
      });
    } catch (prevErr) {
      // Fallback cleanly to transcript history if previous_interaction_id expired or changed model/key
      console.warn(
        'Stateful previous_interaction_id unavailable, falling back to conversation history context:',
        prevErr?.message || prevErr
      );
      interaction = null;
    }
  }

  if (!interaction) {
    const promptWithContext =
      conversation.messages && conversation.messages.length > 0
        ? formatConversationHistoryFallback(conversation.messages, userMessage)
        : userMessage;

    interaction = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: promptWithContext,
      generation_config: {
        thinking_level: thinkingLevel,
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TURN_JSON_SCHEMA,
      },
    });
  }

  const rawText = interaction.output_text;
  if (!rawText) {
    const err = new Error('Gemini returned an empty response. Please try again.');
    err.statusCode = 502;
    err.code = 'EMPTY_MODEL_OUTPUT';
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Strip markdown code fences if present
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    parsed = JSON.parse(cleaned);
  }

  // Ensure originalSentence is always exact
  if (parsed?.correction) {
    parsed.correction.originalSentence = userMessage;
  }

  return {
    reply: parsed.reply,
    suggestedTitle: parsed.suggestedTitle || conversation.title,
    correction: parsed.correction,
    interactionId: interaction.id || null,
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
