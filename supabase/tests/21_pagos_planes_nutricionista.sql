-- Pruebas de la migración 25 (ronda 14, XB1): planes, nutricionista elegido, comprobante y asignación al aprobar.
-- Usuarios: a21 = admin; n21a = nutricionista con cupo; n21b = nutricionista llena; n21c = nutricionista con cupo
-- (para la aprobación que finaliza otra aceptada); p21a, p21b, p21c, p21e, p21f = pacientes.
-- Cupo: free_patient_limit = 1, así que cada nutricionista sin suscripción tiene un lugar.
begin;
select plan(59);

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

-- ============ Datos (como superusuario; el trigger crea los perfiles) ============
update public.app_settings set phase1 = true, phase2 = true, phase3 = false, patient_limit = 1000,
                               free_patient_limit = 1 where id = 1;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002100', 'authenticated', 'authenticated', 'admin21@test.local', '{"full_name":"Admin Veintiuno"}'),
  ('00000000-0000-0000-0000-000000002111', 'authenticated', 'authenticated', 'nut21a@test.local', '{"full_name":"Nutri Veintiuno A","birth_date":"1985-03-03"}'),
  ('00000000-0000-0000-0000-000000002112', 'authenticated', 'authenticated', 'nut21b@test.local', '{"full_name":"Nutri Veintiuno B","birth_date":"1986-04-04"}'),
  ('00000000-0000-0000-0000-000000002113', 'authenticated', 'authenticated', 'nut21c@test.local', '{"full_name":"Nutri Veintiuno C","birth_date":"1987-05-05"}'),
  ('00000000-0000-0000-0000-000000002121', 'authenticated', 'authenticated', 'pac21a@test.local', '{"full_name":"Paciente Veintiuno A","birth_date":"1990-05-10"}'),
  ('00000000-0000-0000-0000-000000002122', 'authenticated', 'authenticated', 'pac21b@test.local', '{"full_name":"Paciente Veintiuno B","birth_date":"1991-06-11"}'),
  ('00000000-0000-0000-0000-000000002123', 'authenticated', 'authenticated', 'pac21c@test.local', '{"full_name":"Paciente Veintiuno C","birth_date":"1992-07-12"}'),
  ('00000000-0000-0000-0000-000000002125', 'authenticated', 'authenticated', 'pac21e@test.local', '{"full_name":"Paciente Veintiuno E","birth_date":"1993-08-13"}'),
  ('00000000-0000-0000-0000-000000002126', 'authenticated', 'authenticated', 'pac21f@test.local', '{"full_name":"Paciente Veintiuno F","birth_date":"1994-09-14"}');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000002100';
update public.profiles set role = 'nutricionista' where id in
  ('00000000-0000-0000-0000-000000002111', '00000000-0000-0000-0000-000000002112', '00000000-0000-0000-0000-000000002113');

insert into public.patient_intakes (user_id, weight_kg, height_cm) values
  ('00000000-0000-0000-0000-000000002121', 82.0, 170.0),
  ('00000000-0000-0000-0000-000000002122', 70.0, 165.0),
  ('00000000-0000-0000-0000-000000002123', 75.0, 168.0),
  ('00000000-0000-0000-0000-000000002125', 77.0, 169.0),
  ('00000000-0000-0000-0000-000000002126', 78.0, 171.0);

-- n21b queda llena: una aceptada de la paciente e, y otra de la paciente f (que luego se finaliza).
insert into public.care_requests (patient_id, nutritionist_id, status, accepted_at) values
  ('00000000-0000-0000-0000-000000002125', '00000000-0000-0000-0000-000000002112', 'aceptada', now()),
  ('00000000-0000-0000-0000-000000002126', '00000000-0000-0000-0000-000000002112', 'aceptada', now());

-- Comprobantes ya subidos: uno de la paciente a y otro de la paciente b.
insert into storage.objects (bucket_id, name) values
  ('comprobantes', '00000000-0000-0000-0000-000000002121/c21a.pdf'),
  ('comprobantes', '00000000-0000-0000-0000-000000002122/c21b.pdf');

-- ============ 1. Planes ============
select is((select monthly_price from public.subscription_plans where name = 'Plan avanzado'), 40.00::numeric,
  'Plan avanzado cuesta $40');
select is((select recipe_quota from public.subscription_plans where name = 'Plan avanzado'), 10,
  'Plan avanzado da 10 recetas');
select is((select sort from public.subscription_plans where name = 'Plan avanzado'), 2,
  'Plan avanzado va en el orden 2');
select ok(exists (select 1 from public.subscription_plans where name = 'Plan avanzado' and audience = 'paciente' and active),
  'Plan avanzado es del paciente y está activo');
