-- AERA (current Supabase project, Muse schema): fix 42501 on
-- INSERT ... RETURNING (PostgREST .insert().select()).
--
-- Cause: the SELECT policies on bookings / verification_requests /
-- disputes called private.can_access_*(id), which looks the row up in
-- its own table. During INSERT ... RETURNING the new row is not yet
-- visible to that lookup, so the policy rejected the whole insert
-- (first seen live 12 Dec 2026 on verification_requests).
--
-- Fix: inline the ownership checks on the row itself; keep the
-- helper only for the paths that look at other, pre-existing rows.
-- Access semantics are unchanged. Idempotent: safe to run even if
-- the verification_requests part was already applied on its own.

drop policy if exists verification_requests_select_authorized on public.verification_requests;
create policy verification_requests_select_authorized on public.verification_requests
  for select to authenticated
  using (applicant_profile_id = auth.uid() or private.can_access_verification(id));

drop policy if exists bookings_select_parties on public.bookings;
create policy bookings_select_parties on public.bookings
  for select to authenticated
  using (
    private.is_admin()
    or renter_profile_id = auth.uid()
    or (private.current_role() = 'office'
        and office_id = private.current_office_id())
    or (private.current_role() = 'dispute'
        and exists (
          select 1 from public.disputes d where d.booking_id = bookings.id
        ))
  );

drop policy if exists disputes_select_parties_or_staff on public.disputes;
create policy disputes_select_parties_or_staff on public.disputes
  for select to authenticated
  using (private.is_dispute_staff() or private.can_access_booking(booking_id));
