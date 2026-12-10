# AERA — Design System & Visual Identity

One reference for any new page inside AERA. The goal: every page, whoever builds
it, should look like it came from the same hand — same palette, type, spacing,
motion, and Arabic/English behaviour.

> **Golden rule:** never hard-code a colour, font, or scale inside a component.
> Everything is consumed from `src/index.css` (`@theme` tokens) and the shared
> components in `src/components`. If you need a new value, add it as a token
> first, then use it.

---

## 1) Five principles

1. **Cinematic calm, not noise.** Generous breathing room, measured contrast, one strong image beats ten cards.
2. **Editorial, not SaaS.** Large serif type, hairline rules, small tracked-out labels, sharp corners.
3. **Natural warmth.** Ivory / stone / olive / copper. No corporate blue, no pure white, no pure black.
4. **The image tells the story, the interface whispers.** Text over imagery always needs a scrim; decoration never competes with content.
5. **Arabic first.** Design in RTL, then verify LTR — never the other way around.

**Forbidden:** purple gradients, glassmorphism (except the header blur), `rounded-2xl`
cards, heavy coloured shadows, neon, coloured icon sets, emoji, smiling stock
people, or clichéd travel-brochure shots.

---

## 2) Colour

All colours are defined once in `src/index.css` under `@theme` and consumed as
utilities: `bg-ivory`, `text-ink/60`, `border-ink/10`, `bg-forest`, and so on.

| Token | Hex | Role | Examples |
| --- | --- | --- | --- |
| `ivory` | `#F1EFE8` | Base page canvas | Every page, scrolled header |
| `linen` | `#F8F6F0` | Lighter / paper surface | Alternating sections, modal, agreement card |
| `sand` | `#E7E1D4` | Soft depth | Light-button hover, secondary fills |
| `stone` | `#D9D2C3` | Muted darker surface | Agreement section, image placeholder `bg-stone/50` |
| `olive` | `#858B70` | Secondary olive accent | Rare details, future charts/graphics |
| `sage` | `#465B50` | Mid green | Primary-button hover, signature/confirmation on paper |
| `forest` | `#29352F` | Deep cinematic green | Dark sections, primary button, mobile menu |
| `ink` | `#1D2622` | Text and borders | Primary text, translucent borders |
| `copper` | `#B47C5A` | Copper accent | Index numbers, eyebrows, focus, scroll progress |
| `clay` | `#9B4A34` | Error / warning | Validation messages only |

### Usage ratio

- **~70%** ivory / linen — white space is the hero.
- **~20%** stone / sand — shifts the rhythm between sections.
- **~8%** deep green — one or two dark moments per page only.
- **~2%** copper / clay — small focal points, never large areas.

### Contrast rules

| On | Primary text | Secondary text | Borders |
| --- | --- | --- | --- |
| `ivory` / `linen` | `text-ink` | `text-ink/60`, then `/45` for small headings, `/30` for meta | `border-ink/10` (`/15` when stronger is needed) |
| `stone` | `text-ink` | `text-ink/60` | `border-ink/15` |
| `forest` | `text-ivory` | `text-ivory/70`, then `/50`, then `/35` | `border-ivory/10` or `/15` |

- Use opacity instead of inventing new greys. Never introduce a new grey.
- `copper` is for non-essential accents only (numbers, rules, icons). Never use it for primary body text on ivory.
- Error copy is `text-clay` only, on `bg-clay/[0.045]` with `border-s-2 border-clay`.
- Selection: copper on ivory (already defined).
- Scrollbar: `#CFC7B7` on ivory (already defined).

---

## 3) Typography

### Families

| Language | Display | UI |
| --- | --- | --- |
| EN (LTR) | **Instrument Serif** 400 + Italic | **Inter** 300–600 (practically 400/500) |
| AR (RTL) | **Amiri** 400/700 | **IBM Plex Sans Arabic** 300–700 (practically 400/500) |

- Loaded once from Google Fonts in `index.html`, with `preconnect`.
- Swapped automatically via `[dir='rtl']` in `src/index.css` — never set `font-family` by hand.
- Use `font-display` or `.display` for large headings; the default family handles UI.
- English only: `italic` may be used for emphasis inside a heading (as in the hero). **Arabic is never slanted** (`[dir='rtl'] .italic { font-style: normal }` is already applied).

