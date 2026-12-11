-- AERA Supabase foundation
-- Derived from jawah267-eng/move-platform at commit 0fa3385.
--
-- Canonical model notes:
--   * The repository contains several overlapping prototypes (platform, office,
--     disputes, rental, scenario, admin, verification). This schema reconciles
--     the persistent entities they use into one model instead of creating a
--     separate set of tables per prototype.
--   * Bilingual copy is stored as jsonb: {"en": "...", "ar": "..."}.
--   * Money is numeric(12,2). The platform seed explicitly uses USD; office and
--     dispute amounts are also displayed as dollar amounts in the app.
--   * Mock/demo rows are NOT created here. Run seed.sql separately for testing,
--     or skip it for an empty production database.

begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums (values are faithful to the TypeScript unions; booking/contract
-- statuses are normalised to lower case where prototypes disagreed only by case)
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.user_role as enum ('renter', 'office', 'admin', 'dispute');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.identity_status as enum (
    'NOT_VERIFIED', 'PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.identity_document_kind as enum (
    'national_id', 'driving_licence', 'passport', 'selfie'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.office_status as enum ('pending', 'active', 'disabled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_category as enum (
    'economy', 'sedan', 'suv', 'luxury', 'electric'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transmission_type as enum ('automatic', 'manual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_fuel as enum ('petrol', 'electric', 'hybrid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_status as enum ('available', 'rented', 'maintenance');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'pending', 'confirmed', 'rejected', 'active', 'completed', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.renter_verification_status as enum (
    'not_verified', 'pending', 'verified'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum (
    'sham_cash', 'bank_transfer', 'pay_at_office', 'cash_on_pickup', 'card'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('PENDING', 'PAID', 'REFUNDED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.contract_status as enum (
    'DRAFT', 'PENDING_REVIEW', 'PENDING_RENTER_APPROVAL',
    'PENDING_OFFICE_APPROVAL', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.contract_party as enum ('renter', 'office');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.insurance_plan as enum ('basic', 'standard', 'premium');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.insurance_coverage as enum ('comprehensive', 'third_party');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.insurance_policy_status as enum ('active', 'pending', 'disabled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_kind as enum (
    'office', 'vehicle', 'syrian_tenant', 'foreign_tenant'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum (
    'NOT_SUBMITTED', 'PENDING_REVIEW', 'PENDING_EXTERNAL_VERIFICATION',
    'VERIFICATION_SUCCESSFUL', 'VERIFICATION_FAILED', 'APPROVED', 'REJECTED',
    'REQUIRES_RESUBMISSION', 'EXPIRED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_authority as enum (
    'COMMERCIAL_REGISTRY', 'TRANSPORT', 'INSURANCE', 'CIVIL_REGISTRY',
    'PASSPORT', 'DRIVING_LICENSE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_check_status as enum (
    'NOT_REQUESTED', 'PENDING', 'VALID', 'INVALID', 'NOT_FOUND', 'MISMATCH',
    'EXPIRED', 'INACTIVE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_document_kind as enum (
    'commercial_registration', 'office_identity', 'vehicle_registration',
    'vehicle_insurance', 'national_id', 'passport', 'driving_license'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_event_action as enum (
    'SUBMITTED', 'EXTERNAL_REQUEST_SENT', 'EXTERNAL_RESPONSE_RECEIVED',
    'APPROVED', 'REJECTED', 'RESUBMISSION_REQUESTED', 'RESUBMITTED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.inspection_kind as enum ('handover', 'return');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.condition_grade as enum ('excellent', 'good', 'fair', 'poor');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.damage_area as enum (
    'front_bumper', 'rear_bumper', 'left_door', 'right_door', 'hood', 'roof',
    'windscreen', 'wheels', 'interior', 'undercarriage'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.damage_severity as enum ('minor', 'moderate', 'major');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dispute_status as enum (
    'new', 'under_review', 'awaiting_evidence', 'resolved', 'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dispute_priority as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dispute_reason as enum (
    'new_damage', 'fuel_level', 'mileage', 'deposit', 'preexisting_damage',
    'late_return', 'insurance'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.party_role as enum ('office', 'renter');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.statement_kind as enum ('claim', 'response', 'objection', 'comment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.timeline_kind as enum (
    'created', 'evidence', 'response', 'action', 'status', 'recommendation'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.recommendation_outcome as enum (
    'no_action', 'amicable', 'compensation', 'expert_review'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Private helpers
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.is_localized_text(value jsonb)
returns boolean
language sql
immutable
as $$
  select value is null or (
    jsonb_typeof(value) = 'object'
    and jsonb_typeof(value -> 'en') = 'string'
    and jsonb_typeof(value -> 'ar') = 'string'
  );
$$;

create or replace function private.is_localized_text_array(value jsonb)
returns boolean
language sql
immutable
as $$
  select value is null or (
    jsonb_typeof(value) = 'array'
    and not exists (
      select 1
      from jsonb_array_elements(value) as item
      where not private.is_localized_text(item)
    )
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Offices and branches
-- ---------------------------------------------------------------------------

create table if not exists public.offices (
  id text primary key default gen_random_uuid()::text,
  name jsonb not null check (private.is_localized_text(name)),
  city jsonb not null check (private.is_localized_text(city)),
  address jsonb check (private.is_localized_text(address)),
  contact_name text,
  email text,
  phone text,
  rating numeric(3,2) check (rating is null or (rating >= 0 and rating <= 5)),
  status public.office_status not null default 'pending',
  active boolean generated always as (status = 'active') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.office_branches (
  id text primary key default gen_random_uuid()::text,
  office_id text not null references public.offices(id) on delete cascade,
  name jsonb not null check (private.is_localized_text(name)),
  city jsonb not null check (private.is_localized_text(city)),
  address jsonb not null check (private.is_localized_text(address)),
  phone text,
  email text,
  manager_name text,
  opening_hours jsonb check (private.is_localized_text(opening_hours)),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profiles and identity verification
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'renter',
  first_name text,
  last_name text,
  display_name text not null,
  email text not null,
  phone text,
  city jsonb check (private.is_localized_text(city)),
  office_id text references public.offices(id) on delete set null,
  licence_number text,
  member_since date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role = 'office' or office_id is null)
);

create table if not exists public.identity_records (
  id text primary key default gen_random_uuid()::text,
  profile_id uuid unique references public.profiles(id) on delete cascade,
  -- Demo seed rows have no Supabase Auth user yet, so they keep the mock user id
  -- here. Production rows should use profile_id and leave this null.
  legacy_user_id text unique,
  status public.identity_status not null default 'NOT_VERIFIED',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer text,
  rejection_reason text,
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (profile_id is not null or legacy_user_id is not null)
);

create table if not exists public.identity_documents (
  id text primary key default gen_random_uuid()::text,
  identity_record_id text not null references public.identity_records(id) on delete cascade,
  kind public.identity_document_kind not null,
  -- The frontend stores a file name only. In production this should become a
  -- private Supabase Storage path; never expose identity documents publicly.
  file_name text not null,
  storage_path text,
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (identity_record_id, kind, file_name)
);

-- ---------------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------------

create table if not exists public.vehicles (
  id text primary key default gen_random_uuid()::text,
  office_id text not null references public.offices(id) on delete restrict,
  branch_id text references public.office_branches(id) on delete set null,
  make text not null,
  model text not null,
  year integer not null check (year between 1950 and 2100),
  -- Plate is indexed but deliberately not unique in the foundation schema:
  -- the platform and office prototypes contain the same plate under two ids.
  -- Deduplicate those records before adding a unique constraint in production.
  plate text not null,
  category public.vehicle_category,
  transmission public.transmission_type,
  seats integer check (seats is null or seats > 0),
  fuel public.vehicle_fuel,
  colour jsonb check (private.is_localized_text(colour)),
  price_per_day numeric(12,2) check (price_per_day is null or price_per_day >= 0),
  deposit_amount numeric(12,2) check (deposit_amount is null or deposit_amount >= 0),
  currency char(3) not null default 'USD',
  status public.vehicle_status not null default 'available',
  hidden boolean not null default false,
  location jsonb check (private.is_localized_text(location)),
  description jsonb check (private.is_localized_text(description)),
  features jsonb not null default '[]'::jsonb
    check (private.is_localized_text_array(features)),
  image_url text,
  images text[] not null default '{}',
  range_km integer check (range_km is null or range_km >= 0),
  insurance_included boolean not null default false,
  insurance_plan_label jsonb check (private.is_localized_text(insurance_plan_label)),
  insurance_details jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bookings, contracts, payments
-- ---------------------------------------------------------------------------

create table if not exists public.bookings (
  id text primary key default gen_random_uuid()::text,
  source_module text check (source_module in ('platform', 'office', 'disputes', 'rental')),
  renter_profile_id uuid references public.profiles(id) on delete set null,
  legacy_renter_id text,
  renter_snapshot jsonb,
  vehicle_id text not null references public.vehicles(id) on delete restrict,
  office_id text not null references public.offices(id) on delete restrict,
  -- Snapshot of the office as shown at booking time. It also preserves the
  -- dispute prototype's embedded office where that prototype disagreed with
  -- the office module about which office owns the vehicle.
  office_snapshot jsonb,
  branch_id text references public.office_branches(id) on delete set null,
  status public.booking_status not null default 'pending',
  requested_at timestamptz not null default now(),
  pickup_at timestamptz not null,
  return_at timestamptz not null,
  rental_days integer check (rental_days is null or rental_days > 0),
  daily_rate numeric(12,2) not null check (daily_rate >= 0),
  rent_amount numeric(12,2) not null check (rent_amount >= 0),
  insurance_fee numeric(12,2) not null default 0 check (insurance_fee >= 0),
  deposit_amount numeric(12,2) not null default 0 check (deposit_amount >= 0),
  deposit_held boolean not null default false,
  total_due numeric(12,2) not null check (total_due >= 0),
  currency char(3) not null default 'USD',
  mileage_allowance_per_day integer
    check (mileage_allowance_per_day is null or mileage_allowance_per_day >= 0),
  payment_method public.payment_method,
  renter_verification public.renter_verification_status,
  contract_number text unique,
  contract_signed_at timestamptz,
  insurance_snapshot jsonb,
  contract_clauses jsonb not null default '[]'::jsonb,
  pickup_location jsonb check (private.is_localized_text(pickup_location)),
  notes jsonb,
  rejection_reason jsonb check (private.is_localized_text(rejection_reason)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (return_at > pickup_at),
  check (renter_profile_id is not null or legacy_renter_id is not null or renter_snapshot is not null),
  -- Prevent double-booking the same vehicle for confirmed/active rentals.
  exclude using gist (
    vehicle_id with =,
    tstzrange(pickup_at, return_at, '[)') with &&
  ) where (status in ('confirmed', 'active'))
);

create table if not exists public.contracts (
  id text primary key default gen_random_uuid()::text,
  number text not null unique,
  booking_id text not null unique references public.bookings(id) on delete restrict,
  renter_profile_id uuid references public.profiles(id) on delete set null,
  legacy_renter_id text,
  office_id text not null references public.offices(id) on delete restrict,
  vehicle_id text not null references public.vehicles(id) on delete restrict,
  status public.contract_status not null default 'DRAFT',
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contract_versions (
  id text primary key default gen_random_uuid()::text,
  contract_id text not null references public.contracts(id) on delete cascade,
  version integer not null check (version > 0),
  reason jsonb check (private.is_localized_text(reason)),
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contract_id, version)
);

create table if not exists public.contract_approvals (
  id text primary key default gen_random_uuid()::text,
  contract_id text not null references public.contracts(id) on delete cascade,
  party public.contract_party not null,
  profile_id uuid references public.profiles(id) on delete set null,
  legacy_user_id text,
  signer_name text not null,
  approved_at timestamptz not null default now(),
  note text not null default '',
  simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contract_id, party, approved_at, signer_name)
);

create table if not exists public.payments (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null references public.bookings(id) on delete restrict,
  profile_id uuid references public.profiles(id) on delete set null,
  legacy_user_id text,
  amount numeric(12,2) not null check (amount >= 0),
  currency char(3) not null default 'USD',
  method public.payment_method not null,
  status public.payment_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.insurance_policies (
  id text primary key default gen_random_uuid()::text,
  booking_id text unique references public.bookings(id) on delete set null,
  vehicle_id text references public.vehicles(id) on delete set null,
  office_id text references public.offices(id) on delete set null,
  provider jsonb check (private.is_localized_text(provider)),
  provider_name text,
  policy_number text unique,
  plan public.insurance_plan,
  plan_label jsonb check (private.is_localized_text(plan_label)),
  coverage public.insurance_coverage,
  coverage_label jsonb check (private.is_localized_text(coverage_label)),
  excess_amount numeric(12,2) check (excess_amount is null or excess_amount >= 0),
  deductible_amount numeric(12,2)
    check (deductible_amount is null or deductible_amount >= 0),
  daily_price numeric(12,2) check (daily_price is null or daily_price >= 0),
  price numeric(12,2) check (price is null or price >= 0),
  currency char(3) not null default 'USD',
  valid_from date,
  valid_to date,
  coverage_items jsonb not null default '[]'::jsonb
    check (private.is_localized_text_array(coverage_items)),
  exclusions jsonb not null default '[]'::jsonb
    check (private.is_localized_text_array(exclusions)),
  exclusions_label jsonb check (private.is_localized_text(exclusions_label)),
  status public.insurance_policy_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);

create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  profile_id uuid references public.profiles(id) on delete cascade,
  legacy_user_id text,
  role public.user_role not null,
  title jsonb not null check (private.is_localized_text(title)),
  body jsonb not null check (private.is_localized_text(body)),
  href text,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (profile_id is not null or legacy_user_id is not null)
);

create table if not exists public.reviews (
  id text primary key default gen_random_uuid()::text,
  vehicle_id text not null references public.vehicles(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  legacy_user_id text,
  rating integer not null check (rating between 1 and 5),
  body jsonb not null check (private.is_localized_text(body)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Verification requests (office / vehicle / tenant)
-- ---------------------------------------------------------------------------

create table if not exists public.verification_requests (
  id text primary key default gen_random_uuid()::text,
  kind public.verification_kind not null,
  -- Polymorphic in the frontend (office id, vehicle id, or user id), including
  -- two demo ids with no parent row. Keep entity_id as text and enforce the
  -- relationship in the service layer / future typed foreign keys.
  entity_id text not null,
  applicant_profile_id uuid references public.profiles(id) on delete set null,
  legacy_applicant_id text,
  applicant_name text not null,
  status public.verification_status not null default 'PENDING_REVIEW',
  details jsonb not null,
  submitted_at timestamptz not null default now(),
  reviewer text,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verification_documents (
  id text primary key default gen_random_uuid()::text,
  verification_request_id text not null
    references public.verification_requests(id) on delete cascade,
  kind public.verification_document_kind not null,
  file_name text not null,
  media_type text,
  storage_path text,
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (verification_request_id, kind, file_name)
);

create table if not exists public.verification_checks (
  id text primary key default gen_random_uuid()::text,
  verification_request_id text not null
    references public.verification_requests(id) on delete cascade,
  authority public.verification_authority not null,
  status public.verification_check_status not null default 'NOT_REQUESTED',
  requested_at timestamptz,
  responded_at timestamptz,
  message jsonb check (private.is_localized_text(message)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (verification_request_id, authority)
);

create table if not exists public.verification_events (
  id text primary key default gen_random_uuid()::text,
  verification_request_id text not null
    references public.verification_requests(id) on delete cascade,
  action public.verification_event_action not null,
  actor text not null,
  occurred_at timestamptz not null default now(),
  message jsonb not null check (private.is_localized_text(message)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Inspections and dispute evidence
-- ---------------------------------------------------------------------------

create table if not exists public.disputes (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null references public.bookings(id) on delete restrict,
  status public.dispute_status not null default 'new',
  priority public.dispute_priority not null default 'medium',
  reason public.dispute_reason not null,
  description jsonb not null check (private.is_localized_text(description)),
  assigned_reviewer_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_reports (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null references public.bookings(id) on delete cascade,
  dispute_id text references public.disputes(id) on delete set null,
  kind public.inspection_kind not null,
  inspected_at timestamptz not null,
  inspector text not null,
  mileage integer not null check (mileage >= 0),
  energy_level numeric(5,2) not null check (energy_level between 0 and 100),
  condition public.condition_grade not null,
  notes jsonb check (private.is_localized_text(notes)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_damages (
  id text primary key default gen_random_uuid()::text,
  inspection_report_id text not null
    references public.inspection_reports(id) on delete cascade,
  area public.damage_area not null,
  severity public.damage_severity not null,
  pre_existing boolean not null default false,
  note jsonb check (private.is_localized_text(note)),
  repair_estimate numeric(12,2)
    check (repair_estimate is null or repair_estimate >= 0),
  currency char(3) not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_images (
  id text primary key default gen_random_uuid()::text,
  inspection_report_id text not null
    references public.inspection_reports(id) on delete cascade,
  src text not null,
  storage_path text,
  alt jsonb check (private.is_localized_text(alt)),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (inspection_report_id, position, src)
);

create table if not exists public.dispute_statements (
  id text primary key default gen_random_uuid()::text,
  dispute_id text not null references public.disputes(id) on delete cascade,
  party public.party_role not null,
  kind public.statement_kind not null,
  author_profile_id uuid references public.profiles(id) on delete set null,
  author jsonb not null check (private.is_localized_text(author)),
  body jsonb not null check (private.is_localized_text(body)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dispute_statement_replies (
  id text primary key default gen_random_uuid()::text,
  statement_id text not null references public.dispute_statements(id) on delete cascade,
  party public.party_role not null,
  author_profile_id uuid references public.profiles(id) on delete set null,
  author jsonb not null check (private.is_localized_text(author)),
  body jsonb not null check (private.is_localized_text(body)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dispute_timeline_events (
  id text primary key default gen_random_uuid()::text,
  dispute_id text not null references public.disputes(id) on delete cascade,
  kind public.timeline_kind not null,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  actor jsonb not null check (private.is_localized_text(actor)),
  title jsonb not null check (private.is_localized_text(title)),
  detail jsonb check (private.is_localized_text(detail)),
  internal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dispute_review_notes (
  id text primary key default gen_random_uuid()::text,
  dispute_id text not null references public.disputes(id) on delete cascade,
  author_profile_id uuid references public.profiles(id) on delete set null,
  author jsonb not null check (private.is_localized_text(author)),
  body jsonb not null check (private.is_localized_text(body)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dispute_recommendations (
  id text primary key default gen_random_uuid()::text,
  dispute_id text not null unique references public.disputes(id) on delete cascade,
  outcome public.recommendation_outcome not null,
  resolution jsonb not null check (private.is_localized_text(resolution)),
  compensation_amount numeric(12,2) not null default 0
    check (compensation_amount >= 0),
  currency char(3) not null default 'USD',
  reasoning jsonb not null check (private.is_localized_text(reasoning)),
  reviewer_profile_id uuid references public.profiles(id) on delete set null,
  reviewer jsonb not null check (private.is_localized_text(reviewer)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Kept separate from dispute_recommendations because RLS is row-level: parties
-- may read the recommendation, but only dispute staff may read internal notes.
create table if not exists public.dispute_recommendation_internal_notes (
  id text primary key default gen_random_uuid()::text,
  dispute_id text not null unique references public.disputes(id) on delete cascade,
  body jsonb not null check (private.is_localized_text(body)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dispute_drafts (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null references public.bookings(id) on delete cascade,
  office_id text not null references public.offices(id) on delete cascade,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  reason public.dispute_reason not null,
  description jsonb not null check (private.is_localized_text(description)),
  status text not null default 'draft' check (status = 'draft'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (booking_id, office_id, reason)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists offices_status_idx on public.offices(status);
create index if not exists offices_name_trgm_idx
  on public.offices using gin ((name ->> 'en') extensions.gin_trgm_ops);
create index if not exists office_branches_office_idx
  on public.office_branches(office_id, active);
create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_office_idx on public.profiles(office_id);
create index if not exists profiles_email_lower_idx
  on public.profiles(lower(email));
create index if not exists identity_records_profile_idx
  on public.identity_records(profile_id, status);
create index if not exists identity_documents_record_idx
  on public.identity_documents(identity_record_id);
create index if not exists vehicles_office_idx on public.vehicles(office_id, status, hidden);
create index if not exists vehicles_branch_idx on public.vehicles(branch_id);
create index if not exists vehicles_plate_idx on public.vehicles(plate);
create index if not exists vehicles_category_idx on public.vehicles(category, fuel, transmission);
create index if not exists vehicles_price_idx on public.vehicles(price_per_day);
create index if not exists vehicles_make_model_trgm_idx
  on public.vehicles using gin ((make || ' ' || model) extensions.gin_trgm_ops);
create index if not exists bookings_renter_idx
  on public.bookings(renter_profile_id, status, pickup_at desc);
create index if not exists bookings_office_idx
  on public.bookings(office_id, status, pickup_at desc);
create index if not exists bookings_vehicle_dates_idx
  on public.bookings(vehicle_id, pickup_at, return_at);
create index if not exists bookings_branch_idx on public.bookings(branch_id);
create index if not exists contracts_renter_idx
  on public.contracts(renter_profile_id, status);
create index if not exists contracts_office_idx on public.contracts(office_id, status);
create index if not exists contract_versions_contract_idx
  on public.contract_versions(contract_id, version);
create index if not exists contract_approvals_contract_idx
  on public.contract_approvals(contract_id, party);
create index if not exists payments_booking_idx on public.payments(booking_id, status);
create index if not exists payments_profile_idx on public.payments(profile_id);
create index if not exists insurance_policies_vehicle_idx
  on public.insurance_policies(vehicle_id, status);
create index if not exists insurance_policies_office_idx
  on public.insurance_policies(office_id, status);
create index if not exists notifications_profile_idx
  on public.notifications(profile_id, read, created_at desc);
create index if not exists reviews_vehicle_idx
  on public.reviews(vehicle_id, created_at desc);
create index if not exists verification_requests_entity_idx
  on public.verification_requests(kind, entity_id, status);
create index if not exists verification_requests_applicant_idx
  on public.verification_requests(applicant_profile_id, status);
create index if not exists verification_documents_request_idx
  on public.verification_documents(verification_request_id);
create index if not exists verification_checks_request_idx
  on public.verification_checks(verification_request_id, authority);
create index if not exists verification_events_request_idx
  on public.verification_events(verification_request_id, occurred_at);
create index if not exists disputes_booking_idx on public.disputes(booking_id);
create index if not exists disputes_status_idx
  on public.disputes(status, priority, created_at desc);
create index if not exists inspection_reports_booking_idx
  on public.inspection_reports(booking_id, kind);
create index if not exists inspection_reports_dispute_idx
  on public.inspection_reports(dispute_id, kind);
create index if not exists inspection_damages_report_idx
  on public.inspection_damages(inspection_report_id);
create index if not exists inspection_images_report_idx
  on public.inspection_images(inspection_report_id, position);
create index if not exists dispute_statements_dispute_idx
  on public.dispute_statements(dispute_id, created_at);
create index if not exists dispute_replies_statement_idx
  on public.dispute_statement_replies(statement_id, created_at);
create index if not exists dispute_timeline_dispute_idx
  on public.dispute_timeline_events(dispute_id, created_at);
create index if not exists dispute_notes_dispute_idx
  on public.dispute_review_notes(dispute_id, created_at);
create index if not exists dispute_drafts_booking_idx
  on public.dispute_drafts(booking_id, office_id);

-- updated_at triggers for every table that has the column.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'offices', 'office_branches', 'profiles', 'identity_records',
    'identity_documents', 'vehicles', 'bookings', 'contracts',
    'contract_versions', 'contract_approvals', 'payments', 'insurance_policies',
    'notifications', 'reviews', 'verification_requests',
    'verification_documents', 'verification_checks', 'verification_events',
    'disputes', 'inspection_reports', 'inspection_damages', 'inspection_images',
    'dispute_statements', 'dispute_statement_replies',
    'dispute_timeline_events', 'dispute_review_notes',
    'dispute_recommendations', 'dispute_recommendation_internal_notes',
    'dispute_drafts'
  ] loop
    execute format('drop trigger if exists %I on public.%I',
      table_name || '_set_updated_at', table_name);
    execute format(
      'create trigger %I before update on public.%I
       for each row execute function private.set_updated_at()',
      table_name || '_set_updated_at', table_name);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Auth/profile helpers. Security-definer functions avoid recursive RLS checks.
-- ---------------------------------------------------------------------------

create or replace function private.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function private.current_office_id()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select office_id from public.profiles where id = auth.uid();
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(private.current_role() = 'admin', false);
$$;

create or replace function private.is_dispute_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(private.current_role() in ('admin', 'dispute'), false);
$$;

create or replace function private.can_access_booking(target_booking_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.bookings b
    where b.id = target_booking_id
      and (
        private.is_admin()
        or b.renter_profile_id = auth.uid()
        or (private.current_role() = 'office'
            and b.office_id = private.current_office_id())
        or (private.current_role() = 'dispute'
            and exists (
              select 1 from public.disputes d where d.booking_id = b.id
            ))
      )
  );
$$;

create or replace function private.can_access_dispute(target_dispute_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.disputes d
    where d.id = target_dispute_id
      and (
        private.is_dispute_staff()
        or private.can_access_booking(d.booking_id)
      )
  );
$$;

create or replace function private.can_access_verification(target_request_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.verification_requests vr
    where vr.id = target_request_id
      and (
        private.is_admin()
        or vr.applicant_profile_id = auth.uid()
        or (
          private.current_role() = 'office'
          and (
            vr.entity_id = private.current_office_id()
            or vr.details ->> 'officeId' = private.current_office_id()
            or exists (
              select 1 from public.vehicles v
              where v.id = vr.entity_id
                and v.office_id = private.current_office_id()
            )
          )
        )
      )
  );
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role text := lower(coalesce(new.raw_user_meta_data ->> 'role', 'renter'));
  safe_role public.user_role := 'renter';
  full_name text;
begin
  -- Self-registration in the app is only for renters and offices. Admin and
  -- dispute roles must be promoted by an existing admin, never by metadata.
  if requested_role = 'office' then
    safe_role := 'office';
  end if;

  full_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(trim(concat_ws(' ',
      new.raw_user_meta_data ->> 'first_name',
      new.raw_user_meta_data ->> 'last_name')), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  insert into public.profiles (
    id, role, first_name, last_name, display_name, email, phone, city
  ) values (
    new.id,
    safe_role,
    nullif(new.raw_user_meta_data ->> 'first_name', ''),
    nullif(new.raw_user_meta_data ->> 'last_name', ''),
    full_name,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    case
      when private.is_localized_text(new.raw_user_meta_data -> 'city')
        then new.raw_user_meta_data -> 'city'
      else null
    end
  )
  on conflict (id) do nothing;

  insert into public.identity_records (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Integrity and field-protection triggers
-- ---------------------------------------------------------------------------

create or replace function private.validate_booking_relationships()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  vehicle_office_id text;
  branch_office_id text;
begin
  select office_id into vehicle_office_id
  from public.vehicles where id = new.vehicle_id;

  if vehicle_office_id is null then
    raise exception 'vehicle % does not exist', new.vehicle_id;
  end if;
  if vehicle_office_id <> new.office_id then
    raise exception 'booking office does not own the selected vehicle';
  end if;

  if new.branch_id is not null then
    select office_id into branch_office_id
    from public.office_branches where id = new.branch_id;
    if branch_office_id is distinct from new.office_id then
      raise exception 'booking branch does not belong to the booking office';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_validate_relationships on public.bookings;
create trigger bookings_validate_relationships
  before insert or update of vehicle_id, office_id, branch_id on public.bookings
  for each row execute function private.validate_booking_relationships();

create or replace function private.validate_vehicle_branch()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  branch_office_id text;
begin
  if new.branch_id is not null then
    select office_id into branch_office_id
    from public.office_branches where id = new.branch_id;
    if branch_office_id is distinct from new.office_id then
      raise exception 'vehicle branch does not belong to the vehicle office';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists vehicles_validate_branch on public.vehicles;
create trigger vehicles_validate_branch
  before insert or update of office_id, branch_id on public.vehicles
  for each row execute function private.validate_vehicle_branch();

create or replace function private.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.id is distinct from old.id
       or new.email is distinct from old.email
       or new.role is distinct from old.role
       or new.office_id is distinct from old.office_id
       or new.active is distinct from old.active
       or new.created_at is distinct from old.created_at then
      raise exception 'profile role, office link, email and active flag are admin-managed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function private.protect_profile_fields();

create or replace function private.protect_office_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.id is distinct from old.id
       or new.rating is distinct from old.rating
       or new.status is distinct from old.status
       or new.created_at is distinct from old.created_at then
      raise exception 'office status and rating are admin-managed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists offices_protect_fields on public.offices;
create trigger offices_protect_fields
  before update on public.offices
  for each row execute function private.protect_office_fields();

create or replace function private.protect_vehicle_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin()
     and new.office_id is distinct from old.office_id then
    raise exception 'vehicle office ownership is admin-managed';
  end if;
  return new;
end;
$$;

drop trigger if exists vehicles_protect_fields on public.vehicles;
create trigger vehicles_protect_fields
  before update on public.vehicles
  for each row execute function private.protect_vehicle_fields();

create or replace function private.protect_booking_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or private.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.renter_profile_id is distinct from old.renter_profile_id
     or new.legacy_renter_id is distinct from old.legacy_renter_id
     or new.vehicle_id is distinct from old.vehicle_id
     or new.office_id is distinct from old.office_id
     or new.branch_id is distinct from old.branch_id
     or new.pickup_at is distinct from old.pickup_at
     or new.return_at is distinct from old.return_at
     or new.daily_rate is distinct from old.daily_rate
     or new.rent_amount is distinct from old.rent_amount
     or new.insurance_fee is distinct from old.insurance_fee
     or new.deposit_amount is distinct from old.deposit_amount
     or new.total_due is distinct from old.total_due
     or new.currency is distinct from old.currency
     or new.created_at is distinct from old.created_at then
    raise exception 'booking identity, dates and pricing are immutable after creation';
  end if;

  if private.current_role() = 'renter'
     and new.status is distinct from old.status
     and new.status <> 'cancelled' then
    raise exception 'renters may only cancel their own booking';
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_protect_fields on public.bookings;
create trigger bookings_protect_fields
  before update on public.bookings
  for each row execute function private.protect_booking_fields();

create or replace function private.protect_identity_record_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.profile_id is distinct from old.profile_id
       or new.legacy_user_id is distinct from old.legacy_user_id
       or new.status is distinct from old.status
       or new.reviewed_at is distinct from old.reviewed_at
       or new.reviewer is distinct from old.reviewer
       or new.rejection_reason is distinct from old.rejection_reason
       or new.expires_at is distinct from old.expires_at then
      raise exception 'identity review fields are admin-managed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists identity_records_protect_fields on public.identity_records;
create trigger identity_records_protect_fields
  before update on public.identity_records
  for each row execute function private.protect_identity_record_fields();

create or replace function private.protect_verification_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.kind is distinct from old.kind
       or new.entity_id is distinct from old.entity_id
       or new.applicant_profile_id is distinct from old.applicant_profile_id
       or new.legacy_applicant_id is distinct from old.legacy_applicant_id
       or new.status is distinct from old.status
       or new.reviewer is distinct from old.reviewer
       or new.reviewed_at is distinct from old.reviewed_at
       or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'verification review fields are admin-managed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists verification_requests_protect_fields
  on public.verification_requests;
create trigger verification_requests_protect_fields
  before update on public.verification_requests
  for each row execute function private.protect_verification_fields();

create or replace function private.protect_notification_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.profile_id is distinct from old.profile_id
       or new.legacy_user_id is distinct from old.legacy_user_id
       or new.role is distinct from old.role
       or new.title is distinct from old.title
       or new.body is distinct from old.body
       or new.href is distinct from old.href
       or new.created_at is distinct from old.created_at then
      raise exception 'notification recipients may only change the read flag';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists notifications_protect_fields on public.notifications;
create trigger notifications_protect_fields
  before update on public.notifications
  for each row execute function private.protect_notification_fields();

create or replace function private.can_access_contract(target_contract_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.contracts c
    where c.id = target_contract_id
      and private.can_access_booking(c.booking_id)
  );
$$;

create or replace function private.can_access_inspection(target_report_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.inspection_reports r
    where r.id = target_report_id
      and private.can_access_booking(r.booking_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'offices', 'office_branches', 'profiles', 'identity_records',
    'identity_documents', 'vehicles', 'bookings', 'contracts',
    'contract_versions', 'contract_approvals', 'payments', 'insurance_policies',
    'notifications', 'reviews', 'verification_requests',
    'verification_documents', 'verification_checks', 'verification_events',
    'disputes', 'inspection_reports', 'inspection_damages', 'inspection_images',
    'dispute_statements', 'dispute_statement_replies',
    'dispute_timeline_events', 'dispute_review_notes',
    'dispute_recommendations', 'dispute_recommendation_internal_notes',
    'dispute_drafts'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end $$;

-- Profiles / identity
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or private.is_admin());

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (
    private.is_admin()
    or (id = auth.uid() and role in ('renter', 'office') and office_id is null)
  );

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update to authenticated
  using (id = auth.uid() or private.is_admin())
  with check (id = auth.uid() or private.is_admin());

drop policy if exists profiles_delete_admin on public.profiles;
create policy profiles_delete_admin on public.profiles
  for delete to authenticated using (private.is_admin());

drop policy if exists identity_records_select_own_or_admin on public.identity_records;
create policy identity_records_select_own_or_admin on public.identity_records
  for select to authenticated
  using (profile_id = auth.uid() or private.is_admin());

drop policy if exists identity_records_insert_own_or_admin on public.identity_records;
create policy identity_records_insert_own_or_admin on public.identity_records
  for insert to authenticated
  with check (profile_id = auth.uid() or private.is_admin());

drop policy if exists identity_records_update_own_or_admin on public.identity_records;
create policy identity_records_update_own_or_admin on public.identity_records
  for update to authenticated
  using (profile_id = auth.uid() or private.is_admin())
  with check (profile_id = auth.uid() or private.is_admin());

drop policy if exists identity_records_delete_admin on public.identity_records;
create policy identity_records_delete_admin on public.identity_records
  for delete to authenticated using (private.is_admin());

drop policy if exists identity_documents_all_own_or_admin on public.identity_documents;
create policy identity_documents_all_own_or_admin on public.identity_documents
  for all to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.identity_records r
      where r.id = identity_record_id and r.profile_id = auth.uid()
    )
  )
  with check (
    private.is_admin() or exists (
      select 1 from public.identity_records r
      where r.id = identity_record_id and r.profile_id = auth.uid()
    )
  );

-- Offices / branches / vehicles: public browse plus owner management.
drop policy if exists offices_select_public_or_owner_or_admin on public.offices;
create policy offices_select_public_or_owner_or_admin on public.offices
  for select to anon, authenticated
  using (
    status = 'active'
    or private.is_admin()
    or (private.current_role() = 'office' and id = private.current_office_id())
  );

drop policy if exists offices_insert_office_or_admin on public.offices;
create policy offices_insert_office_or_admin on public.offices
  for insert to authenticated
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and status = 'pending')
  );

drop policy if exists offices_update_owner_or_admin on public.offices;
create policy offices_update_owner_or_admin on public.offices
  for update to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and id = private.current_office_id())
  );

drop policy if exists offices_delete_admin on public.offices;
create policy offices_delete_admin on public.offices
  for delete to authenticated using (private.is_admin());

drop policy if exists branches_select_public_or_owner_or_admin on public.office_branches;
create policy branches_select_public_or_owner_or_admin on public.office_branches
  for select to anon, authenticated
  using (
    (active and exists (
      select 1 from public.offices o where o.id = office_id and o.status = 'active'
    ))
    or private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

drop policy if exists branches_manage_owner_or_admin on public.office_branches;
create policy branches_manage_owner_or_admin on public.office_branches
  for all to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

drop policy if exists vehicles_select_public_or_owner_or_admin on public.vehicles;
create policy vehicles_select_public_or_owner_or_admin on public.vehicles
  for select to anon, authenticated
  using (
    (not hidden and exists (
      select 1 from public.offices o where o.id = office_id and o.status = 'active'
    ))
    or private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

drop policy if exists vehicles_manage_owner_or_admin on public.vehicles;
create policy vehicles_manage_owner_or_admin on public.vehicles
  for all to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

-- Bookings
drop policy if exists bookings_select_parties on public.bookings;
create policy bookings_select_parties on public.bookings
  for select to authenticated
  using (private.can_access_booking(id));

drop policy if exists bookings_insert_renter_office_or_admin on public.bookings;
create policy bookings_insert_renter_office_or_admin on public.bookings
  for insert to authenticated
  with check (
    private.is_admin()
    or (private.current_role() = 'renter'
        and renter_profile_id = auth.uid() and status = 'pending')
    or (private.current_role() = 'office'
        and office_id = private.current_office_id())
  );

drop policy if exists bookings_update_parties_or_admin on public.bookings;
create policy bookings_update_parties_or_admin on public.bookings
  for update to authenticated
  using (
    private.is_admin()
    or renter_profile_id = auth.uid()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or renter_profile_id = auth.uid()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

drop policy if exists bookings_delete_admin on public.bookings;
create policy bookings_delete_admin on public.bookings
  for delete to authenticated using (private.is_admin());

-- Contracts
drop policy if exists contracts_select_parties on public.contracts;
create policy contracts_select_parties on public.contracts
  for select to authenticated using (private.can_access_booking(booking_id));

drop policy if exists contracts_insert_parties_or_admin on public.contracts;
create policy contracts_insert_parties_or_admin on public.contracts
  for insert to authenticated
  with check (
    private.is_admin()
    or (renter_profile_id = auth.uid() and private.can_access_booking(booking_id))
    or (private.current_role() = 'office'
        and office_id = private.current_office_id()
        and private.can_access_booking(booking_id))
  );

drop policy if exists contracts_update_parties_or_admin on public.contracts;
create policy contracts_update_parties_or_admin on public.contracts
  for update to authenticated
  using (private.can_access_booking(booking_id))
  with check (private.can_access_booking(booking_id));

drop policy if exists contracts_delete_admin on public.contracts;
create policy contracts_delete_admin on public.contracts
  for delete to authenticated using (private.is_admin());

drop policy if exists contract_versions_select_parties on public.contract_versions;
create policy contract_versions_select_parties on public.contract_versions
  for select to authenticated using (private.can_access_contract(contract_id));

drop policy if exists contract_versions_insert_parties_or_admin on public.contract_versions;
create policy contract_versions_insert_parties_or_admin on public.contract_versions
  for insert to authenticated
  with check (private.can_access_contract(contract_id));

drop policy if exists contract_versions_update_admin on public.contract_versions;
create policy contract_versions_update_admin on public.contract_versions
  for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists contract_versions_delete_admin on public.contract_versions;
create policy contract_versions_delete_admin on public.contract_versions
  for delete to authenticated using (private.is_admin());

drop policy if exists contract_approvals_select_parties on public.contract_approvals;
create policy contract_approvals_select_parties on public.contract_approvals
  for select to authenticated using (private.can_access_contract(contract_id));

drop policy if exists contract_approvals_insert_self_or_admin on public.contract_approvals;
create policy contract_approvals_insert_self_or_admin on public.contract_approvals
  for insert to authenticated
  with check (
    private.is_admin()
    or (profile_id = auth.uid() and private.can_access_contract(contract_id))
  );

drop policy if exists contract_approvals_update_admin on public.contract_approvals;
create policy contract_approvals_update_admin on public.contract_approvals
  for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists contract_approvals_delete_admin on public.contract_approvals;
create policy contract_approvals_delete_admin on public.contract_approvals
  for delete to authenticated using (private.is_admin());

-- Payments / insurance
drop policy if exists payments_select_parties on public.payments;
create policy payments_select_parties on public.payments
  for select to authenticated using (private.can_access_booking(booking_id));

drop policy if exists payments_insert_parties_or_admin on public.payments;
create policy payments_insert_parties_or_admin on public.payments
  for insert to authenticated
  with check (
    private.is_admin()
    or (profile_id = auth.uid() and private.can_access_booking(booking_id))
    or (private.current_role() = 'office' and private.can_access_booking(booking_id))
  );

drop policy if exists payments_update_office_or_admin on public.payments;
create policy payments_update_office_or_admin on public.payments
  for update to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and private.can_access_booking(booking_id))
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and private.can_access_booking(booking_id))
  );

drop policy if exists payments_delete_admin on public.payments;
create policy payments_delete_admin on public.payments
  for delete to authenticated using (private.is_admin());

drop policy if exists insurance_policies_select_parties on public.insurance_policies;
create policy insurance_policies_select_parties on public.insurance_policies
  for select to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
    or (booking_id is not null and private.can_access_booking(booking_id))
  );

drop policy if exists insurance_policies_manage_office_or_admin on public.insurance_policies;
create policy insurance_policies_manage_office_or_admin on public.insurance_policies
  for all to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

-- Notifications / reviews
drop policy if exists notifications_select_own_or_admin on public.notifications;
create policy notifications_select_own_or_admin on public.notifications
  for select to authenticated
  using (profile_id = auth.uid() or private.is_admin());

drop policy if exists notifications_insert_admin on public.notifications;
create policy notifications_insert_admin on public.notifications
  for insert to authenticated with check (private.is_admin());

drop policy if exists notifications_update_own_or_admin on public.notifications;
create policy notifications_update_own_or_admin on public.notifications
  for update to authenticated
  using (profile_id = auth.uid() or private.is_admin())
  with check (profile_id = auth.uid() or private.is_admin());

drop policy if exists notifications_delete_own_or_admin on public.notifications;
create policy notifications_delete_own_or_admin on public.notifications
  for delete to authenticated
  using (profile_id = auth.uid() or private.is_admin());

drop policy if exists reviews_select_public on public.reviews;
create policy reviews_select_public on public.reviews
  for select to anon, authenticated using (true);

drop policy if exists reviews_insert_own_or_admin on public.reviews;
create policy reviews_insert_own_or_admin on public.reviews
  for insert to authenticated
  with check (private.is_admin() or profile_id = auth.uid());

drop policy if exists reviews_update_own_or_admin on public.reviews;
create policy reviews_update_own_or_admin on public.reviews
  for update to authenticated
  using (private.is_admin() or profile_id = auth.uid())
  with check (private.is_admin() or profile_id = auth.uid());

drop policy if exists reviews_delete_own_or_admin on public.reviews;
create policy reviews_delete_own_or_admin on public.reviews
  for delete to authenticated
  using (private.is_admin() or profile_id = auth.uid());

-- Verification
drop policy if exists verification_requests_select_authorized on public.verification_requests;
create policy verification_requests_select_authorized on public.verification_requests
  for select to authenticated using (private.can_access_verification(id));

drop policy if exists verification_requests_insert_applicant_or_admin on public.verification_requests;
create policy verification_requests_insert_applicant_or_admin on public.verification_requests
  for insert to authenticated
  with check (private.is_admin() or applicant_profile_id = auth.uid());

drop policy if exists verification_requests_update_applicant_or_admin on public.verification_requests;
create policy verification_requests_update_applicant_or_admin on public.verification_requests
  for update to authenticated
  using (private.is_admin() or applicant_profile_id = auth.uid())
  with check (private.is_admin() or applicant_profile_id = auth.uid());

drop policy if exists verification_requests_delete_admin on public.verification_requests;
create policy verification_requests_delete_admin on public.verification_requests
  for delete to authenticated using (private.is_admin());

drop policy if exists verification_documents_select_authorized on public.verification_documents;
create policy verification_documents_select_authorized on public.verification_documents
  for select to authenticated
  using (private.can_access_verification(verification_request_id));

drop policy if exists verification_documents_manage_applicant_or_admin on public.verification_documents;
create policy verification_documents_manage_applicant_or_admin on public.verification_documents
  for all to authenticated
  using (
    private.is_admin() or exists (
      select 1 from public.verification_requests vr
      where vr.id = verification_request_id
        and vr.applicant_profile_id = auth.uid()
    )
  )
  with check (
    private.is_admin() or exists (
      select 1 from public.verification_requests vr
      where vr.id = verification_request_id
        and vr.applicant_profile_id = auth.uid()
    )
  );

drop policy if exists verification_checks_select_authorized on public.verification_checks;
create policy verification_checks_select_authorized on public.verification_checks
  for select to authenticated
  using (private.can_access_verification(verification_request_id));

drop policy if exists verification_checks_manage_admin on public.verification_checks;
create policy verification_checks_manage_admin on public.verification_checks
  for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists verification_events_select_authorized on public.verification_events;
create policy verification_events_select_authorized on public.verification_events
  for select to authenticated
  using (private.can_access_verification(verification_request_id));

drop policy if exists verification_events_insert_applicant_or_admin on public.verification_events;
create policy verification_events_insert_applicant_or_admin on public.verification_events
  for insert to authenticated
  with check (
    private.is_admin() or exists (
      select 1 from public.verification_requests vr
      where vr.id = verification_request_id
        and vr.applicant_profile_id = auth.uid()
    )
  );

drop policy if exists verification_events_update_admin on public.verification_events;
create policy verification_events_update_admin on public.verification_events
  for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists verification_events_delete_admin on public.verification_events;
create policy verification_events_delete_admin on public.verification_events
  for delete to authenticated using (private.is_admin());

-- Disputes and evidence
drop policy if exists disputes_select_parties_or_staff on public.disputes;
create policy disputes_select_parties_or_staff on public.disputes
  for select to authenticated using (private.can_access_dispute(id));

drop policy if exists disputes_insert_parties_or_staff on public.disputes;
create policy disputes_insert_parties_or_staff on public.disputes
  for insert to authenticated
  with check (private.is_dispute_staff() or private.can_access_booking(booking_id));

drop policy if exists disputes_update_staff on public.disputes;
create policy disputes_update_staff on public.disputes
  for update to authenticated
  using (private.is_dispute_staff()) with check (private.is_dispute_staff());

drop policy if exists disputes_delete_admin on public.disputes;
create policy disputes_delete_admin on public.disputes
  for delete to authenticated using (private.is_admin());

drop policy if exists inspection_reports_select_parties on public.inspection_reports;
create policy inspection_reports_select_parties on public.inspection_reports
  for select to authenticated using (private.can_access_booking(booking_id));

drop policy if exists inspection_reports_insert_parties_or_staff on public.inspection_reports;
create policy inspection_reports_insert_parties_or_staff on public.inspection_reports
  for insert to authenticated
  with check (private.is_dispute_staff() or private.can_access_booking(booking_id));

drop policy if exists inspection_reports_update_parties_or_staff on public.inspection_reports;
create policy inspection_reports_update_parties_or_staff on public.inspection_reports
  for update to authenticated
  using (private.is_dispute_staff() or private.can_access_booking(booking_id))
  with check (private.is_dispute_staff() or private.can_access_booking(booking_id));

drop policy if exists inspection_reports_delete_admin on public.inspection_reports;
create policy inspection_reports_delete_admin on public.inspection_reports
  for delete to authenticated using (private.is_admin());

drop policy if exists inspection_damages_select_parties on public.inspection_damages;
create policy inspection_damages_select_parties on public.inspection_damages
  for select to authenticated
  using (private.can_access_inspection(inspection_report_id));

drop policy if exists inspection_damages_manage_parties_or_staff on public.inspection_damages;
create policy inspection_damages_manage_parties_or_staff on public.inspection_damages
  for all to authenticated
  using (private.is_dispute_staff() or private.can_access_inspection(inspection_report_id))
  with check (private.is_dispute_staff() or private.can_access_inspection(inspection_report_id));

drop policy if exists inspection_images_select_parties on public.inspection_images;
create policy inspection_images_select_parties on public.inspection_images
  for select to authenticated
  using (private.can_access_inspection(inspection_report_id));

drop policy if exists inspection_images_manage_parties_or_staff on public.inspection_images;
create policy inspection_images_manage_parties_or_staff on public.inspection_images
  for all to authenticated
  using (private.is_dispute_staff() or private.can_access_inspection(inspection_report_id))
  with check (private.is_dispute_staff() or private.can_access_inspection(inspection_report_id));

drop policy if exists dispute_statements_select_parties_or_staff on public.dispute_statements;
create policy dispute_statements_select_parties_or_staff on public.dispute_statements
  for select to authenticated using (private.can_access_dispute(dispute_id));

drop policy if exists dispute_statements_insert_party_or_staff on public.dispute_statements;
create policy dispute_statements_insert_party_or_staff on public.dispute_statements
  for insert to authenticated
  with check (
    private.is_dispute_staff()
    or exists (
      select 1
      from public.disputes d
      join public.bookings b on b.id = d.booking_id
      where d.id = dispute_id
        and (
          (party = 'renter' and b.renter_profile_id = auth.uid())
          or (party = 'office' and private.current_role() = 'office'
              and b.office_id = private.current_office_id())
        )
    )
  );

drop policy if exists dispute_statements_update_author_or_admin on public.dispute_statements;
create policy dispute_statements_update_author_or_admin on public.dispute_statements
  for update to authenticated
  using (private.is_admin() or author_profile_id = auth.uid())
  with check (private.is_admin() or author_profile_id = auth.uid());

drop policy if exists dispute_statements_delete_author_or_admin on public.dispute_statements;
create policy dispute_statements_delete_author_or_admin on public.dispute_statements
  for delete to authenticated
  using (private.is_admin() or author_profile_id = auth.uid());

drop policy if exists dispute_replies_select_parties_or_staff on public.dispute_statement_replies;
create policy dispute_replies_select_parties_or_staff on public.dispute_statement_replies
  for select to authenticated
  using (exists (
    select 1 from public.dispute_statements s
    where s.id = statement_id and private.can_access_dispute(s.dispute_id)
  ));

drop policy if exists dispute_replies_insert_party_or_staff on public.dispute_statement_replies;
create policy dispute_replies_insert_party_or_staff on public.dispute_statement_replies
  for insert to authenticated
  with check (
    private.is_dispute_staff()
    or exists (
      select 1
      from public.dispute_statements s
      join public.disputes d on d.id = s.dispute_id
      join public.bookings b on b.id = d.booking_id
      where s.id = statement_id
        and (
          (party = 'renter' and b.renter_profile_id = auth.uid())
          or (party = 'office' and private.current_role() = 'office'
              and b.office_id = private.current_office_id())
        )
    )
  );

drop policy if exists dispute_replies_update_author_or_admin on public.dispute_statement_replies;
create policy dispute_replies_update_author_or_admin on public.dispute_statement_replies
  for update to authenticated
  using (private.is_admin() or author_profile_id = auth.uid())
  with check (private.is_admin() or author_profile_id = auth.uid());

drop policy if exists dispute_replies_delete_author_or_admin on public.dispute_statement_replies;
create policy dispute_replies_delete_author_or_admin on public.dispute_statement_replies
  for delete to authenticated
  using (private.is_admin() or author_profile_id = auth.uid());

drop policy if exists dispute_timeline_select_parties_or_staff on public.dispute_timeline_events;
create policy dispute_timeline_select_parties_or_staff on public.dispute_timeline_events
  for select to authenticated
  using (
    private.is_dispute_staff()
    or (not internal and private.can_access_dispute(dispute_id))
  );

drop policy if exists dispute_timeline_insert_staff on public.dispute_timeline_events;
create policy dispute_timeline_insert_staff on public.dispute_timeline_events
  for insert to authenticated with check (private.is_dispute_staff());

drop policy if exists dispute_timeline_update_admin on public.dispute_timeline_events;
create policy dispute_timeline_update_admin on public.dispute_timeline_events
  for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists dispute_timeline_delete_admin on public.dispute_timeline_events;
create policy dispute_timeline_delete_admin on public.dispute_timeline_events
  for delete to authenticated using (private.is_admin());

drop policy if exists dispute_review_notes_staff_only on public.dispute_review_notes;
create policy dispute_review_notes_staff_only on public.dispute_review_notes
  for all to authenticated
  using (private.is_dispute_staff()) with check (private.is_dispute_staff());

drop policy if exists dispute_recommendations_select_parties_or_staff
  on public.dispute_recommendations;
create policy dispute_recommendations_select_parties_or_staff
  on public.dispute_recommendations
  for select to authenticated using (private.can_access_dispute(dispute_id));

drop policy if exists dispute_recommendations_insert_staff on public.dispute_recommendations;
create policy dispute_recommendations_insert_staff on public.dispute_recommendations
  for insert to authenticated with check (private.is_dispute_staff());

drop policy if exists dispute_recommendations_update_staff on public.dispute_recommendations;
create policy dispute_recommendations_update_staff on public.dispute_recommendations
  for update to authenticated
  using (private.is_dispute_staff()) with check (private.is_dispute_staff());

drop policy if exists dispute_recommendations_delete_admin on public.dispute_recommendations;
create policy dispute_recommendations_delete_admin on public.dispute_recommendations
  for delete to authenticated using (private.is_admin());

drop policy if exists dispute_recommendation_internal_notes_staff_only
  on public.dispute_recommendation_internal_notes;
create policy dispute_recommendation_internal_notes_staff_only
  on public.dispute_recommendation_internal_notes
  for all to authenticated
  using (private.is_dispute_staff()) with check (private.is_dispute_staff());

drop policy if exists dispute_drafts_manage_office_or_admin on public.dispute_drafts;
create policy dispute_drafts_manage_office_or_admin on public.dispute_drafts
  for all to authenticated
  using (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  )
  with check (
    private.is_admin()
    or (private.current_role() = 'office' and office_id = private.current_office_id())
  );

-- ---------------------------------------------------------------------------
-- API grants. RLS above decides which rows each role can actually reach.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to anon, authenticated, service_role;
grant execute on function private.is_localized_text(jsonb) to anon, authenticated, service_role;
grant execute on function private.is_localized_text_array(jsonb) to anon, authenticated, service_role;
grant execute on function private.current_role() to anon, authenticated, service_role;
grant execute on function private.current_office_id() to anon, authenticated, service_role;
grant execute on function private.is_admin() to anon, authenticated, service_role;
grant execute on function private.is_dispute_staff() to anon, authenticated, service_role;
grant execute on function private.can_access_booking(text) to anon, authenticated, service_role;
grant execute on function private.can_access_dispute(text) to anon, authenticated, service_role;
grant execute on function private.can_access_verification(text) to anon, authenticated, service_role;
grant execute on function private.can_access_contract(text) to anon, authenticated, service_role;
grant execute on function private.can_access_inspection(text) to anon, authenticated, service_role;

grant select on public.offices, public.office_branches, public.vehicles,
  public.reviews to anon;

grant select, insert, update, delete on all tables in schema public
  to authenticated;
grant all on all tables in schema public to service_role;

commit;
