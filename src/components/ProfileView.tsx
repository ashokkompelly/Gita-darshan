import { motion } from 'framer-motion';
import { LogIn, LogOut, Sun, Moon, Flame, Bookmark, CheckCircle2 } from 'lucide-react';
import { GITA_CHAPTERS } from '../data/gitaCatalog';
import { AUDIO_VOICE_OPTIONS, isAudioVoiceId, type AudioVoiceId } from '../data/audioVoices';
import {
  SUPPORTED_LANGUAGES,
  calculateChapterProgress,
  calculateTotalProgress,
  type LanguageCode,
} from '../utils/gitaLogic';
import { formatTemplate, getLocalizedChapter, getUiCopy } from '../data/i18n';

interface ProfileViewProps {
  user: {
    displayName: string;
    email: string;
    photoURL?: string;
  } | null;
  authLoading: boolean;
  authError: string | null;
  currentStreak: number;
  longestStreak: number;
  readVerseIds: ReadonlySet<string>;
  bookmarksCount: number;
  language: LanguageCode;
  audioVoice: AudioVoiceId;
  darkMode: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeAudioVoice: (voice: AudioVoiceId) => void;
  onToggleDarkMode: () => void;
  onOpenChapterVerse: (chapter: number, verse: number) => void;
}

export function ProfileView({
  user,
  authLoading,
  authError,
  currentStreak,
  longestStreak,
  readVerseIds,
  bookmarksCount,
  language,
  audioVoice,
  darkMode,
  onSignIn,
  onSignOut,
  onChangeLanguage,
  onChangeAudioVoice,
  onToggleDarkMode,
  onOpenChapterVerse,
}: ProfileViewProps) {
  const copy = getUiCopy(language);
  const totalProgress = calculateTotalProgress(readVerseIds);
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - totalProgress.percent / 100);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
      <div className="neu-raised rounded-[26px] p-5 sm:p-6 mb-8">
        <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E]">
          {user ? copy.profile.signedInMeta : copy.profile.guestMeta}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-[30px] font-bold leading-tight text-[#162238] dark:text-[#FAF2DF]">
          {copy.profile.title}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left column: Account + Preferences */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Account Card */}
          <section className="neu-raised-lg rounded-[28px] p-6 sm:p-7">
            {user ? (
              <div className="flex items-center gap-4">
                {user.photoURL ? (
                  <div className="neu-inset-sm p-1 rounded-2xl shrink-0">
                    <img
                      src={user.photoURL}
                      alt={user.displayName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                  </div>
                ) : (
                  <div className="neu-inset w-14 h-14 rounded-2xl text-[#1A4B78] dark:text-[#E5B85B] flex items-center justify-center font-display text-2xl font-semibold shrink-0">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold text-[#162238] dark:text-[#FAF2DF] truncate">
                    {user.displayName}
                  </h2>
                  <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E] truncate">
                    {user.email}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="font-display text-xl font-bold text-[#162238] dark:text-[#FAF2DF]">
                  {copy.profile.saveJourneyTitle}
                </h2>
                <p className="mt-2 text-sm text-[#4A5A75] dark:text-[#E6D6B4] leading-relaxed">
                  {copy.profile.saveJourneySub}
                </p>
              </div>
            )}

            {authError && (
              <p role="alert" className="mt-3 text-xs text-[#9B2C2C] dark:text-[#F4A7A7]">
                {authError}
              </p>
            )}

            <div className="mt-6">
              {user ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authLoading}
                  className="neu-btn w-full min-h-[48px] px-5 rounded-2xl text-sm font-medium text-[#162238] dark:text-[#FAF2DF] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  {copy.profile.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authLoading}
                  className="neu-btn-accent w-full min-h-[48px] px-5 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  {authLoading ? copy.profile.signingIn : copy.profile.signInGoogle}
                </button>
              )}
            </div>
          </section>

          {/* Reading Preferences */}
          <section className="neu-raised rounded-[28px] p-6 sm:p-7 flex flex-col gap-5">
            <h2 className="font-display text-xl font-bold text-[#162238] dark:text-[#FAF2DF]">
              {copy.profile.preferences}
            </h2>

            <div>
              <label
                htmlFor="profile-language-select"
                className="block text-sm font-medium text-[#162238] dark:text-[#FAF2DF] mb-2"
              >
                {copy.profile.preferredLang}
              </label>
              <select
                id="profile-language-select"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="neu-input w-full min-h-[46px] rounded-2xl px-4 text-sm text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-audio-voice-select"
                className="block text-sm font-medium text-[#162238] dark:text-[#FAF2DF] mb-2"
              >
                {copy.profile.audioVoice}
              </label>
              <select
                id="profile-audio-voice-select"
                value={audioVoice}
                onChange={(event) => {
                  if (isAudioVoiceId(event.target.value)) onChangeAudioVoice(event.target.value);
                }}
                className="neu-input w-full min-h-[46px] rounded-2xl px-4 text-sm text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
              >
                {AUDIO_VOICE_OPTIONS.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                    {voice.id} · {voice.quality}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">
                {copy.profile.audioVoiceHint}
              </p>
            </div>

            <div className="pt-4 border-t border-[#162238]/10 dark:border-[#E5B85B]/16 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#162238] dark:text-[#FAF2DF]">
                  {copy.profile.sanctuaryTheme}
                </p>
                <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E]">
                  {darkMode ? copy.theme.darkName : copy.theme.lightName}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? copy.theme.toLight : copy.theme.toDark}
                className="neu-btn min-h-[46px] px-5 rounded-2xl text-sm font-medium text-[#162238] dark:text-[#FAF2DF] inline-flex items-center gap-2 cursor-pointer"
              >
                {darkMode ? (
                  <>
                    <Sun className="w-4 h-4 text-[#E5B85B]" aria-hidden="true" />
                    {copy.theme.lightLabel}
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#1A4B78]" aria-hidden="true" />
                    {copy.theme.darkLabel}
                  </>
                )}
              </button>
            </div>
          </section>
        </div>

        {/* Right column: KPI Bento Row + Progress Ring + 18-Chapter Breakdown */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Summary Stats Row */}
          <div className="grid grid-cols-3 gap-4 sm:gap-5">
            <div className="neu-raised rounded-[24px] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-[#4A5A75] dark:text-[#B9A67E]">
                  {copy.profile.streak}
                </span>
                <Flame className="w-4 h-4 text-[#B07C22] dark:text-[#E5B85B] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold lining-nums tabular-nums text-[#162238] dark:text-[#FAF2DF] leading-none">
                {currentStreak}
              </p>
              <p className="mt-1.5 text-[11px] sm:text-xs text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
                {formatTemplate(copy.profile.bestDays, { n: longestStreak })}
              </p>
            </div>

            <div className="neu-raised rounded-[24px] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-[#4A5A75] dark:text-[#B9A67E]">
                  {copy.profile.read}
                </span>
                <CheckCircle2 className="w-4 h-4 text-[#1A4B78] dark:text-[#E5B85B] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold lining-nums tabular-nums text-[#162238] dark:text-[#FAF2DF] leading-none">
                {totalProgress.read}
              </p>
              <p className="mt-1.5 text-[11px] sm:text-xs text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
                {formatTemplate(copy.profile.ofShlokas, { n: totalProgress.total })}
              </p>
            </div>

            <div className="neu-raised rounded-[24px] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-[#4A5A75] dark:text-[#B9A67E]">
                  {copy.profile.saved}
                </span>
                <Bookmark className="w-4 h-4 text-[#19633B] dark:text-[#7BE0A8] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold lining-nums tabular-nums text-[#162238] dark:text-[#FAF2DF] leading-none">
                {bookmarksCount}
              </p>
              <p className="mt-1.5 text-[11px] sm:text-xs text-[#4A5A75] dark:text-[#B9A67E]">
                {copy.profile.bookmarks}
              </p>
            </div>
          </div>

          {/* Overall Progress Dial + 18 Chapter Bars */}
          <section className="neu-raised-lg rounded-[28px] p-6 sm:p-7">
            <div className="flex items-center gap-5 pb-6 mb-6 border-b border-[#162238]/10 dark:border-[#E5B85B]/16">
              <div className="neu-inset w-[112px] h-[112px] rounded-full flex items-center justify-center shrink-0">
                <svg width="102" height="102" viewBox="0 0 108 108" aria-hidden="true">
                  <defs>
                    <linearGradient id="neuRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={darkMode ? '#E5B85B' : '#1A4B78'} />
                      <stop offset="100%" stopColor={darkMode ? '#E5B85B' : '#3C7EC0'} />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="54"
                    cy="54"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7.5"
                    className="text-[#1A4B78]/12 dark:text-[#E5B85B]/14"
                  />
                  <motion.circle
                    cx="54"
                    cy="54"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#neuRingGrad)"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    initial={{ strokeDashoffset: ringCircumference }}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    transform="rotate(-90 54 54)"
                  />
                  <text
                    x="54"
                    y="59"
                    textAnchor="middle"
                    className="fill-[#162238] dark:fill-[#FAF2DF] text-lg font-semibold tabular-nums"
                  >
                    {totalProgress.percent}%
                  </text>
                </svg>
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-[22px] font-bold text-[#162238] dark:text-[#FAF2DF]">
                  {copy.profile.journeyTitle}
                </h2>
                <p className="mt-1 text-sm text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
                  {totalProgress.read} {copy.profile.completedWord} · {totalProgress.total - totalProgress.read} {copy.profile.remainingWord}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-4">
              {GITA_CHAPTERS.map((ch) => {
                const prog = calculateChapterProgress(ch.number, readVerseIds);
                const loc = getLocalizedChapter(ch.number, language);
                return (
                  <button
                    key={ch.number}
                    type="button"
                    onClick={() => onOpenChapterVerse(ch.number, 1)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-[#162238] dark:text-[#FAF2DF] group-hover:text-[#1A4B78] dark:group-hover:text-[#E5B85B] transition-colors truncate">
                        {ch.number}. {loc.name}
                      </span>
                      <span className="tabular-nums text-[#4A5A75] dark:text-[#B9A67E] shrink-0">
                        {prog.read}/{ch.verseCount}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full neu-inset-sm overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${prog.percent}%` }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full bg-gradient-to-r from-[#1A4B78] to-[#3B79B3] dark:from-[#C6902E] dark:to-[#F2CE7A] ${
                          prog.read > 0 ? 'min-w-[8px]' : ''
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
