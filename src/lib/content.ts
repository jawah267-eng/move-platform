import { assets, type ImageAsset } from '@/lib/images'

/**
 * Structural data that does not change with language. All copy lives in
 * `src/i18n`; only routes and image bindings stay here.
 */
export const navItems = [
  { key: 'browse', to: '/cars' },
  { key: 'howItWorks', to: '/how-it-works' },
  { key: 'about', to: '/about' },
] as const

export const processImages: readonly ImageAsset[] = [
  assets.processJourney,
  assets.processCar,
  assets.classicInterior,
]
