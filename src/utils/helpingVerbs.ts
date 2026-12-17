import type { HelpingVerbTranslation } from '../types';

export interface HelpingVerbAnalysisResult {
  helpingVerbs: HelpingVerbTranslation[];
  highlightedTokens: { text: string; isHelpingVerb: boolean }[];
  grammarExplanation: string;
}

const CONTRACTION_MAP: Record<
  string,
  { verb: string; usage: string; hindiMeaning: string; reason: string }
> = {
  "i'm": {
    verb: 'am',
    usage: 'Present continuous / state (with I)',
    hindiMeaning: 'हूँ / रहा हूँ',
    reason: '"I\'m" (I am) links "I" to an ongoing action or state in the present.',
  },
  "you're": {
    verb: 'are',
    usage: 'Present continuous / state (with you)',
    hindiMeaning: 'हो / रहे हो',
    reason: '"You\'re" (you are) forms the present tense with "you".',
  },
  "we're": {
    verb: 'are',
    usage: 'Present continuous / state (with we)',
    hindiMeaning: 'हैं / रहे हैं',
    reason: '"We\'re" (we are) forms the present tense with "we".',
  },
  "they're": {
    verb: 'are',
    usage: 'Present continuous / state (with they)',
    hindiMeaning: 'हैं / रहे हैं',
    reason: '"They\'re" (they are) forms the present tense with "they".',
  },
  "he's": {
    verb: 'is',
    usage: 'Present (with he)',
    hindiMeaning: 'है / रहा है',
    reason: '"He\'s" (he is/has) marks present tense for a singular subject.',
  },
  "she's": {
    verb: 'is',
    usage: 'Present (with she)',
    hindiMeaning: 'है / रही है',
    reason: '"She\'s" (she is/has) marks present tense for a singular subject.',
  },
  "it's": {
    verb: 'is',
    usage: 'Present (with it)',
    hindiMeaning: 'है',
    reason: '"It\'s" (it is) marks present tense for "it".',
  },
  "isn't": {
    verb: 'is',
    usage: 'Present negative',
    hindiMeaning: 'नहीं है',
    reason: '"Isn\'t" (is not) negates a singular present-tense clause.',
  },
  "aren't": {
    verb: 'are',
    usage: 'Present negative',
    hindiMeaning: 'नहीं हैं',
    reason: '"Aren\'t" (are not) negates a plural or "you" present-tense clause.',
  },
  "wasn't": {
    verb: 'was',
    usage: 'Past negative',
    hindiMeaning: 'नहीं था / थी',
    reason: '"Wasn\'t" (was not) negates a singular past-tense clause.',
  },
  "weren't": {
    verb: 'were',
    usage: 'Past negative',
    hindiMeaning: 'नहीं थे / थीं',
    reason: '"Weren\'t" (were not) negates a plural or "you" past-tense clause.',
  },
  "don't": {
    verb: 'do',
    usage: 'Present simple negative',
    hindiMeaning: 'नहीं करता / करते',
    reason: '"Don\'t" (do not) is the auxiliary used to negate simple present verbs.',
  },
  "doesn't": {
    verb: 'does',
    usage: 'Present simple negative (3rd person)',
    hindiMeaning: 'नहीं करता है',
    reason: '"Doesn\'t" (does not) negates simple present verbs for he/she/it.',
  },
  "didn't": {
    verb: 'did',
    usage: 'Past simple negative',
    hindiMeaning: 'नहीं किया / था',
    reason: '"Didn\'t" (did not) is the past auxiliary used with a base verb.',
  },
  "haven't": {
    verb: 'have',
    usage: 'Present perfect negative',
    hindiMeaning: 'नहीं चुका हूँ / है',
    reason: '"Haven\'t" (have not) negates a present perfect action.',
  },
  "hasn't": {
    verb: 'has',
    usage: 'Present perfect negative (3rd person)',
    hindiMeaning: 'नहीं चुका है',
    reason: '"Hasn\'t" (has not) negates a present perfect action for he/she/it.',
  },
  "hadn't": {
    verb: 'had',
    usage: 'Past perfect negative',
    hindiMeaning: 'नहीं चुका था',
    reason: '"Hadn\'t" (had not) negates an earlier past-perfect action.',
  },
  "won't": {
    verb: 'will',
    usage: 'Future negative',
    hindiMeaning: 'नहीं गा / गे / गी',
    reason: '"Won\'t" (will not) expresses negative future intent or prediction.',
  },
  "wouldn't": {
    verb: 'would',
    usage: 'Conditional negative',
    hindiMeaning: 'नहीं करता / गा',
    reason: '"Wouldn\'t" (would not) expresses refusal or negative conditional.',
  },
  "can't": {
    verb: 'can',
    usage: 'Negative ability / possibility',
    hindiMeaning: 'नहीं सकता / सकती',
    reason: '"Can\'t" (cannot) shows inability or impossibility.',
  },
  cannot: {
    verb: 'can',
    usage: 'Negative ability / possibility',
    hindiMeaning: 'नहीं सकता / सकती',
    reason: '"Cannot" shows inability or impossibility.',
  },
  "couldn't": {
    verb: 'could',
    usage: 'Past negative ability',
    hindiMeaning: 'नहीं सका / सकता था',
    reason: '"Couldn\'t" (could not) shows past inability.',
  },
  "shouldn't": {
    verb: 'should',
    usage: 'Negative advice',
    hindiMeaning: 'नहीं चाहिए',
    reason: '"Shouldn\'t" (should not) advises against an action.',
  },
  "mustn't": {
    verb: 'must',
    usage: 'Prohibition',
    hindiMeaning: 'बिल्कुल नहीं चाहिए',
    reason: '"Mustn\'t" (must not) expresses strict prohibition.',
  },
  "i'll": {
    verb: 'will',
    usage: 'Future tense (with I)',
    hindiMeaning: 'गा / गूँगा (भविष्य)',
    reason: '"I\'ll" (I will) expresses a future action or decision.',
  },
  "you'll": {
    verb: 'will',
    usage: 'Future tense (with you)',
    hindiMeaning: 'गए / गे (भविष्य)',
    reason: '"You\'ll" (you will) expresses a future action.',
  },
  "we'll": {
    verb: 'will',
    usage: 'Future tense (with we)',
    hindiMeaning: 'एंगे (भविष्य)',
    reason: '"We\'ll" (we will) expresses a future action.',
  },
  "they'll": {
    verb: 'will',
    usage: 'Future tense (with they)',
    hindiMeaning: 'एंगे (भविष्य)',
    reason: '"They\'ll" (they will) expresses a future action.',
  },
  "i've": {
    verb: 'have',
    usage: 'Present perfect (with I)',
    hindiMeaning: 'चुका हूँ / लिया है',
    reason: '"I\'ve" (I have) connects a completed action to the present.',
  },
  "you've": {
    verb: 'have',
    usage: 'Present perfect (with you)',
    hindiMeaning: 'चुके हो / लिया है',
    reason: '"You\'ve" (you have) connects a completed action to the present.',
  },
  "i'd": {
    verb: 'would',
    usage: 'Conditional / polite request',
    hindiMeaning: 'चाहूँगा / करता',
    reason: '"I\'d" (I would / I had) expresses a polite wish or conditional.',
  },
};

