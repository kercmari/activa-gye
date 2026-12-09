import { expect, test } from '@playwright/test';
import {
  COMPROBANTE,
  NUTRI,
  aceptarSolicitudDe,
  aprobarSuscripcionDe,
  conCandadoDeFases,
  expectPagina,
  finalizarAtencion,
  fijarFases,
  ingresar,
  registrar,
  ruta,
  salir,
} from './helpers';

// Mi panel → Profesionales: paciente con suscripción activa cambia de nutricionista y, con la
// fase 3 encendida, ve psicólogos; paciente sin suscripción ve el aviso para suscribirse.
// Al final deja las fases como estaban.
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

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

test('profesionales: paciente suscrito cambia de nutricionista y ve psicólogos con fase 3', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Profesionales ${stamp}`;

    // 0. Admin enciende la fase 2 (y guarda cómo estaba para restaurarla).
    fasesAntes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Paciente nuevo se suscribe al Plan básico y envía el comprobante (sin elegir nutricionista).
    const paciente = await registrar(page, nombrePaciente);
    await page.goto('/mi-plan/suscripcion');
    await page.locator('li').filter({ hasText: 'Plan básico' }).getByRole('button', { name: /^Suscribirme al / }).click();
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Comprobante enviado' })).toBeVisible();
    await salir(page);

    // 2. Admin aprueba la suscripción; el paciente entra a Mi panel → Profesionales.
    await aprobarSuscripcionDe(page, paciente.correo);
    // La aprobación deja una solicitud abierta sin dirigir: la nutricionista la acepta desde la bolsa.
    await aceptarSolicitudDe(page, nombrePaciente, stamp);
    await salir(page);
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/profesionales');
    await expect(page.getByRole('heading', { name: 'Tu nutricionista', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nutricionista de prueba' })).toBeVisible();

    // 3. Cambiar de nutricionista. Depende de los datos que dejen otras pruebas: si hay otra nutricionista
    //    con cupo se elige y se confirma el cambio (y luego se vuelve a «Nutricionista de prueba», que el
    //    resto de la prueba necesita); si no hay ninguna, se ve el aviso de vacío y se cancela.
    await page.getByRole('button', { name: 'Cambiar de nutricionista', exact: true }).click();
    const cambiar = page.getByRole('region', { name: 'Cambiar de nutricionista' });
    const opciones = cambiar.locator('label');
    await expect(
      opciones.first().or(cambiar.getByText('Por ahora no hay nutricionistas con cupo', { exact: false })),
    ).toBeVisible();
    if ((await opciones.count()) === 0) {
      await expect(cambiar.getByText('Por ahora no hay nutricionistas con cupo', { exact: false })).toBeVisible();
      await cambiar.getByRole('button', { name: 'Cancelar', exact: true }).click();
    } else {
      const nombreElegida = (await opciones.first().innerText()).split('\n').map((s) => s.trim()).find(Boolean) ?? '';
      await opciones.first().click();
      await cambiar.getByRole('button', { name: 'Continuar', exact: true }).click();
      await page.getByRole('button', { name: 'Sí, cambiar', exact: true }).click();
      await expect(page.getByRole('heading', { name: nombreElegida, exact: true })).toBeVisible();

      // Vuelve a «Nutricionista de prueba» para que el resto de la prueba siga igual.
      await page.getByRole('button', { name: 'Cambiar de nutricionista', exact: true }).click();
      await page.getByRole('region', { name: 'Cambiar de nutricionista' })
        .locator('label').filter({ hasText: 'Nutricionista de prueba' }).click();
      await page.getByRole('region', { name: 'Cambiar de nutricionista' })
        .getByRole('button', { name: 'Continuar', exact: true }).click();
      await page.getByRole('button', { name: 'Sí, cambiar', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Nutricionista de prueba', exact: true })).toBeVisible();
    }
    await salir(page);

    // 4. Con la fase 3 encendida, la pestaña muestra «Elige tu psicólogo» con tarjetas.
    //    Se vuelve a apagar aquí mismo, como estaba al empezar la prueba.
    await fijarFases(page, { phase3: true });
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/profesionales');
    await expect(page.getByRole('heading', { name: 'Elige tu psicólogo', exact: true })).toBeVisible();
    await salir(page);
    await fijarFases(page, { phase3: false });

    // 5. Libera el cupo del nutricionista para las pruebas que siguen.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
    await page.goto('/nutri/pacientes');
    await expectPagina(page);
    await page.getByRole('listitem').filter({ hasText: nombrePaciente }).getByRole('link', { name: 'Ver ficha' }).click();
    await expect.poll(() => ruta(page)).toMatch(/^\/nutri\/pacientes\/.+/);
    const rutaPaciente = await ruta(page);
    await salir(page);
    await finalizarAtencion(page, rutaPaciente);
  });
});

test('profesionales: paciente sin suscripción ve una sola tarjeta «Aún no tienes mensajes» con «Ver planes»', async ({ page }) => {
  await conCandadoDeFases(async () => {
    await fijarFases(page, { phase1: true, phase2: true });
    await registrar(page, `Paciente Sin Plan ${Date.now()}`);
    await page.goto('/solicitudes');
    await expect(page.getByRole('heading', { name: 'Aún no tienes mensajes', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver planes', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tus profesionales', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cambiar de nutricionista', exact: true })).toHaveCount(0);
    await salir(page);
  });
});
