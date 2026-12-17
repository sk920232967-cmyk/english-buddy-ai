import type { HelpingVerbTranslation } from '../types';

const HELPING_VERB_DICT: Record<
  string,
  { verb: string; usage: string; hindiMeaning: string }
> = {
  am: { verb: 'am', usage: 'Present (with I)', hindiMeaning: 'हूँ (वर्तमान)' },
  is: { verb: 'is', usage: 'Present singular', hindiMeaning: 'है (एकवचन)' },
  are: { verb: 'are', usage: 'Present plural / you', hindiMeaning: 'हैं / हो (बहुवचन)' },
  was: { verb: 'was', usage: 'Past singular', hindiMeaning: 'था / थी (भूतकाल)' },
  were: { verb: 'were', usage: 'Past plural / you', hindiMeaning: 'थे / थीं (भूतकाल)' },
  do: { verb: 'do', usage: 'Present (I/you/they)', hindiMeaning: 'करना / ता हूँ (वर्तमान)' },
  does: { verb: 'does', usage: 'Present (he/she/it)', hindiMeaning: 'करता है (वर्तमान)' },
  did: { verb: 'did', usage: 'Past simple helper', hindiMeaning: 'किया / था (भूतकाल)' },
  have: { verb: 'have', usage: 'Present perfect / own', hindiMeaning: 'चुका हूँ / पास है' },
  has: { verb: 'has', usage: 'Present perfect (he/she)', hindiMeaning: 'चुका है / पास है' },
  had: { verb: 'had', usage: 'Past perfect / owned', hindiMeaning: 'चुका था / पास था' },
  will: { verb: 'will', usage: 'Future tense', hindiMeaning: 'गा / गे / गी (भविष्य)' },
  would: { verb: 'would', usage: 'Polite / conditional', hindiMeaning: 'गा / करता (विनम्र)' },
  shall: { verb: 'shall', usage: 'Future / suggestion', hindiMeaning: 'गा / चाहिए' },
  should: { verb: 'should', usage: 'Advice / duty', hindiMeaning: 'चाहिए (सलाह)' },
  can: { verb: 'can', usage: 'Ability / permission', hindiMeaning: 'सकता है / सकती है' },
  could: { verb: 'could', usage: 'Past ability / polite', hindiMeaning: 'सका / सकता था' },
  may: { verb: 'may', usage: 'Possibility / permission', hindiMeaning: 'शायद / सकता है' },
  might: { verb: 'might', usage: 'Weak possibility', hindiMeaning: 'शायद (कम संभावना)' },
  must: { verb: 'must', usage: 'Strong necessity', hindiMeaning: 'जरूर / अवश्य चाहिए' },
  been: { verb: 'been', usage: 'Perfect continuous', hindiMeaning: 'रहा है / हुआ है' },
  being: { verb: 'being', usage: 'Continuous passive', hindiMeaning: 'हो रहा / किया जा रहा' },
};

const CONTRACTION_EXPANSIONS: Record<string, string[]> = {
  "i'm": ['am'],
  "you're": ['are'],
  "we're": ['are'],
  "they're": ['are'],
  "he's": ['is'],
  "she's": ['is'],
  "it's": ['is'],
  "don't": ['do'],
  "doesn't": ['does'],
  "didn't": ['did'],
  "isn't": ['is'],
  "aren't": ['are'],
  "wasn't": ['was'],
  "weren't": ['were'],
  "haven't": ['have'],
  "hasn't": ['has'],
  "hadn't": ['had'],
  "won't": ['will'],
  "wouldn't": ['would'],
  "can't": ['can'],
  "couldn't": ['could'],
  "shouldn't": ['should'],
  "mustn't": ['must'],
  "i'll": ['will'],
  "you'll": ['will'],
  "i've": ['have'],
  "i'd": ['would'],
};

/**
 * Extracts helping / auxiliary / modal verbs from the corrected & original sentences
 * and returns their Hindi meanings. Falls back to contextual past/present helpers
 * if the sentence uses a simple main verb without an explicit auxiliary.
 */
export function extractHelpingVerbs(
  originalSentence: string,
  correctedSentence: string
): HelpingVerbTranslation[] {
  const combined = `${correctedSentence} ${originalSentence}`.toLowerCase();
  const rawTokens = combined.match(/[a-z']+/g) || [];

  const foundKeys: string[] = [];
  const pushUnique = (key: string) => {
    if (HELPING_VERB_DICT[key] && !foundKeys.includes(key)) {
      foundKeys.push(key);
    }
  };

  for (const tok of rawTokens) {
    if (HELPING_VERB_DICT[tok]) {
      pushUnique(tok);
    } else if (CONTRACTION_EXPANSIONS[tok]) {
      for (const expanded of CONTRACTION_EXPANSIONS[tok]) {
        pushUnique(expanded);
      }
    }
  }

  // If no explicit auxiliary was found, show the relevant tense helper (e.g. did / do / will)
  if (foundKeys.length === 0) {
    if (/\b(yesterday|last\s+\w+|ago|went|ate|saw|did|had)\b/i.test(combined)) {
      pushUnique('did');
      pushUnique('was');
    } else {
      pushUnique('do');
      pushUnique('is');
    }
  }

  return foundKeys.slice(0, 3).map((k) => HELPING_VERB_DICT[k]);
}
