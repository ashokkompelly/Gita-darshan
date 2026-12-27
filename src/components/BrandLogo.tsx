import lightLogo from '../assets/branding/daily-gita-light.png';
import darkLogo from '../assets/branding/daily-gita-dark.png';

interface BrandLogoProps {
  darkMode: boolean;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
}

export function BrandLogo({ darkMode, className = '', onLoad, onError }: BrandLogoProps) {
  return (
    <img
      src={darkMode ? darkLogo : lightLogo}
      alt="Daily Gita"
      width={1254}
      height={1254}
      fetchPriority="high"
      decoding="async"
      onLoad={onLoad}
      onError={onError}
      className={`daily-gita-logo ${className}`}
    />
  );
}