select is((select count(*)::int from public.subscription_plans where name = 'Seguimiento mensual'), 0,
  'Seguimiento mensual ya no existe');
select ok(exists (select 1 from public.subscription_plans where name = 'Plan básico' and monthly_price = 25.00
                    and recipe_quota = 5 and sort = 1 and active and audience = 'paciente'),
  'Plan básico cuesta $25, da 5 recetas y va primero');
select is((select count(*)::int from public.subscription_plans where name = 'Plan básico'), 1,
  'Plan básico aparece una sola vez');

-- ============ 2. Columnas y bucket ============
select has_column('public', 'patient_subscriptions', 'nutritionist_id', 'la suscripción tiene nutritionist_id');
select has_column('public', 'invoices', 'receipt_path', 'la factura tiene receipt_path');
select ok(exists (select 1 from storage.buckets where id = 'comprobantes' and public = false
                    and file_size_limit = 5242880),
  'el bucket comprobantes es privado y de 5 MB');
select is((select array_length(allowed_mime_types, 1) from storage.buckets where id = 'comprobantes'), 4,
  'el bucket acepta 4 tipos: JPG, PNG, WEBP y PDF');

-- ============ 3. Permisos de las RPC nuevas ============
select ok(not has_function_privilege('anon', 'public.list_available_nutritionists()', 'execute'),
  'anon no ejecuta list_available_nutritionists');
select ok(not has_function_privilege('anon', 'public.report_subscription_receipt(uuid, text, text)', 'execute'),
  'anon no ejecuta report_subscription_receipt');
select ok(not has_function_privilege('anon', 'public.choose_patient_plan(uuid, uuid)', 'execute'),
  'anon no ejecuta choose_patient_plan');
select ok(has_function_privilege('authenticated', 'public.list_available_nutritionists()', 'execute'),
  'authenticated ejecuta list_available_nutritionists');

-- ============ 4. Storage: cada quien ve su carpeta ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select is((select count(*)::int from storage.objects where bucket_id = 'comprobantes'), 1,
  'la paciente a ve solo su comprobante');
select pg_temp.as_user('00000000-0000-0000-0000-000000002111');
select is((select count(*)::int from storage.objects where bucket_id = 'comprobantes'), 0,
  'la nutricionista no lee comprobantes');
select pg_temp.as_user('00000000-0000-0000-0000-000000002100');
select is((select count(*)::int from storage.objects where bucket_id = 'comprobantes'), 2,
  'la admin ve todos los comprobantes');
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select lives_ok($$ insert into storage.objects (bucket_id, name)
                   values ('comprobantes', '00000000-0000-0000-0000-000000002121/c21a-2.jpg') $$,
  'la paciente a sube a su propia carpeta');
select throws_ok($$ insert into storage.objects (bucket_id, name)
                    values ('comprobantes', '00000000-0000-0000-0000-000000002122/otro.pdf') $$,
  '42501', 'new row violates row-level security policy for table "objects"',
  'la paciente a no sube a la carpeta de la paciente b');
select pg_temp.as_super();

-- ============ 5. Nutricionistas con cupo ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select ok(exists (select 1 from json_array_elements(public.list_available_nutritionists()) e
                   where e->>'id' = '00000000-0000-0000-0000-000000002111'),
  'la lista muestra a la nutricionista a con cupo');
select ok(not exists (select 1 from json_array_elements(public.list_available_nutritionists()) e
                       where e->>'id' = '00000000-0000-0000-0000-000000002112'),
  'la lista no muestra a la nutricionista b, llena');
select ok(not exists (select 1 from json_array_elements(public.list_available_nutritionists()) e
                       where e->>'id' = '00000000-0000-0000-0000-000000002100'),
  'la lista no muestra a la administradora, que no es nutricionista');
select is((select (e->>'free_slots')::int from json_array_elements(public.list_available_nutritionists()) e
            where e->>'id' = '00000000-0000-0000-0000-000000002111'), 1,
  'la nutricionista a tiene 1 cupo libre');
select ok((select json_typeof(e->'rating') from json_array_elements(public.list_available_nutritionists()) e
            where e->>'id' = '00000000-0000-0000-0000-000000002111') = 'object',
  'cada nutricionista trae su valoración');
select pg_temp.as_super();
update public.app_settings set phase2 = false where id = 1;
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select throws_ok($$ select public.list_available_nutritionists() $$, 'P0001', 'FASE_NO_ACTIVA',
  'con la fase 2 apagada la lista falla con FASE_NO_ACTIVA');
select pg_temp.as_super();
update public.app_settings set phase2 = true where id = 1;

