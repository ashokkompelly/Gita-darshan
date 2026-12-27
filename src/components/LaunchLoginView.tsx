import { motion } from 'framer-motion';
import { ArrowRight, Loader2, Moon, Sun } from 'lucide-react';
import { getUiCopy } from '../data/i18n';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../utils/gitaLogic';
import { BrandLogo } from './BrandLogo';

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
  const copy = getUiCopy(language);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="auth-screen relative z-10 flex w-full flex-col"
    >
      <header className="auth-toolbar mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.12em] text-[#92601E] dark:text-[#E5B85B]">
          {copy.brandName}
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="launch-language-select" className="sr-only">{copy.profile.preferredLang}</label>
          <select
            id="launch-language-select"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="auth-language min-h-[44px] max-w-[150px] rounded-2xl px-3 text-xs font-medium cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? copy.theme.toLight : copy.theme.toDark}
            className="auth-theme-button flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="auth-main mx-auto grid w-full flex-1 items-center">
        <div className="auth-brand flex items-center justify-center">
          <BrandLogo darkMode={darkMode} className="auth-logo" />
        </div>

        <section aria-labelledby="sign-in-heading" className="auth-content mx-auto w-full min-w-0 text-center">
          <h1 id="sign-in-heading" className="auth-headline font-display font-semibold text-[#332817] dark:text-[#FAF2DF] text-balance">
            {copy.launch.shortHeadline}
          </h1>
          <p className="auth-subtitle text-sm leading-relaxed text-[#7B6B54] dark:text-[#B9A67E]">
            {copy.launch.shortSubtitle}
          </p>

          {authError && <p role="alert" className="auth-error rounded-xl px-3 py-2 text-left text-xs leading-relaxed text-[#9B2C2C] dark:text-[#F4A7A7]">{authError}</p>}

          <div className="auth-actions flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onSignIn}
              disabled={!authReady || authLoading}
              aria-busy={authLoading}
              className="auth-google-button inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold disabled:opacity-60 cursor-pointer disabled:cursor-wait"
            >
              {authLoading ? <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin" aria-hidden="true" /> : <GoogleMark />}
              <span>{authLoading ? copy.launch.connectingGoogle : copy.launch.continueGoogle}</span>
            </button>
            <button
              type="button"
              onClick={onContinueAsGuest}
              disabled={authLoading}
              className="auth-guest-button inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <span>{copy.launch.exploreFirst}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
          <p className="auth-guest-note text-[11px] leading-relaxed text-[#8C7A60] dark:text-[#A59371]">{copy.launch.guestNote}</p>
        </section>
      </main>
    </motion.div>
  );
}
