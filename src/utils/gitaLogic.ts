export type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'ml' | 'bn' | 'es';

export type SceneKey =
  | 'kurukshetra_conch'
  | 'eternal_counsel'
  | 'karma_yoga'
  | 'sacred_knowledge'
  | 'lotus_renunciation'
  | 'dhyana_serenity'
  | 'cosmic_pearls'
  | 'devotion_offering'
  | 'vishwaroopa_cosmic'
  | 'bhakti_compassion'
  | 'ashvattha_banyan'
  | 'surrender_dawn';

export interface ChapterMeta {
  number: number;
  sanskritName: string;
  transliteration: string;
  englishName: string;
  yogaLabel: string;
  verseCount: number;
  defaultScene: SceneKey;
  summary: string;
}

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechLocale: string;
  voice: string;
}> = [
  { code: 'en', name: 'English', nativeName: 'English', speechLocale: 'en-IN', voice: 'Kore' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechLocale: 'hi-IN', voice: 'Kore' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechLocale: 'te-IN', voice: 'Zephyr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechLocale: 'ta-IN', voice: 'Kore' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechLocale: 'kn-IN', voice: 'Zephyr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', speechLocale: 'ml-IN', voice: 'Kore' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechLocale: 'bn-IN', voice: 'Zephyr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechLocale: 'es-ES', voice: 'Charon' },
];

export const CHAPTER_VERSE_COUNTS: readonly number[] = [
  47, // Chapter 1
  72, // Chapter 2
  43, // Chapter 3
  42, // Chapter 4
  29, // Chapter 5
  47, // Chapter 6
  30, // Chapter 7
  28, // Chapter 8
  34, // Chapter 9
  42, // Chapter 10
  55, // Chapter 11
  20, // Chapter 12
  34, // Chapter 13 (canonical 700-shloka edition)
  27, // Chapter 14
  20, // Chapter 15
  24, // Chapter 16
  28, // Chapter 17
  78, // Chapter 18
];

export const TOTAL_GITA_VERSES = 700;

export const MAX_NOTE_LENGTH = 500;
export const MAX_DISPLAY_NAME_LENGTH = 120;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PHOTO_URL_LENGTH = 1000;
export const VERSE_ID_PATTERN = /^[0-9]{1,2}_[0-9]{1,2}$/;
export const DATE_PATTERN = /^([0-9]{4}-[0-9]{2}-[0-9]{2})?$/;

export function getTotalVerseCount(): number {
  return CHAPTER_VERSE_COUNTS.reduce((sum, count) => sum + count, 0);
}

export function getVerseCountForChapter(chapter: number): number {
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 18) return 0;
  return CHAPTER_VERSE_COUNTS[chapter - 1];
}

export function isValidChapterVerse(chapter: number, verse: number): boolean {
  const maxVerse = getVerseCountForChapter(chapter);
  return maxVerse > 0 && Number.isInteger(verse) && verse >= 1 && verse <= maxVerse;
}

export function getVerseId(chapter: number, verse: number): string {
  if (!isValidChapterVerse(chapter, verse)) {
    throw new Error(`Invalid chapter/verse: ${chapter}.${verse}`);
  }
  return `${chapter}_${verse}`;
}

export function parseVerseId(verseId: string): { chapter: number; verse: number } | null {
  if (!VERSE_ID_PATTERN.test(verseId)) return null;
  const [chStr, vStr] = verseId.split('_');
  const chapter = Number(chStr);
  const verse = Number(vStr);
  if (!isValidChapterVerse(chapter, verse)) return null;
  return { chapter, verse };
}

export function getNextVerse(chapter: number, verse: number): { chapter: number; verse: number } {
  const maxVerse = getVerseCountForChapter(chapter);
  if (maxVerse === 0) return { chapter: 1, verse: 1 };
  if (verse < maxVerse) {
    return { chapter, verse: verse + 1 };
  }
  if (chapter < 18) {
    return { chapter: chapter + 1, verse: 1 };
  }
  return { chapter: 1, verse: 1 };
}

export function getPrevVerse(chapter: number, verse: number): { chapter: number; verse: number } {
  if (chapter < 1 || chapter > 18) return { chapter: 1, verse: 1 };
  if (verse > 1) {
    return { chapter, verse: verse - 1 };
  }
  if (chapter > 1) {
    return { chapter: chapter - 1, verse: CHAPTER_VERSE_COUNTS[chapter - 2] };
  }
  return { chapter: 18, verse: CHAPTER_VERSE_COUNTS[17] };
}

export function getGlobalVerseIndex(chapter: number, verse: number): number {
  if (!isValidChapterVerse(chapter, verse)) return 1;
  let total = 0;
  for (let i = 0; i < chapter - 1; i++) {
    total += CHAPTER_VERSE_COUNTS[i];
  }
  return total + verse;
}

