import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  NUTRI,
  NOMBRE_NUTRI_PRUEBA,
  conCandadoDeFases,
  esMovil,
  finalizarAtencion,
  fijarFases,
  ingresar,
  pedirNutricionistaDePrueba,
  registrar,
  ruta,
  salir,
  suscribirPaciente,
} from './helpers';

// Ronda 22d: desde la Agenda, pedir al nutricionista para el día elegido.
// 1. paciente suscrito sin nutricionista: «Elegir nutricionista» → «Solicitar» → el mensaje empieza con «Para el » → llega al hilo y aparece en «Solicitudes»;
// 2. paciente con nutricionista aceptada: «Mensaje para tu nutricionista» → el hilo muestra «Para el …»; la nutricionista responde y el paciente lo ve;
// 3. mensaje corto: «Escribe entre 10 y 1000 caracteres.» y no navega;
// 4. sin suscripción activa o día pasado: el bloque no aparece;
// 5. con la fase 2 apagada: el bloque no aparece.
// Cada prueba fija la fase 2 dentro del candado de fases (otra prueba en paralelo puede restaurarla).
// Al final deja la fase 2 como estaba y finaliza la atención del paciente (libera el cupo de la nutricionista).
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const TITULO_BLOQUE = 'Pedir a tu nutricionista para este día';
const DIAS_ADELANTE = 20;
const DIAS_ATRAS = -3;
const MENSAJE_VITRINA = 'Quiero preparar la cena de este día con porciones pequeñas.';
const MENSAJE_DIA = 'Necesito un plan de comidas sencillo para este día.';
const MENSAJE_PREVIO = 'Quiero ordenar mis comidas de la semana con una nutricionista.';
const RESPUESTA_NUTRI = 'Hola, te escribo para revisar el plan de ese día.';
const MENSAJE_CORTO = 'Hola';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Estado de cada worker (cada navegador/proyecto tiene el suyo). */
let fasesAntes: { phase2: boolean } | null = null;
let conNutri: { nombre: string; correo: string; clave: string; ruta: string } | null = null;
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
    await finalizarAtencion(await contexto.newPage(), rutaPaciente);
  } finally {
    await contexto.close();
  }
}

/** Etiqueta de una celda del calendario de la Agenda: «d de mes de año». */
function etiquetaDia(diasDesdeHoy: number): string {
  const d = new Date();
  d.setDate(d.getDate() + diasDesdeHoy);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

/** Agenda: abre la celda del día (desplaza el mes hacia atrás o adelante si hace falta). */
async function abrirDiaAgenda(page: Page, diasDesdeHoy: number) {
  await page.goto('/mi-plan/agenda');
  // Espera el calendario ya cargado antes de decidir si hay que cambiar de mes.
  await expect(page.getByRole('heading', { name: 'Planificación diaria', exact: true })).toBeVisible();
  const celda = page.getByRole('button', { name: etiquetaDia(diasDesdeHoy), exact: true });
  const mes = page.getByRole('button', { name: diasDesdeHoy < 0 ? 'Mes anterior' : 'Mes siguiente', exact: true });
  for (let i = 0; i < 2 && !(await celda.isVisible()); i++) {
    await mes.click();
  }
  await celda.click();
  await expect(page.getByText('Actividades del día', { exact: true })).toBeVisible();
}

/** Abre «Solicitudes» desde el menú de cuenta (escritorio) o el menú móvil. */
async function irASolicitudes(page: Page) {
  if (esMovil(page)) {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.locator('#menu-movil').getByRole('link', { name: /^Solicitudes/ }).click();
  } else {
    await page.getByRole('button', { name: /Menú de cuenta de/ }).click();
    await page.getByRole('menu').getByRole('link', { name: /^Solicitudes/ }).click();
  }
  await expect.poll(() => ruta(page)).toBe('/solicitudes');
}

test('1. paciente suscrito sin nutricionista pide desde el día de la Agenda y llega al hilo', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const { correo, clave } = await registrar(page, `Paciente agenda ${Date.now().toString(36)}`);
    await salir(page);
    await suscribirPaciente(page, correo, clave);

    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirDiaAgenda(page, DIAS_ADELANTE);
    await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Elegir nutricionista', exact: true }).click();

    const tarjeta = page.getByRole('article', { name: NOMBRE_NUTRI_PRUEBA });
    await expect(tarjeta).toBeVisible();
    await tarjeta.getByRole('button', { name: `Solicitar a ${NOMBRE_NUTRI_PRUEBA}`, exact: true }).click();

    const dialogo = page.getByRole('dialog', { name: `Solicitar a ${NOMBRE_NUTRI_PRUEBA}` });
    await expect(dialogo).toBeVisible();
    const mensaje = dialogo.getByLabel('Tu mensaje', { exact: true });
    // El mensaje llega con el día elegido al inicio; el paciente escribe lo demás.
    await expect(mensaje).toHaveValue(/^Para el .+: $/);
    const inicial = await mensaje.inputValue();
    await mensaje.fill(`${inicial}${MENSAJE_VITRINA}`);
    await dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();

    await expect.poll(() => ruta(page)).toMatch(/^\/solicitudes\/.+/);
    const rutaSolicitud = await ruta(page);
    const chat = page.getByLabel('Mensajes de la solicitud');
    await expect(chat.getByText(new RegExp(`Para el .+: ${MENSAJE_VITRINA}`))).toBeVisible();
    await expect(chat.getByText('Solicitud enviada')).toBeVisible();

    await irASolicitudes(page);
    await expect(page.getByRole('list', { name: 'Tus solicitudes' }).locator(`a[href="${rutaSolicitud}"]`)).toBeVisible();
    await salir(page);
  });
});

