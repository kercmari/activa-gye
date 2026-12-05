-- Ronda 22 (05/12/2026): pedido de la dueña: el comprobante de la suscripción ya no pide «Número de comprobante».
-- Basta la foto o el PDF. p_reference queda opcional (vacío → null); si viene, como máximo 100 caracteres.
-- Misma firma (uuid, text, text) y mismos permisos; el resto de reglas no cambia.
create or replace function public.report_subscription_receipt(p_invoice uuid, p_reference text, p_path text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ref text := nullif(trim(coalesce(p_reference, '')), '');
  v_inv public.invoices;
begin
  if auth.uid() is null then raise exception 'SIN_SESION' using errcode = '42501'; end if;
  select * into v_inv from public.invoices i where i.id = p_invoice;
  if not found or v_inv.payer_id <> auth.uid() or v_inv.kind <> 'suscripcion_paciente' then
    raise exception 'NO_PERMITIDO' using errcode = '42501';
  end if;
  if v_inv.status not in ('pendiente', 'reportada') then
    raise exception 'ESTADO_INVALIDO' using errcode = 'P0001';
  end if;
  if p_path is null or left(p_path, char_length(auth.uid()::text) + 1) <> auth.uid()::text || '/'
     or position('..' in p_path) > 0 then
    raise exception 'COMPROBANTE_RUTA' using errcode = 'P0001';
  end if;
  if v_ref is not null and char_length(v_ref) > 100 then
    raise exception 'COMPROBANTE_NUMERO' using errcode = 'P0001';
  end if;
  update public.invoices i
     set status = 'reportada', payment_reference = v_ref, receipt_path = p_path, reported_at = now()
   where i.id = p_invoice;
end $$;
revoke all on function public.report_subscription_receipt(uuid, text, text) from public, anon;
grant execute on function public.report_subscription_receipt(uuid, text, text) to authenticated;
