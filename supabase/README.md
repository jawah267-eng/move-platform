# AERA Supabase backend foundation

This folder contains the Supabase/PostgreSQL foundation for AERA, derived from
the public repository `jawah267-eng/move-platform` at commit `0fa3385`
(`feat: add office and car verification management`).

It intentionally lives **outside** the cloned frontend tree:

```text
workspace/aera/
  move-platform/   # cloned frontend; not modified by this work
  supabase/        # this backend foundation
    migrations/0001_init.sql
    seed.sql
    scripts/generate-seed.mjs
    README.md
```

No frontend code has been wired to Supabase yet. That is the next phase, after
Hasan's Supabase project exists and the SQL has been run there.

## Decision: seed demo data for testing

Hasan's decision is to **seed the demo data first, for testing**.

- Run `migrations/0001_init.sql` first.
- Then run `seed.sql`.
- `seed.sql` is a separate file containing only demo rows generated from the
  repository mocks.
- There is no reference/lookup seed data: enums, constraints, triggers and RLS
  policies are all in the migration.
- Skipping `seed.sql` gives an empty production database.
- Before going live, truncate the demo rows (SQL is provided below) or start
  from a fresh project and run only the migration.

No Supabase Auth users and no mock passwords are seeded. Demo user references
are preserved in `legacy_*_id` columns and JSON snapshots until real accounts
are created and linked.

## Setup

1. Create a project at <https://supabase.com>.
   - Recommended region: **Frankfurt (`eu-central-1`)**.
   - Save the database password in a password manager. Do not paste it into
     chat or commit it to Git.
2. In the Supabase dashboard, open **SQL Editor**.
3. Run the complete contents of `migrations/0001_init.sql`.
4. Run the complete contents of `migrations/0002_storage.sql` (Storage
   buckets + upload policies; see "Storage (phase 3)" below).
5. Run the complete contents of `seed.sql` for the testing/demo dataset.
6. Open **Project Settings → API** and copy:
   - Project URL
   - anon/publishable key
7. In the frontend repo, create `.env.local` (do not commit it):

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY
   ```

   Never put the `service_role` key or database password in a Vite frontend
   environment variable. The service-role key bypasses RLS and belongs only in
   a trusted server/Edge Function environment.
8. The frontend services are wired to Supabase and the mock data is removed
   (phases 2–3 below); create the demo users under "Hasan's remaining
   dashboard steps" to sign in.

### Verify the seed

Run in the SQL Editor:

```sql
select
  (select count(*) from public.offices) as offices,
  (select count(*) from public.office_branches) as branches,
  (select count(*) from public.vehicles) as vehicles,
  (select count(*) from public.bookings) as bookings,
  (select count(*) from public.contracts) as contracts,
  (select count(*) from public.verification_requests) as verification_requests,
  (select count(*) from public.disputes) as disputes,
  (select count(*) from public.inspection_reports) as inspection_reports;
```

Expected seeded counts: offices 5, branches 4, vehicles 19, bookings 25,
contracts 3, verification requests 25, disputes 10, inspection reports 28.

### Remove demo rows before production

The safest production path is a fresh Supabase project with only the migration
applied. If the testing project must be cleaned in place, run this in the SQL
Editor after confirming no real data has been entered:

```sql
truncate table
  public.dispute_recommendation_internal_notes,
  public.dispute_recommendations,
  public.dispute_review_notes,
  public.dispute_timeline_events,
  public.dispute_statement_replies,
  public.dispute_statements,
  public.inspection_images,
  public.inspection_damages,
  public.inspection_reports,
  public.disputes,
  public.dispute_drafts,
  public.verification_events,
  public.verification_checks,
  public.verification_documents,
  public.verification_requests,
  public.reviews,
  public.notifications,
  public.insurance_policies,
  public.payments,
  public.contract_approvals,
  public.contract_versions,
  public.contracts,
  public.bookings,
  public.vehicles,
  public.identity_documents,
  public.identity_records,
  public.office_branches,
  public.offices
