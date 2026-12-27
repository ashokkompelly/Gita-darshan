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
  karma_yoga: {
    key: 'karma_yoga',
    title: 'Offering of Selfless Action',
    subtitle: 'Duty performed in sacred equanimity without clinging to reward',
    src: '/src/assets/images/scene_karma_yoga_1798362606897.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#2A1D12]/75 via-[#2A1D12]/15 to-transparent',
  },
  sacred_knowledge: {
    key: 'sacred_knowledge',
    title: 'Lamp of Sacred Wisdom',
    subtitle: 'Evening discourse on knowledge, devotion, and inner awakening',
    src: '/src/assets/images/scene_sacred_knowledge_1798354433376.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#141B2D]/80 via-[#141B2D]/20 to-transparent',
  },
  lotus_renunciation: {
    key: 'lotus_renunciation',
    title: 'The Untouched Lotus',
    subtitle: 'Like water droplets on a lotus leaf, serene awareness stays free',
    src: '/src/assets/images/scene_lotus_renunciation_1798362606001.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#162722]/70 via-[#162722]/15 to-transparent',
  },
  dhyana_serenity: {
    key: 'dhyana_serenity',
    title: 'Stillness of Meditation',
    subtitle: 'Composed awareness under the banyan canopy at twilight',
    src: '/src/assets/images/scene_dhyana_serenity_1798354433840.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#121D2B]/75 via-[#121D2B]/20 to-transparent',
  },
  cosmic_pearls: {
    key: 'cosmic_pearls',
    title: 'Pearls on a Golden Thread',
    subtitle: 'All creation rests gently upon the luminous Supreme Spirit',
    src: '/src/assets/images/scene_cosmic_pearls_1798362608515.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#0F1B30]/75 via-[#0F1B30]/20 to-transparent',
  },
  devotion_offering: {
    key: 'devotion_offering',
    title: 'Offering of Pure Love',
    subtitle: 'A leaf, flower, fruit, or drop of water cherished by the Divine',
    src: '/src/assets/images/scene_devotion_offering_1798362606444.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#1E1722]/80 via-[#1E1722]/20 to-transparent',
  },
  vishwaroopa_cosmic: {
    key: 'vishwaroopa_cosmic',
    title: 'The Universal Form',
    subtitle: 'Cosmic radiance revealed as Arjuna bows in humble reverence',
    src: '/src/assets/images/scene_vishwaroopa_cosmic_1798354434705.jpg',
    scaleClass: 'scale-[1.13]',
    accentTone: 'from-[#0E1426]/80 via-[#0E1426]/20 to-transparent',
  },
  bhakti_compassion: {
    key: 'bhakti_compassion',
    title: 'Harmony of Devotion',
    subtitle: 'Krishna’s serene flute uniting forest, creatures, and heart in love',
    src: '/src/assets/images/scene_bhakti_compassion_1798362607516.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#172415]/75 via-[#172415]/15 to-transparent',
  },
  ashvattha_banyan: {
    key: 'ashvattha_banyan',
    title: 'The Eternal Ashvattha Tree',
    subtitle: 'Roots ascending into celestial light above a tranquil valley',
    src: '/src/assets/images/scene_ashvattha_banyan_1798362608289.jpg',
    scaleClass: 'scale-[1.01]',
    accentTone: 'from-[#121D2D]/70 via-[#121D2D]/15 to-transparent',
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
