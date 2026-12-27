import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  Loader2,
  RotateCcw,
  BookOpen,
  Shuffle,
} from 'lucide-react';
import { GITA_CHAPTERS } from '../data/gitaCatalog';
import type { AudioVoiceId } from '../data/audioVoices';
import { FEATURED_VERSES, type SlokaContent, type WordMeaning } from '../data/featuredVerses';
import {
  SUPPORTED_LANGUAGES,
  getLanguageMeta,
  getVerseId,
  getGlobalVerseIndex,
  TOTAL_GITA_VERSES,
  type LanguageCode,
} from '../utils/gitaLogic';
import { SceneArtwork } from './SceneArtwork';
import { AudioPlayerPanel, useVerseAudio } from './AudioPlayerPanel';
import {
  formatTemplate,
  getLocalizedChapter,
  getLocalizedSpeaker,
  getUiCopy,
} from '../data/i18n';

interface VerseReaderViewProps {
  chapter: number;
  verse: number;
  language: LanguageCode;
  audioVoice: AudioVoiceId;
  isDailyVerse: boolean;
  isRead: boolean;
  isBookmarked: boolean;
  currentStreak: number;
  totalReadCount: number;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleRead: () => void;
  onToggleBookmark: () => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToDaily: () => void;
  onRandomVerse: () => void;
  onOpenChapters: () => void;
}

interface ResolvedSloka {
  speaker: string;
  sanskrit: string;
  transliteration: string;
  wordMeanings: WordMeaning[];
  meaning: string;
  reflection: string;
  fullyLocalized: boolean;
}

const SLOKA_CLIENT_STORAGE_KEY = 'gita_darshan_sloka_v2_cache';
const clientVerseCache = new Map<string, ResolvedSloka>();

