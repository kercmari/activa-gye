import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  ADMIN,
  NUTRI,
  conCandadoDeFases,
  esMovil,
  fijarFases,
  ingresar,
  registrar,
  ruta,
  salir,
  suscribirPaciente,
} from './helpers';

// Solicitud de nutricionista con mensaje y su chat (fase 2), en la base local:
// 1. paciente suscrito pide a la nutricionista de prueba con un mensaje → llega a /solicitudes/:id;
// 2. la nutricionista ve la solicitud en «Solicitudes para ti» y escribe en el hilo;
// 3. la administración la ve en /admin/solicitudes y responde; el paciente ve las dos respuestas;
// 4. la nutricionista acepta → el paciente ve «Solicitud aceptada», «Tu nutricionista» y el hilo en su menú;
// 5. otro paciente abre el hilo y ve «No tienes acceso»;
// 6. con la fase 2 apagada no hay menú «Solicitudes» ni vitrina (y la fase vuelve a encenderse).
// Cada prueba corre con el candado de fases: la fase 2 cambia en la prueba 6 y ninguna otra prueba
// (de este u otro proyecto del navegador) debe correr con la fase apagada.
// Al final deja la fase 2 como estaba y finaliza la atención del paciente (libera el cupo de la nutricionista).
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const NOMBRE_NUTRI = 'Nutricionista de prueba';
const MENSAJE_PACIENTE = 'Quiero bajar de peso y aprender a comer sin culpa, con planes sencillos.';
const RESPUESTA_NUTRI = 'Hola, te escribo para conocer tus horarios y tus comidas de la semana.';
const RESPUESTA_ADMIN = 'Hola, soy de la administración: la nutricionista ya revisa tu solicitud.';
const MENSAJE_ACEPTA = 'Acepto tu solicitud. Empezamos esta semana.';

/** Estado de cada worker (cada navegador/proyecto tiene el suyo). */
let fasesAntes: { phase2: boolean } | null = null;
let paciente: { nombre: string; correo: string; clave: string } | null = null;
let otroPaciente: { correo: string; clave: string } | null = null;
let rutaSolicitud = '';
let rutaPacienteNutri = '';

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(180_000);
  await conCandadoDeFases(async () => {
    const contexto = await browser.newContext();
    try {
      const page = await contexto.newPage();
      const antes = await fijarFases(page, { phase2: true });
      fasesAntes = { phase2: antes.phase2 };
    } finally {
      await contexto.close();
    }
  });
});

test.afterAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(240_000);
  if (!fasesAntes) return;
  const antes = fasesAntes;
  await conCandadoDeFases(async () => {
    // Primero se finaliza la atención (la nutricionista necesita la fase 2); luego se restaura la fase.
    if (rutaPacienteNutri) await finalizarAtencionEn(browser, rutaPacienteNutri);
    const contexto = await browser.newContext();
    try {
      const page = await contexto.newPage();
      await fijarFases(page, { phase2: antes.phase2 });
    } finally {
      await contexto.close();
    }
  });
});

/** Nutricionista: finaliza la atención de `ruta` (/nutri/pacientes/:id) en un contexto nuevo. */
async function finalizarAtencionEn(browser: Browser, rutaPaciente: string) {
  const contexto = await browser.newContext();
  try {
    const page = await contexto.newPage();
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
    await page.goto(rutaPaciente);
    await page.getByRole('tab', { name: 'Ficha', exact: true }).click();
    await page.getByRole('button', { name: 'Finalizar atención', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Finalizar atención', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  } finally {
    await contexto.close();
  }
}

/** Abre «Mensajes» (las solicitudes del paciente): barra superior en escritorio, barra inferior en el celular. */
async function irASolicitudes(page: Page) {
  // Solo uno de los dos enlaces está visible según el ancho; getByRole ignora el oculto.
  await page.getByRole('link', { name: /^Mensajes/ }).click();
  await expect.poll(() => ruta(page)).toBe('/solicitudes');
}

test('1. paciente suscrito pide a la nutricionista con un mensaje y llega al hilo', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const nombre = `Paciente XM8 ${Date.now().toString(36)}`;
    const { correo, clave } = await registrar(page, nombre);
    await salir(page);
    await suscribirPaciente(page, correo, clave);
    paciente = { nombre, correo, clave };

    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/profesionales');
    // Sin nutricionista elegido, la vitrina está detrás de «Elegir nutricionista». Esperar a que cargue antes de decidir.
    const elegir = page.getByRole('button', { name: 'Elegir nutricionista', exact: true });
    const tarjeta = page.getByRole('article', { name: NOMBRE_NUTRI });
    await expect(elegir.or(tarjeta).first()).toBeVisible();
    if (await elegir.isVisible()) await elegir.click();
    await expect(tarjeta).toBeVisible();
    await tarjeta.getByRole('button', { name: `Solicitar a ${NOMBRE_NUTRI}`, exact: true }).click();

    const dialogo = page.getByRole('dialog', { name: `Solicitar a ${NOMBRE_NUTRI}` });
    await expect(dialogo).toBeVisible();
    await dialogo.getByLabel('Tu mensaje', { exact: true }).fill(MENSAJE_PACIENTE);
    await dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();

    await expect.poll(() => ruta(page)).toMatch(/^\/solicitudes\/.+/);
    rutaSolicitud = await ruta(page);
    const chat = page.getByLabel('Mensajes de la solicitud');
    await expect(chat.getByText(MENSAJE_PACIENTE)).toBeVisible();
    await expect(chat.getByText('Solicitud enviada')).toBeVisible();
    await salir(page);
  });
});

