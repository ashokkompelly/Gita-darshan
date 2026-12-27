import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, Bookmark, Flame, Flower2, Sun, User as UserIcon } from 'lucide-react';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  ensureUserProfile,
  updateUserPreferences,
  fetchUserProgressIds,
  fetchUserBookmarks,
  markVerseReadRemote,
  unmarkVerseReadRemote,
  upsertBookmarkRemote,
  deleteBookmarkRemote,
  type UserProfileDoc,
} from './lib/firebase';
import {
  SUPPORTED_LANGUAGES,
  getDailyVerse,
  getNextVerse,
  getPrevVerse,
  getRandomVerse,
  getVerseId,
  calculateStreak,
  formatLocalDateKey,
  sanitizeBookmarkNote,
  isValidLanguageCode,
  type LanguageCode,
} from './utils/gitaLogic';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { LaunchLoginView } from './components/LaunchLoginView';
import { SplashScreen } from './components/SplashScreen';
import { VerseReaderView } from './components/VerseReaderView';
import { ChaptersView } from './components/ChaptersView';
import { ChantingView } from './components/ChantingView';
import { BookmarksView, type SavedBookmarkItem } from './components/BookmarksView';
import { ProfileView } from './components/ProfileView';
import { DEFAULT_AUDIO_VOICE, isAudioVoiceId, type AudioVoiceId } from './data/audioVoices';
import { formatTemplate, getUiCopy } from './data/i18n';
import { getGoogleSignInErrorMessage } from './utils/authErrors';

type TabId = 'today' | 'chapters' | 'chanting' | 'saved' | 'profile';

const LOCAL_STORAGE_KEY = 'gita_darshan_state_v1';

interface LocalStateSnapshot {
  language: LanguageCode;
  audioVoice: AudioVoiceId;
  darkMode: boolean;
  readIds: string[];
  bookmarks: SavedBookmarkItem[];
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string;
}

function loadLocalState(): LocalStateSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return {
        language: 'en',
        audioVoice: DEFAULT_AUDIO_VOICE,
        darkMode: false,
        readIds: [],
        bookmarks: [],
        currentStreak: 0,
        longestStreak: 0,
        lastReadDate: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalStateSnapshot>;
    return {
      language:
        typeof parsed.language === 'string' && isValidLanguageCode(parsed.language)
          ? parsed.language
          : 'en',
      audioVoice: isAudioVoiceId(parsed.audioVoice) ? parsed.audioVoice : DEFAULT_AUDIO_VOICE,
      darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : false,
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.filter((s) => typeof s === 'string') : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      currentStreak: Number.isFinite(parsed.currentStreak) ? Number(parsed.currentStreak) : 0,
      longestStreak: Number.isFinite(parsed.longestStreak) ? Number(parsed.longestStreak) : 0,
      lastReadDate: typeof parsed.lastReadDate === 'string' ? parsed.lastReadDate : '',
    };
  } catch {
    return {
      language: 'en',
      audioVoice: DEFAULT_AUDIO_VOICE,
      darkMode: false,
      readIds: [],
      bookmarks: [],
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: '',
    };
  }
}

