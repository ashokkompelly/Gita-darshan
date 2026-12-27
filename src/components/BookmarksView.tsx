import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Trash2, ArrowRight, Save } from 'lucide-react';
import { GITA_CHAPTERS } from '../data/gitaCatalog';
import { FEATURED_VERSES } from '../data/featuredVerses';
import { SCENE_ASSETS } from '../data/scenes';
import {
  getSceneKeyForVerse,
  getVerseId,
  MAX_NOTE_LENGTH,
  type LanguageCode,
} from '../utils/gitaLogic';
import { getLocalizedChapter, getLocalizedScene, getUiCopy } from '../data/i18n';

export interface SavedBookmarkItem {
  verseId: string;
  chapter: number;
  verse: number;
  note: string;
}

interface BookmarksViewProps {
  bookmarks: SavedBookmarkItem[];
  language: LanguageCode;
  isSignedIn: boolean;
  onOpenVerse: (chapter: number, verse: number) => void;
  onSaveNote: (chapter: number, verse: number, note: string) => void;
  onRemoveBookmark: (chapter: number, verse: number) => void;
  onExploreChapters: () => void;
}

export function BookmarksView({
  bookmarks,
  language,
  isSignedIn,
  onOpenVerse,
  onSaveNote,
  onRemoveBookmark,
  onExploreChapters,
}: BookmarksViewProps) {
  const [filterChapter, setFilterChapter] = useState<number>(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const copy = getUiCopy(language);

  const filtered = useMemo(() => {
    const list =
      filterChapter === 0
        ? bookmarks
        : bookmarks.filter((item) => item.chapter === filterChapter);
    return [...list].sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
  }, [bookmarks, filterChapter]);

  const usedChapters = useMemo(() => {
    return Array.from(new Set(bookmarks.map((b) => b.chapter))).sort((a, b) => a - b);
  }, [bookmarks]);

  const startEditing = (item: SavedBookmarkItem) => {
    setEditingId(item.verseId);
    setDraftNote(item.note);
  };

  const commitNote = (item: SavedBookmarkItem) => {
    onSaveNote(item.chapter, item.verse, draftNote.slice(0, MAX_NOTE_LENGTH));
    setEditingId(null);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-14">
      <div className="neu-raised rounded-[26px] p-5 sm:p-6 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
            {bookmarks.length} {copy.bookmarks.savedCountSuffix} ·{' '}
            {isSignedIn ? copy.bookmarks.cloudSynced : copy.bookmarks.localSaved}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-[30px] font-bold leading-tight text-[#162238] dark:text-[#FAF2DF]">
            {copy.bookmarks.title}
          </h1>
        </div>

        {usedChapters.length > 1 && (
          <div className="flex items-center gap-2">
            <label htmlFor="bookmark-chapter-filter" className="sr-only">
              {copy.bookmarks.allChapters}
            </label>
            <select
              id="bookmark-chapter-filter"
              value={filterChapter}
              onChange={(e) => setFilterChapter(Number(e.target.value))}
              className="neu-input min-h-[42px] rounded-2xl px-4 text-sm text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
            >
              <option value={0} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                {copy.bookmarks.allChapters}
              </option>
              {usedChapters.map((ch) => (
                <option key={ch} value={ch} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                  {copy.reader.chapterLabel} {ch}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="neu-raised-lg rounded-[30px] p-10 text-center max-w-xl mx-auto mt-8"
        >
          <div className="neu-inset w-16 h-16 rounded-2xl text-[#1A4B78] dark:text-[#E5B85B] flex items-center justify-center mx-auto mb-5">
            <Bookmark className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl sm:text-[22px] font-bold text-[#162238] dark:text-[#FAF2DF]">
            {copy.bookmarks.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#4A5A75] dark:text-[#B9A67E] leading-relaxed">
            {copy.bookmarks.emptySub}
          </p>
          <button
            type="button"
            onClick={onExploreChapters}
            className="neu-btn-accent mt-6 min-h-[46px] px-6 rounded-2xl text-sm font-medium cursor-pointer"
          >
            {copy.bookmarks.exploreChapters}
          </button>
        </motion.div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-7">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => {
              const chapterMeta = GITA_CHAPTERS[item.chapter - 1];
              const locChapter = getLocalizedChapter(item.chapter, language);
              const featured = FEATURED_VERSES[getVerseId(item.chapter, item.verse)];
              const sceneKey = getSceneKeyForVerse(item.chapter, item.verse);
              const scene = SCENE_ASSETS[sceneKey];
              const sceneText = getLocalizedScene(sceneKey, language);
              const meaningSnippet =
                featured?.translations[language]?.meaning ||
                copy.bookmarks.fallbackSnippet;
              const isEditing = editingId === item.verseId;

              return (
                <motion.article
                  key={item.verseId}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="neu-raised rounded-[28px] p-5 flex flex-col gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="neu-inset w-20 h-20 rounded-2xl overflow-hidden shrink-0 p-1">
                      <img
                        src={scene.src}
                        alt={sceneText.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover rounded-xl ${scene.scaleClass}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
                        {copy.reader.chapterLabel} {item.chapter}.{item.verse} ·{' '}
                        {language === 'en' ? chapterMeta.englishName : locChapter.name}
                      </p>
                      {featured && (
                        <p lang="sa" className="mt-1 font-sanskrit text-sm text-[#162238] dark:text-[#FAF2DF] line-clamp-1">
                          {featured.sanskrit.replace(/\n+/g, ' ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#4A5A75] dark:text-[#E6D6B4] line-clamp-2">
                        {meaningSnippet}
                      </p>
                    </div>
                  </div>

                  {/* Personal note well */}
                  <div className="flex-1">
                    {isEditing ? (
                      <div>
                        <label htmlFor={`note-${item.verseId}`} className="sr-only">
                          {copy.bookmarks.addNotePrompt}
                        </label>
                        <textarea
                          id={`note-${item.verseId}`}
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                          rows={3}
                          placeholder={copy.bookmarks.notePlaceholder}
                          className="neu-input w-full rounded-2xl p-3.5 text-sm text-[#162238] dark:text-[#FAF2DF]"
                        />
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-xs tabular-nums text-[#4A5A75] dark:text-[#B9A67E]">
                            {draftNote.length}/{MAX_NOTE_LENGTH}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="neu-btn min-h-[38px] px-3.5 rounded-xl text-xs text-[#4A5A75] dark:text-[#B9A67E] cursor-pointer"
                            >
                              {copy.bookmarks.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() => commitNote(item)}
                              className="neu-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              {copy.bookmarks.saveNote}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="neu-inset-sm w-full min-h-[44px] rounded-2xl px-4 py-2.5 text-left text-xs text-[#4A5A75] dark:text-[#B9A67E] hover:text-[#162238] dark:hover:text-[#FAF2DF] transition-colors cursor-pointer"
                      >
                        {item.note ? (
                          <span className="italic text-[#162238] dark:text-[#FAF2DF]">
                            “{item.note}”
                          </span>
                        ) : (
                          <span>{copy.bookmarks.addNotePrompt}</span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenVerse(item.chapter, item.verse)}
                      className="neu-btn inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl text-xs sm:text-sm font-medium text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer"
                    >
                      {copy.bookmarks.openShloka}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(item.chapter, item.verse)}
                      aria-label={copy.bookmarks.cancel}
                      className="neu-btn min-h-[42px] min-w-[42px] rounded-2xl text-[#4A5A75] dark:text-[#B9A67E] hover:text-[#9B2C2C] dark:hover:text-[#F4A7A7] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