const MODAL_INFO: Record<
  string,
  { usage: string; hindiMeaning: string; reason: string }
> = {
  can: {
    usage: 'Modal — ability / permission',
    hindiMeaning: 'सकता है / सकती है',
    reason: '"Can" expresses present ability or permission.',
  },
  could: {
    usage: 'Modal — past ability / polite',
    hindiMeaning: 'सका / सकता था',
    reason: '"Could" expresses past ability, possibility, or a polite request.',
  },
  may: {
    usage: 'Modal — possibility / permission',
    hindiMeaning: 'शायद / सकता है',
    reason: '"May" expresses polite permission or possibility.',
  },
  might: {
    usage: 'Modal — mild possibility',
    hindiMeaning: 'शायद (कम संभावना)',
    reason: '"Might" indicates a tentative possibility.',
  },
  shall: {
    usage: 'Modal — future / offer',
    hindiMeaning: 'गा / चाहिए',
    reason: '"Shall" is used for formal future or polite suggestions.',
  },
  should: {
    usage: 'Modal — advice / duty',
    hindiMeaning: 'चाहिए (सलाह)',
    reason: '"Should" gives advice or states what is right.',
  },
  will: {
    usage: 'Modal — future tense',
    hindiMeaning: 'गा / गे / गी',
    reason: '"Will" places the action in the future.',
  },
  would: {
    usage: 'Modal — conditional / polite',
    hindiMeaning: 'गा / करता (विनम्र)',
    reason: '"Would" expresses polite requests, habits, or hypothetical results.',
  },
  must: {
    usage: 'Modal — strong necessity',
    hindiMeaning: 'जरूर / अवश्य चाहिए',
    reason: '"Must" expresses strong obligation or certainty.',
  },
};

const QUESTION_STARTERS = new Set([
  'do',
  'does',
  'did',
  'am',
  'is',
  'are',
  'was',
  'were',
  'has',
  'have',
  'had',
  'can',
  'could',
  'will',
  'would',
  'shall',
  'should',
  'may',
  'might',
  'must',
]);

