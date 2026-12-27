import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, Volume2, Loader2, RotateCcw } from 'lucide-react';
import { getLanguageMeta, type LanguageCode } from '../utils/gitaLogic';

interface AudioPlayerPanelProps {
  chapter: number;
  verse: number;
  language: LanguageCode;
  sanskritText: string;
  meaningText: string;
}

type AudioMode = 'sanskrit' | 'meaning' | 'both';

const SPEEDS = [0.85, 1, 1.15] as const;
const WAVE_BARS = [
  0.34, 0.58, 0.42, 0.86, 0.62, 0.94, 0.48, 0.76,
  0.36, 0.88, 0.55, 1.0, 0.68, 0.82, 0.44, 0.92,
  0.58, 0.74, 0.38, 0.84, 0.6, 0.78, 0.46, 0.66,
];

export function AudioPlayerPanel({
  chapter,
  verse,
  language,
  sanskritText,
  meaningText,
}: AudioPlayerPanelProps) {
  const [mode, setMode] = useState<AudioMode>('both');
  const [speed, setSpeed] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePhase, setActivePhase] = useState<'sanskrit' | 'meaning' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [usingDeviceVoice, setUsingDeviceVoice] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sequenceRef = useRef<number>(0);
  const clipCacheRef = useRef<Map<string, string>>(new Map());

  const langMeta = getLanguageMeta(language);

  const stopAll = () => {
    sequenceRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsLoading(false);
    setIsPlaying(false);
    setActivePhase(null);
    setProgress(0);
    setUsingDeviceVoice(false);
  };

  useEffect(() => {
    stopAll();
    setErrorMsg(null);
    return () => {
      stopAll();
    };
  }, [chapter, verse, language]);

  const fetchAudioUrl = async (phase: 'sanskrit' | 'meaning'): Promise<string> => {
    const text = phase === 'sanskrit' ? sanskritText.replace(/\n+/g, ' ') : meaningText;
    const key = `${chapter}_${verse}_${phase}_${language}_${text.slice(0, 32)}`;
    const existing = clipCacheRef.current.get(key);
    if (existing) return existing;

    const response = await fetch('/api/gita/audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chapter,
        verse,
        language,
        mode: phase,
        text,
      }),
    });

    const data = (await response.json()) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };

    if (!response.ok || !data.audioBase64) {
      throw new Error(data.error || 'Could not generate audio recitation.');
    }

    const mime = data.mimeType || 'audio/wav';
    const dataUrl = `data:${mime};base64,${data.audioBase64}`;
    clipCacheRef.current.set(key, dataUrl);
    return dataUrl;
  };

  const playClip = (src: string, seqId: number, phase: 'sanskrit' | 'meaning'): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (sequenceRef.current !== seqId) {
        resolve();
        return;
      }
      const audio = new Audio(src);
      audio.playbackRate = speed;
      audioRef.current = audio;
      setActivePhase(phase);
      setIsPlaying(true);

      audio.ontimeupdate = () => {
        if (sequenceRef.current !== seqId) return;
        if (audio.duration > 0) {
          setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
        }
      };
      audio.onended = () => {
        if (sequenceRef.current === seqId) {
          setProgress(100);
        }
        resolve();
      };
      audio.onerror = () => {
        reject(new Error('Audio playback failed in this browser.'));
      };
      audio.play().catch((err) => {
        reject(err instanceof Error ? err : new Error('Playback blocked by browser.'));
      });
    });
  };

  const handlePlay = async () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    if (!isPlaying && audioRef.current && audioRef.current.currentTime > 0 && !audioRef.current.ended) {
      audioRef.current.playbackRate = speed;
      await audioRef.current.play();
      setIsPlaying(true);
      return;
    }

    stopAll();
    setErrorMsg(null);
    const seqId = sequenceRef.current;
    const phases: Array<'sanskrit' | 'meaning'> =
      mode === 'both' ? ['sanskrit', 'meaning'] : [mode];

    try {
      for (const phase of phases) {
        if (sequenceRef.current !== seqId) return;
        setActivePhase(phase);
        setIsLoading(true);
        const url = await fetchAudioUrl(phase);
        if (sequenceRef.current !== seqId) return;
        setIsLoading(false);
        setProgress(0);
        await playClip(url, seqId, phase);
      }
      if (sequenceRef.current === seqId) {
        setIsPlaying(false);
        setActivePhase(null);
        setProgress(0);
      }
    } catch (err) {
      if (sequenceRef.current === seqId) {
        setIsLoading(false);
        setIsPlaying(false);
        setActivePhase(null);
        setErrorMsg(err instanceof Error ? err.message : 'Unable to play audio.');
      }
    }
  };

  const handleDeviceVoiceFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Device voice synthesis is not supported in this browser.');
      return;
    }
    stopAll();
    setErrorMsg(null);
    setUsingDeviceVoice(true);

    const phases: Array<{ phase: 'sanskrit' | 'meaning'; text: string; locale: string }> =
      mode === 'sanskrit'
        ? [{ phase: 'sanskrit', text: sanskritText.replace(/\n+/g, ' '), locale: 'hi-IN' }]
        : mode === 'meaning'
          ? [{ phase: 'meaning', text: meaningText, locale: langMeta.speechLocale }]
          : [
              { phase: 'sanskrit', text: sanskritText.replace(/\n+/g, ' '), locale: 'hi-IN' },
              { phase: 'meaning', text: meaningText, locale: langMeta.speechLocale },
            ];

    let idx = 0;
    const speakNext = () => {
      if (idx >= phases.length) {
        setIsPlaying(false);
        setActivePhase(null);
        setUsingDeviceVoice(false);
        return;
      }
      const item = phases[idx];
      idx += 1;
      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = item.locale;
      utter.rate = speed;
      utter.onstart = () => {
        setActivePhase(item.phase);
        setIsPlaying(true);
      };
      utter.onend = () => {
        speakNext();
      };
      utter.onerror = () => {
        setIsPlaying(false);
        setActivePhase(null);
        setUsingDeviceVoice(false);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  const handleSpeedCycle = () => {
    const currentIndex = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    const nextSpeed = SPEEDS[(currentIndex + 1) % SPEEDS.length];
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress / 100);

  return (
    <section
      aria-label="Audio recitation"
      className="neu-raised rounded-[26px] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 text-sm font-medium text-[#162238] dark:text-[#EEF1F7]">
          <Volume2 className="w-4 h-4 text-[#1A4B78] dark:text-[#DFB15B]" aria-hidden="true" />
          <span>Listen · {langMeta.name}</span>
        </div>

        {/* Recessed Neumorphic Segmented Control */}
        <div
          role="group"
          aria-label="Recitation mode"
          className="neu-inset-sm relative grid grid-cols-3 w-full sm:w-auto sm:inline-flex items-center p-1.5 rounded-2xl gap-1"
        >
          {(
            [
              { id: 'both', label: 'Both' },
              { id: 'sanskrit', label: 'Sanskrit' },
              { id: 'meaning', label: 'Meaning' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  stopAll();
                  setMode(opt.id);
                }}
                aria-pressed={active}
                className={`relative z-10 min-h-[34px] px-3 py-1 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#1A4B78] dark:text-[#141923]'
                    : 'text-[#4A5A75] dark:text-[#9AA8C1] hover:text-[#162238] dark:hover:text-[#EEF1F7]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="audio-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-xl neu-seg-active"
                  />
                )}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Tactile circular Play dial with sculpted outer well & SVG progress arc */}
        <div className="relative w-16 h-16 rounded-full neu-inset-sm flex items-center justify-center shrink-0">
          <svg
            width="60"
            height="60"
            viewBox="0 0 60 60"
            aria-hidden="true"
            className="absolute inset-0.5 -rotate-90 pointer-events-none"
          >
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-[#1A4B78]/12 dark:text-white/10"
            />
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="text-[#1A4B78] dark:text-[#DFB15B] transition-all duration-150"
            />
          </svg>

          <button
            type="button"
            onClick={handlePlay}
            disabled={isLoading}
            aria-label={isPlaying ? 'Pause audio recitation' : 'Play audio recitation'}
            aria-pressed={isPlaying}
            className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-60 cursor-pointer ${
              isPlaying ? 'neu-inset text-[#1A4B78] dark:text-[#DFB15B]' : 'neu-btn-accent'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Recessed Acoustic Waveform Chamber */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#4A5A75] dark:text-[#9AA8C1] mb-2">
            <span className="truncate">
              {isLoading
                ? `Synthesizing ${activePhase === 'sanskrit' ? 'Sanskrit' : langMeta.name}...`
                : isPlaying
                  ? `${usingDeviceVoice ? 'Device voice · ' : ''}${
                      activePhase === 'sanskrit' ? 'Chanting Sanskrit' : `Reading ${langMeta.name}`
                    }`
                  : mode === 'both'
                    ? 'Chant + meaning ready'
                    : mode === 'sanskrit'
                      ? 'Sanskrit chant ready'
                      : `${langMeta.name} audio ready`}
            </span>
            <span className="tabular-nums font-medium shrink-0">{progress}%</span>
          </div>

          <div className="neu-inset-sm rounded-xl px-3 py-2 flex items-center justify-between gap-[3px] h-9" aria-hidden="true">
            {WAVE_BARS.map((peak, i) => (
              <span
                key={i}
                style={{
                  height: `${Math.round(peak * 100)}%`,
                  animationDelay: `${i * 0.055}s`,
                  animationPlayState: isPlaying ? 'running' : 'paused',
                }}
                className={`w-[3px] rounded-full transition-opacity duration-200 ${
                  isPlaying
                    ? 'waveform-bar bg-[#1A4B78] dark:bg-[#DFB15B]'
                    : 'opacity-40 bg-[#1A4B78]/65 dark:bg-[#DFB15B]/60'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSpeedCycle}
          aria-label={`Change playback speed, currently ${speed}x`}
          className="neu-btn min-h-[44px] px-3 rounded-2xl text-xs font-semibold tabular-nums text-[#162238] dark:text-[#EEF1F7] shrink-0 cursor-pointer"
        >
          {speed}×
        </button>

        {(isPlaying || isLoading) && (
          <button
            type="button"
            onClick={stopAll}
            aria-label="Stop audio playback"
            className="neu-btn min-h-[44px] min-w-[44px] rounded-2xl text-[#4A5A75] dark:text-[#9AA8C1] hover:text-[#162238] dark:hover:text-[#EEF1F7] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Square className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 neu-inset-sm rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="text-[#9B2C2C] dark:text-[#F4A7A7]">{errorMsg}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePlay}
              className="neu-btn inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl text-[#162238] dark:text-[#EEF1F7] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
            <button
              type="button"
              onClick={handleDeviceVoiceFallback}
              className="neu-btn-accent min-h-[36px] px-3 rounded-xl font-medium cursor-pointer"
            >
              Use device voice
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