restart identity cascade;
```

This does not delete Supabase Auth users or `profiles`. Delete test Auth users
separately in **Authentication → Users** if they were created.

## What AERA's data model actually contains

The repository is not one clean data model. It contains several overlapping
prototypes that are all reachable from routes:

| Area | Source | Actual mock contents |
| --- | --- | --- |
| Auth | `src/features/auth/mockUsers.ts` | 4 users: renter, office, admin, dispute |
| Platform | `src/features/platform/seed.ts` | 8 users, 3 offices, 8 cars, 3 bookings, 3 contracts, 1 payment, 3 notifications, 2 reviews |
| Office workspace | `src/features/office/data/*` | 1 office, 4 branches, 9 vehicles, 12 bookings with insurance, clauses and inspections |
| Disputes | `src/features/disputes/data/*` | 10 bookings, 10 disputes, statements, replies, timeline, notes, recommendations, evidence inspections |
| Verification | `src/features/verification/data/*` | 25 seeded verification requests plus simulated external registry records |
| Renter prototype | `src/features/rental/mockData.ts` | 6 cars, 1 seeded booking |
| Scenario | `src/features/scenario/seed.ts` | 1 scripted dispute scenario with ledger/comparison |
| Admin prototype | `src/data/adminData.ts` | Separate stats/users/offices/cars/bookings/disputes/insurance/contracts arrays |

The schema reconciles the persistent entities into one canonical model. The
seed uses the platform, office, dispute and verification mocks because those
contain the coherent operational records. The rental, scenario and admin
arrays are duplicate prototype data; they are inventoried for deletion below
but are not seeded as a second copy of the same business entities.

### Reconciliation decisions and conflicts found

- **Bilingual text:** stored as JSONB objects, for example
  `{"en":"Latakia","ar":"اللاذقية"}`.
- **Money:** `numeric(12,2)`, default currency `USD`. The platform seed
  explicitly uses USD and the office/dispute UI displays dollar amounts.
- **Booking totals:** prototypes disagreed. Platform `total` includes deposit;
  office/dispute `totalAmount` is rent only. The schema separates
  `rent_amount`, `insurance_fee`, `deposit_amount` and `total_due`.
- **Booking status:** platform used upper case, office used lower case. The
  database enum uses lower case: `pending`, `confirmed`, `rejected`, `active`,
  `completed`, `cancelled`.
- **Dispute bookings:** they have no status field. Because every dispute case
  has handover and return evidence, seeded dispute bookings are `completed`.
- **Vehicle ownership conflict:** five dispute bookings name a different office
  for a vehicle that already exists in the office module:
  `BKG-2026-0402`, `BKG-2026-0418`, `BKG-2026-0426`, `BKG-2026-0439` and
  `BKG-2026-0447`. Canonical `bookings.office_id` uses the vehicle owner from
  the office module; the dispute prototype's embedded office is preserved in
  `bookings.office_snapshot`. The team should decide which office is correct
  before production.
- **Duplicate plate:** platform car `car_c200_04` and office vehicle
  `veh_grand_09` both use plate `LAT 9045`. Plate is therefore indexed but not
  unique yet. Deduplicate the vehicle records before adding a unique plate
  constraint.
- **Demo users:** seeded bookings/contracts/notifications/reviews/verification
  requests keep `legacy_*_id` values because there are no real Supabase Auth
  UUIDs yet. Production rows should populate the `*_profile_id` foreign keys.
- **Verification entity:** the frontend uses a polymorphic `entityId` (office,
  vehicle or user), including two demo ids with no parent row
  (`off_demo_pending`, `car_demo_pending`). `verification_requests.entity_id`
  therefore remains text; typed foreign keys can be added after the frontend
  model is cleaned up.
- **Internal dispute notes:** recommendation internal notes are in a separate
  staff-only table because RLS cannot hide one column from booking parties.

## Tables

The migration creates 29 tables:

| Table | Purpose |
| --- | --- |
| `profiles` | Extends `auth.users`; role `renter`/`office`/`admin`/`dispute`, display name, phone, city, linked office |
| `identity_records` | Platform identity status and review metadata |
| `identity_documents` | Identity document file names / future private Storage paths |
| `offices` | Rental offices, bilingual name/city/address, rating, status |
| `office_branches` | Branches belonging to offices |
| `vehicles` | Cars owned by offices, optional branch, plate, category, fuel, price, deposit, status, hidden flag, photos, insurance label/details |
| `bookings` | Renter, vehicle, office, branch, dates, status, pricing, deposit, insurance snapshot, clauses, pickup, notes |
| `contracts` | Contract per booking with immutable snapshot |
| `contract_versions` | Versioned contract snapshots |
| `contract_approvals` | Renter/office approvals |
| `payments` | Booking payments |
| `insurance_policies` | Policy snapshots and admin insurance records |
| `notifications` | Per-user bilingual notifications |
| `reviews` | Vehicle reviews |
| `verification_requests` | Office/vehicle/tenant verification requests |
| `verification_documents` | Verification document metadata |
| `verification_checks` | Simulated/external authority checks |
| `verification_events` | Verification history |
| `disputes` | Dispute case linked to a booking |
| `inspection_reports` | Handover/return inspections, optionally linked to a dispute |
| `inspection_damages` | Damage items on inspections |
| `inspection_images` | Evidence image URLs / future Storage paths |
| `dispute_statements` | Office/renter statements |
| `dispute_statement_replies` | Replies to statements |
| `dispute_timeline_events` | Case timeline; internal events are staff-only |
| `dispute_review_notes` | Staff-only review notes |
| `dispute_recommendations` | Reviewer recommendation visible to parties/staff |
| `dispute_recommendation_internal_notes` | Staff-only recommendation notes |
| `dispute_drafts` | Office-prepared dispute drafts |

Important database protections:

- Foreign keys with restrict/cascade/set-null behaviour chosen per relation.
- Indexes on foreign keys, status/date filters, plate, price and trigram search.
- A GiST exclusion constraint prevents overlapping `confirmed`/`active`
  bookings for the same vehicle.
- Triggers validate that a booking's office owns the vehicle and that branches
  belong to the correct office.
- Field-protection triggers stop users changing their own role/office link,
  offices changing their own status/rating, renters confirming their own
  booking, and applicants changing verification review outcomes.
- `handle_new_user` creates a profile and identity record on Supabase Auth
  signup. Self-registration may request only `renter` or `office`; `admin` and
  `dispute` must be promoted by an existing admin.

## RLS summary

RLS is enabled on every table.

- **Public/anon:** read active offices, active branches, non-hidden vehicles of
  active offices, and reviews. No booking/dispute/profile access.
- **Renter:** read/update own profile and identity; create pending bookings for
  themselves; read own bookings/contracts/payments; cancel own booking; read
  disputes/inspections/statements for own bookings; manage own notifications
  and reviews; submit own verification requests/documents.
- **Office:** read/update own office and branches; manage own vehicles,
  bookings, contracts, payments, insurance policies and dispute drafts; read
  disputes/evidence/statements for own bookings; cannot update dispute status
  or read staff notes.
- **Dispute staff:** read/update disputes; read linked bookings/contracts/
  inspections; manage timeline, review notes, recommendations and internal
  notes.
- **Admin:** full access through `profiles.role = 'admin'`, including user role
  promotion, office activation/linking, verification decisions and deletion.

The seeded demo bookings are not linked to real Auth profiles, so a newly
registered renter will not see them as “my bookings” under RLS. That is correct
for production security. For testing, use an admin/dispute account, link a test
profile to an office, or update selected seeded rows to a test profile UUID.

### First admin and office linking

After creating the first user through Supabase Auth, promote it in the SQL
Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'YOUR_ADMIN_EMAIL';
```

Promote dispute staff similarly with `role = 'dispute'`.

Link an approved office account to its office:

```sql
update public.profiles
set role = 'office', office_id = 'off_latakia_coast'
where email = 'YOUR_OFFICE_EMAIL';

update public.offices
set status = 'active'
where id = 'off_latakia_coast';
```

## Seed contents

`seed.sql` is generated by `scripts/generate-seed.mjs`, which loads the actual
TypeScript mock modules through Vite SSR. Do not hand-edit generated rows;
change the mocks or generator and regenerate.

| Table | Seeded rows |
| --- | ---: |
| `offices` | 5 |
| `office_branches` | 4 |
| `identity_records` | 8 |
| `identity_documents` | 19 |
| `vehicles` | 19 |
| `bookings` | 25 |
| `contracts` | 3 |
| `contract_versions` | 3 |
| `contract_approvals` | 4 |
| `payments` | 1 |
| `insurance_policies` | 22 |
| `notifications` | 3 |
| `reviews` | 2 |
| `verification_requests` | 25 |
| `verification_documents` | 47 |
| `verification_checks` | 38 |
| `verification_events` | 46 |
| `disputes` | 10 |
| `inspection_reports` | 28 |
| `inspection_damages` | 13 |
| `inspection_images` | 56 |
| `dispute_statements` | 25 |
| `dispute_statement_replies` | 6 |
| `dispute_timeline_events` | 47 |
| `dispute_review_notes` | 4 |
| `dispute_recommendations` | 4 |
| `dispute_recommendation_internal_notes` | 4 |

Seed inserts use `on conflict (id) do nothing`: re-running is safe and does not
duplicate rows, but it does not update existing demo rows.

## Mock-data deletion checklist

Hasan wants **all mock data deleted from the app** during the wiring phase.
The database seed above is for testing only; it is not a reason to keep mock
files in the frontend.

### Mock/seed/demo source files

Delete these after their consumers read from Supabase:

- [ ] `src/features/auth/mockUsers.ts` — 4 demo users with plain-text passwords.
- [ ] `src/features/platform/seed.ts` — 8 users, 3 offices, 8 cars, 3 bookings,
      3 contracts, 1 payment, 3 notifications, 2 reviews, contract terms.
- [ ] `src/features/office/data/mockOffice.ts` — 1 office.
- [ ] `src/features/office/data/mockBranches.ts` — 4 branches.
- [ ] `src/features/office/data/mockVehicles.ts` — 9 vehicles and `CAR_PHOTOS`.
- [ ] `src/features/office/data/mockBookings.ts` — 12 office bookings.
- [ ] `src/features/disputes/data/mockBookings.ts` — 10 dispute bookings.
- [ ] `src/features/disputes/data/mockDisputes.ts` — 10 disputes and children.
- [ ] `src/features/rental/mockData.ts` — 6 cars, seeded booking, demo renter.
- [ ] `src/features/scenario/seed.ts` — 1 scripted scenario case.
- [ ] `src/features/verification/data/mockVerificationData.ts` — simulated
      commercial registry (5), vehicle registrations (12), insurance policies
      (13), civil registry (4), passports (2), driving licences (2), plus
      derived office vehicle registrations/policies (9 each).
- [ ] `src/features/verification/data/seedVerificationRequests.ts` — 25 seeded
      verification requests.
- [ ] `src/data/adminData.ts` — admin stats (5), recent bookings (4), pending
      offices (3), dispute summary (3), users (5), offices (3), cars (5),
      disputes (4), insurance (3), contracts (5).

Also remove or rewrite demo-only copy/reset controls after wiring:

- [ ] Demo credentials and “preview/demo account” copy in `README.md`,
      `src/i18n/en.ts`, `src/i18n/ar.ts`, login/register/legal pages.
- [ ] `resetPlatform` / `resetScenario` demo reset paths and `resetDemo` copy.
- [ ] Simulated contract/verification/scenario wording that claims no real
      system is connected.
- [ ] Placeholder evidence-photo generation if it is only used to fabricate
      inspection images (`src/features/office/lib/placeholders.ts`,
      `src/features/office/lib/inspectionPhotos.ts`) — keep only if it becomes
      a real empty-state/photo-slot UI with no fabricated evidence.

### localStorage keys

Delete these mock persistence keys and all code that reads/writes them:

- [ ] `aera.session.v1` — `src/features/auth/authService.ts`
- [ ] `aera.mock-users.v1` — `src/features/auth/authService.ts`
- [ ] `aera.platform.v1` — `src/features/platform/platformService.ts`
- [ ] `aera.office.v1` — `src/features/office/services/officeService.ts`
- [ ] `aera.disputes.v1` — `src/features/disputes/services/disputeService.ts`
- [ ] `move.demo.v1` — `src/features/rental/RentalContext.tsx`
- [ ] `aera.scenario.v1` — `src/features/scenario/service.ts`

Keep:

- [x] `aera.lang` — language preference in `src/i18n/LanguageProvider.tsx` and
      `index.html`. This is a user preference, not mock data.

During migration, add a one-time cleanup that removes the seven mock keys from
existing browsers. Do not remove `aera.lang`.

### Direct mock reads that bypass a service boundary

These need explicit rewiring, not just a service swap:

- Admin pages importing `src/data/adminData.ts` directly:
  `src/pages/admin/BookingsPage.tsx`, `CarsPage.tsx`, `ContractsPage.tsx`,
  `DisputesPage.tsx`, `InsurancePage.tsx`, `OfficesPage.tsx`.
- Renter pages importing `cars`, `getCar` or `renter` from
  `src/features/rental/mockData.ts`:
  `RenterHome.tsx`, `ResultsPage.tsx`, `CarDetailsPage.tsx`,
  `BookingSummaryPage.tsx`, `InsurancePage.tsx`, `RenterDetailsPage.tsx`,
  `ContractReviewPage.tsx`, `HandoverReportPage.tsx`, `ReturnReportPage.tsx`,
  `PaymentPage.tsx`.
- Office UI importing `mockOffice` or `CAR_PHOTOS` directly:
  `src/features/office/components/ContractPaper.tsx`, `PhotoPicker.tsx`,
  `VehicleFormModal.tsx`, `src/features/office/lib/toDisputePayload.ts`,
  `src/features/office/pages/OfficeHandover.tsx`, `OfficeReturn.tsx`,
  `OfficeVerificationPage.tsx`.
- Verification authority services importing simulated registries directly:
  `civilRegistryService.ts`, `commercialRegistryService.ts`,
  `insuranceService.ts`, `licenseService.ts`, `passportService.ts`,
  `transportService.ts`.
- Scenario seed importing platform seed cars/offices:
  `src/features/scenario/seed.ts`.

### Existing service boundaries to rewire

These are the cleanest replacement points:

- `src/features/auth/authService.ts` + `AuthContext.tsx`
- `src/features/platform/platformService.ts` + `PlatformContext.tsx`
- `src/features/office/services/officeService.ts` + `OfficeContext.tsx`
- `src/features/disputes/services/disputeService.ts` + `DisputeContext.tsx`
  (the README's stated boundary: UI calls the async dispute service only)
- `src/features/verification/services/verificationService.ts`
- `src/features/scenario/service.ts` + `ScenarioContext.tsx`
- `src/features/rental/RentalContext.tsx`

Admin Dashboard/Users already read through `PlatformContext`, but that context
is still mock-backed until `platformService` is rewired.

## Next steps: wiring and mock removal

1. Install `@supabase/supabase-js` in the frontend and add a lazy client using
   `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
2. Replace mock auth:
   - Supabase Auth sign-up/sign-in/sign-out/session restore.
   - Load `profiles` for role and linked `office_id`.
   - Registration metadata may request only `renter` or `office`.
   - Delete `mockUsers.ts`, `aera.session.v1`, `aera.mock-users.v1` and demo
     credential copy.
3. Rewire public/platform data:
   - Offices, branches, vehicles and reviews from Supabase.
   - Bookings/contracts/payments/notifications through RLS-protected queries.
   - Replace `platformService` localStorage state with async Supabase queries;
     remove `aera.platform.v1` and `platform/seed.ts`.
4. Rewire office workspace:
   - Branches, vehicles, bookings, inspections and dispute drafts from
     Supabase through `officeService`.
   - Replace direct `mockOffice`/`CAR_PHOTOS` imports with the signed-in
     office profile and real vehicle photos/Storage uploads.
   - Remove `aera.office.v1` and `src/features/office/data/mock*.ts`.
5. Rewire disputes:
   - Keep the `disputeService` async boundary; replace its localStorage
     repository with Supabase queries joining disputes, bookings, inspections,
     statements, timeline, notes and recommendations.
   - Remove `aera.disputes.v1` and `src/features/disputes/data/mock*.ts`.
6. Rewire renter and admin prototypes:
   - Point renter pages at the same vehicles/bookings/contracts tables; delete
     `rental/mockData.ts` and `move.demo.v1`.
   - Point admin pages at profiles/offices/vehicles/bookings/disputes/
     insurance/contracts tables and derived counts; delete `adminData.ts`.
   - Decide whether the scripted scenario routes remain as a training/demo
     feature backed by real dispute tables or are removed; delete
     `scenario/seed.ts` and `aera.scenario.v1` either way.
7. Verification:
   - Store requests/documents/checks/events in Supabase.
   - Move identity/verification documents to private Storage buckets with
     signed URLs; never use public buckets for identity documents.
   - Simulated authority checks must move to a trusted server/Edge Function if
     real registries are integrated. Delete `mockVerificationData.ts` and
     `seedVerificationRequests.ts` from the frontend.
8. Storage:
   - Public vehicle photos can use a public bucket or CDN URLs.
   - Inspection evidence should use a private bucket with party/staff signed
     URLs.
   - Identity and verification documents must be private.
9. Final mock sweep:
   - `grep -RInE 'mock|demo|seed|localStorage' src index.html`
   - Confirm the only remaining localStorage key is `aera.lang`.
   - Confirm no demo credentials, reset-demo controls or simulated-data copy
     remain.
10. Before production:
    - Truncate demo rows or use a fresh project with migration only.
    - Resolve the five dispute office-ownership conflicts and duplicate plate.
    - Add a unique plate constraint after deduplication.
    - Test RLS as anon, renter, office, dispute and admin on the real project.

## Verification performed for this foundation

The migration and seed were executed on a disposable embedded PostgreSQL
19.0 cluster with a minimal Supabase Auth/API-role stub (`auth.users`,
`auth.uid()`, `anon`, `authenticated`, `service_role`):

- Migration: OK.
- Seed first run: OK.
- Seed second run: OK (idempotent by primary key).
- Counts matched the generated seed table above.
- Auth trigger created profiles; metadata requesting `admin`/`dispute` was
  safely downgraded to `renter`, while `office` was accepted.
- Anon read 5 offices, 18 visible vehicles and 2 reviews; anon booking read
  was rejected.
- Renter inserted/cancelled an own booking, could not self-confirm it or
  escalate role, and saw 0 legacy disputes/internal notes.
- Office user saw 22 bookings and 8 disputes for the linked office, updated an
  own vehicle, could not update another office's vehicle or a dispute status,
  and could not change office status.
- Dispute staff saw 10 disputes, 4 review notes and 4 internal-note rows, and
  updated a dispute.
- Admin saw 25 verification requests and all bookings.
- Overlapping confirmed booking and booking office/vehicle mismatch were both
  rejected.

This was not Hasan's real Supabase project. The SQL still needs one run and
RLS smoke test on the real project after it is created.

---

## Wiring status (phase 2 — done)

The frontend is wired to Supabase and **all mock data has been deleted from
the local copy** (13 mock/seed files removed; the 7 mock localStorage keys are
no longer read or written; only `aera.lang` remains). Nothing was pushed to
GitHub by the assistant — Hasan reviews and pushes.

- Client: `src/lib/supabase.ts` from `VITE_SUPABASE_URL` /
  `VITE_SUPABASE_ANON_KEY` (see `.env.example`; `.env.local` is gitignored).
- Auth: Supabase Auth; role/office from `public.profiles`; self-registration
  requests only `renter`/`office` (trigger-enforced). Email-confirmation
  sign-ups show a "confirm your email" notice.
- Platform/admin, office, disputes, scenario, rental, verification: all read
  and write the real tables through their existing service boundaries.
  Verification authority checks are recorded as PENDING requests — no
  simulated registry results are fabricated. Payments are recorded PENDING
  (no gateway). Document/photo uploads were added in phase 3 (below).
- Verified: `tsc -b` clean, production build passes, preview routes 200,
  live anon reads (offices 5, vehicles 18 visible, reviews 2; bookings/
  disputes/profiles/verification 0 under RLS), wrong-password sign-in
  rejected. Authenticated flows were not exercised end-to-end because no
  demo users exist yet (see below). Note: Supabase rejected test sign-ups
  with non-deliverable email domains (`email_address_invalid`), so create
  the demo users in the dashboard as described next.

## Hasan's remaining dashboard steps

1. **Email confirmation (dev convenience):** Authentication → Sign In /
   Providers → Email → turn **Confirm email** OFF while developing, so new
   registrations can sign in immediately. Turn it back ON before launch.
2. **Create the 4 demo users:** Authentication → Users → **Add user**
   (tick "Auto Confirm User"), one per role, with passwords you choose:
   `renter@aera.travel`, `office@aera.travel`, `admin@aera.travel`,
   `dispute@aera.travel`. (If the dashboard rejects the domain, use real
   mailboxes you control instead and adjust the SQL below.)
3. **Promote roles + link the office** in SQL Editor:

   ```sql
   update public.profiles set role = 'admin'   where email = 'admin@aera.travel';
   update public.profiles set role = 'dispute' where email = 'dispute@aera.travel';
   update public.profiles
      set role = 'office', office_id = 'off_latakia_coast'
    where email = 'office@aera.travel';
   -- renter@aera.travel stays role 'renter' (the default).
   ```

   `off_latakia_coast` (Latakia Coast Motors) owns the office-workspace
   fleet and branches, so the office account sees real bookings/vehicles.
4. Sign in with each account and smoke-test its workspace. Seeded bookings
   are not linked to the demo renter (legacy rows), so the renter starts
   with an empty "my bookings" — correct under RLS; make a new booking to
   see the full flow. Admin/dispute accounts see the seeded cases.
5. Known seed gap: vehicle verification rows exist for platform cars
   (`car_*`) but not the office fleet (`veh_*`); office accept/handover on
   those bookings will ask for vehicle verification until submitted and
   approved in the office verification page.

## Storage (phase 3 — uploads)

Real file uploads via Supabase Storage. Run
`migrations/0002_storage.sql` in the SQL Editor (after `0001_init.sql`;
safe to re-run). It creates four buckets and 16 `storage.objects`
policies that reuse the `private.*` role helpers from 0001. The first
folder of every object path is what the policies check, so path layouts
are fixed (`src/lib/storage.ts` builds them):

| Bucket | Visibility | Path | Who writes / reads |
| --- | --- | --- | --- |
| `vehicle-photos` | public | `{officeId}/{vehicleId\|'new'}/{uuid}.{ext}` | Owning office or admin writes; anyone reads. Public URL stored in `vehicles.image_url` / `vehicles.images`. |
| `identity-documents` | private | `{authUid}/{kind}-{uuid}.{ext}` | Owner writes/reads own; admin reads all. Path in `identity_documents.storage_path`. |
| `verification-documents` | private | `{authUid}/{requestId}/{kind}-{uuid}.{ext}` | Uploader writes/reads own; admin reads all; verification-request parties may read. Path in `verification_documents.storage_path`. |
| `inspection-photos` | private | `{bookingId}/{handover\|return}/{slot}-{uuid}.{ext}` | Booking parties (renter/office) write; parties, dispute staff and admin read. Path in `inspection_images.storage_path`. |

Limits mirror the client validation: 10 MB per file; photos
JPEG/PNG/WEBP; documents also PDF. Private files are displayed only
through short-lived signed URLs (1 hour). Seeded rows have no files
(`storage_path` is null) and keep their previous display (external URL
or hash reference); the admin document preview shows "no file stored"
for them.

Wired upload points: tenant verification documents (also mirrored into
`identity-documents` + `identity_documents`), office/vehicle
verification documents, office vehicle photo (upload in the photo
picker, alongside fleet photos and URL paste), office handover/return
inspection photos (per-slot file pickers), and renter handover/return
photos (file uploaded, SHA-256 reference kept in `inspection_images.src`).
Files are uploaded at submit time; a failed upload cleans up the files
already sent for that submit and surfaces an error instead of saving a
name-only record.

Verify after running 0002 (expect 4 buckets, only `vehicle-photos`
public, 16 `aera_*` policies):

```sql
select id, public from storage.buckets order by id;
select policyname, cmd from pg_policies
 where schemaname = 'storage' and tablename = 'objects'
   and policyname like 'aera_%' order by policyname, cmd;
```

End-to-end upload testing needs both 0002 run on the project and the
demo users created (next section) — uploads are authenticated and
role-scoped, so they cannot be exercised as anon. The SQL was verified
on embedded PostgreSQL 19 with a stubbed `auth`/`storage` schema
(25/25 policy checks: per-role upload/read allow + deny, idempotent
re-run); it still needs its first run on the real project.
