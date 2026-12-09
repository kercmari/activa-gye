import { expect, test, type Page } from '@playwright/test';
import { ADMIN, COMPROBANTE, aprobarSuscripcionDe, conCandadoDeFases, expectPagina, fijarFases, ingresar, registrar, ruta, salir, elegirDiaCita, esMovil } from './helpers';

// Planes por consultas (fases 2 y 3), en la base local:
// 1. los planes muestran sus beneficios y el flujo tiene 2 pasos, sin «Elige tu nutricionista»;
// 2. el paciente suscrito ve «Te quedan 2 de 2 consultas»;
// 3. con la fase 3 pide una cita: pasa a «1 de 2»; el psicólogo la rechaza y vuelve a «2 de 2»;
//    con 0 consultas, AgendarCita muestra el aviso y no deja enviar;
// 4. Admin → Planes muestra «Consultas al mes» (y ya no «Recetas al mes»).
// Al final deja las fases como estaban. El paciente tiene correo único (no choca con otras pruebas).
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const PSICOLOGO = { correo: 'psicologo@activagye.test', clave: 'ActivaPsico2026!' };
const NOMBRE_PSICOLOGO = 'Psicología de prueba';

/** Fases que había antes de la prueba; se restauran al final. */
let fasesAntes: { phase1: boolean; phase2: boolean; phase3: boolean; patient_limit: number } | null = null;
/** Paciente creado en la prueba 1 y usado por las siguientes (la serie corre en orden). */
let paciente: { nombre: string; correo: string; clave: string } | null = null;

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  if (!fasesAntes) return;
  const antes = fasesAntes;
  const page = await browser.newPage();
  await conCandadoDeFases(() => fijarFases(page, { phase1: antes.phase1, phase2: antes.phase2, phase3: antes.phase3 }));
  await page.close();
});

/** Fecha YYYY-MM-DD en hora de Guayaquil, `dias` días desde hoy. */
function fechaEcuador(dias: number): string {
  const [y, m, d] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Paciente suscrito: pide una cita al psicólogo de prueba desde la vitrina. Termina en /citas/:id. */
async function pedirCita(page: Page, dias: number, mensaje: string): Promise<string> {
  await page.goto('/psicologia');
  const tarjeta = page.getByRole('article', { name: NOMBRE_PSICOLOGO });
  await expect(tarjeta).toBeVisible();
  await tarjeta.getByRole('button', { name: 'Agendar cita', exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: `Pedir cita con ${NOMBRE_PSICOLOGO}` });
  await expect(dialogo).toBeVisible();
  await elegirDiaCita(dialogo, fechaEcuador(dias));
  await dialogo.getByLabel('Mensaje', { exact: true }).fill(mensaje);
  await dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
  await expect.poll(() => ruta(page)).toMatch(/^\/citas\/.+/);
  await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(mensaje).first()).toBeVisible();
  return ruta(page);
}

/** Paciente: el saldo de consultas que muestra el plan activo en Mi panel → Pagos. */
async function expectSaldo(page: Page, texto: string) {
  await page.goto('/mi-plan/suscripcion');
  const activo = page.getByRole('region', { name: 'Tu plan activo' });
  await expect(activo.getByText(texto, { exact: false })).toBeVisible();
}

test('1 · los planes muestran sus beneficios; el flujo tiene 2 pasos sin «Elige tu nutricionista»', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    fasesAntes ??= await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    paciente = { nombre: `Paciente Consultas ${stamp}`, correo: '', clave: '' };
    const creado = await registrar(page, paciente.nombre);
    paciente.correo = creado.correo;
    paciente.clave = creado.clave;

    await page.goto('/mi-plan/suscripcion');
    const basico = page.locator('li').filter({ hasText: 'Plan básico' });
    const avanzado = page.locator('li').filter({ hasText: 'Plan avanzado' });
    // En celular los beneficios van dentro de «Qué incluye», cerrado.
    if (esMovil(page)) {
      await basico.getByText('Qué incluye', { exact: true }).click();
      await avanzado.getByText('Qué incluye', { exact: true }).click();
    }
    const visible = (tarjeta: typeof basico, texto: string) => tarjeta.getByText(texto, { exact: true }).filter({ visible: true });
    await expect(visible(basico, '2 consultas al mes')).toBeVisible();
    await expect(visible(basico, 'Calendario armado por tu nutricionista')).toBeVisible();
    await expect(visible(basico, 'Chat con tus profesionales')).toBeVisible();
    await expect(visible(avanzado, '4 consultas al mes')).toBeVisible();
    await expect(visible(avanzado, 'Seguimiento semanal')).toBeVisible();

    await basico.getByRole('button', { name: /^Suscribirme al / }).click();
    await expect(page.getByRole('heading', { name: 'Paga y envía tu comprobante' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Elige tu nutricionista' })).toHaveCount(0);
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Comprobante enviado' })).toBeVisible();
    await salir(page);
  });
});