-- ============ 6. Elegir plan con nutricionista ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan avanzado'),
                    '00000000-0000-0000-0000-000000002111') $$,
  'la paciente a elige Plan avanzado con la nutricionista a');
select pg_temp.as_super();
select is((select nutritionist_id from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002121' and status = 'pendiente'),
  '00000000-0000-0000-0000-000000002111'::uuid, 'la suscripción pendiente guarda a la nutricionista a');

select pg_temp.as_user('00000000-0000-0000-0000-000000002123');
select throws_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan avanzado'),
                    '00000000-0000-0000-0000-000000002112') $$,
  'P0001', 'NUTRI_NO_DISPONIBLE', 'no se elige a la nutricionista llena');
select throws_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan avanzado'),
                    '00000000-0000-0000-0000-000000002100') $$,
  'P0001', 'NUTRI_NO_DISPONIBLE', 'no se elige a alguien que no es nutricionista');
select pg_temp.as_user('00000000-0000-0000-0000-000000002122');
select lives_ok($$ select public.choose_patient_plan(
                    (select id from public.subscription_plans where name = 'Plan básico')) $$,
  'la llamada de un solo argumento sigue funcionando');
select pg_temp.as_super();
select is((select nutritionist_id from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002122' and status = 'pendiente'),
  null::uuid, 'sin nutricionista elegido, la suscripción queda sin nutricionista');

-- ============ 7. Comprobante ============
select set_config('t.inv21a', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002121' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);
select set_config('t.inv21b', (select id::text from public.invoices
  where payer_id = '00000000-0000-0000-0000-000000002122' and kind = 'suscripcion_paciente' and status = 'pendiente'), true);

select pg_temp.as_user('00000000-0000-0000-0000-000000002122');
select throws_ok($$ select public.report_subscription_receipt(current_setting('t.inv21a')::uuid, 'TRF-2121',
                    '00000000-0000-0000-0000-000000002122/x.pdf') $$,
  '42501', 'NO_PERMITIDO', 'otra paciente no informa la factura ajena');
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
-- Migración 30: el número ya es opcional; solo se rechaza uno de más de 100 caracteres.
select throws_ok($$ select public.report_subscription_receipt(current_setting('t.inv21a')::uuid, repeat('9', 101),
                    '00000000-0000-0000-0000-000000002121/c21a.pdf') $$,
  'P0001', 'COMPROBANTE_NUMERO', 'el número de comprobante, si viene, tiene como máximo 100 caracteres');
select throws_ok($$ select public.report_subscription_receipt(current_setting('t.inv21a')::uuid, 'TRF-2121',
                    '00000000-0000-0000-0000-000000002122/c21b.pdf') $$,
  'P0001', 'COMPROBANTE_RUTA', 'no se informa un archivo de otra carpeta');
select lives_ok($$ select public.report_subscription_receipt(current_setting('t.inv21a')::uuid, 'TRF-2121',
                   '00000000-0000-0000-0000-000000002121/c21a.pdf') $$,
  'la paciente a informa su comprobante');
select pg_temp.as_super();
select is((select status from public.invoices where id = current_setting('t.inv21a')::uuid), 'reportada',
  'la factura queda reportada');
select is((select receipt_path from public.invoices where id = current_setting('t.inv21a')::uuid),
  '00000000-0000-0000-0000-000000002121/c21a.pdf', 'la factura guarda la ruta del comprobante');

-- La administradora ve la nutricionista elegida y el comprobante.
select pg_temp.as_user('00000000-0000-0000-0000-000000002100');
select ok(exists (select 1 from json_array_elements((public.admin_subscriptions_overview())->'pending') f
                   where f->>'user_id' = '00000000-0000-0000-0000-000000002121'
                     and f->>'nutritionist_name' = 'Nutri Veintiuno A'
                     and f->>'receipt_path' = '00000000-0000-0000-0000-000000002121/c21a.pdf'),
  'la administradora ve la nutricionista elegida y la ruta del comprobante');
select ok(exists (select 1 from json_array_elements((public.admin_subscriptions_overview())->'pending') f
                   where f->>'user_id' = '00000000-0000-0000-0000-000000002122'
                     and f->>'nutritionist_name' is null),
  'sin nutricionista elegido, la administradora lo ve sin nombre');

-- ============ 8. Aprobar con nutricionista elegido ============
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv21a')::uuid) $$,
  'la administradora aprueba la factura de la paciente a');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002121' and status = 'aceptada'), 1,
  'la paciente a queda con una sola aceptada');
select is((select nutritionist_id from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002121' and status = 'aceptada'),
  '00000000-0000-0000-0000-000000002111'::uuid, 'la aceptada es la nutricionista a');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002121' and status = 'abierta'), 0,
  'no queda solicitud abierta para la paciente a');
