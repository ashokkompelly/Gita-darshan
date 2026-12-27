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
          <p className="text-xs text-[#4A5A75] dark:text-[#9AA8C1] tabular-nums">
            {bookmarks.length} saved · {isSignedIn ? 'Cloud synced' : 'Saved on this device'}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#162238] dark:text-[#EEF1F7]">
            Saved Shlokas
          </h1>
        </div>

        {usedChapters.length > 1 && (
          <div className="flex items-center gap-2">
            <label htmlFor="bookmark-chapter-filter" className="sr-only">
              Filter saved verses by chapter
            </label>
            <select
              id="bookmark-chapter-filter"
              value={filterChapter}
              onChange={(e) => setFilterChapter(Number(e.target.value))}
              className="neu-input min-h-[42px] rounded-2xl px-4 text-sm text-[#162238] dark:text-[#EEF1F7] cursor-pointer"
            >
              <option value={0} className="bg-[#E6ECF5] dark:bg-[#181E2B]">All chapters</option>
              {usedChapters.map((ch) => (
                <option key={ch} value={ch} className="bg-[#E6ECF5] dark:bg-[#181E2B]">
                  Chapter {ch}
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
          <div className="neu-inset w-16 h-16 rounded-2xl text-[#1A4B78] dark:text-[#DFB15B] flex items-center justify-center mx-auto mb-5">
            <Bookmark className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#162238] dark:text-[#EEF1F7]">
            No saved shlokas yet
          </h2>
          <p className="mt-2 text-sm text-[#4A5A75] dark:text-[#9AA8C1] leading-relaxed">
            Tap Save on any verse across the 18 chapters to keep it close along with your own personal reflections.
          </p>
          <button
            type="button"
            onClick={onExploreChapters}
            className="neu-btn-accent mt-6 min-h-[46px] px-6 rounded-2xl text-sm font-medium cursor-pointer"
          >
            Explore Chapters
          </button>
        </motion.div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-7">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => {
              const chapterMeta = GITA_CHAPTERS[item.chapter - 1];
              const featured = FEATURED_VERSES[getVerseId(item.chapter, item.verse)];
              const scene = SCENE_ASSETS[getSceneKeyForVerse(item.chapter, item.verse)];
              const meaningSnippet =
                featured?.translations[language]?.meaning ||
                featured?.translations.en?.meaning ||
                'Open this shloka to read its full Sanskrit text, audio recitation, and meaning in your selected language.';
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
                        alt={scene.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover rounded-xl ${scene.scaleClass}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#4A5A75] dark:text-[#9AA8C1] tabular-nums">
                        Chapter {item.chapter}.{item.verse} · {chapterMeta.englishName}
                      </p>
                      {featured && (
                        <p className="mt-1 font-sanskrit text-sm text-[#162238] dark:text-[#EEF1F7] line-clamp-1">
                          {featured.sanskrit.replace(/\n+/g, ' ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#4A5A75] dark:text-[#C5CFE0] line-clamp-2">
                        {meaningSnippet}
                      </p>
                    </div>
                  </div>

                  {/* Personal note well */}
                  <div className="flex-1">
                    {isEditing ? (
                      <div>
                        <label htmlFor={`note-${item.verseId}`} className="sr-only">
                          Personal reflection note for {item.chapter}.{item.verse}
                        </label>
                        <textarea
                          id={`note-${item.verseId}`}
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                          rows={3}
                          placeholder="Write a quiet personal reflection..."
                          className="neu-input w-full rounded-2xl p-3.5 text-sm text-[#162238] dark:text-[#EEF1F7]"
                        />
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-xs tabular-nums text-[#4A5A75] dark:text-[#9AA8C1]">
                            {draftNote.length}/{MAX_NOTE_LENGTH}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="neu-btn min-h-[38px] px-3.5 rounded-xl text-xs text-[#4A5A75] dark:text-[#9AA8C1] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => commitNote(item)}
                              className="neu-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              Save note
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="neu-inset-sm w-full min-h-[44px] rounded-2xl px-4 py-2.5 text-left text-xs text-[#4A5A75] dark:text-[#9AA8C1] hover:text-[#162238] dark:hover:text-[#EEF1F7] transition-colors cursor-pointer"
                      >
                        {item.note ? (
                          <span className="italic text-[#162238] dark:text-[#EEF1F7]">
                            “{item.note}”
                          </span>
                        ) : (
                          <span>Add a personal reflection note...</span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenVerse(item.chapter, item.verse)}
                      className="neu-btn inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl text-xs sm:text-sm font-medium text-[#1A4B78] dark:text-[#DFB15B] cursor-pointer"
                    >
                      Open shloka
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(item.chapter, item.verse)}
                      aria-label={`Remove bookmark for chapter ${item.chapter} verse ${item.verse}`}
                      className="neu-btn min-h-[42px] min-w-[42px] rounded-2xl text-[#4A5A75] dark:text-[#9AA8C1] hover:text-[#9B2C2C] dark:hover:text-[#F4A7A7] flex items-center justify-center cursor-pointer"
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
