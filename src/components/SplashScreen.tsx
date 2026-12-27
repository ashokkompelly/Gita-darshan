import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getUiCopy } from '../data/i18n';
import type { LanguageCode } from '../utils/gitaLogic';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  darkMode: boolean;
  language: LanguageCode;
  onComplete: () => void;
}

export function SplashScreen({ darkMode, language, onComplete }: SplashScreenProps) {
  const copy = getUiCopy(language);
  const [logoReady, setLogoReady] = useState(false);

  useEffect(() => {
    if (!logoReady) return;
    const timer = window.setTimeout(onComplete, 1200);
    return () => window.clearTimeout(timer);
  }, [logoReady, onComplete]);

  useEffect(() => {
    // A missing image must never prevent access to sign-in.
    const timer = window.setTimeout(onComplete, 5000);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      className="launch-splash relative z-20 grid w-full place-items-center"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      aria-label={copy.brandName}
    >
      <div className="flex flex-col items-center">
        <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.6 }}>
          <BrandLogo darkMode={darkMode} className="splash-logo" onLoad={() => setLogoReady(true)} onError={() => setLogoReady(true)} />
        </motion.div>
        <div role="status" className="mt-2 flex items-center justify-center">
          <span className="sr-only">{copy.launch.loadingLabel}</span>
          <span aria-hidden="true" className="splash-loading-track"><span /></span>
        </div>
      </div>
    </motion.div>
  );
}
