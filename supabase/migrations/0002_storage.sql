-- AERA Supabase Storage (phase 3: real image/document uploads)
-- Run AFTER 0001_init.sql (and seed.sql, if used) in the Supabase SQL Editor.
-- Safe to re-run: buckets upsert, policies are dropped and recreated.
--
-- Buckets and path conventions. The FIRST folder of every object path is
-- what the policies below check, so the frontend must keep these layouts
-- (src/lib/storage.ts is the single source of truth for building paths):
--
--   vehicle-photos         PUBLIC   {officeId}/{vehicleId|'new'}/{uuid}.{ext}
--     Catalogue photos. Anyone may read; only the owning office (or an
--     admin) may write under its own officeId prefix. The public URL is
--     stored in vehicles.image_url / vehicles.images.
--
--   identity-documents     PRIVATE  {authUid}/{kind}-{uuid}.{ext}
--     Renter identity files (national_id, driving_licence, passport,
--     selfie). Owner reads/writes own prefix; admin reads all. The path
--     is stored in identity_documents.storage_path and shown only via
--     short-lived signed URLs. Never make this bucket public.
--
--   verification-documents PRIVATE  {authUid}/{requestId}/{kind}-{uuid}.{ext}
--     Office/vehicle/tenant verification files. Uploader owns the prefix;
--     admin reads all; anyone who may access the verification request
--     (private.can_access_verification, e.g. the office the request is
--     about) may read. Path stored in verification_documents.storage_path.
--
--   inspection-photos      PRIVATE  {bookingId}/{handover|return}/{slot}-{uuid}.{ext}
--     Handover/return evidence. Booking parties (renter, office) and
--     admins via private.can_access_booking; dispute staff may read.
--     Path stored in inspection_images.storage_path.
--
-- Role checks reuse the security-definer helpers from 0001_init.sql
-- (private.current_role / current_office_id / is_admin /
-- is_dispute_staff / can_access_booking / can_access_verification),
-- which already have EXECUTE granted to anon/authenticated.

begin;

-- ---------------------------------------------------------------------------
-- Buckets (file size + MIME limits mirror the client-side validation)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'vehicle-photos', 'vehicle-photos', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'identity-documents', 'identity-documents', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'verification-documents', 'verification-documents', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'inspection-photos', 'inspection-photos', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- vehicle-photos: public read, owning office (or admin) writes
-- ---------------------------------------------------------------------------

drop policy if exists aera_vehicle_photos_select on storage.objects;
create policy aera_vehicle_photos_select
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'vehicle-photos');

drop policy if exists aera_vehicle_photos_insert on storage.objects;
create policy aera_vehicle_photos_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'vehicle-photos'
    and (
      private.is_admin()
      or (
        private.current_role() = 'office'
        and (storage.foldername(name))[1] = private.current_office_id()
      )
    )
  );

drop policy if exists aera_vehicle_photos_update on storage.objects;
create policy aera_vehicle_photos_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (
      private.is_admin()
      or (
        private.current_role() = 'office'
        and (storage.foldername(name))[1] = private.current_office_id()
      )
    )
  )
  with check (
    bucket_id = 'vehicle-photos'
    and (
      private.is_admin()
      or (
        private.current_role() = 'office'
        and (storage.foldername(name))[1] = private.current_office_id()
      )
    )
  );

drop policy if exists aera_vehicle_photos_delete on storage.objects;
create policy aera_vehicle_photos_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (
      private.is_admin()
      or (
        private.current_role() = 'office'
        and (storage.foldername(name))[1] = private.current_office_id()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- identity-documents: owner prefix = auth uid; admin reads all
-- ---------------------------------------------------------------------------

drop policy if exists aera_identity_documents_select on storage.objects;
create policy aera_identity_documents_select
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'identity-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

drop policy if exists aera_identity_documents_insert on storage.objects;
create policy aera_identity_documents_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists aera_identity_documents_update on storage.objects;
create policy aera_identity_documents_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'identity-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  )
  with check (
    bucket_id = 'identity-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

drop policy if exists aera_identity_documents_delete on storage.objects;
create policy aera_identity_documents_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'identity-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

-- ---------------------------------------------------------------------------
-- verification-documents: uploader prefix = auth uid, second folder is the
-- verification request id; admin reads all, request parties may read
-- ---------------------------------------------------------------------------

drop policy if exists aera_verification_documents_select on storage.objects;
create policy aera_verification_documents_select
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
      or private.can_access_verification((storage.foldername(name))[2])
    )
  );

drop policy if exists aera_verification_documents_insert on storage.objects;
create policy aera_verification_documents_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists aera_verification_documents_update on storage.objects;
create policy aera_verification_documents_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  )
  with check (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

drop policy if exists aera_verification_documents_delete on storage.objects;
create policy aera_verification_documents_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

-- ---------------------------------------------------------------------------
-- inspection-photos: first folder is the booking id; booking parties write,
-- dispute staff and admins read (admins are inside can_access_booking)
-- ---------------------------------------------------------------------------

drop policy if exists aera_inspection_photos_select on storage.objects;
create policy aera_inspection_photos_select
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'inspection-photos'
    and (
      private.can_access_booking((storage.foldername(name))[1])
      or private.is_dispute_staff()
    )
  );

drop policy if exists aera_inspection_photos_insert on storage.objects;
create policy aera_inspection_photos_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'inspection-photos'
    and private.can_access_booking((storage.foldername(name))[1])
  );

drop policy if exists aera_inspection_photos_update on storage.objects;
create policy aera_inspection_photos_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'inspection-photos'
    and private.can_access_booking((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'inspection-photos'
    and private.can_access_booking((storage.foldername(name))[1])
  );

drop policy if exists aera_inspection_photos_delete on storage.objects;
create policy aera_inspection_photos_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'inspection-photos'
    and private.can_access_booking((storage.foldername(name))[1])
  );

commit;

-- Verify after running (expect 4 buckets, vehicle-photos public = true,
-- and 16 aera_* policies):
--   select id, public from storage.buckets order by id;
--   select policyname, cmd from pg_policies
--    where schemaname = 'storage' and tablename = 'objects'
--      and policyname like 'aera_%' order by policyname, cmd;
