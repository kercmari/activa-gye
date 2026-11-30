-- Admin → Suscripciones muestra el comprobante de la transferencia y el estado de la factura.
-- Copia de admin_subscriptions_overview (migración 12) sumando payment_reference e invoice_status
-- de la misma factura que se usa para el monto. Nada más cambia.

create or replace function public.admin_subscriptions_overview() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'SOLO_ADMIN' using errcode = '42501'; end if;
  return (
    with todas as (
      select 'nutricionista'::text as audience, s.id, s.nutritionist_id as user_id, s.plan_id, s.status,
             s.current_period_end as period_end, s.created_at, null::int as recipes_left
        from public.subscriptions s
      union all
      select 'paciente'::text, s.id, s.patient_id, s.plan_id, s.status,
             s.current_period_end, s.created_at, s.recipes_left
        from public.patient_subscriptions s
    ), filas as (
      select t.*, pl.name as plan_name, pl.monthly_price,
             (select i.id from public.invoices i
               where i.subscription_id = t.id or i.patient_subscription_id = t.id
               order by (i.status in ('pendiente', 'reportada')) desc, i.created_at desc
               limit 1) as invoice_id,
             pr.full_name, u.email
        from todas t
        join public.subscription_plans pl on pl.id = t.plan_id
        left join public.profiles pr on pr.id = t.user_id
        left join auth.users u on u.id = t.user_id
    ), filas2 as (
      select f.*, coalesce(inv.amount, f.monthly_price) as amount,
             inv.payment_reference, inv.status as invoice_status
        from filas f left join public.invoices inv on inv.id = f.invoice_id
    )
    select json_build_object(
      'pending', coalesce((select json_agg(json_build_object(
                    'invoice_id', f.invoice_id, 'subscription_id', f.id, 'audience', f.audience,
                    'user_id', f.user_id, 'full_name', f.full_name, 'email', f.email,
                    'plan_name', f.plan_name, 'amount', f.amount, 'status', f.status,
                    'created_at', f.created_at, 'period_end', f.period_end, 'recipes_left', f.recipes_left,
                    'payment_reference', f.payment_reference, 'invoice_status', f.invoice_status)
                  order by f.created_at)
             from filas2 f
            where f.status = 'pendiente' and f.invoice_id is not null), '[]'::json),
      'active', coalesce((select json_agg(json_build_object(
                    'invoice_id', f.invoice_id, 'subscription_id', f.id, 'audience', f.audience,
                    'user_id', f.user_id, 'full_name', f.full_name, 'email', f.email,
                    'plan_name', f.plan_name, 'amount', f.amount, 'status', f.status,
                    'created_at', f.created_at, 'period_end', f.period_end, 'recipes_left', f.recipes_left,
                    'payment_reference', f.payment_reference, 'invoice_status', f.invoice_status)
                  order by f.period_end)
             from filas2 f
            where f.status = 'activa'), '[]'::json))
  );
end $$;
revoke all on function public.admin_subscriptions_overview() from public, anon;
grant execute on function public.admin_subscriptions_overview() to authenticated;
