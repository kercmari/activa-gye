import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import {
  ADMIN,
  conCandadoDeFases,
  fijarFases,
  ingresar,
  registrar,
  ruta,
  salir,
} from './helpers';

// Pagos con planes (fase 2): paciente nuevo elige plan Básico, sube comprobante,
// el admin aprueba y el paciente ve su plan activo con sus consultas.
// Al final deja las fases como estaban.
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const COMPROBANTE = resolve('e2e/fixtures/comprobante.png');

/** Fases que había antes de esta prueba; se restauran al final. */
let fasesAntes: { phase1: boolean; phase2: boolean; phase3: boolean; patient_limit: number } | null = null;

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  if (!fasesAntes) return;
  const antes = fasesAntes;
  const page = await browser.newPage();
  await conCandadoDeFases(() =>
    fijarFases(page, { phase1: antes.phase1, phase2: antes.phase2, phase3: antes.phase3 }),
  );
  await page.close();
});

test('pagos con planes: plan → comprobante → aprobación → plan activo con consultas', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Pagos ${stamp}`;

    // 0. Admin enciende la fase 2 (y guarda cómo estaba para restaurarla).
    fasesAntes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Paciente nuevo entra a Pagos y ve los dos planes y el enlace para seguir gratis.
    const paciente = await registrar(page, nombrePaciente);
    await page.goto('/mi-plan/suscripcion');
    await expect(page.getByRole('link', { name: 'Ir a mi semana' })).toBeVisible();
    await expect(page.getByText(/^\$25\s*\/mes/)).toBeVisible();
    await expect(page.getByText(/^\$40\s*\/mes/)).toBeVisible();
    await expect(page.getByText('Plan básico', { exact: true })).toBeVisible();
    await expect(page.getByText('Plan avanzado', { exact: true })).toBeVisible();

    // 2. Elige Plan básico. Ya no se elige nutricionista al suscribirse: el flujo son 2 pasos.
    await page.locator('li').filter({ hasText: 'Plan básico' }).getByRole('button', { name: /^Suscribirme al / }).click();
    await expect(page.getByRole('heading', { name: 'Elige tu nutricionista' })).toHaveCount(0);

    // 3. Ve los datos de transferencia (cuenta de demostración) y sube el comprobante.
    await expect(page.getByRole('heading', { name: 'Paga y envía tu comprobante' })).toBeVisible();
    await expect(page.getByText('Datos de demostración', { exact: true })).toBeVisible();
    await expect(page.getByText('Banco Guayaquil', { exact: true })).toBeVisible();

    // Archivo de tipo no permitido: el error se ve y no se envía nada.
    const archivoInput = page.getByLabel('Foto o PDF del comprobante', { exact: true });
    await archivoInput.setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('no es un comprobante') });
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByText('El comprobante debe ser una foto JPG, PNG o WEBP, o un PDF.', { exact: true })).toBeVisible();

    // Archivo válido + número: se envía.
    await archivoInput.setInputFiles(COMPROBANTE);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Comprobante enviado' })).toBeVisible();
    await salir(page);

    // 4. Admin ve la solicitud con el comprobante y la aprueba.
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/suscripciones');
    const fila = page.getByRole('listitem').filter({ hasText: paciente.correo }).first();
    await expect(fila).toBeVisible({ timeout: 15_000 });
    await expect(fila.getByText('Nutricionista elegido', { exact: false })).toHaveCount(0);
    await expect(fila.getByText('Sin archivo', { exact: true })).toHaveCount(0);

    // «Ver comprobante» abre una pestaña nueva con el archivo (respuesta 200).
    const respuesta = page.context().waitForEvent('response', {
      predicate: (r) => r.url().includes('/storage/v1/object/sign/comprobantes/'),
      timeout: 20_000,
    });
    await fila.getByRole('button', { name: 'Ver comprobante', exact: true }).click();
    expect((await respuesta).status()).toBe(200);

    await fila.getByRole('button', { name: 'Aprobar', exact: true }).click();
    await page.getByRole('button', { name: 'Sí, aprobar', exact: true }).click();
    await expect(fila.getByRole('button', { name: 'Aprobar', exact: true })).toHaveCount(0);
    await salir(page);

    // 5. Paciente ve su plan activo con sus consultas y sus beneficios. Sin nutricionista asignado:
    // ese se pide después, con mensaje (solicitudes), así que no hay atención que finalizar.
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-plan/suscripcion');
    const activo = page.getByRole('region', { name: 'Tu plan activo' });
    await expect(activo.getByRole('heading', { name: 'Plan básico' })).toBeVisible();
    await expect(activo.getByText('Te quedan 2 de 2 consultas', { exact: false })).toBeVisible();
    await expect(activo.getByText('Nutricionista: Nutricionista de prueba', { exact: true })).toHaveCount(0);
    await salir(page);
  });
});
