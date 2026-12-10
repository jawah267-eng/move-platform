# AERA

A bilingual (Arabic-first) public website for AERA, a private self-drive car
rental platform in Latakia, Syria. The site covers the brand story, how the
rental process works, the rental agreement, and a preview sign-in / sign-up
flow. A scoped internal dispute-resolution preview sits alongside the public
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

## Auth preview

Auth is a local mock in `src/features/auth`:

- Demo users are defined in `src/features/auth/mockUsers.ts`; new registrations
  persist in the browser under `aera.mock-users.v1`.
- The session is kept in `localStorage` under `aera.session.v1`. Workspace
  routes require a matching signed-in role.
- Demo credentials:

  | Role | Email | Password | Destination |
  | ---- | ----- | -------- | ----------- |
  | Renter | `renter@aera.travel` | `Renter123` | `/renter` |
  | Office | `office@aera.travel` | `Office123` | `/office` |
  | Admin | `admin@aera.travel` | `Admin123` | `/admin` |
  | Dispute | `dispute@aera.travel` | `Dispute123` | `/disputes` |

- Passwords are stored in plain text for this demo only and must never be used
  for production authentication.

## Dispute resolution preview

`src/features/disputes` is a self-contained, bilingual internal module with
mock data for ten representative cases (damage, fuel/charge, mileage, deposit,
pre-existing damage, late return, insurance). It includes a dashboard, a
filterable register, and a case file with evidence comparison, statements,
status changes, internal notes, and reviewer recommendations.

- Data is seeded in `data/mockDisputes.ts` and joined to `data/mockBookings.ts`.
- Changes persist in `localStorage` under `aera.disputes.v1`.
- UI code calls the async `services/disputeService.ts` boundary only, so the
  localStorage repository can be replaced by NestJS HTTP calls later.
- The module is not exposed in the public header or footer and adds no auth
  mechanism of its own.

## Structure

```
docs/
  design-system.md  colors, type scale, spacing, motion, and RTL rules
src/
  components/     layout, sections, motion, and UI primitives
  features/auth/  mock auth service, context, validation
  features/disputes/  dispute desk: data, service, context, pages, components
  i18n/           dictionaries, provider, language toggle context
  lib/            content data, images, motion helpers, hooks
  pages/          route components
```

Business logic (auth, validation) is kept out of presentation components so the
mock service can be replaced by a NestJS API without touching the pages.
