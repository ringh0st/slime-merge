// What a nickname may be (owner: "no filthy or politically bad nicknames, like nazis or free palestine"). The boards
// are worldwide and for children, so names stay friendly and neutral. The same lists run on the server
// (_slime_check_name in supabase/slime_records.sql); src/nameRules.test.js keeps the two the same.

/** Word parts never allowed anywhere in a name (checked lowercased, without spaces, look-alike digits turned to letters). */
export const BLOCKED_PARTS = [
  // swearing, rude and sexual words
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'penis', 'vagina', 'boob', 'porn', 'sex', 'slut', 'whore',
  'piss', 'bastard', 'wank', 'twat', 'butthole', 'nude', 'naked', 'horny', 'milf', 'dildo',
  // slurs and hate
  'nigg', 'fag', 'retard', 'tranny', 'racis', 'nazi', 'hitler', 'reich', 'fuhrer',
  'swastika', 'kkk', 'whitepower', 'holocaust', 'genocide', 'slave',
  // violence and terror
  'rape', 'murder', 'terroris', 'jihad', 'intifada', 'hamas', 'hezbollah', 'taliban', 'alqaeda',
  // politics, wars and causes (any side)
  'palestin', 'israel', 'zionis', 'ukrain', 'russia', 'fascis', 'communis', 'netanyahu', 'kamala', 'freegaza', 'freepalestin',
  // pretending to run the game
  'admin', 'moderator', 'official',
];

/**
 * Whole words never allowed: ones that would catch good names as parts ("Skill", "Peacock", "Canal", "Spicy",
 * "crisis", "trumpet", "Midfield").
 */
export const BLOCKED_WORDS = [
  'kill', 'killer', 'killa', 'cock', 'anal', 'arse', 'ass', 'spic', 'kike', 'chink', 'gook',
  'isis', 'idf', 'gaza', 'trump', 'biden', 'putin', 'obama', 'maga', 'zion', 'allahu', 'akbar', 'heil',
];

const LOOK_ALIKES = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

/** The name as one lowercase run of letters, look-alike digits read as letters. */
const squashed = (name) =>
  name
    .toLowerCase()
    .replace(/[\s_.-]/g, '')
    .replace(/[0134573@$]/g, (char) => LOOK_ALIKES[char]);

/** The name's words: split at spaces, digits and capitals inside a word ("TrumpFan" → trump, fan). */
const wordsOf = (name) =>
  name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s\d]+/)
    .filter(Boolean);

/** Whether a (tidy) name holds a blocked word. */
export const isBlockedName = (name) => BLOCKED_PARTS.some((part) => squashed(name).includes(part)) || wordsOf(name).some((word) => BLOCKED_WORDS.includes(word));
