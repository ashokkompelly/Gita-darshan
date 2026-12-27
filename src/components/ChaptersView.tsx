import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Bookmark, Check, Search } from 'lucide-react';
import { GITA_CHAPTERS } from '../data/gitaCatalog';
import { SCENE_ASSETS } from '../data/scenes';
import {
  calculateChapterProgress,
  getVerseId,
  isValidChapterVerse,
  TOTAL_GITA_VERSES,
} from '../utils/gitaLogic';

interface ChaptersViewProps {
  activeChapter: number;
  activeVerse: number;
  readVerseIds: ReadonlySet<string>;
  bookmarkedIds: ReadonlySet<string>;
  onSelectVerse: (chapter: number, verse: number) => void;
}

function MiniProgressRing({ percent }: { percent: number }) {
  const r = 11;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(100, percent)) / 100);
  return (
    <div className="neu-inset-sm w-9 h-9 rounded-full flex items-center justify-center shrink-0">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <circle
          cx="14"
          cy="14"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          className="text-[#1A4B78]/14 dark:text-white/10"
        />
        <circle
          cx="14"
          cy="14"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 14 14)"
          className="text-[#1A4B78] dark:text-[#DFB15B] transition-all duration-500"
        />
      </svg>
    </div>
  );
}

export function ChaptersView({
  activeChapter,
  activeVerse,
  readVerseIds,
  bookmarkedIds,
  onSelectVerse,
}: ChaptersViewProps) {
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [jumpError, setJumpError] = useState<string | null>(null);

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GITA_CHAPTERS;
    return GITA_CHAPTERS.filter(
      (ch) =>
        String(ch.number) === q ||
        ch.englishName.toLowerCase().includes(q) ||
        ch.transliteration.toLowerCase().includes(q) ||
        ch.yogaLabel.toLowerCase().includes(q) ||
        ch.sanskritName.includes(q),
    );
  }, [query]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = query.trim().match(/^(\d{1,2})\s*[.:,\s]\s*(\d{1,2})$/);
    if (!match) {
      setJumpError('Enter chapter.verse like 2.47 or 18.66');
      return;
    }
    const ch = Number(match[1]);
    const v = Number(match[2]);
    if (!isValidChapterVerse(ch, v)) {
      setJumpError(`Verse ${ch}.${v} is outside canonical chapter bounds.`);
      return;
    }
    setJumpError(null);
    onSelectVerse(ch, v);
  };

  if (selectedChapter !== null) {
    const meta = GITA_CHAPTERS[selectedChapter - 1];
    const progress = calculateChapterProgress(selectedChapter, readVerseIds);
    const scene = SCENE_ASSETS[meta.defaultScene];
    const verses = Array.from({ length: meta.verseCount }, (_, i) => i + 1);

    return (
      <motion.div
        key={`chapter-${selectedChapter}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-14"
      >
        <button
          type="button"
          onClick={() => setSelectedChapter(null)}
          className="neu-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-2xl text-sm font-medium text-[#1A4B78] dark:text-[#DFB15B] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All 18 chapters
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch mb-8">
          <div className="md:col-span-5 neu-raised-lg rounded-[28px] p-3">
            <div className="neu-inset relative w-full h-full overflow-hidden rounded-[20px] aspect-[4/3] md:aspect-auto">
              <img
                src={scene.src}
                alt={scene.title}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${scene.scaleClass}`}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#080C15]/75 via-transparent to-transparent"
              />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-white/95">
                <span className="tabular-nums font-medium">Adhyaya {meta.number}</span>
                <span className="tabular-nums">{meta.verseCount} shlokas</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 neu-raised-lg rounded-[28px] p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs text-[#4A5A75] dark:text-[#9AA8C1] tabular-nums">
              Adhyaya {meta.number} · {meta.verseCount} shlokas · {progress.read} read
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#162238] dark:text-[#EEF1F7]">
              {meta.englishName}
            </h1>
            <p className="mt-1 font-sanskrit text-base text-[#1A4B78] dark:text-[#DFB15B]">
              {meta.sanskritName} · {meta.transliteration}
            </p>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4A5A75] dark:text-[#C5CFE0] max-w-[62ch]">
              {meta.summary}
            </p>
            <div className="mt-6">
              <div className="h-2.5 w-full rounded-full neu-inset-sm overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.percent}%` }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full bg-gradient-to-r from-[#1A4B78] to-[#3B79B3] dark:from-[#C7933E] dark:to-[#F0CA7B] ${
                    progress.read > 0 ? 'min-w-[8px]' : ''
                  }`}
                />
              </div>
              <p className="mt-2 text-xs tabular-nums text-[#4A5A75] dark:text-[#9AA8C1]">
                {progress.percent}% completed
              </p>
            </div>
          </div>
        </div>

        <h2 className="font-display text-2xl font-semibold text-[#162238] dark:text-[#EEF1F7] mb-5">
          All {meta.verseCount} Shlokas
        </h2>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3.5">
          {verses.map((vNum) => {
            const id = getVerseId(meta.number, vNum);
            const isVerseRead = readVerseIds.has(id);
            const isVerseSaved = bookmarkedIds.has(id);
            const isCurrent = activeChapter === meta.number && activeVerse === vNum;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectVerse(meta.number, vNum)}
                aria-label={`Open chapter ${meta.number} verse ${vNum}${
                  isVerseRead ? ', read' : ''
                }${isVerseSaved ? ', saved' : ''}`}
                className={`min-h-[54px] rounded-2xl text-sm tabular-nums font-semibold flex flex-col items-center justify-center cursor-pointer ${
                  isCurrent
                    ? 'neu-btn-accent'
                    : isVerseRead
                      ? 'neu-inset text-[#19633B] dark:text-[#7BE0A8]'
                      : 'neu-btn text-[#162238] dark:text-[#EEF1F7]'
                }`}
              >
                <span>{vNum}</span>
                <span className="flex items-center gap-1 mt-0.5 h-3">
                  {isVerseRead && <Check className="w-3 h-3" aria-hidden="true" />}
                  {isVerseSaved && (
                    <Bookmark className="w-2.5 h-2.5" fill="currentColor" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-14">
      <div className="neu-raised rounded-[26px] p-5 sm:p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#4A5A75] dark:text-[#9AA8C1] tabular-nums">
            18 Adhyayas · {TOTAL_GITA_VERSES} Shlokas
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#162238] dark:text-[#EEF1F7]">
            All 18 Chapters
          </h1>
        </div>

        <form onSubmit={handleJumpSubmit} className="w-full sm:w-80">
          <label htmlFor="chapter-search" className="sr-only">
            Search chapters or jump to chapter.verse
          </label>
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#4A5A75] dark:text-[#9AA8C1] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="chapter-search"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setJumpError(null);
              }}
              placeholder="Search chapter or jump (e.g. 2.47)"
              className="neu-input w-full min-h-[46px] pl-11 pr-4 rounded-2xl text-sm text-[#162238] dark:text-[#EEF1F7] placeholder:text-[#667691] dark:placeholder:text-[#7E8DA9]"
            />
          </div>
          {jumpError && (
            <p className="mt-1.5 text-xs text-[#9B2C2C] dark:text-[#F4A7A7]">{jumpError}</p>
          )}
        </form>
      </div>

      {filteredChapters.length === 0 ? (
        <div className="neu-raised rounded-[28px] p-10 text-center">
          <p className="font-display text-2xl text-[#162238] dark:text-[#EEF1F7]">
            No matching chapter
          </p>
          <p className="mt-2 text-sm text-[#4A5A75] dark:text-[#9AA8C1]">
            Try searching by chapter number (1–18), title, or press Enter with a verse like 11.32.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredChapters.map((ch, index) => {
            const progress = calculateChapterProgress(ch.number, readVerseIds);
            const scene = SCENE_ASSETS[ch.defaultScene];

            return (
              <motion.button
                key={ch.number}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(index * 0.025, 0.32),
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => setSelectedChapter(ch.number)}
                className="group neu-raised text-left rounded-[26px] p-3 cursor-pointer flex flex-col"
              >
                <div className="neu-inset relative aspect-[16/9] w-full overflow-hidden rounded-[18px] bg-[#101828]">
                  <img
                    src={scene.src}
                    alt={`${scene.title} for Chapter ${ch.number}`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500 ease-out ${scene.scaleClass}`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#080C15]/82 via-[#080C15]/12 to-transparent"
                  />
                  <span className="absolute bottom-2.5 left-3.5 text-xs font-medium text-white/95 tabular-nums">
                    Chapter {ch.number} · {ch.verseCount} verses
                  </span>
                </div>

                <div className="px-2 pt-4 pb-1.5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-sanskrit text-sm text-[#1A4B78] dark:text-[#DFB15B]">
                        {ch.sanskritName}
                      </p>
                      <h2 className="mt-0.5 font-display text-[21px] font-semibold text-[#162238] dark:text-[#EEF1F7] leading-snug line-clamp-1">
                        {ch.englishName}
                      </h2>
                    </div>
                    <MiniProgressRing percent={progress.percent} />
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#4A5A75] dark:text-[#9AA8C1] line-clamp-2 flex-1">
                    {ch.summary}
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#162238]/8 dark:border-white/8 flex items-center justify-between text-xs text-[#4A5A75] dark:text-[#9AA8C1] tabular-nums">
                    <span>{ch.yogaLabel}</span>
                    <span>
                      {progress.read}/{ch.verseCount} read
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