const WH_WORDS = new Set([
  'what',
  'where',
  'when',
  'why',
  'who',
  'whom',
  'which',
  'how',
]);

const DETERMINERS_AND_OBJECTS = new Set([
  'a',
  'an',
  'the',
  'my',
  'your',
  'his',
  'her',
  'its',
  'our',
  'their',
  'this',
  'that',
  'these',
  'those',
  'some',
  'any',
  'many',
  'much',
  'no',
  'all',
  'homework',
  'work',
  'job',
  'time',
  'money',
  'car',
  'book',
  'breakfast',
  'lunch',
  'dinner',
  'problem',
  'question',
]);

const SUBJECT_PRONOUNS = new Set([
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'it',
  'there',
  'everyone',
  'someone',
]);

function stripPunct(word: string): string {
  return word.replace(/^[^a-zA-Z']+|[^a-zA-Z']+$/g, '').toLowerCase();
}

function isPastParticipleOrAux(nextClean: string): boolean {
  if (!nextClean) return false;
  if (nextClean === 'been' || nextClean === 'not' || nextClean === 'never' || nextClean === 'always' || nextClean === 'already' || nextClean === 'just') {
    return true;
  }
  if (/(ed|en|wn|nt|pt|lt|ne|un)$/i.test(nextClean)) return true;
  const commonIrregularParticiples = new Set([
    'gone', 'done', 'seen', 'made', 'taken', 'given', 'known', 'shown',
    'written', 'spoken', 'eaten', 'driven', 'broken', 'chosen', 'forgotten',
    'come', 'become', 'run', 'read', 'said', 'told', 'found', 'thought',
    'bought', 'brought', 'caught', 'taught', 'felt', 'kept', 'left', 'met',
    'paid', 'put', 'sent', 'spent', 'stood', 'understood', 'won', 'had',
  ]);
  return commonIrregularParticiples.has(nextClean);
}

/**
 * Word-by-word, context-aware helping verb analyzer.
 * Scans the entire sentence or paragraph, differentiates auxiliary vs. main verbs,
 * supports all primary + modal auxiliaries and contractions, and returns every occurrence.
 */
