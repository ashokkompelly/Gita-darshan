import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Flame, Headphones, Moon, Sun } from 'lucide-react';
import { SCENE_ASSETS } from '../data/scenes';
import { getLocalizedScene, getUiCopy } from '../data/i18n';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../utils/gitaLogic';

interface LaunchLoginViewProps {
  language: LanguageCode;
  darkMode: boolean;
  authLoading: boolean;
  authReady: boolean;
  authError: string | null;
  onChangeLanguage: (lang: LanguageCode) => void;
  onSignIn: () => void;
  onContinueAsGuest: () => void;
  onToggleDarkMode: () => void;
}

const SHOWCASE_KEYS = [
  'surrender_dawn',
  'eternal_counsel',
  'vishwaroopa_cosmic',
  'dhyana_serenity',
] as const;

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LaunchLoginView({
  language,
  darkMode,
  authLoading,
  authReady,
  authError,
  onChangeLanguage,
  onSignIn,
  onContinueAsGuest,
  onToggleDarkMode,
}: LaunchLoginViewProps) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSceneIndex((idx) => (idx + 1) % SHOWCASE_KEYS.length);
      setImgFailed(false);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const copy = getUiCopy(language);
  const currentKey = SHOWCASE_KEYS[sceneIndex];
  const currentScene = SCENE_ASSETS[currentKey];
  const currentSceneText = getLocalizedScene(currentKey, language);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 min-h-screen w-full flex flex-col px-4 sm:px-6 lg:px-10 py-5 sm:py-8"
    >
      {/* Quiet top row: brand mark + language selector + theme toggle */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3 mb-6 lg:mb-8">
        <span className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#162238] dark:text-[#FAF2DF] truncate">
          {copy.brandName}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          <label htmlFor="launch-language-select" className="sr-only">
            {copy.profile.preferredLang}
          </label>
          <select
            id="launch-language-select"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="neu-input min-h-[44px] rounded-2xl px-3.5 text-xs sm:text-sm font-medium text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-[#E6ECF5] dark:bg-[#0B0A07]">
                {lang.nativeName}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? copy.theme.toLight : copy.theme.toDark}
            className="neu-btn w-11 h-11 rounded-2xl flex items-center justify-center text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer shrink-0"
          >
            {darkMode ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Main Centered Two-Column Sculpted Launch Stage */}
      <div className="flex-1 w-full max-w-6xl mx-auto flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
          {/* Left: Sculpted Krishna & Arjuna Artwork Showcase */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="neu-raised-lg rounded-[30px] p-3.5 sm:p-4 flex-1 flex flex-col">
              <div className="neu-inset rounded-[22px] overflow-hidden relative aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[420px] bg-[#0B0A07]">
                <AnimatePresence mode="wait">
                  {!imgFailed ? (
                    <motion.img
                      key={currentScene.key}
                      src={currentScene.src}
                      alt={currentSceneText.title}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      initial={{ opacity: 0.25, scale: currentScene.key === 'vishwaroopa_cosmic' ? 1.18 : 1.06 }}
                      animate={{ opacity: 1, scale: currentScene.key === 'vishwaroopa_cosmic' ? 1.13 : 1.01 }}
                      exit={{ opacity: 0.2 }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-8 text-center text-[#FAF2DF]">
                      <p className="font-display text-2xl">{currentSceneText.title}</p>
                    </div>
                  )}
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#090D16]/88 via-[#090D16]/40 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight">
                      {currentSceneText.title}
                    </p>
                    <p className="mt-1 text-xs text-white/80 max-w-sm leading-relaxed">
                      {currentSceneText.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tactile Scene Selector Dials */}
              <div className="mt-3.5 px-1 flex items-center justify-between gap-3">
                <p className="text-xs text-[#4A5A75] dark:text-[#B9A67E]">
                  {copy.launch.showcaseCaption}
                </p>
                <div className="flex items-center gap-2" role="group" aria-label={copy.launch.showcaseCaption}>
                  {SHOWCASE_KEYS.map((key, idx) => {
                    const active = idx === sceneIndex;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setSceneIndex(idx);
                          setImgFailed(false);
                        }}
                        aria-label={getLocalizedScene(key, language).title}
                        aria-pressed={active}
                        className={`h-2.5 rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-7 bg-[#1A4B78] dark:bg-[#E5B85B]'
                            : 'w-2.5 neu-inset-sm hover:opacity-80'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Sculpted Launch & Google Login Card */}
          <div className="lg:col-span-6 flex items-center">
            <div className="w-full neu-raised-lg rounded-[30px] p-7 sm:p-10 flex flex-col">
              {/* Embossed Lotus/Emblem Well */}
              <div className="w-16 h-16 rounded-2xl neu-inset flex items-center justify-center mb-6 text-[#1A4B78] dark:text-[#E5B85B]">
                <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.45" />
                  <path
                    d="M18 7C21.8 11.4 24.5 15.2 24.5 19.5C24.5 23.1 21.6 26 18 26C14.4 26 11.5 23.1 11.5 19.5C11.5 15.2 14.2 11.4 18 7Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M10.5 21C7.6 19.6 6.2 17.5 6.2 15.5C9.2 15.8 11.6 17.2 13 19.5M25.5 21C28.4 19.6 29.8 17.5 29.8 15.5C26.8 15.8 24.4 17.2 23 19.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-sm font-medium text-[#1A4B78] dark:text-[#E5B85B]">
                {copy.launch.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-[38px] font-bold leading-[1.15] text-[#162238] dark:text-[#FAF2DF] text-balance">
                {copy.launch.headline}
              </h1>
              <p className="mt-3.5 text-sm sm:text-base leading-relaxed text-[#4A5A75] dark:text-[#B9A67E] max-w-[46ch]">
                {copy.launch.subtitle}
              </p>

              {/* Recessed Highlights Strip */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="neu-inset-sm rounded-2xl p-3.5 flex items-center sm:flex-col sm:items-start gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#1A4B78] dark:text-[#E5B85B] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#162238] dark:text-[#FAF2DF] tabular-nums">
                      {copy.launch.highlightChaptersTitle}
                    </p>
                    <p className="text-[11px] text-[#4A5A75] dark:text-[#B9A67E] tabular-nums">
                      {copy.launch.highlightChaptersSub}
                    </p>
                  </div>
                </div>
                <div className="neu-inset-sm rounded-2xl p-3.5 flex items-center sm:flex-col sm:items-start gap-2.5">
                  <Headphones className="w-4 h-4 text-[#1A4B78] dark:text-[#E5B85B] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#162238] dark:text-[#FAF2DF]">
                      {copy.launch.highlightLanguagesTitle}
                    </p>
                    <p className="text-[11px] text-[#4A5A75] dark:text-[#B9A67E]">
                      {copy.launch.highlightLanguagesSub}
                    </p>
                  </div>
                </div>
                <div className="neu-inset-sm rounded-2xl p-3.5 flex items-center sm:flex-col sm:items-start gap-2.5">
                  <Flame className="w-4 h-4 text-[#1A4B78] dark:text-[#E5B85B] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#162238] dark:text-[#FAF2DF]">
                      {copy.launch.highlightStreakTitle}
                    </p>
                    <p className="text-[11px] text-[#4A5A75] dark:text-[#B9A67E]">
                      {copy.launch.highlightStreakSub}
                    </p>
                  </div>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mt-5 neu-inset-sm rounded-2xl px-4 py-3 text-xs text-[#9B2C2C] dark:text-[#F4A7A7]"
                >
                  {authError}
                </div>
              )}

              {/* Primary Google Sign-In + Quiet Guest Escape Hatch */}
              <div className="mt-7 flex flex-col gap-3.5">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={!authReady || authLoading}
                  className="neu-btn w-full min-h-[54px] px-6 rounded-2xl inline-flex items-center justify-center gap-3 text-sm sm:text-[15px] font-semibold text-[#162238] dark:text-[#FAF2DF] disabled:opacity-60 cursor-pointer"
                >
                  <GoogleMark />
                  <span>{authLoading ? copy.launch.connectingGoogle : copy.launch.continueGoogle}</span>
                </button>

                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="neu-btn-accent w-full min-h-[48px] px-6 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-medium cursor-pointer"
                >
                  <span>{copy.launch.exploreFirst}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <p className="mt-1 text-center text-[11px] text-[#4A5A75] dark:text-[#B9A67E]">
                  {copy.launch.guestNote}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
