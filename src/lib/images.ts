const UNSPLASH = 'https://images.unsplash.com/photo-'
const PIXABAY = 'https://cdn.pixabay.com/photo/'

export type ImageAsset = {
  src: string
  srcSet?: string
  alt: string
  width: number
  height: number
  focalPoint?: string
}

function unsplashUrl(id: string, width: number, quality = 80): string {
  return `${UNSPLASH}${id}?auto=format&fit=crop&w=${width}&q=${quality}`
}

function unsplashSet(id: string, widths: number[], quality = 80): string {
  return widths.map((width) => `${unsplashUrl(id, width, quality)} ${width}w`).join(', ')
}

function unsplash(
  id: string,
  alt: string,
  width: number,
  height: number,
  focalPoint?: string,
): ImageAsset {
  return {
    src: unsplashUrl(id, 1600),
    srcSet: unsplashSet(id, [640, 960, 1280, 1600, 2000]),
    alt,
    width,
    height,
    focalPoint,
  }
}

/**
 * Curated photography. Images are served from the original CDNs with
 * responsive widths so the composition stays sharp without shipping
 * oversized files to small screens.
 */
export const assets = {
  hero: unsplash(
    '1603584173870-7f23fdae1b7a',
    'An AERA car on a mountain road at dusk, framed by warm evening light.',
    2400,
    1600,
    '58% 52%',
  ),
  manifesto: unsplash(
    '1500534314209-a25ddb2bd429',
    'Layered mountain ridges fading into a warm dusk sky along the Syrian coast.',
    1200,
    1800,
    '50% 48%',
  ),
  processJourney: unsplash(
    '1500530855697-b586d89ba3ee',
    'A long straight road cutting through red rock toward a distant mountain.',
    1200,
    1800,
    '50% 60%',
  ),
  processCar: unsplash(
    '1616422285623-13ff0162193c',
    'A pale AERA saloon parked on a coastal mountain road beneath a soft dusk sky.',
    1200,
    1616,
    '50% 58%',
  ),
  closing: unsplash(
    '1541348263662-e068662d82af',
    'A dark performance car on an autumn forest road, lit by low warm sunlight.',
    1200,
    1800,
    '50% 55%',
  ),
  howHero: unsplash(
    '1614162692292-7ac56d7f7f1e',
    'A white performance car resting on a snow-covered mountain pass.',
    2400,
    1600,
    '50% 55%',
  ),
  aboutHero: unsplash(
    '1526726538690-5cbf956ae2fd',
    'A line of classic touring cars inside a quiet, light-filled garage.',
    2400,
    1600,
    '50% 55%',
  ),
  detail: unsplash(
    '1493238792000-8113da705763',
    'The tail lights of a performance car glowing in golden-hour traffic.',
    1600,
    1067,
    '50% 55%',
  ),
  seats: {
    src: `${PIXABAY}2023/04/28/02/43/car-7955720_1280.jpg`,
    alt: 'Warm tan leather seats inside a performance car, seen through the window.',
    width: 853,
    height: 1280,
    focalPoint: '50% 50%',
  } satisfies ImageAsset,
  driver: {
    src: `${PIXABAY}2022/11/24/15/18/car-7614510_1280.jpg`,
    alt: 'A traveller closing the door of a dark car at night.',
    width: 1280,
    height: 853,
    focalPoint: '50% 45%',
  } satisfies ImageAsset,
  classicInterior: {
    src: `${PIXABAY}2024/10/17/19/05/dashboard-9128485_1280.jpg`,
    alt: 'The cream and sage dashboard of a classic touring car.',
    width: 1280,
    height: 853,
    focalPoint: '50% 55%',
  } satisfies ImageAsset,
} as const

export type AssetKey = keyof typeof assets