/**
 * Curated daily rotation that starts on iconic wisdom verses while covering all 18 chapters.
 */
const DAILY_ROTATION: ReadonlyArray<{ chapter: number; verse: number }> = [
  { chapter: 2, verse: 47 },
  { chapter: 18, verse: 66 },
  { chapter: 4, verse: 7 },
  { chapter: 2, verse: 20 },
  { chapter: 6, verse: 5 },
  { chapter: 9, verse: 22 },
  { chapter: 11, verse: 32 },
  { chapter: 12, verse: 13 },
  { chapter: 3, verse: 19 },
  { chapter: 15, verse: 15 },
  { chapter: 1, verse: 28 },
  { chapter: 2, verse: 22 },
  { chapter: 4, verse: 38 },
  { chapter: 5, verse: 18 },
  { chapter: 6, verse: 35 },
  { chapter: 7, verse: 7 },
  { chapter: 8, verse: 7 },
  { chapter: 10, verse: 20 },
  { chapter: 13, verse: 27 },
  { chapter: 14, verse: 26 },
  { chapter: 16, verse: 1 },
  { chapter: 17, verse: 3 },
  { chapter: 18, verse: 78 },
  { chapter: 2, verse: 14 },
];

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyVerse(date: Date = new Date()): { chapter: number; verse: number } {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diffMs = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.max(0, Math.floor(diffMs / 86_400_000));
  return DAILY_ROTATION[dayOfYear % DAILY_ROTATION.length];
}

export function getRandomVerse(
  excludeChapter?: number,
  excludeVerse?: number,
  randomFn: () => number = Math.random,
): { chapter: number; verse: number } {
  const total = getTotalVerseCount();
  const excludedGlobal =
    excludeChapter && excludeVerse && isValidChapterVerse(excludeChapter, excludeVerse)
      ? getGlobalVerseIndex(excludeChapter, excludeVerse)
      : -1;

  // Map 1..total uniformly across all 700 verses, skipping the excluded index when provided
  const poolSize = excludedGlobal > 0 ? total - 1 : total;
  let pick = Math.floor(Math.max(0, Math.min(0.999999999, randomFn())) * poolSize) + 1;
  if (excludedGlobal > 0 && pick >= excludedGlobal) {
    pick += 1;
  }

  let remaining = pick;
  for (let i = 0; i < CHAPTER_VERSE_COUNTS.length; i++) {
    const count = CHAPTER_VERSE_COUNTS[i];
    if (remaining <= count) {
      return { chapter: i + 1, verse: remaining };
    }
    remaining -= count;
  }
  return { chapter: 18, verse: CHAPTER_VERSE_COUNTS[17] };
}

/**
 * Deterministic mapping from every single chapter and verse (1..18, 1..78)
 * to its most meaningful Krishna & Arjuna narrative painting.
 */
export function getSceneKeyForVerse(chapter: number, verse: number): SceneKey {
  if (chapter === 1) return 'kurukshetra_conch';
  if (chapter === 2) {
    return verse <= 10 ? 'kurukshetra_conch' : 'eternal_counsel';
  }
  if (chapter === 3) return 'karma_yoga';
  if (chapter === 4) return 'sacred_knowledge';
  if (chapter === 5) return 'lotus_renunciation';
  if (chapter === 6) return 'dhyana_serenity';
  if (chapter === 7) return 'cosmic_pearls';
  if (chapter === 8) return 'eternal_counsel';
  if (chapter === 9) return 'devotion_offering';
  if (chapter === 10) return 'surrender_dawn';
  if (chapter === 11) return 'vishwaroopa_cosmic';
  if (chapter === 12) return 'bhakti_compassion';
  if (chapter === 13) return 'lotus_renunciation';
  if (chapter === 14) return 'sacred_knowledge';
  if (chapter === 15) return 'ashvattha_banyan';
  if (chapter === 16) return 'karma_yoga';
  if (chapter === 17) return 'devotion_offering';
  if (chapter === 18) {
    return verse >= 55 ? 'surrender_dawn' : 'eternal_counsel';
  }
  return 'eternal_counsel';
}

/**
 * Subtle focal framing variation per verse so adjacent shlokas emphasize distinct
 * parts of the painted Krishna & Arjuna scene (chariot, Krishna, Arjuna, horizon).
 */
export function getVerseFocalPosition(chapter: number, verse: number): string {
  const positions = ['50% 42%', '42% 38%', '58% 40%', '50% 32%', '46% 48%', '55% 46%'];
  const idx = (chapter * 7 + verse) % positions.length;
  return positions[idx];
}