test('2 · el paciente suscrito ve «Te quedan 2 de 2 consultas»', async ({ page }) => {
  await conCandadoDeFases(async () => {
    expect(paciente).not.toBeNull();
    const datos = paciente!;
    await aprobarSuscripcionDe(page, datos.correo);
    await ingresar(page, datos.correo, datos.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await expectSaldo(page, 'Te quedan 2 de 2 consultas');
    await salir(page);
  });
});

test('3 · con la fase 3 la cita descuenta una consulta; el rechazo la devuelve; con 0 no deja pedir', async ({ page }) => {
  await conCandadoDeFases(async () => {
    expect(paciente).not.toBeNull();
    const datos = paciente!;
    const stamp = Date.now();
    await fijarFases(page, { phase1: true, phase2: true, phase3: true });

    // Pide una cita: pasa a «1 de 2».
    await ingresar(page, datos.correo, datos.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    const mensajeUno = `Primera consulta de prueba (${stamp}).`;
    const rutaCita = await pedirCita(page, 2, mensajeUno);
    await expectSaldo(page, 'Te quedan 1 de 2 consultas');
    await salir(page);

    // El psicólogo rechaza la cita con un motivo: la consulta vuelve a «2 de 2».
    await ingresar(page, PSICOLOGO.correo, PSICOLOGO.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|psico)$/);
    await page.goto('/psico');
    await expectPagina(page);
    const fila = page.getByRole('listitem').filter({ hasText: datos.nombre }).first();
    await expect(fila).toBeVisible({ timeout: 15_000 });
    await fila.getByRole('link', { name: 'Abrir chat', exact: true }).click();
    await page.getByRole('button', { name: 'Rechazar', exact: true }).click();
    const formulario = page.getByRole('form', { name: 'Rechazar cita' });
    const motivo = `No tengo hueco ese día, escríbeme otra fecha (${stamp}).`;
    await formulario.getByLabel('Motivo o mensaje para tu paciente', { exact: true }).fill(motivo);
    await formulario.getByRole('button', { name: 'Confirmar rechazo', exact: true }).click();
    await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(motivo, { exact: false }).first()).toBeVisible();
    await salir(page);

    await ingresar(page, datos.correo, datos.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await expectSaldo(page, 'Te quedan 2 de 2 consultas');
    expect(rutaCita).toMatch(/^\/citas\/.+/);

    // Con 0 consultas: AgendarCita muestra el aviso, el botón queda deshabilitado y hay enlace a los planes.
    await pedirCita(page, 3, `Segunda consulta de prueba (${stamp}).`);
    await pedirCita(page, 4, `Tercera consulta de prueba (${stamp}).`);
    await expectSaldo(page, 'Te quedan 0 de 2 consultas');
    await page.goto('/psicologia');
    await page.getByRole('article', { name: NOMBRE_PSICOLOGO }).getByRole('button', { name: 'Agendar cita', exact: true }).click();
    const dialogo = page.getByRole('dialog', { name: `Pedir cita con ${NOMBRE_PSICOLOGO}` });
    await expect(dialogo.getByText('Ya usaste las consultas de tu plan este mes.', { exact: true })).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true })).toBeDisabled();
    await expect(dialogo.getByRole('link', { name: 'Ver planes', exact: true })).toBeVisible();
    // Se cierra el diálogo antes de salir: su fondo taparía el menú de cuenta.
    await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(dialogo).toHaveCount(0);
    await salir(page);
  });
});

test('4 · Admin → Planes muestra «Consultas al mes» y ya no «Recetas al mes»', async ({ page }) => {
  await conCandadoDeFases(async () => {
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/planes');
    await expect(page.getByText('Consultas al mes', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Recetas al mes', { exact: false })).toHaveCount(0);
    await salir(page);
  });
});
