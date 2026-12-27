import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { SCENE_ASSETS } from '../data/scenes';
import {
  getSceneKeyForVerse,
  getVerseFocalPosition,
  type LanguageCode,
} from '../utils/gitaLogic';
import {
  getLocalizedScene,
  getLocalizedSceneCaption,
  getLocalizedSpeaker,
  getUiCopy,
} from '../data/i18n';

interface SceneArtworkProps {
  chapter: number;
  verse: number;
  speaker: string;
  language: LanguageCode;
  compact?: boolean;
}

export function SceneArtwork({
  chapter,
  verse,
  speaker,
  language,
  compact = false,
}: SceneArtworkProps) {
  const sceneKey = getSceneKeyForVerse(chapter, verse);
  const asset = SCENE_ASSETS[sceneKey];
  const sceneText = getLocalizedScene(sceneKey, language);
  const copy = getUiCopy(language);
  const localizedSpeaker = getLocalizedSpeaker(speaker, language);
  const objectPosition = getVerseFocalPosition(chapter, verse);
  const momentCaption = getLocalizedSceneCaption(chapter, verse, language);
  const [imgFailed, setImgFailed] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const smoothX = useSpring(mx, { stiffness: 180, damping: 24 });
  const smoothY = useSpring(my, { stiffness: 180, damping: 24 });

  const rotateY = useTransform(smoothX, [0, 1], [-3.5, 3.5]);
  const rotateX = useTransform(smoothY, [0, 1], [3.5, -3.5]);
  const sheenBg = useTransform(
    [smoothX, smoothY],
    ([x, y]) =>
      `radial-gradient(circle at ${Number(x) * 100}% ${Number(y) * 100}%, rgba(255,255,255,0.2), transparent 56%)`,
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    mx.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    my.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handlePointerLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <figure className="w-full" style={{ perspective: '1100px' }}>
      {/* Sculpted neumorphic outer gallery mat */}
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="group neu-raised-lg rounded-[28px] p-3 sm:p-3.5"
      >
        {/* Deep recessed image frame */}
        <div
          className={`neu-inset relative w-full overflow-hidden rounded-[20px] bg-[#0E1422] ${
            compact ? 'aspect-[16/10]' : 'aspect-[4/3]'
          }`}
        >
          {!imgFailed ? (
            <motion.img
              key={`${asset.key}-${chapter}-${verse}`}
              initial={{ opacity: 0.4, scale: asset.key === 'vishwaroopa_cosmic' ? 1.18 : 1.05 }}
              animate={{ opacity: 1, scale: asset.key === 'vishwaroopa_cosmic' ? 1.13 : 1.01 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              src={asset.src}
              alt={`${sceneText.title} — ${momentCaption}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              style={{ objectPosition }}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#132540] via-[#0F172A] to-[#262016] text-[#FAF2DF]">
              <svg
                width="48"
                height="48"
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
                className="mb-3 text-[#E5B85B]"
              >
                <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.6" />
                <path
                  d="M24 10C28 16 32 20 32 26C32 30.4 28.4 34 24 34C19.6 34 16 30.4 16 26C16 20 20 16 24 10Z"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
              </svg>
              <p className="font-display text-xl font-semibold">{sceneText.title}</p>
              <p className="mt-1 text-xs text-[#C7CDD9] max-w-xs">{sceneText.subtitle}</p>
            </div>
          )}

          {/* Pointer-reactive sheen */}
          <motion.div
            aria-hidden="true"
            style={{ background: sheenBg }}
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          />

          {/* Measured contrast scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050402]/88 via-[#050402]/42 to-transparent"
          />

          <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
            <div className="text-left">
              <p className="font-display text-lg sm:text-xl font-semibold text-white leading-tight drop-shadow-sm">
                {sceneText.title}
              </p>
              <p className="mt-0.5 text-xs text-white/82">
                {copy.reader.spokenBy}: {localizedSpeaker}
              </p>
            </div>
            <span className="tabular-nums text-xs font-medium text-[#F5D48A] shrink-0">
              {chapter}.{verse}
            </span>
          </div>
        </div>

        <figcaption className="mt-3 px-1.5 pb-0.5 text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">
          {momentCaption}
        </figcaption>
      </motion.div>
    </figure>
  );
}