function readClientSlokaCache(key: string): ResolvedSloka | null {
  const mem = clientVerseCache.get(key);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(SLOKA_CLIENT_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, ResolvedSloka>;
    const hit = map?.[key];
    if (hit && hit.sanskrit && hit.meaning) {
      clientVerseCache.set(key, hit);
      return hit;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeClientSlokaCache(key: string, value: ResolvedSloka): void {
  clientVerseCache.set(key, value);
  try {
    const raw = localStorage.getItem(SLOKA_CLIENT_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ResolvedSloka>) : {};
    const keys = Object.keys(map);
    if (keys.length > 60) {
      delete map[keys[0]];
    }
    map[key] = value;
    localStorage.setItem(SLOKA_CLIENT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function VerseReaderView({
  chapter,
  verse,
  language,
  audioVoice,
  isDailyVerse,
  isRead,
  isBookmarked,
  currentStreak,
  totalReadCount,
  onChangeLanguage,
  onToggleRead,
  onToggleBookmark,
  onPrev,
  onNext,
  onJumpToDaily,
  onRandomVerse,
  onOpenChapters,
}: VerseReaderViewProps) {
  const chapterMeta = GITA_CHAPTERS[chapter - 1];
  const localizedChapter = getLocalizedChapter(chapter, language);
  const copy = getUiCopy(language);
  const verseKey = getVerseId(chapter, verse);
  const featured: SlokaContent | undefined = FEATURED_VERSES[verseKey];
  const globalIndex = getGlobalVerseIndex(chapter, verse);
  const langMeta = getLanguageMeta(language);
  const displayLang = langMeta.nativeName;
  const totalPct = Math.round((totalReadCount / TOTAL_GITA_VERSES) * 100);

  const [resolved, setResolved] = useState<ResolvedSloka | null>(() => {
    const cacheKey = `v2_${verseKey}_${language}`;
    const cached = readClientSlokaCache(cacheKey);
    if (cached) return cached;
    const initialTranslation = featured?.translations[language];
    if (featured && initialTranslation) {
      return {
        speaker: getLocalizedSpeaker(featured.speaker, language),
        sanskrit: featured.sanskrit,
        transliteration: language === 'en' ? featured.transliteration : '',
        wordMeanings: language === 'en' ? featured.wordMeanings : [],
        meaning: initialTranslation.meaning,
        reflection: initialTranslation.reflection,
        fullyLocalized: language === 'en',
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [localizingDetails, setLocalizingDetails] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWords, setShowWords] = useState(true);
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const audioPlayer = useVerseAudio({
    chapter,
    verse,
    language,
    audioVoice,
    sanskritText: resolved?.sanskrit || '',
    meaningText: resolved?.meaning || '',
  });

  useEffect(() => {
    setSelectedWordIdx(null);
    setCopied(false);
  }, [verseKey]);

  useEffect(() => {
    let cancelled = false;
    setErrorMsg(null);
    setLocalizingDetails(false);

    const cacheKey = `v2_${verseKey}_${language}`;
    const localFeaturedTranslation = featured?.translations[language];

    // English featured verses are already 100% localized (transliteration, word meanings, meaning, reflection)
    if (featured && language === 'en' && localFeaturedTranslation && reloadTick === 0) {
      setResolved({
        speaker: getLocalizedSpeaker(featured.speaker, 'en'),
        sanskrit: featured.sanskrit,
        transliteration: featured.transliteration,
        wordMeanings: featured.wordMeanings,
        meaning: localFeaturedTranslation.meaning,
        reflection: localFeaturedTranslation.reflection,
        fullyLocalized: true,
      });
      setLoading(false);
      return;
    }

    const cached = readClientSlokaCache(cacheKey);
    if (cached && reloadTick === 0) {
      setResolved(cached);
      setLoading(false);
      return;
    }

    // Show original Sanskrit lines immediately (and curated meaning if available) while fetching full localization
    if (featured) {
      setResolved({
        speaker: getLocalizedSpeaker(featured.speaker, language),
        sanskrit: featured.sanskrit,
        transliteration: '',
        wordMeanings: [],
        meaning: localFeaturedTranslation?.meaning ?? '',
        reflection: localFeaturedTranslation?.reflection ?? '',
        fullyLocalized: false,
      });
    } else {
      setResolved(null);
    }

    const fetchVerse = async () => {
      const hasImmediateMeaning = Boolean(featured && localFeaturedTranslation);
      if (hasImmediateMeaning) {
        setLocalizingDetails(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await fetch('/api/gita/sloka', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chapter,
            verse,
            language,
            existingSanskrit: featured?.sanskrit ?? '',
          }),
        });
        const data = (await res.json()) as Partial<ResolvedSloka> & { error?: string };
        if (!res.ok || !data.sanskrit || !data.meaning) {
          throw new Error(data.error || copy.reader.loadError);
        }
        const next: ResolvedSloka = {
          speaker:
            language === 'en'
              ? getLocalizedSpeaker(data.speaker || featured?.speaker || 'Sri Krishna', 'en')
              : data.speaker || getLocalizedSpeaker(featured?.speaker || 'Sri Krishna', language),
          // Original Sanskrit shloka lines are ALWAYS preserved verbatim in Devanagari
          sanskrit: featured?.sanskrit || data.sanskrit,
          transliteration: data.transliteration || (language === 'en' ? featured?.transliteration || '' : ''),
          wordMeanings:
            Array.isArray(data.wordMeanings) && data.wordMeanings.length > 0
              ? data.wordMeanings
              : language === 'en'
                ? featured?.wordMeanings || []
                : [],
          meaning: data.meaning,
          reflection: data.reflection || localFeaturedTranslation?.reflection || '',
          fullyLocalized: true,
        };
        writeClientSlokaCache(cacheKey, next);
        if (!cancelled) {
          setResolved(next);
          setLoading(false);
          setLocalizingDetails(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoading(false);
          setLocalizingDetails(false);
          // Only show fatal error if we have no curated meaning already rendered
          if (!hasImmediateMeaning) {
            setErrorMsg(err instanceof Error ? err.message : copy.reader.loadError);
          }
        }
      }
    };

    void fetchVerse();
    return () => {
      cancelled = true;
    };
  }, [chapter, verse, language, verseKey, featured, reloadTick, copy.reader.loadError]);

  const handleCopyVerse = async () => {
    if (!resolved?.sanskrit) return;
    const text = `Bhagavad Gita ${chapter}.${verse}\n${resolved.sanskrit}\n\n${resolved.meaning || ''}`.trim();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
      {/* Interactive Homepage Hero Strip: Sculpted Title + Live Progress & Streak Well */}
      <div className="neu-raised rounded-[26px] p-5 sm:p-6 mb-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4A5A75] dark:text-[#B9A67E]">
            <span>{isDailyVerse ? copy.reader.shlokaOfDay : `${copy.reader.chapterLabel} ${chapter}`}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {chapter}.{verse} {copy.reader.ofWord} {chapterMeta.verseCount}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {copy.reader.verseLabel} {globalIndex} / {TOTAL_GITA_VERSES}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-[30px] font-bold text-[#162238] dark:text-[#FAF2DF] leading-tight text-balance">
            {chapter}. {localizedChapter.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            id="random-shloka-btn"
            onClick={onRandomVerse}
            aria-label={copy.reader.randomAria}
            className="neu-btn inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-2xl text-xs font-semibold text-[#1A4B78] dark:text-[#E5B85B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.reader.randomShloka}</span>
          </button>

          {!isDailyVerse && (
            <button
              type="button"
              onClick={onJumpToDaily}
              className="neu-btn min-h-[42px] px-4 rounded-2xl text-xs font-medium text-[#4A5A75] dark:text-[#D9C7A3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.reader.todaysVerse}
            </button>
          )}

          {/* Sculpted Streak & Progress Readout */}
          <div className="neu-inset-sm rounded-2xl px-4 py-2.5 flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#B07C22] dark:text-[#E5B85B]" aria-hidden="true" />
              <span className="text-xs font-semibold tabular-nums text-[#162238] dark:text-[#FAF2DF]">
                {currentStreak}{copy.reader.daysShort}
              </span>
            </div>
            <div className="w-24 sm:w-28">
              <div className="flex items-center justify-between text-[11px] text-[#4A5A75] dark:text-[#B9A67E] tabular-nums mb-1">
                <span>{totalReadCount}/{TOTAL_GITA_VERSES}</span>
                <span>{totalPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full neu-inset-sm overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${totalPct}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full bg-gradient-to-r from-[#1A4B78] to-[#3B79B3] dark:from-[#C6902E] dark:to-[#F2CE7A] ${
                    totalReadCount > 0 ? 'min-w-[6px]' : ''
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Balanced 2-Column Sculpted Reading Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left column: Krishna & Arjuna artwork and chapter overview */}
        <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-20">
          <SceneArtwork
            chapter={chapter}
            verse={verse}
            speaker={resolved?.speaker || getLocalizedSpeaker('Sri Krishna', language)}
            language={language}
          />

          <div className="hidden lg:block neu-raised rounded-[24px] p-5">
            <p className="font-sanskrit text-base text-[#1A4B78] dark:text-[#E5B85B]">
              {language === 'en' ? chapterMeta.sanskritName : localizedChapter.name}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">
              {localizedChapter.summary}
            </p>
            <button
              type="button"
              onClick={onOpenChapters}
              className="neu-btn mt-4 min-h-[40px] px-4 rounded-xl inline-flex items-center gap-2 text-xs font-medium text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.reader.browseChapters}
            </button>
          </div>
        </div>

        {/* Right column: Sculpted Sanskrit Sanctuary + Bottom Multilingual Meaning */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <article className="relative overflow-hidden neu-raised-lg rounded-[28px] p-6 sm:p-8">
            {/* Subtle carved geometric motif */}
            <svg
              aria-hidden="true"
              viewBox="0 0 260 260"
              fill="none"
              className="pointer-events-none absolute -top-12 -right-12 w-52 h-52 opacity-[0.06] dark:opacity-[0.08] text-[#1A4B78] dark:text-[#E5B85B]"
            >
              <circle cx="130" cy="130" r="95" stroke="currentColor" strokeWidth="1" />
              <circle cx="130" cy="130" r="68" stroke="currentColor" strokeWidth="0.7" strokeDasharray="4 6" />
              <circle cx="130" cy="130" r="42" stroke="currentColor" strokeWidth="0.8" />
            </svg>

            <div className="relative flex items-center justify-between gap-2 pb-4 border-b border-[#162238]/10 dark:border-[#E5B85B]/16 text-xs text-[#4A5A75] dark:text-[#B9A67E]">
              <span>{resolved?.speaker || getLocalizedSpeaker('Sri Krishna', language)}</span>
              <span className="tabular-nums font-semibold text-[#1A4B78] dark:text-[#E5B85B]">
                {copy.reader.adhyayaLabel} {chapter} · {copy.reader.shlokaLabel} {verse}
              </span>
            </div>

            <div className="my-5 neu-inset rounded-[22px] px-5 py-7 sm:px-8 sm:py-8 text-center">
              <div className="mb-5 text-left">
                <AudioPlayerPanel player={audioPlayer} mode="sanskrit" />
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={verseKey}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="relative"
                >
                  {resolved?.sanskrit ? (
                    <div>
                      <p
                        lang="sa"
                        className="font-sanskrit text-xl sm:text-[26px] leading-[1.85] font-medium text-[#162238] dark:text-[#F4F6FA] whitespace-pre-line"
                      >
                        {resolved.sanskrit}
                      </p>
                      {resolved.transliteration ? (
                        <p
                          lang={language}
                          className={`mt-4 text-sm sm:text-[15px] leading-relaxed text-[#4A5A75] dark:text-[#D9C7A3] whitespace-pre-line max-w-xl mx-auto ${
                            language === 'en' || language === 'es' ? 'italic' : ''
                          }`}
                        >
                          {resolved.transliteration}
                        </p>
                      ) : (localizingDetails || loading) ? (
                        <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#4A5A75] dark:text-[#B9A67E]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A4B78] dark:text-[#E5B85B]" aria-hidden="true" />
                          <span>{formatTemplate(copy.reader.localizingShloka, { lang: displayLang })}</span>
                        </p>
                      ) : null}
                    </div>
                  ) : loading ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-3 text-sm text-[#4A5A75] dark:text-[#B9A67E]">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1A4B78] dark:text-[#E5B85B]" aria-hidden="true" />
                      <span>{formatTemplate(copy.reader.loadingShloka, { ref: `${chapter}.${verse}` })}</span>
                    </div>
                  ) : (
                    <div className="py-6 text-center">
                      <p className="text-sm text-[#9B2C2C] dark:text-[#F4A7A7]">
                        {errorMsg || copy.reader.loadError}
                      </p>
                      <button
                        type="button"
                        onClick={() => setReloadTick((t) => t + 1)}
                        className="neu-btn-accent mt-4 inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-2xl text-sm font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        {copy.reader.tryAgain}
                      </button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Tactile Neumorphic Reader Actions */}
            <div className="relative pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleRead}
                  aria-pressed={isRead}
                  className={`inline-flex items-center gap-2 min-h-[46px] px-5 rounded-2xl text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    isRead
                      ? 'neu-inset text-[#19633B] dark:text-[#7BE0A8]'
                      : 'neu-btn-accent'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {isRead ? copy.reader.readDone : copy.reader.markRead}
                </button>

                <button
                  type="button"
                  onClick={onToggleBookmark}
                  aria-label={isBookmarked ? copy.reader.saved : copy.reader.save}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center gap-2 min-h-[46px] px-4 rounded-2xl text-sm font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    isBookmarked
                      ? 'neu-inset text-[#9A6E1B] dark:text-[#E5B85B]'
                      : 'neu-btn text-[#162238] dark:text-[#FAF2DF]'
                  }`}
                >
                  <Bookmark
                    className="w-4 h-4"
                    fill={isBookmarked ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                  {isBookmarked ? copy.reader.saved : copy.reader.save}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyVerse()}
                  aria-label={copy.reader.copyAria}
                  className={`min-h-[46px] min-w-[46px] rounded-2xl flex items-center justify-center cursor-pointer ${
                    copied
                      ? 'neu-inset text-[#19633B] dark:text-[#7BE0A8]'
                      : 'neu-btn text-[#4A5A75] dark:text-[#B9A67E] hover:text-[#162238] dark:hover:text-[#FAF2DF]'
                  }`}
                >
                  {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label={copy.reader.prevAria}
                  className="neu-btn min-h-[46px] min-w-[46px] rounded-2xl text-[#162238] dark:text-[#FAF2DF] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label={copy.reader.nextAria}
                  className="neu-btn min-h-[46px] min-w-[46px] rounded-2xl text-[#162238] dark:text-[#FAF2DF] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>

          {/* Bottom Meaning Section in Desired Language */}
          <section
            aria-label={formatTemplate(copy.reader.meaningIn, { lang: displayLang })}
            className="neu-raised-lg rounded-[28px] p-6 sm:p-8"
          >
            <div className="space-y-4 pb-4 border-b border-[#162238]/10 dark:border-[#E5B85B]/16">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="font-display text-xl sm:text-[22px] font-bold text-[#162238] dark:text-[#FAF2DF]">
                  {formatTemplate(copy.reader.meaningIn, { lang: displayLang })}
                </h2>
                <AudioPlayerPanel player={audioPlayer} mode="meaning" />
              </div>

              <label className="sr-only" htmlFor="meaning-language-select">
                Select translation language
              </label>
              <select
                id="meaning-language-select"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="neu-input min-h-[44px] w-full max-w-full rounded-2xl px-4 text-sm text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${verseKey}_${language}_${Boolean(resolved?.meaning)}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              >
                {resolved?.meaning ? (
                  <div className="pt-5">
                    <p className="text-base sm:text-[17px] leading-[1.8] text-[#162238] dark:text-[#FAF2DF] max-w-[68ch]">
                      {resolved.meaning}
                    </p>

                    {resolved.reflection && (
                      <div className="mt-6 neu-inset-sm rounded-2xl p-4 sm:p-5">
                        <p className="text-xs font-semibold text-[#1A4B78] dark:text-[#E5B85B] mb-1.5">
                          {copy.reader.dailyReflection}
                        </p>
                        <p className="text-sm sm:text-[15px] leading-relaxed text-[#4A5A75] dark:text-[#D9C7A3] max-w-[65ch]">
                          {resolved.reflection}
                        </p>
                      </div>
                    )}
                  </div>
                ) : errorMsg ? (
                  <div className="py-6 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-[#9B2C2C] dark:text-[#F4A7A7]">
                      {errorMsg}
                    </p>
                    <button
                      type="button"
                      onClick={() => setReloadTick((t) => t + 1)}
                      className="neu-btn min-h-[42px] px-4 rounded-2xl text-sm font-medium text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
                    >
                      {copy.reader.retryTranslation}
                    </button>
                  </div>
                ) : (
                  <div className="py-8 flex items-center gap-3 text-sm text-[#4A5A75] dark:text-[#B9A67E]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1A4B78] dark:text-[#E5B85B]" aria-hidden="true" />
                    <span>{formatTemplate(copy.reader.translating, { lang: displayLang })}</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Interactive Word-by-word Glossary (tap any card to focus/recess it) */}
            {resolved?.wordMeanings && resolved.wordMeanings.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#162238]/10 dark:border-[#E5B85B]/16">
                <button
                  type="button"
                  aria-expanded={showWords}
                  onClick={() => setShowWords((v) => !v)}
                  className="neu-btn min-h-[44px] w-full px-4 rounded-2xl flex items-center justify-between text-sm font-medium text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
                >
                  <span>{copy.reader.wordByWord}</span>
                  <span className="text-xs text-[#4A5A75] dark:text-[#B9A67E]">
                    {showWords ? copy.reader.hide : copy.reader.show}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {showWords && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 pb-2 px-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {resolved.wordMeanings.map((item, idx) => {
                          const focused = selectedWordIdx === idx;
                          return (
                            <button
                              key={`${item.word}-${idx}`}
                              type="button"
                              aria-pressed={focused}
                              onClick={() => setSelectedWordIdx(focused ? null : idx)}
                              className={`text-left flex items-baseline justify-between gap-3 rounded-2xl px-4 py-3 text-sm cursor-pointer transition-all ${
                                focused
                                  ? 'neu-inset text-[#162238] dark:text-[#FAF2DF]'
                                  : 'neu-btn text-[#162238] dark:text-[#FAF2DF]'
                              }`}
                            >
                              <span
                                lang={language}
                                className={`font-semibold text-[#1A4B78] dark:text-[#E5B85B] shrink-0 ${
                                  language === 'en' || language === 'es' ? 'italic' : ''
                                }`}
                              >
                                {item.word}
                              </span>
                              <span className="text-right text-[#4A5A75] dark:text-[#E6D6B4] text-xs sm:text-sm">
                                {item.meaning}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
