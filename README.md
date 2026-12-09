# AERA

A bilingual (Arabic-first) public website for AERA, a private self-drive car
rental platform in Latakia, Syria. The site covers the brand story, how the
rental process works, the rental agreement, and a preview sign-in / sign-up
flow. There are no dashboards or booking-management screens.

## Stack

- React 19 + TypeScript (Vite)
- Tailwind CSS v4
- React Router 7
- Motion (Framer Motion) for cinematic entrances and scroll reveals
- lucide-react icons

## Scripts

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and production build
npm run lint     # lint
npm run preview  # preview the production build
```

## Design system

Visual identity, color tokens, typography, spacing, motion, and RTL rules are
documented in [`docs/design-system.md`](docs/design-system.md). Read it before
adding a new page so every screen keeps the same rhythm and palette.

## Routes

| Route           | Page                                        |
| --------------- | ------------------------------------------- |
| `/`             | Landing (hero, manifesto, process, etc.)    |
| `/how-it-works` | Rental process and agreement walkthrough    |
| `/about`        | Brand story, principles, and locations      |
| `/legal`        | Terms summary and privacy notes             |
| `/login`        | Sign in                                     |
| `/register`     | Create an account                           |
| `*`             | 404                                         |

## Language and direction

- Arabic (RTL) is the default; the header toggle switches to English (LTR).
- The preference is stored in `localStorage` under `aera.lang` and applied to
  `<html lang dir>` before first paint (see the inline script in `index.html`).
- All copy lives in `src/i18n/en.ts` (canonical shape) and `src/i18n/ar.ts`.
- Arabic uses Amiri for display and IBM Plex Sans Arabic for UI; English uses
  Instrument Serif and Inter.

## Auth preview

Auth is a local mock in `src/features/auth`:

- Any valid email with an 8+ character password succeeds.
- `error@aera.travel` fails sign-in.
- `taken@aera.travel` fails registration.
- The session is kept in `localStorage` under `aera.session.v1`.

## Structure

```
docs/
  design-system.md  colors, type scale, spacing, motion, and RTL rules
src/
  components/     layout, sections, motion, and UI primitives
  features/auth/  mock auth service, context, validation
  i18n/           dictionaries, provider, language toggle context
  lib/            content data, images, motion helpers, hooks
  pages/          route components
```

Business logic (auth, validation) is kept out of presentation components so the
mock service can be replaced by a NestJS API without touching the pages.
