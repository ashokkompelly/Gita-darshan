import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Square, Loader2, RotateCcw } from 'lucide-react';
import { getLanguageMeta, type LanguageCode } from '../utils/gitaLogic';
import { formatTemplate, getUiCopy } from '../data/i18n';

interface SharedAudioProps {
  language: LanguageCode;
  sanskritText: string;
  meaningText: string;
}

type AudioPlayerPanelProps = SharedAudioProps & (
  | { chapter: number; verse: number; chantId?: never }
  | { chantId: string; chapter?: never; verse?: never }
);

type AudioPhase = 'sanskrit' | 'meaning';

interface CachedAudioClip {
  buffer: ArrayBuffer;
  mimeType: string;
}

type FetchClipResult =
  | { kind: 'audio'; clip: CachedAudioClip }
  | { kind: 'fallback'; reason: string; retryAfterSeconds: number };

const SPEEDS = [0.85, 1, 1.15] as const;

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

export function useVerseAudio({
  chapter,
  verse,
  chantId,
  language,
  sanskritText,
  meaningText,
}: AudioPlayerPanelProps) {
  const [selectedPhase, setSelectedPhase] = useState<AudioPhase | null>(null);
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
  const resolveBlobRef = useRef<((finished: boolean) => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef<number>(0);
  const clipCacheRef = useRef<Map<string, CachedAudioClip>>(new Map());
  const studioCooldownUntilRef = useRef<number>(0);
  const remainingPhasesRef = useRef<AudioPhase[]>([]);

  const langMeta = getLanguageMeta(language);
  const copy = getUiCopy(language).audio;
  const displayLang = langMeta.nativeName;

  useEffect(() => {
    // Preserve the position already played at the previous speed.
    if (sourceRef.current && audioCtxRef.current && activeBufferRef.current) {
      pauseOffsetRef.current = Math.min(
        activeBufferRef.current.duration,
        pauseOffsetRef.current + (audioCtxRef.current.currentTime - playStartCtxTimeRef.current) * speedRef.current,
      );
      playStartCtxTimeRef.current = audioCtxRef.current.currentTime;
    }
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
    if (resolveBlobRef.current) {
      const resolve = resolveBlobRef.current;
      resolveBlobRef.current = null;
      resolve(false);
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
    setSelectedPhase(null);
    return () => {
      stopAll();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, verse, chantId, language]);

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

  const getAvailablePhases = (mode: AudioPhase): AudioPhase[] => {
    const hasSanskrit = cleanTextForSpeech(sanskritText, 'sanskrit').length > 0;
    const hasMeaning = cleanTextForSpeech(meaningText, 'meaning').length > 0;
    if (mode === 'sanskrit') return hasSanskrit ? ['sanskrit'] : [];
    if (chantId !== undefined) return [];
    if (mode === 'meaning') return hasMeaning ? ['meaning'] : [];
    return [];
  };

  const fetchAudioClip = async (
    phase: AudioPhase,
    signal: AbortSignal,
  ): Promise<FetchClipResult> => {
    const text = cleanTextForSpeech(
      phase === 'sanskrit' ? sanskritText : meaningText,
      phase,
    );
    if (!text) {
      return {
        kind: 'fallback',
        reason:
          phase === 'sanskrit'
            ? copy.loadingText
            : formatTemplate(copy.preparing, { target: displayLang }),
        retryAfterSeconds: 0,
      };
    }

    // Share Sanskrit clip cache across all selected meaning languages
    const scope = chantId === undefined ? `${chapter}_${verse}` : `chant_${chantId}`;
    const key =
      phase === 'sanskrit'
        ? `sanskrit_${scope}_${text.length}_${text.slice(0, 24)}`
        : `meaning_${scope}_${language}_${text.length}_${text.slice(0, 24)}`;
    const existing = clipCacheRef.current.get(key);
    if (existing) return { kind: 'audio', clip: existing };

    if (Date.now() < studioCooldownUntilRef.current) {
      const waitSec = Math.ceil((studioCooldownUntilRef.current - Date.now()) / 1000);
      return {
        kind: 'fallback',
        reason:
          waitSec >= 60
            ? formatTemplate(copy.studioCooldownMin, { n: Math.ceil(waitSec / 60) })
            : formatTemplate(copy.studioCooldownSec, { n: waitSec }),
        retryAfterSeconds: waitSec,
      };
    }

    const timeoutController = new AbortController();
    const timeoutId = window.setTimeout(() => timeoutController.abort(), 16000);
    const onParentAbort = () => timeoutController.abort();
    signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const response = await fetch(chantId === undefined ? '/api/gita/audio' : '/api/chants/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutController.signal,
        body: JSON.stringify(chantId === undefined
          ? { chapter, verse, language, mode: phase, text }
          : { chantId, language, mode: 'sanskrit' }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        audioBase64?: string;
        mimeType?: string;
        fallback?: string;
        reason?: string;
        retryAfterSeconds?: number;
        error?: string;
      };

      if (data.fallback === 'device') {
        const retrySec = Number(data.retryAfterSeconds || 60);
        if (retrySec > 0) {
          studioCooldownUntilRef.current = Date.now() + retrySec * 1000;
        }
        return {
          kind: 'fallback',
          reason:
            retrySec >= 60
              ? formatTemplate(copy.studioCooldownMin, { n: Math.ceil(retrySec / 60) })
              : retrySec > 0
                ? formatTemplate(copy.studioCooldownSec, { n: retrySec })
                : copy.deviceVoiceNotice,
          retryAfterSeconds: retrySec,
        };
      }

      if (!response.ok || !data.audioBase64) {
        return {
          kind: 'fallback',
          reason: copy.deviceVoiceNotice,
          retryAfterSeconds: 30,
        };
      }

      const clip: CachedAudioClip = {
        buffer: base64ToArrayBuffer(data.audioBase64),
        mimeType: data.mimeType || 'audio/wav',
      };
      if (clipCacheRef.current.size > 36) {
        const firstKey = clipCacheRef.current.keys().next().value;
        if (firstKey) clipCacheRef.current.delete(firstKey);
      }
      clipCacheRef.current.set(key, clip);
      return { kind: 'audio', clip };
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
      resolveBlobRef.current = resolve;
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
        resolveBlobRef.current = null;
        cleanupBlobAudio();
        if (sequenceRef.current === seqId) setProgress(100);
        resolve(sequenceRef.current === seqId);
      };
      audio.onerror = () => {
        if (sequenceRef.current !== seqId) return;
        resolveBlobRef.current = null;
        cleanupBlobAudio();
        reject(new Error('Browser could not decode this audio clip.'));
      };
      audio.play().catch((err) => {
        if (sequenceRef.current !== seqId) return;
        resolveBlobRef.current = null;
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
      setErrorMsg(copy.unavailableBrowser);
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
      setErrorMsg(copy.textLoadingError);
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
        setErrorMsg(copy.deviceVoiceError);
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

      let clipResult: FetchClipResult;
      try {
        clipResult = await fetchAudioClip(phase, controller.signal);
      } catch {
        if (sequenceRef.current !== seqId || controller.signal.aborted) return;
        speakPhasesWithDeviceVoice(phases.slice(i), seqId, copy.deviceVoiceNotice);
        return;
      }

      if (sequenceRef.current !== seqId) return;
      if (clipResult.kind === 'fallback') {
        speakPhasesWithDeviceVoice(phases.slice(i), seqId, clipResult.reason);
        return;
      }
      const clip = clipResult.clip;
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
            speakPhasesWithDeviceVoice(phases.slice(i), seqId, copy.deviceVoiceNotice);
            return;
          }
        }
      } else {
        try {
          completed = await playBlobFallback(clip, seqId, phase);
        } catch {
          if (sequenceRef.current !== seqId) return;
          speakPhasesWithDeviceVoice(phases.slice(i), seqId, copy.deviceVoiceNotice);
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

  const handlePlay = async (mode: AudioPhase, restart = false) => {
    setSelectedPhase(mode);
    // 1. Pause if currently playing
    if (!restart && activePhase === mode && isPlaying) {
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
    if (!restart && activePhase === mode && isPaused) {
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
    const phases = getAvailablePhases(mode);
    if (!phases.length) {
      setErrorMsg(copy.textLoadingError);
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

  const handleDeviceVoiceFallback = (mode: AudioPhase) => {
    setSelectedPhase(mode);
    const phases = getAvailablePhases(mode);
    if (!phases.length) {
      setErrorMsg(copy.textLoadingError);
      return;
    }
    stopAll();
    const seqId = sequenceRef.current;
    speakPhasesWithDeviceVoice(phases, seqId, copy.deviceVoiceNotice);
  };

  const handleSpeedCycle = () => {
    const currentIndex = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    const nextSpeed = SPEEDS[(currentIndex + 1) % SPEEDS.length];
    setSpeed(nextSpeed);
  };

  return {
    activePhase,
    selectedPhase,
    speed,
    isLoading,
    isPlaying,
    isPaused,
    progress,
    usingDeviceVoice,
    errorMsg,
    statusNotice,
    copy,
    displayLang,
    isReady: (phase: AudioPhase) => getAvailablePhases(phase).length > 0,
    toggle: (phase: AudioPhase) => handlePlay(phase),
    restart: (phase: AudioPhase) => handlePlay(phase, true),
    useDeviceVoice: handleDeviceVoiceFallback,
    cycleSpeed: handleSpeedCycle,
    stop: stopAll,
  };
}

interface InlineAudioPlayerProps {
  player: ReturnType<typeof useVerseAudio>;
  mode: AudioPhase;
}

export function AudioPlayerPanel({ player, mode }: InlineAudioPlayerProps) {
  const { copy, displayLang } = player;
  const isCurrent = player.activePhase === mode;
  const isLoading = isCurrent && player.isLoading;
  const isPlaying = isCurrent && player.isPlaying;
  const isPaused = isCurrent && player.isPaused;
  const isActive = isLoading || isPlaying || isPaused;
  const showFeedback = player.selectedPhase === mode;
  const target = mode === 'sanskrit' ? copy.sanskrit : copy.meaning;
  const action = isPlaying ? copy.pauseAria : isPaused ? copy.resumeAria : copy.playAria;
  const status = isLoading
    ? formatTemplate(copy.preparing, { target: mode === 'sanskrit' ? copy.sanskritLabel : displayLang })
    : isPaused
      ? formatTemplate(copy.paused, { target: mode === 'sanskrit' ? copy.sanskritLabel : displayLang })
      : `${player.usingDeviceVoice ? copy.deviceVoicePrefix : ''}${
          mode === 'sanskrit' ? copy.chantingSanskrit : formatTemplate(copy.readingLang, { lang: displayLang })
        }`;

  return (
    <div className="min-w-0 max-w-full" role="group" aria-label={`${copy.playAria}: ${target}`}>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => void player.toggle(mode)}
          disabled={isLoading || !player.isReady(mode)}
          aria-label={`${action}: ${target}`}
          aria-pressed={isPlaying || isPaused}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A4B78] dark:focus-visible:outline-[#E5B85B] ${
            isPlaying || isPaused ? 'neu-inset text-[#1A4B78] dark:text-[#E5B85B]' : 'neu-btn-accent'
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{action}</span>
        </button>
        {isActive && (
          <>
            <button
              type="button"
              onClick={player.cycleSpeed}
              aria-label={`Change playback speed, currently ${player.speed}x`}
              className="neu-btn min-h-[44px] rounded-2xl px-3 text-xs font-semibold tabular-nums text-[#162238] dark:text-[#FAF2DF] cursor-pointer"
            >
              {player.speed}&times;
            </button>
            <button
              type="button"
              onClick={player.stop}
              aria-label={`${copy.stopAria}: ${target}`}
              className="neu-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl text-[#4A5A75] dark:text-[#B9A67E] cursor-pointer"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {isActive && (
        <div className="mt-3 space-y-2">
          <p role="status" className="text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">{status}</p>
          <div
            role="progressbar"
            aria-label={`${copy.playAria}: ${target}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={player.progress}
            className="neu-inset-sm h-1.5 overflow-hidden rounded-full"
          >
            <div style={{ width: `${player.progress}%` }} className="h-full rounded-full bg-[#1A4B78] dark:bg-[#E5B85B] transition-[width] duration-150" />
          </div>
        </div>
      )}
      {showFeedback && player.statusNotice && !player.errorMsg && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">
          <span>{player.statusNotice}</span>
          <button type="button" onClick={() => void player.restart(mode)} className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer hover:underline">
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {copy.retryStudio}
          </button>
        </div>
      )}
      {showFeedback && player.errorMsg && (
        <div role="alert" className="mt-3 space-y-2 text-xs">
          <p className="text-[#9B2C2C] dark:text-[#F4A7A7]">{player.errorMsg}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void player.restart(mode)} className="neu-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-[#162238] dark:text-[#FAF2DF] cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.retry}
            </button>
            <button type="button" onClick={() => player.useDeviceVoice(mode)} className="neu-btn-accent min-h-[44px] rounded-xl px-3 font-medium cursor-pointer">{copy.useDeviceVoice}</button>
          </div>
        </div>
      )}
    </div>
  );
}
