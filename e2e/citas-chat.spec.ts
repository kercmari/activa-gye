import { expect, test, type Browser, type Page } from '@playwright/test';
import { conCandadoDeFases, expectVolver, fijarFases, ingresar, registrar, ruta, salir, suscribirPaciente, elegirDiaCita } from './helpers';

// Citas con el psicólogo y su chat (fase 3), en la base local:
// 1. visitante: la vitrina muestra al psicólogo de prueba con candado y sin WhatsApp;
// 2. paciente sin plan ve «Suscribirme»;
// 3. paciente suscrito pide cita → el psicólogo la aprueba → el paciente ve «Aprobada», responde y los dos tienen avisos;
// 3b. aprobación automática: el psicólogo la activa, el paciente pide otra cita y queda «Aprobada» al instante
//     con la «Respuesta automática»; al final el psicólogo la desactiva.
// Al final deja las fases como estaban. Usa pacientes con correo único (no choca con otras pruebas).
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const PSICOLOGO = { correo: 'psicologo@activagye.test', clave: 'ActivaPsico2026!' };
const NOMBRE_PSICOLOGO = 'Psicología de prueba';
const RESPUESTA_AUTOMATICA =
  '¡Hola! Tu cita quedó confirmada para el día que elegiste. Si necesitas cambiarla, escríbeme por aquí.';

/** Fase que había antes de la prueba; se restaura al final. */
let fasesAntes: { phase1: boolean; phase2: boolean; phase3: boolean; patient_limit: number } | null = null;

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  if (!fasesAntes) return;
  const antes = fasesAntes;
  const page = await browser.newPage();
  await conCandadoDeFases(() => fijarFases(page, { phase1: antes.phase1, phase2: antes.phase2, phase3: antes.phase3 }));
  await page.close();
});

/**
 * Abre Notificaciones desde la campanita: la página espera a que carguen las fases, así que una visita
 * directa a /notificaciones puede caer en /perfil antes de tiempo.
 */
async function irANotificaciones(page: Page) {
  await page.getByRole('link', { name: /^Notificaciones/ }).first().click();
  await expect.poll(() => ruta(page)).toBe('/notificaciones');
}

/** Fecha YYYY-MM-DD en hora de Guayaquil, `dias` días desde hoy. */
function fechaEcuador(dias: number): string {
  const [y, m, d] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

/**
 * Devuelve la fase 3 a como estaba. Va en un contexto nuevo (sin sesión): si la prueba dejó
 * a alguien conectado, el inicio de sesión del admin no encontraría el formulario.
 */
async function restaurarFases(browser: Browser, antes: { phase3: boolean }) {
  const contexto = await browser.newContext();
  try {
    const pagina = await contexto.newPage();
    await conCandadoDeFases(() => fijarFases(pagina, { phase3: antes.phase3 }));
  } finally {
    await contexto.close();
  }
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

/** Psicólogo: entra a /psico, abre la solicitud del paciente `nombrePaciente` y la aprueba con hora y mensaje. */
async function psicologoAprueba(page: Page, nombrePaciente: string, hora: string, mensajeAprobacion: string) {
  await ingresar(page, PSICOLOGO.correo, PSICOLOGO.clave);
  await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|psico)$/);
  await page.goto('/psico');
  const fila = page.getByRole('listitem').filter({ hasText: nombrePaciente }).first();
  await expect(fila).toBeVisible({ timeout: 15_000 });
  await fila.getByRole('link', { name: 'Abrir chat', exact: true }).click();
  await expect.poll(() => ruta(page)).toMatch(/^\/citas\/.+/);
  await page.getByRole('button', { name: 'Aprobar', exact: true }).click();
  const formulario = page.getByRole('form', { name: 'Aprobar cita' });
  await formulario.getByLabel('Hora', { exact: true }).fill(hora);
  await formulario.getByLabel('Mensaje para tu paciente (enlace o dirección)', { exact: true }).fill(mensajeAprobacion);
  await formulario.getByRole('button', { name: 'Confirmar aprobación', exact: true }).click();
  await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(/Cita aprobada para el/).first()).toBeVisible();
  await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(mensajeAprobacion).first()).toBeVisible();
}

test('1 · visitante: la vitrina muestra al psicólogo de prueba con candado y sin WhatsApp', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const antes = await fijarFases(page, { phase3: true });
    fasesAntes ??= antes;
    try {
      await page.goto('/psicologia');
      await expect(page.getByRole('article', { name: NOMBRE_PSICOLOGO })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Crear mi cuenta' }).first()).toBeVisible();
      await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
      await expect(page.getByText('Perfiles de demostración', { exact: true })).toHaveCount(0);
    } finally {
      await fijarFases(page, { phase3: antes.phase3 });
    }
  });
});