test('2. la nutricionista ve la solicitud en «Solicitudes para ti» y escribe en el hilo', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    expect(rutaSolicitud).toMatch(/^\/solicitudes\/.+/);
    const p = paciente!;
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);

    await page.goto('/nutri/solicitudes');
    // Con una solicitud dirigida, «Para ti» se abre por defecto.
    await expect(page.getByRole('tab', { name: /^Para ti/ })).toHaveAttribute('aria-selected', 'true');
    const fila = page.getByRole('listitem').filter({ hasText: p.nombre });
    await expect(fila.getByText(MENSAJE_PACIENTE)).toBeVisible();
    await fila.getByRole('link', { name: 'Abrir chat', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe(rutaSolicitud);

    await page.getByLabel('Escribe un mensaje', { exact: true }).fill(RESPUESTA_NUTRI);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
    await expect(page.getByLabel('Mensajes de la solicitud').getByText(RESPUESTA_NUTRI)).toBeVisible();
    await salir(page);
  });
});

test('3. la administración responde en /admin/solicitudes y el paciente ve las dos respuestas', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const p = paciente!;
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');

    await page.goto('/admin/solicitudes');
    const fila = page.getByRole('listitem').filter({ hasText: p.nombre });
    await expect(fila).toBeVisible({ timeout: 15_000 });
    await fila.getByRole('link', { name: 'Abrir chat', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe(rutaSolicitud);

    await page.getByLabel('Escribe un mensaje', { exact: true }).fill(RESPUESTA_ADMIN);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
    await expect(page.getByLabel('Mensajes de la solicitud').getByText(RESPUESTA_ADMIN)).toBeVisible();
    await salir(page);

    await ingresar(page, p.correo, p.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaSolicitud);
    const chat = page.getByLabel('Mensajes de la solicitud');
    await expect(chat.getByText(RESPUESTA_NUTRI)).toBeVisible();
    await expect(chat.getByText(RESPUESTA_ADMIN)).toBeVisible();
    await salir(page);
  });
});

test('4. la nutricionista acepta: el paciente ve «Tu nutricionista» y el hilo en su menú', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const p = paciente!;
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
    await page.goto(rutaSolicitud);

    await page.getByRole('textbox', { name: 'Tu mensaje para el paciente', exact: true }).fill(MENSAJE_ACEPTA);
    await page.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await expect(page.getByLabel('Mensajes de la solicitud').getByText('Solicitud aceptada')).toBeVisible();
    // Con la solicitud aceptada ya no hay panel de respuesta.
    await expect(page.getByRole('button', { name: 'Aceptar', exact: true })).toHaveCount(0);

    // Guarda la ficha del paciente para finalizar la atención al final de la prueba.
    await page.goto('/nutri/pacientes');
    const fichaPaciente = page.getByRole('listitem').filter({ hasText: p.nombre }).getByRole('link', { name: 'Ver ficha', exact: true });
    await expect(fichaPaciente).toBeVisible({ timeout: 15_000 });
    rutaPacienteNutri = (await fichaPaciente.getAttribute('href')) ?? '';
    await salir(page);

    await ingresar(page, p.correo, p.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/profesionales');
    await expect(page.getByRole('article', { name: NOMBRE_NUTRI })).toBeVisible();
    await expect(page.getByRole('article', { name: NOMBRE_NUTRI }).getByRole('button', { name: 'Solicitar cita', exact: true })).toBeVisible();

    await page.goto(rutaSolicitud);
    await expect(page.getByLabel('Mensajes de la solicitud').getByText('Solicitud aceptada')).toBeVisible();
    await irASolicitudes(page);
    const hilo = page.getByRole('list', { name: 'Tus solicitudes' }).getByRole('link', { name: new RegExp(NOMBRE_NUTRI) });
    await expect(hilo).toBeVisible();
    await expect(hilo).toHaveAttribute('href', rutaSolicitud);
    await salir(page);
  });
});

test('5. otro paciente abre el hilo y ve «No tienes acceso»', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    expect(rutaSolicitud).toMatch(/^\/solicitudes\/.+/);
    if (!otroPaciente) {
      const { correo, clave } = await registrar(page, `Otro paciente XM8 ${Date.now().toString(36)}`);
      otroPaciente = { correo, clave };
      await salir(page);
    }
    await ingresar(page, otroPaciente.correo, otroPaciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaSolicitud);
    await expect(page.getByRole('heading', { name: 'No tienes acceso' })).toBeVisible();
    await expect(page.getByLabel('Mensajes de la solicitud')).toHaveCount(0);
    await salir(page);
  });
});

test('6. con la fase 2 apagada no hay menú «Solicitudes» ni vitrina', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const p = paciente!;
    await fijarFases(page, { phase2: false });
    try {
      await ingresar(page, p.correo, p.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      await page.goto('/solicitudes');
      await expect(page.getByRole('button', { name: `Solicitar a ${NOMBRE_NUTRI}`, exact: true })).toHaveCount(0);
      // Sin la fase 2 el paciente no tiene «Mensajes» en la barra superior ni en la inferior.
      await expect(page.getByRole('link', { name: 'Agenda', exact: true }).filter({ visible: true }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /^Mensajes/ })).toHaveCount(0);
      await page.goto('/perfil');
      await salir(page);
    } finally {
      // Se enciende la fase 2 otra vez dentro del mismo candado: ninguna otra prueba la ve apagada.
      await fijarFases(page, { phase2: true });
    }
  });
});