export default function App() {
  const dailyVerse = useMemo(() => getDailyVerse(new Date()), []);
  const initialLocal = useMemo(() => loadLocalState(), []);

  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [enteredAsGuest, setEnteredAsGuest] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [chapter, setChapter] = useState<number>(dailyVerse.chapter);
  const [verse, setVerse] = useState<number>(dailyVerse.verse);
  const [language, setLanguage] = useState<LanguageCode>(initialLocal.language);
  const [audioVoice, setAudioVoice] = useState<AudioVoiceId>(initialLocal.audioVoice);
  const audioVoiceRef = useRef(initialLocal.audioVoice);
  const [darkMode, setDarkMode] = useState<boolean>(initialLocal.darkMode);

  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(initialLocal.readIds));
  const [bookmarks, setBookmarks] = useState<SavedBookmarkItem[]>(initialLocal.bookmarks);
  const [currentStreak, setCurrentStreak] = useState<number>(initialLocal.currentStreak);
  const [longestStreak, setLongestStreak] = useState<number>(initialLocal.longestStreak);
  const [lastReadDate, setLastReadDate] = useState<string>(initialLocal.lastReadDate);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const copy = getUiCopy(language);
  const completeSplash = useCallback(() => setShowSplash(false), []);

  const navigateToTab = (nextTab: TabId) => {
    setActiveTab(nextTab);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Persist guest state to localStorage when not signed in
  useEffect(() => {
    if (firebaseUser) return;
    try {
      const payload: LocalStateSnapshot = {
        language,
        audioVoice,
        darkMode,
        readIds: Array.from(readIds),
        bookmarks,
        currentStreak,
        longestStreak,
        lastReadDate,
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [firebaseUser, language, audioVoice, darkMode, readIds, bookmarks, currentStreak, longestStreak, lastReadDate]);

  // Subscribe to Firebase Auth readiness and hydrate owner-only Firestore data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(user, {
          preferredLanguage: language,
          audioVoice: audioVoiceRef.current,
          darkMode,
          chapter: dailyVerse.chapter,
          verse: dailyVerse.verse,
        });
        setUserProfile(profile);
        setLanguage(profile.preferredLanguage);
        const profileAudioVoice = isAudioVoiceId(profile.audioVoice) ? profile.audioVoice : DEFAULT_AUDIO_VOICE;
        audioVoiceRef.current = profileAudioVoice;
        setAudioVoice(profileAudioVoice);
        setDarkMode(profile.darkMode);
        setCurrentStreak(profile.currentStreak);
        setLongestStreak(profile.longestStreak);
        setLastReadDate(profile.lastReadDate);

        const [progressSet, remoteBookmarks] = await Promise.all([
          fetchUserProgressIds(user.uid),
          fetchUserBookmarks(user.uid),
        ]);
        setReadIds(progressSet);
        setBookmarks(
          remoteBookmarks.map((b) => ({
            verseId: b.verseId,
            chapter: b.chapter,
            verse: b.verse,
            note: b.note || '',
          })),
        );
      } catch (err) {
        console.error('Failed to load profile from Firestore:', err);
        setAuthError(copy.toasts.profileLoadFailed);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
    // Intentionally subscribe once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentVerseId = getVerseId(chapter, verse);
  const isDailyVerse = chapter === dailyVerse.chapter && verse === dailyVerse.verse;
  const isRead = readIds.has(currentVerseId);
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.verseId)), [bookmarks]);
  const isBookmarked = bookmarkedIds.has(currentVerseId);

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      showToast(copy.toasts.signedIn);
    } catch (err) {
      setAuthError(getGoogleSignInErrorMessage(err, copy.toasts, window.location.hostname, import.meta.env.DEV));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutUser();
      const guest = loadLocalState();
      audioVoiceRef.current = guest.audioVoice;
      setAudioVoice(guest.audioVoice);
      setReadIds(new Set(guest.readIds));
      setBookmarks(guest.bookmarks);
      setCurrentStreak(guest.currentStreak);
      setLongestStreak(guest.longestStreak);
      setLastReadDate(guest.lastReadDate);
      setEnteredAsGuest(false);
      navigateToTab('today');
      showToast(copy.toasts.signedOut);
    } catch {
      setAuthError(copy.toasts.signOutFailed);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleChangeLanguage = async (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    if (firebaseUser) {
      try {
        await updateUserPreferences(firebaseUser.uid, { preferredLanguage: nextLang });
        setUserProfile((p) => (p ? { ...p, preferredLanguage: nextLang } : p));
      } catch (err) {
        console.error('Language preference sync failed:', err);
      }
    }
  };

  const handleChangeAudioVoice = async (nextVoice: AudioVoiceId) => {
    audioVoiceRef.current = nextVoice;
    setAudioVoice(nextVoice);
    if (firebaseUser) {
      try {
        await updateUserPreferences(firebaseUser.uid, { audioVoice: nextVoice });
        setUserProfile((profile) => (profile ? { ...profile, audioVoice: nextVoice } : profile));
      } catch (err) {
        console.error('Audio voice preference sync failed:', err);
        showToast(copy.toasts.audioVoiceSyncFailed);
      }
    }
  };

  const handleToggleDarkMode = async () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (firebaseUser) {
      try {
        await updateUserPreferences(firebaseUser.uid, { darkMode: nextDark });
        setUserProfile((p) => (p ? { ...p, darkMode: nextDark } : p));
      } catch (err) {
        console.error('Theme preference sync failed:', err);
      }
    }
  };

  const handleSelectVerse = (nextChapter: number, nextVerse: number) => {
    setChapter(nextChapter);
    setVerse(nextVerse);
    navigateToTab('today');
  };

  const handleToggleRead = async () => {
    const nextSet = new Set(readIds);
    if (isRead) {
      nextSet.delete(currentVerseId);
      setReadIds(nextSet);
      showToast(formatTemplate(copy.toasts.removedRead, { ref: `${chapter}.${verse}` }));
      if (firebaseUser) {
        try {
          await unmarkVerseReadRemote(firebaseUser.uid, chapter, verse, nextSet.size);
          setUserProfile((p) => (p ? { ...p, totalVersesRead: nextSet.size } : p));
        } catch (err) {
          console.error('Failed to unmark read:', err);
        }
      }
      return;
    }

    nextSet.add(currentVerseId);
    setReadIds(nextSet);

    const todayKey = formatLocalDateKey(new Date());
    const localStreak = calculateStreak(lastReadDate, currentStreak, longestStreak, todayKey);
    setCurrentStreak(localStreak.currentStreak);
    setLongestStreak(localStreak.longestStreak);
    setLastReadDate(localStreak.lastReadDate);
    showToast(
      localStreak.streakIncreased
        ? formatTemplate(copy.toasts.markedReadStreak, { n: localStreak.currentStreak })
        : formatTemplate(copy.toasts.markedRead, { ref: `${chapter}.${verse}` }),
    );

    if (firebaseUser && userProfile) {
      try {
        const updated = await markVerseReadRemote(
          firebaseUser.uid,
          chapter,
          verse,
          userProfile,
          nextSet.size,
        );
        setCurrentStreak(updated.currentStreak);
        setLongestStreak(updated.longestStreak);
        setLastReadDate(updated.lastReadDate);
        setUserProfile((p) => (p ? { ...p, ...updated, lastChapter: chapter, lastVerse: verse } : p));
      } catch (err) {
        console.error('Failed to sync read progress:', err);
      }
    }
  };

  const handleToggleBookmark = async () => {
    if (isBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.verseId !== currentVerseId));
      showToast(formatTemplate(copy.toasts.removedSaved, { ref: `${chapter}.${verse}` }));
      if (firebaseUser) {
        try {
          await deleteBookmarkRemote(firebaseUser.uid, chapter, verse);
        } catch (err) {
          console.error('Failed to delete bookmark:', err);
        }
      }
      return;
    }

    const nextItem: SavedBookmarkItem = { verseId: currentVerseId, chapter, verse, note: '' };
    setBookmarks((prev) => [...prev, nextItem]);
    showToast(formatTemplate(copy.toasts.savedVerse, { ref: `${chapter}.${verse}` }));
    if (firebaseUser) {
      try {
        await upsertBookmarkRemote(firebaseUser.uid, chapter, verse, '', false);
      } catch (err) {
        console.error('Failed to save bookmark:', err);
      }
    }
  };

  const handleSaveNote = async (targetCh: number, targetV: number, rawNote: string) => {
    const cleanNote = sanitizeBookmarkNote(rawNote);
    const id = getVerseId(targetCh, targetV);
    setBookmarks((prev) =>
      prev.map((item) => (item.verseId === id ? { ...item, note: cleanNote } : item)),
    );
    showToast(copy.toasts.noteSaved);
    if (firebaseUser) {
      try {
        await upsertBookmarkRemote(firebaseUser.uid, targetCh, targetV, cleanNote, true);
      } catch (err) {
        console.error('Failed to update note:', err);
      }
    }
  };

  const handleRemoveBookmarkByCoords = async (targetCh: number, targetV: number) => {
    const id = getVerseId(targetCh, targetV);
    setBookmarks((prev) => prev.filter((item) => item.verseId !== id));
    showToast(formatTemplate(copy.toasts.removedSaved, { ref: `${targetCh}.${targetV}` }));
    if (firebaseUser) {
      try {
        await deleteBookmarkRemote(firebaseUser.uid, targetCh, targetV);
      } catch (err) {
        console.error('Failed to remove bookmark:', err);
      }
    }
  };

  const navItems: ReadonlyArray<{ id: TabId; label: string; icon: typeof Sun }> = [
    { id: 'today', label: copy.nav.today, icon: Sun },
    { id: 'chapters', label: copy.nav.chapters, icon: BookOpen },
    { id: 'chanting', label: copy.nav.chanting, icon: Flower2 },
    { id: 'saved', label: copy.nav.saved, icon: Bookmark },
    { id: 'profile', label: copy.nav.profile, icon: UserIcon },
  ];

  const showLaunchScreen = !firebaseUser && !enteredAsGuest;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-svh flex flex-col bg-[#E6ECF5] dark:bg-[#0B0A07] text-[#162238] dark:text-[#FAF2DF] overflow-x-clip">
        <AmbientBackdrop />

        <AnimatePresence mode="wait">
          {showSplash ? (
            <SplashScreen key="splash-screen" darkMode={darkMode} language={language} onComplete={completeSplash} />
          ) : showLaunchScreen ? (
            <LaunchLoginView
              key="launch-screen"
              language={language}
              darkMode={darkMode}
              authLoading={authLoading}
              authReady={authReady}
              authError={authError}
              onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
              onSignIn={() => void handleSignIn()}
              onContinueAsGuest={() => setEnteredAsGuest(true)}
              onToggleDarkMode={() => void handleToggleDarkMode()}
            />
          ) : (
            <motion.div
              key="main-app"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 min-h-screen flex flex-col"
            >
              {/* Brand, language, and account actions; primary navigation stays at the bottom. */}
              <header className="sticky top-0 z-30 h-14 lg:h-16 neu-bar">
                <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-8">
                  {/* Zone 1: Single text element wordmark */}
                  <button
                    type="button"
                    onClick={() => navigateToTab('today')}
                    className="font-display text-xl lg:text-2xl font-bold tracking-tight text-[#162238] dark:text-[#FAF2DF] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.brandName}
                  </button>

                  {/* Language selection on every screen size and an optional desktop account action. */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div>
                      <label htmlFor="app-language-select" className="sr-only">
                        Language
                      </label>
                      <select
                        id="app-language-select"
                        value={language}
                        onChange={(e) => void handleChangeLanguage(e.target.value as LanguageCode)}
                        className="neu-input min-h-[36px] rounded-xl px-2.5 text-xs font-medium text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
                      >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                          <option key={lang.code} value={lang.code} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                            {lang.nativeName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="hidden lg:flex items-center">
                      {firebaseUser ? (
                        <button
                          type="button"
                          onClick={() => navigateToTab('profile')}
                          className="neu-btn inline-flex items-center gap-2 min-h-[40px] px-4 rounded-2xl text-xs font-medium text-[#162238] dark:text-[#FAF2DF] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5 text-[#B07C22] dark:text-[#E5B85B]" aria-hidden="true" />
                          <span className="tabular-nums">{currentStreak}</span>
                          <span aria-hidden="true">·</span>
                          <span className="max-w-[110px] truncate">{firebaseUser.displayName || copy.nav.profile}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSignIn()}
                          disabled={!authReady || authLoading}
                          className="neu-btn-accent min-h-[40px] px-5 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copy.nav.signIn}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </header>

              {/* Main Content with smooth view transitions */}
              <main className="app-content relative z-10 flex-1 w-full">
                {authError && activeTab !== 'profile' && (
                  <div role="alert" className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
                    <p className="neu-inset-sm rounded-2xl px-4 py-3 text-sm text-[#9B2C2C] dark:text-[#F4A7A7]">
                      {authError}
                    </p>
                  </div>
                )}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full"
                  >
                    {activeTab === 'today' && (
                      <VerseReaderView
                        chapter={chapter}
                        verse={verse}
                        language={language}
                        audioVoice={audioVoice}
                        isDailyVerse={isDailyVerse}
                        isRead={isRead}
                        isBookmarked={isBookmarked}
                        currentStreak={currentStreak}
                        totalReadCount={readIds.size}
                        onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
                        onToggleRead={() => void handleToggleRead()}
                        onToggleBookmark={() => void handleToggleBookmark()}
                        onPrev={() => {
                          const prev = getPrevVerse(chapter, verse);
                          handleSelectVerse(prev.chapter, prev.verse);
                        }}
                        onNext={() => {
                          const next = getNextVerse(chapter, verse);
                          handleSelectVerse(next.chapter, next.verse);
                        }}
                        onJumpToDaily={() => handleSelectVerse(dailyVerse.chapter, dailyVerse.verse)}
                        onRandomVerse={() => {
                          const random = getRandomVerse(chapter, verse);
                          handleSelectVerse(random.chapter, random.verse);
                          showToast(formatTemplate(copy.toasts.randomVerse, { ref: `${random.chapter}.${random.verse}` }));
                        }}
                        onOpenChapters={() => navigateToTab('chapters')}
                      />
                    )}

                    {activeTab === 'chapters' && (
                      <ChaptersView
                        activeChapter={chapter}
                        activeVerse={verse}
                        language={language}
                        readVerseIds={readIds}
                        bookmarkedIds={bookmarkedIds}
                        onSelectVerse={handleSelectVerse}
                      />
                    )}

                    {activeTab === 'chanting' && <ChantingView language={language} audioVoice={audioVoice} />}

                    {activeTab === 'saved' && (
                      <BookmarksView
                        bookmarks={bookmarks}
                        language={language}
                        isSignedIn={Boolean(firebaseUser)}
                        onOpenVerse={handleSelectVerse}
                        onSaveNote={(ch, v, note) => void handleSaveNote(ch, v, note)}
                        onRemoveBookmark={(ch, v) => void handleRemoveBookmarkByCoords(ch, v)}
                        onExploreChapters={() => navigateToTab('chapters')}
                      />
                    )}

                    {activeTab === 'profile' && (
                      <ProfileView
                        user={
                          firebaseUser
                            ? {
                                displayName: firebaseUser.displayName || 'Seeker',
                                email: firebaseUser.email || '',
                                photoURL: firebaseUser.photoURL || undefined,
                              }
                            : null
                        }
                        authLoading={authLoading}
                        authError={authError}
                        currentStreak={currentStreak}
                        longestStreak={longestStreak}
                        readVerseIds={readIds}
                        bookmarksCount={bookmarks.length}
                        language={language}
                        audioVoice={audioVoice}
                        darkMode={darkMode}
                        onSignIn={() => void handleSignIn()}
                        onSignOut={() => void handleSignOut()}
                        onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
                        onChangeAudioVoice={(voice) => void handleChangeAudioVoice(voice)}
                        onToggleDarkMode={() => void handleToggleDarkMode()}
                        onOpenChapterVerse={handleSelectVerse}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>

              {/* Shared bottom navigation for mobile, tablets, and desktop. */}
              <nav
                aria-label="Primary navigation"
                className="app-bottom-nav fixed left-1/2 -translate-x-1/2 z-40 h-16 px-1.5 rounded-2xl neu-dock grid grid-cols-5 items-center"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToTab(item.id)}
                      aria-label={item.label}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative min-w-0 min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[#1A4B78] dark:text-[#E5B85B]'
                          : 'text-[#4A5A75] dark:text-[#B9A67E]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="mobile-dock-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0.5 rounded-xl neu-inset-sm"
                        />
                      )}
                      <Icon className="relative z-10 w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.75} aria-hidden="true" />
                      <span className="relative z-10 max-w-full truncate px-0.5 text-[9px] min-[360px]:text-[10px] sm:text-xs font-medium leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle transient feedback toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key="toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="app-toast fixed left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl neu-raised text-[#162238] dark:text-[#FAF2DF] text-xs font-medium whitespace-nowrap"
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