select is((select status from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002121' and status <> 'cancelada'), 'activa',
  'la suscripción de la paciente a queda activa');
select is((select recipes_left from public.patient_subscriptions
            where patient_id = '00000000-0000-0000-0000-000000002121' and status = 'activa'), 10,
  'la paciente a recibe 10 recetas');
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002121' and kind = 'suscripcion_asignada'), 1,
  'la paciente a recibe un aviso de la asignación');
select is((select count(*)::int from public.notifications
            where user_id = '00000000-0000-0000-0000-000000002111' and kind = 'suscripcion_asignada'), 1,
  'la nutricionista a recibe un aviso de la asignación');
select pg_temp.as_user('00000000-0000-0000-0000-000000002121');
select is((select nutritionist_name from public.my_patient_subscription()), 'Nutri Veintiuno A',
  'Mi suscripción muestra a la nutricionista a');

-- ============ 9. Aprobar sin nutricionista: solicitud abierta ============
select pg_temp.as_user('00000000-0000-0000-0000-000000002100');
select lives_ok($$ select public.mark_invoice_paid(current_setting('t.inv21b')::uuid) $$,
  'la administradora aprueba la factura de la paciente b, sin nutricionista');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002122' and status = 'abierta'), 1,
  'sin nutricionista elegido queda una solicitud abierta');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002122' and status = 'aceptada'), 0,
  'sin nutricionista elegido no queda ninguna aceptada');

-- ============ 10. Aprobar con nutricionista llena: solicitud abierta ============
insert into public.patient_subscriptions (patient_id, plan_id, status, nutritionist_id) values
  ('00000000-0000-0000-0000-000000002123', (select id from public.subscription_plans where name = 'Plan avanzado'),
   'pendiente', '00000000-0000-0000-0000-000000002112');
insert into public.invoices (payer_id, kind, patient_subscription_id, concept, amount, status, payment_reference, receipt_path)
select '00000000-0000-0000-0000-000000002123', 'suscripcion_paciente', ps.id, 'Plan avanzado – 1 mes', 40.00,
       'reportada', 'TRF-2123', '00000000-0000-0000-0000-000000002123/c21c.pdf'
  from public.patient_subscriptions ps
 where ps.patient_id = '00000000-0000-0000-0000-000000002123' and ps.status = 'pendiente';
select pg_temp.as_user('00000000-0000-0000-0000-000000002100');
select lives_ok($$ select public.mark_invoice_paid((select id from public.invoices
                    where payer_id = '00000000-0000-0000-0000-000000002123' and kind = 'suscripcion_paciente')) $$,
  'la administradora aprueba a la paciente c con la nutricionista llena');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002123' and status = 'abierta'), 1,
  'con la nutricionista llena queda una solicitud abierta');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002123' and nutritionist_id = '00000000-0000-0000-0000-000000002112'), 0,
  'la nutricionista llena no recibe a la paciente c');

-- ============ 11. Aprobar con una aceptada de otra nutricionista: se finaliza ============
insert into public.patient_subscriptions (patient_id, plan_id, status, nutritionist_id) values
  ('00000000-0000-0000-0000-000000002126', (select id from public.subscription_plans where name = 'Plan avanzado'),
   'pendiente', '00000000-0000-0000-0000-000000002113');
insert into public.invoices (payer_id, kind, patient_subscription_id, concept, amount, status)
select '00000000-0000-0000-0000-000000002126', 'suscripcion_paciente', ps.id, 'Plan avanzado – 1 mes', 40.00, 'pendiente'
  from public.patient_subscriptions ps
 where ps.patient_id = '00000000-0000-0000-0000-000000002126' and ps.status = 'pendiente';
select pg_temp.as_user('00000000-0000-0000-0000-000000002100');
select lives_ok($$ select public.mark_invoice_paid((select id from public.invoices
                    where payer_id = '00000000-0000-0000-0000-000000002126' and kind = 'suscripcion_paciente')) $$,
  'la administradora aprueba a la paciente f con la nutricionista c');
select pg_temp.as_super();
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002126' and status = 'aceptada'), 1,
  'la paciente f queda con una sola aceptada');
select is((select nutritionist_id from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002126' and status = 'aceptada'),
  '00000000-0000-0000-0000-000000002113'::uuid, 'la aceptada de la paciente f es la nutricionista c');
select is((select count(*)::int from public.care_requests
            where patient_id = '00000000-0000-0000-0000-000000002126' and status = 'finalizada'
              and nutritionist_id = '00000000-0000-0000-0000-000000002112'), 1,
  'la aceptada de otra nutricionista pasa a finalizada');

select * from finish();
rollback;
