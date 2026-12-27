import type { SceneKey } from '../utils/gitaLogic';

export interface SceneAsset {
  key: SceneKey;
  title: string;
  subtitle: string;
  src: string;
  scaleClass: string;
  accentTone: string;
}

/**
 * Exact generated Krishna & Arjuna scene oil paintings mapped across all 18 chapters.
 * vishwaroopa_cosmic uses slight scale crop to cleanly hide its painted border edge.
 */
export const SCENE_ASSETS: Record<SceneKey, SceneAsset> = {
  kurukshetra_conch: {
    key: 'kurukshetra_conch',
    title: 'Dawn at Kurukshetra',
    subtitle: 'Arjuna lowers his bow beside Sri Krishna at the threshold of duty',
    src: '/src/assets/images/scene_kurukshetra_conch_1798354432394.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#1F2430]/75 via-[#1F2430]/20 to-transparent',
  },
  eternal_counsel: {
    key: 'eternal_counsel',
    title: 'Counsel on the Chariot',
    subtitle: 'Krishna imparts timeless wisdom of the Self and selfless action',
    src: '/src/assets/images/scene_eternal_counsel_1798354432060.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#1A2636]/75 via-[#1A2636]/15 to-transparent',
  },
  sacred_knowledge: {
    key: 'sacred_knowledge',
    title: 'Lamp of Sacred Wisdom',
    subtitle: 'Evening discourse on knowledge, devotion, and inner awakening',
    src: '/src/assets/images/scene_sacred_knowledge_1798354433376.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#141B2D]/80 via-[#141B2D]/20 to-transparent',
  },
  dhyana_serenity: {
    key: 'dhyana_serenity',
    title: 'Stillness of Meditation',
    subtitle: 'Composed awareness under the banyan canopy at twilight',
    src: '/src/assets/images/scene_dhyana_serenity_1798354433840.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#121D2B]/75 via-[#121D2B]/20 to-transparent',
  },
  vishwaroopa_cosmic: {
    key: 'vishwaroopa_cosmic',
    title: 'The Universal Form',
    subtitle: 'Cosmic radiance revealed as Arjuna bows in humble reverence',
    src: '/src/assets/images/scene_vishwaroopa_cosmic_1798354434705.jpg',
    scaleClass: 'scale-[1.13]',
    accentTone: 'from-[#0E1426]/80 via-[#0E1426]/20 to-transparent',
  },
  surrender_dawn: {
    key: 'surrender_dawn',
    title: 'Resolution at Sunrise',
    subtitle: 'With fear dissolved and trust restored, Arjuna lifts Gandiva',
    src: '/src/assets/images/scene_surrender_dawn_1798354433149.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#1F2430]/70 via-[#1F2430]/15 to-transparent',
  },
};