test('2. paciente con nutricionista: su mensaje del día llega al hilo y la nutricionista responde', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const nombre = `Paciente agenda con nutri ${Date.now().toString(36)}`;
    const { correo, clave } = await registrar(page, nombre);
    await salir(page);
    await suscribirPaciente(page, correo, clave);

    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    const rutaSolicitud = await pedirNutricionistaDePrueba(page, MENSAJE_PREVIO);
    await salir(page);

    // La solicitud va dirigida: la nutricionista la acepta en el hilo (no en la bolsa con «Aceptar» de la fila).
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaSolicitud);
    await page.getByRole('textbox', { name: 'Tu mensaje para el paciente', exact: true }).fill('Te acepto, empecemos esta semana.');
    await page.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await expect(page.getByLabel('Mensajes de la solicitud').getByText('Solicitud aceptada')).toBeVisible();
    await page.goto('/nutri/pacientes');
    const ficha = page.getByRole('listitem').filter({ hasText: nombre }).getByRole('link', { name: 'Ver ficha', exact: true });
    await expect(ficha).toBeVisible({ timeout: 15_000 });
    rutaPacienteNutri = (await ficha.getAttribute('href')) ?? '';
    await salir(page);

    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirDiaAgenda(page, DIAS_ADELANTE);
    await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Elegir nutricionista', exact: true })).toHaveCount(0);
    await page.getByLabel('Mensaje para tu nutricionista', { exact: true }).fill(MENSAJE_DIA);
    await page.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();

    await expect.poll(() => ruta(page)).toBe(rutaSolicitud);
    const chat = page.getByLabel('Mensajes de la solicitud');
    await expect(chat.getByText(new RegExp(`Para el .+: ${MENSAJE_DIA}`))).toBeVisible();
    await salir(page);

    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaSolicitud);
    await expect(page.getByLabel('Mensajes de la solicitud').getByText(new RegExp(`Para el .+: ${MENSAJE_DIA}`))).toBeVisible();
    await page.getByLabel('Escribe un mensaje', { exact: true }).fill(RESPUESTA_NUTRI);
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();
    await expect(page.getByLabel('Mensajes de la solicitud').getByText(RESPUESTA_NUTRI)).toBeVisible();
    await salir(page);

    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaSolicitud);
    await expect(page.getByLabel('Mensajes de la solicitud').getByText(RESPUESTA_NUTRI)).toBeVisible();
    await salir(page);

    conNutri = { nombre, correo, clave, ruta: rutaSolicitud };
  });
});

test('3. mensaje corto: muestra «Escribe entre 10 y 1000 caracteres.» y no navega', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });
    const p = conNutri!;
    await ingresar(page, p.correo, p.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirDiaAgenda(page, DIAS_ADELANTE);
    await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toBeVisible({ timeout: 15_000 });

    await page.getByLabel('Mensaje para tu nutricionista', { exact: true }).fill(MENSAJE_CORTO);
    await page.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
    await expect(page.getByText('Escribe entre 10 y 1000 caracteres.', { exact: true })).toBeVisible();
    expect(await ruta(page)).toBe('/mi-plan/agenda');
    await salir(page);
  });
});

test('4. sin suscripción activa o en un día pasado no aparece el bloque', async ({ page }) => {
  await conCandadoDeFases(async () => {
    // Otra prueba en paralelo puede restaurar las fases entre un paso y otro: la fase 2 se asegura dentro del candado.
    await fijarFases(page, { phase2: true });

    // Sin suscripción: el día futuro no ofrece pedir al nutricionista.
    const { correo, clave } = await registrar(page, `Paciente sin suscripcion ${Date.now().toString(36)}`);
    await salir(page);
    await ingresar(page, correo, clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirDiaAgenda(page, DIAS_ADELANTE);
    await expect(page.getByText('Aún no tienes recetas', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toHaveCount(0);
    await salir(page);

    // Suscrito, pero día pasado: tampoco aparece.
    const p = conNutri!;
    await ingresar(page, p.correo, p.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await abrirDiaAgenda(page, DIAS_ATRAS);
    await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toHaveCount(0);
    await salir(page);
  });
});

test('5. con la fase 2 apagada no aparece el bloque', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const p = conNutri!;
    await fijarFases(page, { phase2: false });
    try {
      await ingresar(page, p.correo, p.clave);
      await expect.poll(() => ruta(page)).toBe('/perfil');
      await abrirDiaAgenda(page, DIAS_ADELANTE);
      await expect(page.getByRole('heading', { name: TITULO_BLOQUE, exact: true })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Elegir nutricionista', exact: true })).toHaveCount(0);
      await expect(page.getByLabel('Mensaje para tu nutricionista', { exact: true })).toHaveCount(0);
      await salir(page);
    } finally {
      // Se enciende la fase 2 otra vez dentro del mismo candado: ninguna otra prueba la ve apagada.
      await fijarFases(page, { phase2: true });
    }
  });
});