### Type scale

| Role | Size / value | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Hero H1 | `clamp(3.4rem, 9.4vw, 8.6rem)` | 400 | `0.86` (AR: `1.06` via `rtl:`) | `-0.035em` (AR: 0) |
| Page H1 | `clamp(3.2rem, 8vw, 7–7.2rem)` | 400 | `0.88` | `-0.03em` (AR: 0) |
| Closing CTA H2 | `clamp(3rem, 7vw, 7rem)` | 400 | `0.9` | `-0.03em` |
| Section H2 (large) | `clamp(2.6rem, 5.2–5.6vw, 4.9–5.4rem)` | 400 | `0.94` | `-0.025em` |
| Manifesto H2 | `clamp(2.55rem, 5.4vw, 5.2rem)` | 400 | `0.94` | `-0.025em` |
| Legal H1 | `clamp(3rem, 6vw, 5rem)` | 400 | `0.92` | `-0.03em` |
| Auth H1 | `3.2rem` → `sm:text-[3.6rem]` | 400 | `0.92` | `-0.025em` |
| Lead / intro | `text-[15px]` → `sm:text-base` | 400 | `leading-relaxed` | 0 |
| Body | `text-sm` (14px) or `text-base` (16px) | 400 | `leading-relaxed` | 0 |
| Nav / buttons | `13px` (md button) / `14px` (lg button) | 500 | — | 0 |
| Label / eyebrow | `11px` | 500 | `none` | `0.18em` (AR: `0.02em`) |
| Micro / meta | `9–10px` | 400 | — | `0.18em` (AR: `.16–.18em`) |
| Small inline link | `12–13px` | 400/500 | — | 0 |

**Rules:**
- No page should use more than six type sizes.
- Never go below `13px` for body copy; `10px` is for decorative meta only, uppercase and tracked out.
- Section headings stay within two lines on desktop and two–three lines at 390px.
- In Arabic: heading `letter-spacing` is 0, and line height is `1.14` automatically via `.display`.
- Use `text-balance` for headings and `text-pretty` for paragraphs (already applied to `h1–h4` and `p`).
- Latin numbers and units inside Arabic copy get `<span dir="ltr">` when needed.

---

## 4) Layout and spacing

### Container

```html
<div class="container-page">…</div>
<!-- mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-12 xl:px-16 -->
```

- Max content width: **1440px** (`90rem`).
- Side gutters: **20px** mobile, **32px** tablet, **48px** laptop, **64px** large screens.
- Never nest `container-page` inside another `container-page`.

### Grid

- 12 columns from `lg` up, a single column below it.
- Approved splits: `7/5`, `8/4`, or `4/8` with `lg:col-start-9` for side copy.
- Gaps: `gap-6` small, `gap-8` standard, `gap-12/16` between large blocks.
- Every section is a slightly different grid; never repeat the same card layout.

### Section rhythm

| Context | Class |
| --- | --- |
| Standard section | `py-20 md:py-28` or `py-20 md:py-32` |
| Dark / closing section | `py-24 md:py-36 lg:py-44` |
| First section on an inner page | `pt-36 md:pt-40` then `pb-16 md:pb-20` |
| Horizontal division between blocks | `border-t border-ink/10 pt-5` (or `pt-8`) |
| Fixed header | `h-20` (80px) — always compensate at the top of the page |

**Header** is `fixed inset-x-0 top-0 z-50`, transparent over the hero, then
`bg-ivory/90 backdrop-blur-xl border-ink/10` after 24px of scroll.

### Internal text rhythm

```
Eyebrow / label
  ↓ mt-8
Heading
  ↓ mt-7
Paragraph (max-w-md for hero, max-w-2xl for long copy)
  ↓ mt-8/9
CTA
```

- Readable paragraph width: **45–65 characters** (`max-w-md` or `max-w-xl`).
- Never stretch text across the full viewport.

---

## 5) Shape, borders, and shadows

