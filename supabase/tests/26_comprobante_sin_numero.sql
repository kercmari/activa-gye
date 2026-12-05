-- Pruebas de la migración 30: el comprobante de la suscripción se informa sin número.
begin;
select plan(8);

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

update public.app_settings set phase1 = true, phase2 = true, phase3 = false where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002611', 'authenticated', 'authenticated', 'pac26a@test.local', '{"full_name":"Paciente Veintiséis A","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002612', 'authenticated', 'authenticated', 'pac26b@test.local', '{"full_name":"Paciente Veintiséis B","birth_date":"1991-06-11"}');
insert into public.patient_intakes (user_id, weight_kg, height_cm) values
  ('00000000-0000-0000-0000-000000002611', 80.0, 170.0),
  ('00000000-0000-0000-0000-000000002612', 70.0, 165.0);
insert into storage.objects (bucket_id, name) values
  ('comprobantes', '00000000-0000-0000-0000-000000002611/c26a.pdf'),
  ('comprobantes', '00000000-0000-0000-0000-000000002612/c26b.pdf');

-- Cada paciente elige un plan (sin nutricionista) y queda con su factura pendiente.
select pg_temp.as_user('00000000-0000-0000-0000-000000002611');
select public.choose_patient_plan((select id from public.subscription_plans where name = 'Plan avanzado'), null);
select pg_temp.as_user('00000000-0000-0000-0000-000000002612');
select public.choose_patient_plan((select id from public.subscription_plans where name = 'Plan avanzado'), null);
select pg_temp.as_super();
select set_config('t.inv26a', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002611' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);
select set_config('t.inv26b', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002612' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);

-- 1. Sin número (null): se informa y queda sin referencia.
select pg_temp.as_user('00000000-0000-0000-0000-000000002611');
select lives_ok($$ select public.report_subscription_receipt(current_setting('t.inv26a')::uuid, null,
                   '00000000-0000-0000-0000-000000002611/c26a.pdf') $$,
  'el comprobante se informa sin número');
select pg_temp.as_super();
select is((select status from public.invoices where id = current_setting('t.inv26a')::uuid), 'reportada',
  'la factura queda reportada');
select is((select payment_reference from public.invoices where id = current_setting('t.inv26a')::uuid), null,
  'la factura queda sin número');
select is((select receipt_path from public.invoices where id = current_setting('t.inv26a')::uuid),
  '00000000-0000-0000-0000-000000002611/c26a.pdf', 'la factura guarda la ruta del archivo');

-- 2. Número vacío o con espacios: se guarda como null.
select pg_temp.as_user('00000000-0000-0000-0000-000000002612');
select lives_ok($$ select public.report_subscription_receipt(current_setting('t.inv26b')::uuid, '   ',
                   '00000000-0000-0000-0000-000000002612/c26b.pdf') $$,
  'un número en blanco también se acepta');
select pg_temp.as_super();
select is((select payment_reference from public.invoices where id = current_setting('t.inv26b')::uuid), null,
  'el número en blanco queda null');

-- 3. Las demás reglas siguen: archivo de otra carpeta y factura ajena.
select pg_temp.as_user('00000000-0000-0000-0000-000000002612');
select throws_ok($$ select public.report_subscription_receipt(current_setting('t.inv26b')::uuid, null,
                    '00000000-0000-0000-0000-000000002611/c26a.pdf') $$,
  'P0001', 'COMPROBANTE_RUTA', 'sigue sin poder informar un archivo de otra carpeta');
select throws_ok($$ select public.report_subscription_receipt(current_setting('t.inv26a')::uuid, null,
                    '00000000-0000-0000-0000-000000002612/c26b.pdf') $$,
  '42501', 'NO_PERMITIDO', 'sigue sin poder informar la factura ajena');

select * from finish();
rollback;
