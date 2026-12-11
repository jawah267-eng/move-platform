# AERA

A bilingual (Arabic-first) public website for AERA, a private self-drive car
rental platform in Latakia, Syria. The site covers the brand story, how the
rental process works, the rental agreement, and sign-in / sign-up backed by Supabase. A scoped internal dispute-resolution desk sits alongside the public
pages and is not linked from the public navigation.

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
| `/renter`       | Renter workspace                            |
| `/office`       | Rental-office workspace                     |
| `/admin`        | Internal admin preview                      |
| `/disputes`     | Internal dispute desk (dashboard)           |
| `/disputes/list` | Dispute register                           |
| `/disputes/:disputeId` | Case file (evidence, statements, review) |
| `*`             | 404                                         |

## Language and direction

- Arabic (RTL) is the default; the header toggle switches to English (LTR).
- The preference is stored in `localStorage` under `aera.lang` and applied to
  `<html lang dir>` before first paint (see the inline script in `index.html`).
- All copy lives in `src/i18n/en.ts` (canonical shape) and `src/i18n/ar.ts`.
- Arabic uses Amiri for display and IBM Plex Sans Arabic for UI; English uses
  Instrument Serif and Inter.

## Auth and data (Supabase)

The app runs on Supabase (Postgres + Auth + RLS). Schema, seed and setup live
in [`supabase/`](supabase/README.md); copy `.env.example` to `.env.local` and
fill in the project URL and publishable key.

- Sign-up/sign-in use Supabase Auth; the role (`renter`/`office`/`admin`/
  `dispute`) and linked office come from `public.profiles`. Self-registration
  can request only `renter` or `office`; admin/dispute are promoted in SQL.
- All workspaces (renter, office, admin, dispute desk) read and write the
  real tables. There is no mock data and no mock localStorage persistence;
  the only localStorage key is the `aera.lang` language preference.
- Demo users are created in the Supabase dashboard — see
  `supabase/README.md` ("Hasan's remaining dashboard steps").

## Dispute resolution

`src/features/disputes` is a bilingual internal module over the real
`disputes` tables (damage, fuel/charge, mileage, deposit, pre-existing
damage, late return, insurance): dashboard, filterable register, and a case
file with evidence comparison, statements, status changes, internal notes,
and reviewer recommendations. UI code calls the async
`services/disputeService.ts` boundary only. The module is not exposed in the
public header or footer; access is enforced by RLS (dispute staff, admin, and
the booking's parties).

## Structure

```
docs/
  design-system.md  colors, type scale, spacing, motion, and RTL rules
src/
  components/     layout, sections, motion, and UI primitives
  features/auth/  Supabase auth service, context, validation
  features/disputes/  dispute desk: data, service, context, pages, components
  i18n/           dictionaries, provider, language toggle context
  lib/            content data, images, motion helpers, hooks
  pages/          route components
```

Business logic (auth, validation, data services) is kept out of presentation
components; each feature talks to Supabase through its service boundary.