- **Corners:** sharp (0px) for images, cards, inputs, and sections. `rounded-full` only for buttons, dots, the scroll cue, and small badges.
- **Borders:** `1px`; default `border-ink/10`, stronger `border-ink/15`, on dark `border-ivory/10` or `/15`. Borders are the dividers, not shadows.
- **Shadows:** almost none. Only these are allowed:
  - `.paper-shadow` for the agreement card (predefined).
  - Modal shadow `shadow-[0_40px_100px_-40px_rgba(23,32,27,0.6)]`.
  - Primary-button hover `hover:shadow-[0_18px_44px_-26px_rgba(41,53,47,0.9)]`.
- **Grain:** `.grain` over dark imagery only, `opacity .055` and `mix-blend-overlay`.
- **Scrims:** `.hero-scrim`, `.hero-scrim-bottom`, `.auth-scrim` — use them as-is; never rebuild a similar gradient by hand.
- **Angles / offsets:** the agreement card tilts `-rotate-[1.2deg]` over a `rotate-[1.5deg]` backing. This is the only permitted decorative rotation.

---

## 6) Component recipes

### Buttons — `src/components/ui/Button.tsx`

```tsx
<ButtonLink to="/register" variant="primary" size="lg">…</ButtonLink>
```

| Variant | Use | Fill / text |
| --- | --- | --- |
| `primary` | Main action on light | `bg-forest text-ivory` → hover `bg-sage` |
| `light` | Main action over image/dark | `bg-ivory text-forest` → hover `bg-sand` |
| `outline` | Secondary on light | `ink/20` border → hover `ink/45` |
| `outlineLight` | Secondary over image/dark | `ivory/30` border → hover `ivory/60` |
| `ghost` | Text link | No padding, copper hover |

- Sizes: `md` = `h-11 px-5 text-[13px]`, `lg` = `h-[3.25rem] px-7 text-sm`.
- Always a pill `rounded-full`, `font-medium`, `gap-2.5`, `duration-500 ease-out-expo`.
- Icons inside buttons are `size-3.5` or `size-4`; arrows move `-translate-y-0.5 translate-x-0.5`.
- On mobile: primary buttons are `w-full`, then `sm:w-auto`.
- Use `ButtonLink` for navigation, `Button` for events, `ButtonAnchor` for external links.

### Directional arrows (RTL)

```tsx
<ArrowUpRight className="… rtl:-scale-x-100" />
<ArrowRight className="… rtl:rotate-180" />
<ArrowLeft className="… rtl:rotate-180" />
```

`ArrowUp` needs no flip. Any icon with directional meaning **must** be mirrored in RTL.

### Section label — `SectionLabel`

```tsx
<SectionLabel index="02" label={t.home.process.sectionLabel} />
<!-- 02 ——— label -->
```

- Number is `copper` with `dir="ltr"`, divider is `h-px w-8 bg-ink/20`, text is `ink/45`.
- On dark: `tone="light"` → text `ivory/55` and divider `ivory/25`.
- Section numbers count up within the page (`01`, `02`, …) and come from the copy dictionary, not the component.

### Section eyebrow row

```tsx
<div className="flex items-center justify-between border-t border-ink/10 pt-5">
  <p className="label text-ink/40">…</p>
  <p className="label text-ink/30">…</p>
</div>
```

Used to open sections with a consistent beat, with meta copy on the opposite edge.

### Text links — `ArrowLink`

- `13px` text, underline that grows/shrinks on hover (`scale-x`), arrow shifts 4px.
- `tone="light"` for copy on dark surfaces.

### Form fields — `Field` / `PasswordField`

- No box: **bottom border only** `border-b border-ink/15`, height `h-12`.
- Label is `label text-ink/45` above the field; hint is `11px text-ink/30` on the far end.
- Focus: `focus-within:border-ink/60` (no thick ring).
- Error: `clay` border + `12px text-clay` message with `aria-describedby`.
- Password reveal button sits at `end-0` (logical), with a changing `aria-label`.
- Any icon/suffix inside a field needs `pe-11` reserved.

### Accordion / modal / toast

- Accordion: `py-6` row with a hairline top border, rotating `+` icon, content `max-w-2xl pe-12`.
- Modal: `bg-forest/60 backdrop-blur-[2px]` backdrop, `bg-linen` panel with no corners, `0.45s EASE` entrance, Esc to close, focus trap, body scroll lock.
- Toast: dark/light per context, no loud colours, auto-dismiss.

