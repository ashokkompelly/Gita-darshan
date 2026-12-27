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
type AudioPhase = 'sanskrit' | 'meaning';

interface CachedAudioClip {
  buffer: ArrayBuffer;
  mimeType: string;
}

const SPEEDS = [0.85, 1, 1.15] as const;
const WAVE_BARS = [
  0.34, 0.58, 0.42, 0.86, 0.62, 0.94, 0.48, 0.76,
  0.36, 0.88, 0.55, 1.0, 0.68, 0.82, 0.44, 0.92,
  0.58, 0.74, 0.38, 0.84, 0.6, 0.78, 0.46, 0.66,
];

function cleanTextForSpeech(text: string, phase: AudioPhase): string {
  const flat = text.replace(/\n+/g, ' ');
  if (phase === 'sanskrit') {
    return flat
      .replace(/[॥।]\s*[०-९\d]+\s*[॥।]/g, '')
      .replace(/[॥।]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return flat.replace(/\s+/g, ' ').trim();
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function pickBestVoice(locale: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const lower = locale.toLowerCase();
  const baseLang = lower.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === lower) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ||
    null
  );
}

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
  const [isPaused, setIsPaused] = useState(false);
  const [activePhase, setActivePhase] = useState<AudioPhase | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [usingDeviceVoice, setUsingDeviceVoice] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeBufferRef = useRef<AudioBuffer | null>(null);
  const playStartCtxTimeRef = useRef<number>(0);
  const pauseOffsetRef = useRef<number>(0);
  const speedRef = useRef<number>(1);
  const progressTimerRef = useRef<number | null>(null);
  const resolvePhaseRef = useRef<((finished: boolean) => void) | null>(null);

  const blobAudioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef<number>(0);
  const clipCacheRef = useRef<Map<string, CachedAudioClip>>(new Map());
  const remainingPhasesRef = useRef<AudioPhase[]>([]);

  const langMeta = getLanguageMeta(language);

  useEffect(() => {
    speedRef.current = speed;
    if (sourceRef.current) {
      try {
        sourceRef.current.playbackRate.value = speed;
      } catch {
        // Ignore if node already stopped
      }
    }
    if (blobAudioRef.current) {
      blobAudioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const clearProgressTimer = () => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  };

  const cleanupBlobAudio = () => {
    if (blobAudioRef.current) {
      blobAudioRef.current.pause();
      blobAudioRef.current.onended = null;
      blobAudioRef.current.onerror = null;
      blobAudioRef.current.ontimeupdate = null;
      blobAudioRef.current.src = '';
      blobAudioRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  };

  const stopSourceNode = () => {
    if (sourceRef.current) {
      const node = sourceRef.current;
      sourceRef.current = null;
      node.onended = null;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Node may already be stopped
      }
    }
    if (resolvePhaseRef.current) {
      const resolve = resolvePhaseRef.current;
      resolvePhaseRef.current = null;
      resolve(false);
    }
  };

  const stopAll = () => {
    sequenceRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    clearProgressTimer();
    stopSourceNode();
    cleanupBlobAudio();
    activeBufferRef.current = null;
    pauseOffsetRef.current = 0;
    remainingPhasesRef.current = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsLoading(false);
    setIsPlaying(false);
    setIsPaused(false);
    setActivePhase(null);
    setProgress(0);
    setUsingDeviceVoice(false);
    setStatusNotice(null);
  };

  useEffect(() => {
    stopAll();
    setErrorMsg(null);
    return () => {
      stopAll();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, verse, language]);

  // Synchronously unlock AudioContext inside user gesture so iOS Safari & Chrome allow post-fetch playback
  const unlockAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      // Play 1-sample silent tick to solidify gesture unlock on strict mobile browsers
      const silent = ctx.createBuffer(1, 1, 22050);
      const tick = ctx.createBufferSource();
      tick.buffer = silent;
      tick.connect(ctx.destination);
      tick.start(0);
      return ctx;
    } catch {
      return null;
    }
  };

  const getAvailablePhases = (): AudioPhase[] => {
    const hasSanskrit = cleanTextForSpeech(sanskritText, 'sanskrit').length > 0;
    const hasMeaning = cleanTextForSpeech(meaningText, 'meaning').length > 0;
    if (mode === 'sanskrit') return hasSanskrit ? ['sanskrit'] : [];
    if (mode === 'meaning') return hasMeaning ? ['meaning'] : [];
    const list: AudioPhase[] = [];
    if (hasSanskrit) list.push('sanskrit');
    if (hasMeaning) list.push('meaning');
    return list;
  };

  const fetchAudioClip = async (
    phase: AudioPhase,
    signal: AbortSignal,
  ): Promise<CachedAudioClip> => {
    const text = cleanTextForSpeech(
      phase === 'sanskrit' ? sanskritText : meaningText,
      phase,
    );
    if (!text) {
      throw new Error(
        phase === 'sanskrit'
          ? 'Sanskrit shloka text is still loading.'
          : `${langMeta.name} meaning is still loading.`,
      );
    }

    const key = `${chapter}_${verse}_${phase}_${language}_${text.length}_${text.slice(0, 24)}`;
    const existing = clipCacheRef.current.get(key);
    if (existing) return existing;

    const timeoutController = new AbortController();
    const timeoutId = window.setTimeout(() => timeoutController.abort(), 16000);
    const onParentAbort = () => timeoutController.abort();
    signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const response = await fetch('/api/gita/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutController.signal,
        body: JSON.stringify({
          chapter,
          verse,
          language,
          mode: phase,
          text,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (!response.ok || !data.audioBase64) {
        throw new Error(data.error || 'Studio audio is temporarily busy.');
      }

      const clip: CachedAudioClip = {
        buffer: base64ToArrayBuffer(data.audioBase64),
        mimeType: data.mimeType || 'audio/wav',
      };
      if (clipCacheRef.current.size > 24) {
        const firstKey = clipCacheRef.current.keys().next().value;
        if (firstKey) clipCacheRef.current.delete(firstKey);
      }
      clipCacheRef.current.set(key, clip);
      return clip;
    } finally {
      window.clearTimeout(timeoutId);
      signal.removeEventListener('abort', onParentAbort);
    }
  };

  const startWebAudioBuffer = (
    ctx: AudioContext,
    buffer: AudioBuffer,
    offsetSeconds: number,
    seqId: number,
    phase: AudioPhase,
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      if (sequenceRef.current !== seqId) {
        resolve(false);
        return;
      }

      stopSourceNode();
      clearProgressTimer();

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = speedRef.current;
      source.connect(ctx.destination);

      sourceRef.current = source;
      activeBufferRef.current = buffer;
      playStartCtxTimeRef.current = ctx.currentTime;
      pauseOffsetRef.current = Math.max(0, Math.min(offsetSeconds, buffer.duration));
      resolvePhaseRef.current = resolve;

      setActivePhase(phase);
      setIsPlaying(true);
      setIsPaused(false);
      setUsingDeviceVoice(false);

      const safeDuration = Math.max(0.1, buffer.duration);
      setProgress(Math.min(100, Math.round((pauseOffsetRef.current / safeDuration) * 100)));

      progressTimerRef.current = window.setInterval(() => {
        if (sequenceRef.current !== seqId || !sourceRef.current) {
          clearProgressTimer();
          return;
        }
        const elapsed = (ctx.currentTime - playStartCtxTimeRef.current) * speedRef.current;
        const pos = pauseOffsetRef.current + elapsed;
        setProgress(Math.min(100, Math.round((pos / safeDuration) * 100)));
      }, 120);

      source.onended = () => {
        clearProgressTimer();
        if (resolvePhaseRef.current === resolve) {
          resolvePhaseRef.current = null;
          sourceRef.current = null;
          if (sequenceRef.current === seqId) {
            setProgress(100);
          }
          resolve(sequenceRef.current === seqId);
        }
      };

      try {
        source.start(0, pauseOffsetRef.current);
      } catch {
        clearProgressTimer();
        resolvePhaseRef.current = null;
        sourceRef.current = null;
        resolve(false);
      }
    });
  };

  const playBlobFallback = (
    clip: CachedAudioClip,
    seqId: number,
    phase: AudioPhase,
  ): Promise<boolean> => {
    return new Promise((resolve, reject) => {
      if (sequenceRef.current !== seqId) {
        resolve(false);
        return;
      }
      cleanupBlobAudio();
      const blob = new Blob([clip.buffer.slice(0)], { type: clip.mimeType });
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      const audio = new Audio(url);
      audio.playbackRate = speedRef.current;
      blobAudioRef.current = audio;

      setActivePhase(phase);
      setIsPlaying(true);
      setIsPaused(false);
      setUsingDeviceVoice(false);

      audio.ontimeupdate = () => {
        if (sequenceRef.current !== seqId || !audio.duration) return;
        setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
      };
      audio.onended = () => {
        cleanupBlobAudio();
        if (sequenceRef.current === seqId) setProgress(100);
        resolve(sequenceRef.current === seqId);
      };
      audio.onerror = () => {
        cleanupBlobAudio();
        reject(new Error('Browser could not decode this audio clip.'));
      };
      audio.play().catch((err) => {
        cleanupBlobAudio();
        reject(err instanceof Error ? err : new Error('Playback was blocked by browser.'));
      });
    });
  };

  const speakPhasesWithDeviceVoice = (
    phases: AudioPhase[],
    seqId: number,
    notice?: string,
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsLoading(false);
      setIsPlaying(false);
      setActivePhase(null);
      setErrorMsg('Audio playback is unavailable in this browser. Please try Chrome or Safari.');
      return;
    }

    const queue = phases
      .map((phase) => ({
        phase,
        text: cleanTextForSpeech(phase === 'sanskrit' ? sanskritText : meaningText, phase),
        locale: phase === 'sanskrit' ? 'hi-IN' : langMeta.speechLocale,
      }))
      .filter((item) => item.text.length > 0);

    if (!queue.length) {
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMsg('Verse text is still loading. Please try again in a moment.');
      return;
    }

    window.speechSynthesis.cancel();
    setIsLoading(false);
    setUsingDeviceVoice(true);
    setIsPaused(false);
    setErrorMsg(null);
    if (notice) setStatusNotice(notice);

    let idx = 0;
    const speakNext = () => {
      if (sequenceRef.current !== seqId) return;
      if (idx >= queue.length) {
        setIsPlaying(false);
        setActivePhase(null);
        setProgress(100);
        setUsingDeviceVoice(false);
        window.setTimeout(() => {
          if (sequenceRef.current === seqId) setProgress(0);
        }, 400);
        return;
      }

      const item = queue[idx];
      idx += 1;
      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = item.locale;
      const matched = pickBestVoice(item.locale);
      if (matched) utter.voice = matched;
      utter.rate = speedRef.current;

      utter.onstart = () => {
        if (sequenceRef.current !== seqId) return;
        setActivePhase(item.phase);
        setIsPlaying(true);
        setProgress(Math.round(((idx - 0.5) / queue.length) * 100));
      };
      utter.onend = () => {
        if (sequenceRef.current !== seqId) return;
        setProgress(Math.round((idx / queue.length) * 100));
        speakNext();
      };
      utter.onerror = (evt) => {
        if (sequenceRef.current !== seqId) return;
        if (evt.error === 'interrupted' || evt.error === 'canceled') return;
        setIsPlaying(false);
        setActivePhase(null);
        setUsingDeviceVoice(false);
        setErrorMsg('Device voice could not speak this language on your browser.');
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  const runPhasesSequence = async (
    phases: AudioPhase[],
    seqId: number,
    ctx: AudioContext | null,
    controller: AbortController,
  ) => {
    for (let i = 0; i < phases.length; i += 1) {
      if (sequenceRef.current !== seqId) return;
      const phase = phases[i];
      remainingPhasesRef.current = phases.slice(i + 1);
      setActivePhase(phase);
      setIsLoading(true);
      setProgress(0);

      let clip: CachedAudioClip;
      try {
        clip = await fetchAudioClip(phase, controller.signal);
      } catch (err) {
        if (sequenceRef.current !== seqId || controller.signal.aborted) return;
        // Seamless automatic fallback to device voice so playback still works right away
        const reason = err instanceof Error && err.message.includes('limit')
          ? 'Studio voice busy — playing with device voice'
          : 'Playing with device voice';
        speakPhasesWithDeviceVoice(phases.slice(i), seqId, reason);
        return;
      }

      if (sequenceRef.current !== seqId) return;
      setIsLoading(false);

      // Play using unlocked Web Audio API (preferred) with Blob HTMLAudio fallback
      let completed = false;
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          // decodeAudioData detaches the buffer, so pass a copy
          const decoded = await ctx.decodeAudioData(clip.buffer.slice(0));
          completed = await startWebAudioBuffer(ctx, decoded, 0, seqId, phase);
        } catch {
          try {
            completed = await playBlobFallback(clip, seqId, phase);
          } catch {
            if (sequenceRef.current !== seqId) return;
            speakPhasesWithDeviceVoice(phases.slice(i), seqId, 'Playing with device voice');
            return;
          }
        }
      } else {
        try {
          completed = await playBlobFallback(clip, seqId, phase);
        } catch {
          if (sequenceRef.current !== seqId) return;
          speakPhasesWithDeviceVoice(phases.slice(i), seqId, 'Playing with device voice');
          return;
        }
      }

      if (!completed || sequenceRef.current !== seqId) return;
    }

    if (sequenceRef.current === seqId) {
      setIsPlaying(false);
      setIsPaused(false);
      setActivePhase(null);
      setProgress(0);
      setStatusNotice(null);
      activeBufferRef.current = null;
      pauseOffsetRef.current = 0;
      remainingPhasesRef.current = [];
    }
  };

  const handlePlay = async () => {
    // 1. Pause if currently playing
    if (isPlaying) {
      if (usingDeviceVoice && 'speechSynthesis' in window) {
        window.speechSynthesis.pause();
        setIsPlaying(false);
        setIsPaused(true);
        return;
      }
      if (sourceRef.current && audioCtxRef.current && activeBufferRef.current) {
        const elapsed = (audioCtxRef.current.currentTime - playStartCtxTimeRef.current) * speedRef.current;
        pauseOffsetRef.current = Math.min(
          activeBufferRef.current.duration,
          pauseOffsetRef.current + Math.max(0, elapsed),
        );
        clearProgressTimer();
        stopSourceNode();
        setIsPlaying(false);
        setIsPaused(true);
        return;
      }
      if (blobAudioRef.current) {
        blobAudioRef.current.pause();
        setIsPlaying(false);
        setIsPaused(true);
        return;
      }
    }

    // 2. Resume if paused
    if (isPaused) {
      const ctx = unlockAudioContext();
      if (usingDeviceVoice && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        setIsPlaying(true);
        setIsPaused(false);
        return;
      }
      if (ctx && activeBufferRef.current && activePhase) {
        const seqId = sequenceRef.current;
        const nextPhases = [...remainingPhasesRef.current];
        const done = await startWebAudioBuffer(ctx, activeBufferRef.current, pauseOffsetRef.current, seqId, activePhase);
        if (done && sequenceRef.current === seqId && nextPhases.length > 0) {
          const controller = new AbortController();
          abortRef.current = controller;
          await runPhasesSequence(nextPhases, seqId, ctx, controller);
        } else if (done && sequenceRef.current === seqId) {
          setIsPlaying(false);
          setIsPaused(false);
          setActivePhase(null);
          setProgress(0);
        }
        return;
      }
      if (blobAudioRef.current) {
        blobAudioRef.current.playbackRate = speedRef.current;
        await blobAudioRef.current.play();
        setIsPlaying(true);
        setIsPaused(false);
        return;
      }
    }

    // 3. Fresh play: unlock AudioContext synchronously BEFORE any await!
    const ctx = unlockAudioContext();
    const phases = getAvailablePhases();
    if (!phases.length) {
      setErrorMsg('Shloka text is still loading. Please wait a moment and tap Play again.');
      return;
    }

    stopAll();
    setErrorMsg(null);
    setStatusNotice(null);
    const seqId = sequenceRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    await runPhasesSequence(phases, seqId, ctx, controller);
  };

  const handleDeviceVoiceFallback = () => {
    const phases = getAvailablePhases();
    if (!phases.length) {
      setErrorMsg('Shloka text is still loading.');
      return;
    }
    stopAll();
    const seqId = sequenceRef.current;
    speakPhasesWithDeviceVoice(phases, seqId, 'Playing with device voice');
  };

  const handleSpeedCycle = () => {
    const currentIndex = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    const nextSpeed = SPEEDS[(currentIndex + 1) % SPEEDS.length];
    setSpeed(nextSpeed);
  };

  const textNotReady = getAvailablePhases().length === 0;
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
                  setErrorMsg(null);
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
            onClick={() => void handlePlay()}
            disabled={isLoading || textNotReady}
            aria-label={isPlaying ? 'Pause audio recitation' : isPaused ? 'Resume audio recitation' : 'Play audio recitation'}
            aria-pressed={isPlaying}
            className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-55 cursor-pointer ${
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
              {textNotReady
                ? 'Loading shloka text...'
                : isLoading
                  ? `Preparing ${activePhase === 'sanskrit' ? 'Sanskrit' : langMeta.name}...`
                  : isPlaying
                    ? `${usingDeviceVoice ? 'Device voice · ' : ''}${
                        activePhase === 'sanskrit' ? 'Chanting Sanskrit' : `Reading ${langMeta.name}`
                      }`
                    : isPaused
                      ? `Paused · ${activePhase === 'sanskrit' ? 'Sanskrit' : langMeta.name}`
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

        {(isPlaying || isPaused || isLoading) && (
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

      {statusNotice && !errorMsg && (
        <div className="mt-3.5 neu-inset-sm rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5A75] dark:text-[#9AA8C1]">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => {
              stopAll();
              void handlePlay();
            }}
            className="inline-flex items-center gap-1 text-[#1A4B78] dark:text-[#DFB15B] font-medium hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Retry studio audio
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 neu-inset-sm rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="text-[#9B2C2C] dark:text-[#F4A7A7]">{errorMsg}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handlePlay()}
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