test('2 y 3 · paciente sin plan ve «Suscribirme»; suscrito pide cita, el psicólogo la aprueba, responde y avisa', async ({ page, browser }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    // El registro muestra los cupos solo con la fase 3 apagada: se registra con ella apagada y luego se enciende.
    const antes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });
    fasesAntes ??= antes;
    try {
      // 2. Paciente nuevo, sin plan.
      const nombre = `Paciente Psico Cita ${stamp}`;
      const paciente = await registrar(page, nombre);
      await salir(page);
      await fijarFases(page, { phase3: true });
      await ingresar(page, paciente.correo, paciente.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      await page.goto('/psicologia');
      await expect(page.getByRole('article', { name: NOMBRE_PSICOLOGO })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Suscribirme', exact: true }).first()).toBeVisible();
      await salir(page);

      // 3. Paciente suscrito pide una cita; llega al chat con su solicitud.
      await suscribirPaciente(page, paciente.correo, paciente.clave);
      await ingresar(page, paciente.correo, paciente.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      const mensajeSolicitud = `Quisiera una primera consulta sobre ansiedad (${stamp}).`;
      const rutaCita = await pedirCita(page, 2, mensajeSolicitud);
      await salir(page);

      // El psicólogo ve la solicitud en /psico y la aprueba con hora y mensaje.
      const mensajeAprobacion = `Te espero en el consultorio, a las 10:30 (${stamp}).`;
      await psicologoAprueba(page, nombre, '10:30', mensajeAprobacion);
      await salir(page);

      // El paciente ve «Aprobada» y el mensaje; responde.
      await ingresar(page, paciente.correo, paciente.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      await page.goto(rutaCita);
      await expectVolver(page);
      await expect(page.getByText('Aprobada', { exact: true }).first()).toBeVisible();
      await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(mensajeAprobacion).first()).toBeVisible();
      const respuesta = `Perfecto, ahí estaré (${stamp}).`;
      await page.getByLabel('Escribe un mensaje', { exact: true }).fill(respuesta);
      await page.getByRole('button', { name: 'Enviar', exact: true }).click();
      await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(respuesta).first()).toBeVisible();

      // Aviso al paciente por la aprobación.
      await irANotificaciones(page);
      await expect(page.getByText('Tu cita fue aprobada', { exact: true }).first()).toBeVisible();
      await salir(page);

      // El psicólogo ve la respuesta en el chat y tiene avisos de su cita.
      await ingresar(page, PSICOLOGO.correo, PSICOLOGO.clave);
      await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|psico)$/);
      await page.goto(rutaCita);
      await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(respuesta).first()).toBeVisible();
      await irANotificaciones(page);
      // Un solo aviso sin leer por cita: el de la solicitud se actualiza con el del mensaje nuevo.
      await expect(page.getByRole('button', { name: /Mensaje nuevo en tu cita/ }).first()).toBeVisible();
      await salir(page);
    } finally {
      await restaurarFases(browser, antes);
    }
  });
});

test('3b · aprobación automática: se activa, la cita queda aprobada al instante y se desactiva al final', async ({ page, browser }) => {
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    // El registro muestra los cupos solo con la fase 3 apagada: se registra con ella apagada y luego se enciende.
    const antes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });
    fasesAntes ??= antes;
    try {
      const paciente = await registrar(page, `Paciente Auto Cita ${stamp}`);
      await salir(page);
      await fijarFases(page, { phase3: true });
      await suscribirPaciente(page, paciente.correo, paciente.clave);

      // El psicólogo activa la aprobación automática con la respuesta predefinida.
      await ingresar(page, PSICOLOGO.correo, PSICOLOGO.clave);
      await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|psico)$/);
      await page.goto('/configuracion');
      const interruptor = page.getByRole('switch', { name: 'Aprobar automáticamente las solicitudes nuevas' });
      await expect(interruptor).toBeVisible();
      if ((await interruptor.getAttribute('aria-checked')) !== 'true') await interruptor.click();
      await page.getByRole('button', { name: 'Guardar', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Las solicitudes nuevas se aprobarán automáticamente.' })).toBeVisible();
      await salir(page);

      // El paciente pide otra cita: queda aprobada al instante, con la respuesta automática en el chat.
      await ingresar(page, paciente.correo, paciente.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      const rutaCita = await pedirCita(page, 3, `Cita automática, quiero confirmarla hoy (${stamp}).`);
      await expect(page.getByText('Aprobada', { exact: true }).first()).toBeVisible();
      await expect(page.getByText('Respuesta automática', { exact: true }).first()).toBeVisible();
      await expect(page.getByRole('log', { name: 'Mensajes de la cita' }).getByText(RESPUESTA_AUTOMATICA).first()).toBeVisible();
      expect(rutaCita).toMatch(/^\/citas\/.+/);
      await salir(page);

      // El psicólogo la desactiva al final.
      await ingresar(page, PSICOLOGO.correo, PSICOLOGO.clave);
      await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|psico)$/);
      await page.goto('/configuracion');
      const apagar = page.getByRole('switch', { name: 'Aprobar automáticamente las solicitudes nuevas' });
      await expect(apagar).toBeVisible();
      if ((await apagar.getAttribute('aria-checked')) === 'true') await apagar.click();
      await page.getByRole('button', { name: 'Guardar', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'La aprobación automática está desactivada.' })).toBeVisible();
      await salir(page);
    } finally {
      await restaurarFases(browser, antes);
    }
  });
});