### Agreement card

A `linen` sheet, slightly tilted, with `.paper-shadow`, `ink/10` dividers, a `sage`
display signature (English only, italic), and a circular copper stamp. Do not
rebuild it by hand — use `AgreementCard`.

---

## 7) Motion

Reference: `src/lib/motion.ts` and `src/components/motion/*`.

| Token | Value |
| --- | --- |
| `EASE` | `cubic-bezier(0.16, 1, 0.3, 1)` — cinematic entrances |
| `EASE_SOFT` | `cubic-bezier(0.65, 0, 0.35, 1)` — soft transitions |
| Tailwind | `ease-out-expo` / `duration-500` |

### Approved patterns

| Motion | Value |
| --- | --- |
| Scroll reveal (`Reveal`) | `opacity 0→1`, `y 24→0`, `0.9s`, once |
| Image reveal (`ImageReveal`) | `clip-path inset(0 0 100% 0)→0`, `1.15s` |
| Image parallax | `-3.5% → 3.5%` only, inside an `overflow-hidden` container |
| Hero entrance | Staggered container, headline lines from `y:100%`, then copy/CTA |
| Mobile menu | Sequential items, `delay 0.08 + i*0.06`, `0.6s` |
| Button/link hover | `250–500ms` |
| Scroll cue | `2.2s` infinite loop, copper dot |
| Header | `500ms` for background and colour change |

**Rules:**
- Animate `opacity`, `transform`, `clip-path` only — never `width/height/top/left`.
- No motion without meaning: every entrance serves the visual sequence.
- Respect `prefers-reduced-motion` (components do this; CSS disables the rest).
- No bounce, no exaggerated springs, no endless spinning.

---

## 8) Imagery

### Source and treatment

- Real photography from Unsplash/Pixabay via `src/lib/images.ts` — never inline a URL in a component.
- `src` at width 1600 and `q=80`, with a `srcSet` at `640/960/1280/1600/2000`.
- Every image needs a descriptive `alt`, `width`/`height`, and a `focalPoint` when relevant.
- Treatment: natural light, warm tones, road/car/detail scenes. No smiling stock faces, no white studio cars, no blue grade.
- Hero images are `priority` (eager + high fetch priority); everything else is lazy.

### Approved aspect ratios

| Context | Ratio |
| --- | --- |
| Inner-page hero | `aspect-[16/10] md:aspect-[21/9]` |
| Wide in-section image | `aspect-[16/9]` |
| Editorial/detail image | `aspect-[4/3]` |
| Portrait / parked car | `aspect-[4/5]` |
| Side image on mobile | `aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/5]` |

### Text over imagery

- Always darken: `hero-scrim` + `hero-scrim-bottom` + a `bg-forest/10` layer + `.grain`.
- Never place text on an image without a scrim, even if the image looks dark.
- Images are cropped with `object-cover`, and the composition must still read at 390px.

---

## 9) Arabic and RTL — mandatory checklist

1. **Use logical properties only:** `ps- pe- ms- me- start- end- text-start text-end` and `border-s-* border-e-*`. Never `pl/pr/ml/mr/left/right/text-left`.
2. **Direction comes from the root only:** `<html dir>` plus the language provider. Never put `dir="rtl"` on arbitrary elements (it breaks compatibility with browser extensions).
3. **Latin numbers and symbols:** `<span dir="ltr">` for indices, codes, coordinates, `AE—2048`, and any time/price that could flip.
4. **Directional icons:** flip with `rtl:-scale-x-100` or `rtl:rotate-180`.
5. **Logical transform origins:** `origin-left` → add `rtl:origin-right` for growing rules and scroll progress.
6. **No italics in Arabic:** `.italic` is neutralised automatically; emphasise with size or colour.
7. **Tracking:** Arabic headings `letter-spacing: 0`; labels at most `0.02em`.
8. **Line height:** Arabic `.display` is `1.14`, the hero is `1.06` (a controlled exception).
9. **Numerals:** Latin digits (1 2 3) in the UI, not Arabic-Indic digits.
10. **Testing:** review every page in `ar` and `en` at 390px, 768px, and 1440px.

---

## 10) Accessibility and copy