export function analyzeHelpingVerbs(
  text: string,
  geminiVerbs?: HelpingVerbTranslation[],
  geminiGrammarSummary?: string
): HelpingVerbAnalysisResult {
  const rawWords = text.trim().split(/\s+/).filter(Boolean);
  const cleanWords = rawWords.map(stripPunct);

  const detected: HelpingVerbTranslation[] = [];
  const highlightSet = new Set<number>();

  for (let i = 0; i < cleanWords.length; i++) {
    const w = cleanWords[i];
    const next = cleanWords[i + 1] || '';
    const next2 = cleanWords[i + 2] || '';
    const prev = cleanWords[i - 1] || '';
    const atClauseStart = i === 0 || /[.!?]$/.test(rawWords[i - 1] || '') || WH_WORDS.has(prev);

    if (!w) continue;

    // 1. Contractions (I'm, isn't, don't, hasn't, won't, can't, etc.)
    if (CONTRACTION_MAP[w]) {
      const info = CONTRACTION_MAP[w];
      highlightSet.add(i);
      detected.push({
        verb: info.verb,
        matchedText: rawWords[i],
        usage: info.usage,
        hindiMeaning: info.hindiMeaning,
        explanation: info.reason,
      });
      continue;
    }

    // 2. Multi-word modals: "ought to", "used to"
    if (w === 'ought' && next === 'to') {
      highlightSet.add(i);
      highlightSet.add(i + 1);
      detected.push({
        verb: 'ought to',
        matchedText: `${rawWords[i]} ${rawWords[i + 1]}`,
        usage: 'Modal — moral duty / advice',
        hindiMeaning: 'चाहिए (नैतिक कर्तव्य)',
        explanation: '"Ought to" expresses moral obligation or strong advice.',
      });
      i++;
      continue;
    }

    if (w === 'used' && next === 'to' && !/^(am|is|are|was|were)$/.test(prev)) {
      highlightSet.add(i);
      highlightSet.add(i + 1);
      detected.push({
        verb: 'used to',
        matchedText: `${rawWords[i]} ${rawWords[i + 1]}`,
        usage: 'Modal — past habit',
        hindiMeaning: 'किया करता था (पुरानी आदत)',
        explanation: '"Used to" describes a repeated habit or state in the past.',
      });
      i++;
      continue;
    }

    // 3. Standard single-word modals
    if (MODAL_INFO[w]) {
      const m = MODAL_INFO[w];
      highlightSet.add(i);
      detected.push({
        verb: w,
        matchedText: rawWords[i],
        usage: m.usage,
        hindiMeaning: m.hindiMeaning,
        explanation: m.reason,
      });
      continue;
    }

    // Semi-modals: need / dare (auxiliary when followed by "not" or at question start)
    if (w === 'need' && (next === 'not' || atClauseStart)) {
      highlightSet.add(i);
      detected.push({
        verb: 'need',
        matchedText: rawWords[i],
        usage: 'Semi-modal — necessity',
        hindiMeaning: 'आवश्यकता है / जरूरत है',
        explanation: '"Need" acts as a semi-modal auxiliary in negatives or questions.',
      });
      continue;
    }

    if (w === 'dare' && (next === 'not' || prev === 'how')) {
      highlightSet.add(i);
      detected.push({
        verb: 'dare',
        matchedText: rawWords[i],
        usage: 'Semi-modal — courage / challenge',
        hindiMeaning: 'हिम्मत करना',
        explanation: '"Dare" acts as a semi-modal in negative or challenge clauses.',
      });
      continue;
    }

    // 4. Primary auxiliary: DO / DOES / DID
    if (w === 'do' || w === 'does' || w === 'did') {
      const isQuestionAux =
        (atClauseStart && (SUBJECT_PRONOUNS.has(next) || /^[a-z]+$/i.test(next))) &&
        !DETERMINERS_AND_OBJECTS.has(next);
      const isNegativeOrEmphatic =
        next === 'not' ||
        (!DETERMINERS_AND_OBJECTS.has(next) &&
          next !== '' &&
          next !== 'it' &&
          next !== 'this' &&
          next !== 'that');

      if (isQuestionAux || isNegativeOrEmphatic) {
        highlightSet.add(i);
        if (w === 'do') {
          detected.push({
            verb: 'do',
            matchedText: rawWords[i],
            usage: atClauseStart ? 'Question structure (present)' : 'Present auxiliary',
            hindiMeaning: atClauseStart ? 'क्या (प्रश्नवाचक संरचना)' : 'करता हूँ / करते हैं',
            explanation: atClauseStart
              ? '"Do" introduces a present-simple question.'
              : '"Do" supports negation or emphasis in the present simple.',
          });
        } else if (w === 'does') {
          detected.push({
            verb: 'does',
            matchedText: rawWords[i],
            usage: atClauseStart ? 'Question structure (3rd person)' : 'Present auxiliary',
            hindiMeaning: atClauseStart ? 'क्या (प्रश्नवाचक - एकवचन)' : 'करता है',
            explanation: atClauseStart
              ? '"Does" introduces a present-simple question for he/she/it.'
              : '"Does" supports a 3rd-person singular present verb.',
          });
        } else {
          detected.push({
            verb: 'did',
            matchedText: rawWords[i],
            usage: atClauseStart ? 'Question structure (past)' : 'Past simple auxiliary',
            hindiMeaning: atClauseStart ? 'क्या ... किया (भूतकाल प्रश्न)' : 'किया / था (भूतकाल)',
            explanation: atClauseStart
              ? '"Did" introduces a past-simple question before the base verb.'
              : '"Did" marks past tense before a base verb.',
          });
        }
      }
      continue;
    }

    // 5. Primary auxiliary: HAVE / HAS / HAD
    if (w === 'have' || w === 'has' || w === 'had') {
      const isAux =
        isPastParticipleOrAux(next) ||
        isPastParticipleOrAux(next2) ||
        (atClauseStart && SUBJECT_PRONOUNS.has(next));

      if (isAux) {
        highlightSet.add(i);
        const isPerfectCont = next === 'been' || next2 === 'been';
        if (w === 'have') {
          detected.push({
            verb: 'have',
            matchedText: rawWords[i],
            usage: isPerfectCont ? 'Present perfect continuous' : 'Present perfect',
            hindiMeaning: 'चुका हूँ / है (सहायक क्रिया)',
            explanation: isPerfectCont
              ? '"Have" pairs with "been" to show an action continuing from past to present.'
              : '"Have" forms the present perfect tense to connect past action to now.',
          });
        } else if (w === 'has') {
          detected.push({
            verb: 'has',
            matchedText: rawWords[i],
            usage: isPerfectCont ? 'Present perfect continuous (3rd person)' : 'Present perfect',
            hindiMeaning: 'चुका है / रही है',
            explanation: '"Has" forms the present perfect for a singular 3rd-person subject.',
          });
        } else {
          detected.push({
            verb: 'had',
            matchedText: rawWords[i],
            usage: isPerfectCont ? 'Past perfect continuous' : 'Past perfect',
            hindiMeaning: 'चुका था / चुकी थी',
            explanation: '"Had" marks an action completed before another point in the past.',
          });
        }
      }
      continue;
    }

    // 6. Primary auxiliary: IS / AM / ARE / WAS / WERE / BE / BEING / BEEN
    if (
      w === 'am' ||
      w === 'is' ||
      w === 'are' ||
      w === 'was' ||
      w === 'were' ||
      w === 'be' ||
      w === 'being' ||
      w === 'been'
    ) {
      const followedByVerb =
        next.endsWith('ing') ||
        next2.endsWith('ing') ||
        isPastParticipleOrAux(next) ||
        next === 'not' ||
        (atClauseStart && QUESTION_STARTERS.has(w) && SUBJECT_PRONOUNS.has(next));

      // Include "be/being/been" whenever preceded by modal/have, or "is/am/are/was/were" when auxiliary
      const isStructBe =
        (w === 'been' && (prev === 'have' || prev === 'has' || prev === 'had' || detected.some((d) => ['have', 'has', 'had'].includes(d.verb)))) ||
        (w === 'be' && (prev === 'will' || prev === 'would' || prev === 'can' || prev === 'could' || prev === 'should' || prev === 'must' || prev === 'may' || prev === 'might')) ||
        (w === 'being' && ['am', 'is', 'are', 'was', 'were'].includes(prev));

      if (followedByVerb || isStructBe) {
        highlightSet.add(i);
        const map: Record<string, { usage: string; hindi: string; reason: string }> = {
          am: {
            usage: 'Present continuous (with I)',
            hindi: 'हूँ / रहा हूँ',
            reason: '"Am" links "I" to an ongoing present action.',
          },
          is: {
            usage: 'Present continuous / passive (singular)',
            hindi: 'है / रहा है',
            reason: '"Is" marks a singular present continuous or passive verb.',
          },
          are: {
            usage: 'Present continuous / passive (plural)',
            hindi: 'हैं / रहे हैं',
            reason: '"Are" marks a plural or "you" present continuous/passive verb.',
          },
          was: {
            usage: 'Past continuous / passive (singular)',
            hindi: 'था / रहा था',
            reason: '"Was" marks a singular ongoing or passive action in the past.',
          },
          were: {
            usage: 'Past continuous / passive (plural)',
            hindi: 'थे / रहे थे',
            reason: '"Were" marks a plural or "you" ongoing/passive action in the past.',
          },
          be: {
            usage: 'Continuous / passive structure (after modal)',
            hindi: 'रहा / होना (संरचना)',
            reason: '"Be" follows a modal verb (like "will be studying") to build continuous or passive form.',
          },
          being: {
            usage: 'Passive continuous structure',
            hindi: 'हो रहा / किया जा रहा',
            reason: '"Being" shows an ongoing passive action.',
          },
          been: {
            usage: 'Perfect continuous / passive structure',
            hindi: 'रहा (पूर्ण निरंतर संरचना)',
            reason: '"Been" follows "have/has/had" to form perfect continuous or passive tense.',
          },
        };
        const entry = map[w];
        detected.push({
          verb: w,
          matchedText: rawWords[i],
          usage: entry.usage,
          hindiMeaning: entry.hindi,
          explanation: entry.reason,
        });
      }
    }
  }

  // Merge Gemini's contextual meanings when available, while preserving ALL detected occurrences
  const finalVerbs: HelpingVerbTranslation[] =
    geminiVerbs && geminiVerbs.length >= detected.length && geminiVerbs.length > 0
      ? geminiVerbs
      : detected.map((d) => {
          const gemMatch = geminiVerbs?.find(
            (g) => g.verb.toLowerCase() === d.verb.toLowerCase()
          );
          return gemMatch
            ? {
                ...d,
                hindiMeaning: gemMatch.hindiMeaning || d.hindiMeaning,
                usage: gemMatch.usage || d.usage,
                explanation: gemMatch.explanation || d.explanation,
              }
            : d;
        });

  const highlightedTokens = rawWords.map((word, idx) => ({
    text: word,
    isHelpingVerb: highlightSet.has(idx),
  }));

  const grammarExplanation =
    geminiGrammarSummary?.trim() ||
    (finalVerbs.length > 0
      ? finalVerbs
          .map((v) => `${v.verb}: ${v.explanation || v.usage}`)
          .join(' ')
      : 'No auxiliary helping verbs were needed in this sentence; it uses a direct main verb.');

  return {
    helpingVerbs: finalVerbs,
    highlightedTokens,
    grammarExplanation,
  };
}
