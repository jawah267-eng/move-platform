import type { EvidenceImage, LocalizedText } from '@/features/office/types/office.types'

/**
 * Labelled empty-state tiles only (missing vehicle photo). They are never
 * saved or shown as photo evidence; the service also filters these data
 * URIs out of inspection images so legacy placeholder rows stay hidden.
 * SVG data URIs cannot read CSS variables, so these mirror the theme tokens.
 */
const BACKGROUND = '#e7e1d4'
const FOREGROUND = '#1d2622'

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function placeholderImage(id: string, label: LocalizedText): EvidenceImage {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">' +
    `<rect width="640" height="420" fill="${BACKGROUND}"/>` +
    `<g fill="${FOREGROUND}" font-family="sans-serif" font-size="26" text-anchor="middle">` +
    `<text x="320" y="200">${escapeXml(label.ar)}</text>` +
    `<text x="320" y="245">${escapeXml(label.en)}</text>` +
    '</g></svg>'

  return { id, src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: label }
}
