-- AERA: التحقق بعد تشغيل 0001_init.sql ثم seed.sql
-- الصق هذا كاملاً في Supabase > SQL Editor > New query ثم Run
-- النتيجة المتوقعة: offices=5, vehicles=19, bookings=25, disputes=10, verification_requests=25
select 'offices' as table_name, count(*) as rows, 5 as expected from public.offices
union all select 'vehicles', count(*), 19 from public.vehicles
union all select 'bookings', count(*), 25 from public.bookings
union all select 'disputes', count(*), 10 from public.disputes
union all select 'verification_requests', count(*), 25 from public.verification_requests
order by table_name;
