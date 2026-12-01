import { expect, test } from '@playwright/test';
import {
  ADMIN,
  COMPROBANTE,
  conCandadoDeFases,
  fijarFases,
  ingresar,
  registrar,
  ruta,
  salir,
} from './helpers';

// Aprobaciones y fases solo para la dueña: un paciente nuevo pide su plan, la admin2 (sin
// manages_phases) aprueba la suscripción en Admin → Aprobaciones, no ve «Fases» y la dueña sí.
// Al final deja la fase 2 como estaba.
const ADMIN2 = { correo: 'admin2@activagye.test', clave: 'ActivaAdmin2026!' };

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

/** Fases que había antes de esta prueba; se restauran al final. */
let fasesAntes: { phase1: boolean; phase2: boolean; phase3: boolean; patient_limit: number } | null = null;

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  if (!fasesAntes) return;
  const antes = fasesAntes;
  const page = await browser.newPage();
  await conCandadoDeFases(() => fijarFases(page, { phase1: antes.phase1, phase2: antes.phase2, phase3: antes.phase3 }));
  await page.close();
});

test('aprobaciones: paciente pide plan → admin2 aprueba → admin2 sin «Fases» → dueña sí la ve', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Aprobacion ${stamp}`;

    // 0. Admin (dueña) enciende la fase 2: el plan se pide desde Mi plan.
    fasesAntes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Paciente nuevo pide el Plan básico y envía el comprobante.
    const paciente = await registrar(page, nombrePaciente);
    await page.goto('/mi-plan/suscripcion');
    const pedir = page.getByRole('button', { name: /^Suscribirme al / }).first();
    await expect(pedir).toBeVisible();
    await pedir.click();
    await page.getByRole('button', { name: 'Continuar al pago', exact: true }).click();
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByLabel('Número de comprobante', { exact: true }).fill(`TRF-APR-${stamp}`);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Comprobante enviado|Tu solicitud/ })).toBeVisible();
    await salir(page);

    // 2. admin2 (sin manages_phases) entra a Admin → Aprobaciones, ve la solicitud y la aprueba.
    await ingresar(page, ADMIN2.correo, ADMIN2.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/aprobaciones');
    const solicitud = page.getByRole('listitem').filter({ hasText: paciente.correo }).first();
    await expect(solicitud).toBeVisible({ timeout: 15_000 });
    await solicitud.getByRole('button', { name: 'Aprobar', exact: true }).click();
    await page.getByRole('button', { name: 'Sí, aprobar', exact: true }).click();
    await expect(solicitud.getByRole('button', { name: 'Aprobar', exact: true })).toHaveCount(0);

    // 3. admin2 no ve «Fases» en el menú, y la ruta le muestra «No tienes acceso».
    await expect(page.getByRole('link', { name: 'Aprobaciones', exact: false }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fases', exact: true })).toHaveCount(0);
    await page.goto('/admin/fases');
    await expect(page.getByText('No tienes acceso', { exact: false }).first()).toBeVisible();
    await salir(page);

    // 4. La dueña (admin) sí ve «Fases».
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/aprobaciones');
    await expect(page.getByRole('link', { name: 'Fases', exact: true })).toBeVisible();
    await salir(page);
  });
});
