-- Pruebas de la migración 20 (XN1): admin_subscriptions_overview muestra el comprobante
-- (payment_reference) y el estado de la factura (invoice_status) de una suscripción de paciente.
-- Usuarios: a16 = admin; c16 = paciente.
begin;
select plan(9);

-- Actuar como un usuario autenticado y volver a superusuario.
create or replace function pg_temp.as_user(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create or replace function pg_temp.as_super() returns void
language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

-- ============ Datos (como superusuario) ============
update public.app_settings set phase1 = true, phase2 = true, phase3 = false, patient_limit = 1000 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000160', 'authenticated', 'authenticated', 'admin16@test.local', '{"full_name":"Admin Dieciseis"}'),
  ('00000000-0000-0000-0000-0000000016c1', 'authenticated', 'authenticated', 'pac16@test.local', '{"full_name":"Paciente Dieciseis","birth_date":"1990-05-10"}');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000000160';

insert into public.patient_intakes (user_id, weight_kg, height_cm) values
  ('00000000-0000-0000-0000-0000000016c1', 80.0, 170.0);

-- ============ 1. El paciente pide Seguimiento mensual: la factura queda pendiente sin comprobante ============
select pg_temp.as_user('00000000-0000-0000-0000-0000000016c1');
select lives_ok($$ select public.choose_patient_plan((select id from public.subscription_plans where name = 'Seguimiento mensual')) $$,
  'el paciente pide Seguimiento mensual');
select pg_temp.as_super();
select set_config('t.inv16', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-0000000016c1' and kind = 'suscripcion_paciente' and status = 'pendiente'
  order by created_at desc limit 1), true);

select pg_temp.as_user('00000000-0000-0000-0000-000000000160');
select is((select count(*)::int from json_array_elements((public.admin_subscriptions_overview())->'pending') f
            where f->>'user_id' = '00000000-0000-0000-0000-0000000016c1' and f->>'invoice_status' = 'pendiente'),
  1, 'la admin ve la solicitud con invoice_status pendiente');
select is((select count(*)::int from json_array_elements((public.admin_subscriptions_overview())->'pending') f
            where f->>'user_id' = '00000000-0000-0000-0000-0000000016c1' and f->>'payment_reference' is null),
  1, 'sin comprobante, payment_reference es null');

-- ============ 2. El paciente informa el comprobante: la admin lo ve como reportada ============
select pg_temp.as_user('00000000-0000-0000-0000-0000000016c1');
select lives_ok($$ select public.report_invoice_paid(current_setting('t.inv16')::uuid, 'TRF-123') $$,
  'el paciente informa la transferencia TRF-123');

select pg_temp.as_user('00000000-0000-0000-0000-000000000160');
select is((select count(*)::int from json_array_elements((public.admin_subscriptions_overview())->'pending') f
            where f->>'user_id' = '00000000-0000-0000-0000-0000000016c1' and f->>'invoice_status' = 'reportada'),
  1, 'tras informar, la admin ve invoice_status reportada');
select is((select count(*)::int from json_array_elements((public.admin_subscriptions_overview())->'pending') f
            where f->>'user_id' = '00000000-0000-0000-0000-0000000016c1' and f->>'payment_reference' = 'TRF-123'),
  1, 'la admin ve el comprobante TRF-123');

-- ============ 3. Solo la administradora ve el resumen ============
select pg_temp.as_user('00000000-0000-0000-0000-0000000016c1');
select throws_ok($$ select public.admin_subscriptions_overview() $$,
  '42501', 'SOLO_ADMIN', 'el paciente no puede llamar admin_subscriptions_overview');

-- ============ 4. La admin confirma el pago: la fila pasa a activa con invoice_status pagada ============
select pg_temp.as_user('00000000-0000-0000-0000-000000000160');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv16')::uuid) $$,
  'la admin marca la factura como pagada');
select is((select count(*)::int from json_array_elements((public.admin_subscriptions_overview())->'active') f
            where f->>'user_id' = '00000000-0000-0000-0000-0000000016c1' and f->>'invoice_status' = 'pagada'),
  1, 'tras marcar pagada, la fila está en activas con invoice_status pagada');

select pg_temp.as_super();
select * from finish();
rollback;