- **Focus:** `:focus-visible` copper 2px with a 3px offset (global — do not disable).
- **Touch:** any icon button is at least `size-11` (44px), with enough space between targets.
- **Semantics:** `aria-label` on icon buttons, `aria-expanded` on menus, `aria-describedby` on fields, `aria-live` on toasts.
- **Links:** clear labels; never "click here". External links use `rel="noreferrer noopener"`.
- **Images:** `alt` describes the scene, not "car image".
- **Contrast:** no primary text below `/60` on light surfaces, or below `/70` on dark.
- **Arabic copy:** creative, not literal translation; short sentences, no exclamation marks, a calm confident tone.
- **English copy:** sentence case, no `!`, correct em/en dashes, currency as `$120`, Latin numerals.
- **Parity:** every new string goes into both `src/i18n/en.ts` **and** `src/i18n/ar.ts` with the same shape.

---

## 11) New page scaffold (copy this)

```tsx
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Reveal } from '@/components/motion/Reveal'

export default function ExamplePage() {
  const t = useCopy()
  useDocumentTitle(t.meta.example)

  return (
    <>
      <section className="bg-ivory pb-16 pt-36 md:pb-20 md:pt-40">
        <div className="container-page">
          <SectionLabel index={t.example.label} label={t.example.sectionLabel} />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <h1 className="display text-[clamp(3.2rem,8vw,7rem)] leading-[0.88] tracking-[-0.03em] text-ink lg:col-span-8">
              {t.example.title}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-ink/60 lg:col-span-4">
              {t.example.intro}
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 py-20 md:py-28">
        <div className="container-page">
          <Reveal>…</Reveal>
        </div>
      </section>
    </>
  )
}
```

### Steps to add a page

1. Create the page in `src/pages/` and register the route in `src/App.tsx`.
2. Add copy to **both** dictionaries, `en.ts` and `ar.ts`, with identical keys.
3. Add images to `src/lib/images.ts` with `alt`, `width/height`, and `focalPoint`.
4. Use `PublicLayout` (header + footer) or `AuthLayout` for forms.
5. Open with `SectionLabel` + a `clamp` heading + a `max-w-md` paragraph.
6. Review RTL/LTR, 390/768/1440, reduced motion, and focus states.
7. Run `npm run build` and `npm run lint` before handing off.

---

## 12) Do / Don't

| ✅ Do | ❌ Don't |
| --- | --- |
| Light section, stone section, one dark section | Repeat the same card in every section |
| Large serif heading + short paragraph | Heading + four paragraphs + three buttons |
| Hairline `ink/10` borders | Heavy shadows or thick borders |
| `bg-forest` for the cinematic moment | Black `#000` or blue |
| Copper for indices and accents | Copper as a large fill or primary text |
| `rounded-full` on buttons only | `rounded-2xl` on everything |
| `py-20 md:py-28+` spacing | Cramped 32px section padding |
| One strong image | A gallery of six repeated images |
| Logical `ps/pe` utilities | `pl/pr` and `left/right` |
| Test Arabic first | Build LTR then "fix" Arabic |
| Creative Arabic copy | Literal translation from English |

---

## 13) Quick reference

| Item | Value |
| --- | --- |
| Container | `max-w-[90rem]` + `px-5 sm:px-8 lg:px-12 xl:px-16` |
| Header | `h-20`, `fixed`, `z-50` |
| Label | `11px / 500 / 0.18em / uppercase` |
| Hero | `clamp(3.4rem, 9.4vw, 8.6rem)` / `0.86` |
| Page H1 | `clamp(3.2rem, 8vw, 7rem)` / `0.88` |
| Section H2 | `clamp(2.6rem, 5.2vw, 5rem)` / `0.94` |
| Body | `14–16px` / `leading-relaxed` |
| Button lg | `h-[3.25rem] px-7 text-sm rounded-full` |
| Button md | `h-11 px-5 text-[13px]` |
| Borders | `1px` / `ink/10` |
| Ease | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Reveal | `y 24`, `0.9s` |
| Image clip | `1.15s` |
| Grid | 12 columns from `lg` |

> When in doubt: open `src/index.css` and `src/components/ui`, and copy the existing patterns instead of inventing a new one.
