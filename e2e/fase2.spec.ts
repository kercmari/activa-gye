import { expect, test, type Page } from '@playwright/test';
import {
  ADMIN,
  aceptarSolicitudDe,
  COMPROBANTE,
  conCandadoDeFases,
  expectVolver,
  finalizarAtencion,
  fijarFases,
  ingresar,
  llenarFicha,
  NUTRI,
  registrar,
  ruta,
  salir,
  suscribirPaciente,
} from './helpers';

// Fase 2: paciente pide nutricionista → nutricionista acepta → calendario y seguimiento →
// paciente marca el día → factura → pago informado → pagada. Al final deja la fase 2 apagada.
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  const page = await browser.newPage();
  await conCandadoDeFases(() => fijarFases(page, { phase1: true, phase2: false, phase3: false }));
  await page.close();
});

/** Fecha de hoy con el mismo formato que las celdas del calendario del paciente. */
function etiquetaHoy(): string {
  return new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** Paciente: abre el día de hoy en el calendario (vista mes o semana, según el ancho). */
async function abrirHoyEnCalendario(page: Page, titulo: string) {
  await page.goto('/mi-panel?tab=calendario');
  const hoy = new RegExp(`${etiquetaHoy()}|${titulo}`);
  await page.getByRole('button', { name: hoy }).first().click();
}

test('fase 2 completa: solicitud → aceptar → calendario → cumplido → factura → pagada', async ({ page }) => {
  let rutaPaciente = '';
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Fase Dos ${stamp}`;
    const titulo = `Plan E2E ${stamp}`;
    const concepto = `Consulta E2E ${stamp}`;

    // 0. Admin enciende la fase 2.
    await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Paciente nuevo: ficha y pedido de nutricionista.
    const paciente = await registrar(page, nombrePaciente);
    await llenarFicha(page);
    await page.goto('/mi-panel?tab=nutricionista');
    await expectVolver(page);
    await page.getByRole('button', { name: 'Solicitar nutricionista', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Cancelar solicitud' })).toBeVisible();
    await salir(page);

    // 2. Nutricionista ve el aviso y acepta la solicitud.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await expect(page.getByRole('link', { name: /Notificaciones \(\d+ sin leer\)/ })).toBeVisible();
    await page.goto('/notificaciones');
    await expectVolver(page);

    // Si la suscripción no está activa o el cupo del plan está lleno, el helper lo resuelve.
    await salir(page);
    rutaPaciente = await aceptarSolicitudDe(page, nombrePaciente, stamp);
    await expectVolver(page);

    // 3. Seguimiento y día del plan (hoy).
    // Las secciones de la ficha son pestañas: el seguimiento está en «Seguimiento».
    await page.goto(rutaPaciente);
    await page.getByRole('tab', { name: 'Seguimiento', exact: true }).click();
    const seguimiento = page.getByRole('form', { name: 'Nuevo seguimiento' });
    await seguimiento.getByLabel('Peso (kg)', { exact: true }).fill('76');
    await seguimiento.getByLabel('Observaciones', { exact: true }).fill('Primer control E2E.');
    await seguimiento.getByLabel('Recomendaciones', { exact: true }).fill('Caminar 30 minutos al día.');
    await seguimiento.getByRole('button', { name: 'Guardar seguimiento', exact: true }).click();
    await expect(seguimiento.getByLabel('Peso (kg)', { exact: true })).toHaveValue('', { timeout: 15_000 });

    // 3b. Suscripción del paciente: la agenda pagada solo se ve con suscripción activa.
    await salir(page);
    await suscribirPaciente(page, paciente.correo, paciente.clave);

    // 3c. El calendario del paciente sale de las recetas: la nutricionista crea una con el día de hoy y la entrega.
    const hoyISO = new Date().toLocaleDateString('en-CA');
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaPaciente);
    await page.getByRole('tab', { name: 'Recetas', exact: true }).click();
    await page.getByRole('button', { name: 'Nueva receta', exact: true }).click();
    await page.getByLabel('Título', { exact: true }).fill(`Receta ${titulo}`);
    await page.getByLabel('Texto de la receta', { exact: true }).fill('Receta de prueba E2E.');
    await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
    await page.getByLabel('Fecha', { exact: true }).fill(hoyISO);
    await page.getByLabel('Título del día', { exact: true }).fill(titulo);
    await page.getByLabel('Comidas', { exact: true }).fill('Desayuno: avena. Almuerzo: pollo con ensalada.');
    await page.getByRole('button', { name: 'Agregar día', exact: true }).click();
    // El día se muestra como «fecha · título» en una misma línea: se busca el título dentro de la fila.
    await expect(page.getByRole('listitem').filter({ hasText: titulo }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Entregar', exact: true }).click();
    await page.getByRole('button', { name: 'Entregar receta', exact: true }).click();
    await expect(page.getByText(/Entregada el/)).toBeVisible();
    await salir(page);

    // 4. Paciente ve el día y lo marca cumplido.
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirHoyEnCalendario(page, titulo);
    await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
    await page.getByLabel('Cumplí este día', { exact: true }).check();
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    await expect(page.getByText(/Cumpliste 1 de \d+ días este mes/)).toBeVisible();
    await salir(page);

    // El nutricionista ve el progreso del paciente.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaPaciente);
    await expect(page.getByText(/1 de 7 días cumplidos esta semana/)).toBeVisible();

    // 5. Nutricionista crea la factura: los cobros están en la pestaña Seguimiento.
    await page.getByRole('tab', { name: 'Seguimiento', exact: true }).click();
    const factura = page.getByRole('form', { name: 'Nueva factura' });
    await factura.getByLabel('Concepto', { exact: true }).fill(concepto);
    await factura.getByLabel('Monto (USD)', { exact: true }).fill('15');
    await factura.getByRole('button', { name: 'Enviar factura', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Factura enviada al paciente' })).toBeVisible();
    await salir(page);

    // 6. Paciente informa el pago.
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-panel?tab=pagos');
    await expectVolver(page);
    await expect(page.getByText(concepto, { exact: true })).toBeVisible();
    await page.getByLabel('Número de comprobante', { exact: true }).fill(`TRF-PAC-${stamp}`);
    await page.getByRole('button', { name: 'Informar pago', exact: true }).click();
    await expect(page.getByText('En revisión', { exact: true }).first()).toBeVisible();
    await salir(page);

    // 7. Nutricionista marca la factura pagada.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaPaciente);
    await page.getByRole('tab', { name: 'Seguimiento', exact: true }).click();
    const filaFactura = page.locator('li, tr, article').filter({ hasText: concepto });
    await filaFactura.getByRole('button', { name: 'Marcar pagada', exact: true }).click();
    await expect(filaFactura.getByText('Pagada', { exact: true })).toBeVisible();
    await salir(page);

    // 8. Paciente ve la factura «Pagada».
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-panel?tab=pagos');
    await expect(page.locator('li, tr, article').filter({ hasText: concepto }).getByText('Pagada', { exact: true })).toBeVisible();
    await salir(page);
  });
  // 9. Nutricionista cierra la atención: libera el cupo del plan para las siguientes pruebas.
  // Fuera del candado: no cambia fases ni cupo, así que no hace falta retener las demás pruebas.
  await finalizarAtencion(page, rutaPaciente);
});

// Suscripción del paciente por transferencia: sin nutricionista, solo semana gratis (ficha) y la admin.
test('suscripción por transferencia: solicitud → datos de demostración → comprobante → admin marca pagada', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Transferencia ${stamp}`;

    // 0. Admin enciende la fase 2 (Pagos y Suscripción).
    await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Paciente nuevo con ficha: recibe su semana gratis.
    const paciente = await registrar(page, nombrePaciente);
    await llenarFicha(page);

    // 2. Elige plan y paga: aparecen los datos de transferencia de demostración y envía el comprobante.
    await page.goto('/mi-plan/suscripcion');
    await page.locator('li').filter({ hasText: 'Plan básico' }).getByRole('button', { name: /^Suscribirme al / }).click();
    await page.getByRole('button', { name: 'Continuar al pago', exact: true }).click();
    const datos = page.getByRole('region', { name: 'Datos para transferencia' });
    await expect(datos).toBeVisible();
    await expect(datos.getByText('Banco Guayaquil', { exact: false })).toBeVisible();
    await expect(datos.getByText('Datos de demostración', { exact: true })).toBeVisible();
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByLabel('Número de comprobante', { exact: true }).fill(`TRF-AUTO-${stamp}`);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Tu solicitud de suscripción está registrada|Comprobante enviado/ })).toBeVisible();

    // 3. En Pagos la suscripción queda «En revisión».
    await page.goto('/mi-panel?tab=pagos');
    await expect(page.getByText('En revisión', { exact: true }).first()).toBeVisible();
    await salir(page);

    // 4. Solo la admin marca pagada: el paciente ve «Suscripción activa».
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/suscripciones');
    const solicitud = page.getByRole('listitem').filter({ hasText: paciente.correo }).first();
    await expect(solicitud).toBeVisible({ timeout: 15_000 });
    await solicitud.getByRole('button', { name: 'Aprobar', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Sí, aprobar', exact: true }).click();
    // La solicitud sale de pendientes (su fila pasa a «Suscripciones activas», así que no basta con contar la fila).
    await expect(page.getByRole('listitem').filter({ hasText: paciente.correo }).getByRole('button', { name: 'Aprobar', exact: true })).toHaveCount(0);
    await salir(page);

    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-plan/suscripcion');
    await expect(page.getByText('Suscripción activa', { exact: true }).first()).toBeVisible();
    await salir(page);
  });
});