export function getSceneMomentCaption(chapter: number, verse: number): string {
  const scene = getSceneKeyForVerse(chapter, verse);
  switch (scene) {
    case 'kurukshetra_conch':
      return `Ch. ${chapter}.${verse} — On the chariot between both armies at dawn, Arjuna confides his doubt to Krishna.`;
    case 'eternal_counsel':
      return `Ch. ${chapter}.${verse} — Krishna offers timeless counsel on the eternal Self and selfless duty.`;
    case 'karma_yoga':
      return `Ch. ${chapter}.${verse} — Performing selfless duty as an offering purifies the heart and brings lasting peace.`;
    case 'sacred_knowledge':
      return `Ch. ${chapter}.${verse} — Beside the quiet pavilion lamps, Krishna illuminates the path of sacred wisdom.`;
    case 'lotus_renunciation':
      return `Ch. ${chapter}.${verse} — Like raindrops resting untouched on a lotus leaf, serene action remains free from clinging.`;
    case 'dhyana_serenity':
      return `Ch. ${chapter}.${verse} — In serene stillness beneath the banyan sky, Krishna guides Arjuna toward inner balance.`;
    case 'cosmic_pearls':
      return `Ch. ${chapter}.${verse} — All worlds rest upon the Divine like luminous pearls strung on a single golden thread.`;
    case 'devotion_offering':
      return `Ch. ${chapter}.${verse} — Even a leaf, flower, fruit, or drop of water offered with love is cherished deeply.`;
    case 'vishwaroopa_cosmic':
      return `Ch. ${chapter}.${verse} — The cosmic glory unfolds as Krishna reveals His universal form to humbled Arjuna.`;
    case 'bhakti_compassion':
      return `Ch. ${chapter}.${verse} — A gentle heart filled with compassion and harmony toward all beings is dearest to Krishna.`;
    case 'ashvattha_banyan':
      return `Ch. ${chapter}.${verse} — Rooted above in eternal light, the cosmic Ashvattha tree nourishes every living heart.`;
    case 'surrender_dawn':
      return `Ch. ${chapter}.${verse} — Dawn breaks with renewed clarity as Arjuna lifts his bow in trust beside Krishna.`;
  }
}

export function parseDateKeyToUtcMidnight(dateKey: string): number | null {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string;
  streakIncreased: boolean;
}

export function calculateStreak(
  lastReadDate: string,
  currentStreak: number,
  longestStreak: number,
  todayDate: string,
): StreakResult {
  const todayMs = parseDateKeyToUtcMidnight(todayDate);
  if (todayMs === null) {
    return {
      currentStreak: Math.max(0, currentStreak),
      longestStreak: Math.max(0, longestStreak),
      lastReadDate,
      streakIncreased: false,
    };
  }

  if (lastReadDate === todayDate) {
    const safeCurrent = Math.max(1, currentStreak);
    return {
      currentStreak: safeCurrent,
      longestStreak: Math.max(longestStreak, safeCurrent),
      lastReadDate: todayDate,
      streakIncreased: false,
    };
  }

  const lastMs = parseDateKeyToUtcMidnight(lastReadDate);
  const oneDayMs = 86_400_000;
  let nextCurrent = 1;

  if (lastMs !== null && todayMs - lastMs === oneDayMs) {
    nextCurrent = Math.max(0, currentStreak) + 1;
  } else if (lastMs !== null && todayMs < lastMs) {
    // Future date anomaly: preserve current streak
    nextCurrent = Math.max(1, currentStreak);
  }

  return {
    currentStreak: nextCurrent,
    longestStreak: Math.max(longestStreak, nextCurrent),
    lastReadDate: todayDate,
    streakIncreased: nextCurrent > currentStreak,
  };
}

export function calculateChapterProgress(
  chapter: number,
  readVerseIds: ReadonlySet<string>,
): { read: number; total: number; percent: number } {
  const total = getVerseCountForChapter(chapter);
  if (total === 0) return { read: 0, total: 0, percent: 0 };
  let read = 0;
  const prefix = `${chapter}_`;
  for (const id of readVerseIds) {
    if (id.startsWith(prefix)) {
      const parsed = parseVerseId(id);
      if (parsed && parsed.chapter === chapter) {
        read += 1;
      }
    }
  }
  return {
    read,
    total,
    percent: Math.round((read / total) * 100),
  };
}

export function calculateTotalProgress(readVerseIds: ReadonlySet<string>): {
  read: number;
  total: number;
  percent: number;
} {
  let validRead = 0;
  for (const id of readVerseIds) {
    if (parseVerseId(id) !== null) validRead += 1;
  }
  const total = getTotalVerseCount();
  return {
    read: Math.min(validRead, total),
    total,
    percent: Math.round((Math.min(validRead, total) / total) * 1000) / 10,
  };
}

export function sanitizeBookmarkNote(note: string): string {
  return note.trim().slice(0, MAX_NOTE_LENGTH);
}

export function isValidLanguageCode(value: string): value is LanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === value);
}

export function getLanguageMeta(code: LanguageCode) {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}
