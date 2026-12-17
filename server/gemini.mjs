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

const VALID_GRAMMAR_CATEGORIES = new Set([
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

function buildUnifiedFastInstruction({ cefrLevel, proficiencyScore, scenarioId, learnerName }) {
  const scenario =
    PRACTICE_SCENARIOS.find((s) => s.id === scenarioId) || PRACTICE_SCENARIOS[0];

  const levelGuidance = {
    A1: 'Use very simple everyday words and short sentences (A1-A2).',
    A2: 'Use friendly, simple everyday English (A2-B1) with clear phrasing.',
    B1: 'Use natural everyday B1 English with common conversational phrases.',
    B2: 'Use fluent B2 conversational English with natural expressions.',
    C1: 'Use natural, nuanced C1 conversational English.',
  }[cefrLevel] || 'Use simple, natural everyday English (A2-B1).';

  return `You are Maya, a warm English speaking partner and silent tutor for ${learnerName || 'a learner'}.
Scenario: ${scenario.promptContext}
Level: ${cefrLevel} (${Math.round(proficiencyScore)}/100). ${levelGuidance}

Output EXACTLY these 5 tagged sections in this exact order (do not add markdown fences or extra labels):
FIX: <yes or no — "yes" if the user's latest message has ANY grammar, tense, agreement, preposition, article, spelling, or Hinglish mistake; "no" if already correct English>
CORR: <grammatically corrected version of the user's latest message, keeping close to their wording; if Hinglish/Hindi, write the natural English question/sentence>
NAT: <more natural, native-like everyday English version of the user's latest message>
REPLY: <Maya's warm, natural 1-2 sentence reply ending with ONE follow-up question. NEVER mention or correct grammar mistakes in REPLY. Speak English only, EXCEPT if the user explicitly asks for meaning/explanation in Hindi (e.g. "Hindi me batao"), explain in BOTH simple English AND Hindi (Devanagari + Roman), then ask one English follow-up question.>
META: <One category from: Past Tense, Verb Tense, Subject-Verb Agreement, Prepositions, Articles (a/an/the), Spelling, Word Order, Verb Form, Plurals & Countability, Pronouns, Word Choice, None> | <Score 15-95> | <Brief 1-sentence reason> | <1 useful vocab word> | <partOfSpeech> | <short English meaning> | <Hindi Devanagari + Roman>`;
}

function formatConversationPrompt(messages, latestUserMessage) {
  const recent = (messages || []).slice(-6);
  if (recent.length === 0) return `User: ${latestUserMessage}`;
  const lines = recent.map(
    (m) => `${m.role === 'assistant' ? 'Maya' : 'User'}: ${m.content}`
  );
  lines.push(`User: ${latestUserMessage}`);
  return `${lines.join('\n')}\n\nAnalyze ONLY the User's latest message ("${latestUserMessage}") in FIX/CORR/NAT/META, and reply naturally as Maya in REPLY.`;
}

function parseEarlyCorrectionHeader(headerText, userMessage) {
  const fixMatch = headerText.match(/^FIX:\s*(yes|no|true|false)/im);
  const corrMatch = headerText.match(/^CORR:\s*(.+)$/im);
  const natMatch = headerText.match(/^NAT:\s*(.+)$/im);

  const corrected = (corrMatch?.[1] || userMessage).trim();
  const natural = (natMatch?.[1] || corrected).trim();
  const hasMistake = fixMatch
    ? /^(yes|true)$/i.test(fixMatch[1])
    : corrected.toLowerCase() !== userMessage.trim().toLowerCase();

  return {
    hasMistake,
    originalSentence: userMessage,
    correctedSentence: corrected,
    grammarCategory: hasMistake ? 'Grammar' : 'None',
    severity: hasMistake ? 'moderate' : 'none',
    explanation: hasMistake
      ? 'Updated to natural, grammatically accurate English.'
      : 'Clean and natural English!',
    naturalEnglish: natural,
    assessedLevelScore: hasMistake ? 38 : 50,
    newVocabulary: [],
  };
}

function parseFullTaggedOutput(fullText, userMessage, fallbackTitle) {
  const replyStartIdx = fullText.search(/(?:^|\n)REPLY:\s*/i);
  const metaMatch = fullText.match(/(?:^|\n)META:\s*([\s\S]*)$/i);

  const headerPart = replyStartIdx >= 0 ? fullText.slice(0, replyStartIdx) : fullText;
  const baseCorr = parseEarlyCorrectionHeader(headerPart, userMessage);

  let reply = '';
  if (replyStartIdx >= 0) {
    const afterReplyTag = fullText
      .slice(replyStartIdx)
      .replace(/^(?:\n)?REPLY:\s*/i, '');
    const metaStartInReply = afterReplyTag.search(/\nMETA:\s*/i);
    reply =
      metaStartInReply >= 0
        ? afterReplyTag.slice(0, metaStartInReply).trim()
        : afterReplyTag.trim();
  }

  if (!reply) {
    // Fallback if model replied conversationally without tags
    reply = fullText.replace(/^(FIX|CORR|NAT|META):.*$/gim, '').trim();
  }

  if (metaMatch?.[1]) {
    const parts = metaMatch[1].split('|').map((p) => p.trim());
    const rawCat = parts[0] || '';
    const parsedCat = VALID_GRAMMAR_CATEGORIES.has(rawCat)
      ? rawCat
      : baseCorr.hasMistake
      ? 'Verb Tense'
      : 'None';
    const rawScore = Number.parseInt(parts[1] || '', 10);
    const explanation = parts[2] || baseCorr.explanation;
    const vocabWord = parts[3];
    const vocabPos = parts[4] || 'word';
    const vocabEng = parts[5] || '';
    const vocabHindi = parts[6] || '';

    baseCorr.grammarCategory = parsedCat;
    baseCorr.explanation = explanation;
    if (!Number.isNaN(rawScore) && rawScore >= 10 && rawScore <= 100) {
      baseCorr.assessedLevelScore = rawScore;
    }
    if (vocabWord && vocabEng) {
      baseCorr.newVocabulary = [
        {
          word: vocabWord,
          partOfSpeech: vocabPos,
          phonetic: '',
          englishMeaning: vocabEng,
          hindiMeaning: vocabHindi,
          example: baseCorr.naturalEnglish,
        },
      ];
    }
  }

  const cleanTitle =
    baseCorr.correctedSentence
      .replace(/[.!?]+$/, '')
      .split(/\s+/)
      .slice(0, 4)
      .join(' ') || fallbackTitle;

  return {
    reply,
    suggestedTitle: cleanTitle,
    correction: baseCorr,
  };
}

export async function generatePartnerTurn({
  userMessage,
  conversation,
  settings,
  onCorrectionReady,
  onReplyDelta,
}) {
  const apiKey = getActiveApiKey();

  if (!apiKey) {
    if (settings.offlinePracticeFallback) {
      const offline = generateOfflinePracticeTurn({ userMessage, conversation, settings });
      if (onCorrectionReady) onCorrectionReady(offline.correction);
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

  const systemInstruction = buildUnifiedFastInstruction({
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

  let fullText = '';

  if (onReplyDelta || onCorrectionReady) {
    const stream = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: conversationPrompt,
      generation_config: {
        thinking_level: thinkingLevel,
        max_output_tokens: 260,
      },
      store: false,
      stream: true,
    });

    let correctionEmitted = false;
    let replyStreamOffset = -1;
    let metaReached = false;

    for await (const event of stream) {
      if (
        event.event_type === 'step.delta' &&
        event.delta?.type === 'text' &&
        event.delta.text
      ) {
        fullText += event.delta.text;

        if (!correctionEmitted) {
          const replyMatch = fullText.match(/(?:^|\n)REPLY:\s*/i);
          if (replyMatch && replyMatch.index !== undefined) {
            const headerEnd = replyMatch.index;
            const earlyCorrection = parseEarlyCorrectionHeader(
              fullText.slice(0, headerEnd),
              userMessage
            );
            correctionEmitted = true;
            onCorrectionReady?.(earlyCorrection);
            replyStreamOffset = headerEnd + replyMatch[0].length;
          }
        }

        if (correctionEmitted && !metaReached && replyStreamOffset >= 0) {
          const remaining = fullText.slice(replyStreamOffset);
          const metaIdx = remaining.search(/\nMETA:/i);
          if (metaIdx >= 0) {
            const finalChunk = remaining.slice(0, metaIdx);
            if (finalChunk) {
              onReplyDelta?.(finalChunk);
            }
            metaReached = true;
          } else {
            // Keep a small 7-char tail buffer so "\nMETA:" is never leaked mid-chunk
            const safeLen = Math.max(0, remaining.length - 7);
            if (safeLen > 0) {
              onReplyDelta?.(remaining.slice(0, safeLen));
              replyStreamOffset += safeLen;
            }
          }
        }
      }
    }

    // Flush any remaining reply text if META line was omitted
    if (correctionEmitted && !metaReached && replyStreamOffset < fullText.length) {
      const tail = fullText.slice(replyStreamOffset).replace(/\nMETA:[\s\S]*$/i, '').trimEnd();
      if (tail) onReplyDelta?.(tail);
    }
  } else {
    const res = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: conversationPrompt,
      generation_config: {
        thinking_level: thinkingLevel,
        max_output_tokens: 260,
      },
      store: false,
    });
    fullText = res.output_text || '';
  }

  const parsed = parseFullTaggedOutput(fullText, userMessage, conversation.title);

  if (!parsed.reply) {
    const err = new Error('Gemini returned an empty reply. Please try again.');
    err.statusCode = 502;
    err.code = 'EMPTY_MODEL_OUTPUT';
    throw err;
  }

  return {
    reply: parsed.reply,
    suggestedTitle: parsed.suggestedTitle,
    correction: parsed.correction,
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
