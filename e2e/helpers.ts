import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Cuentas de la base local (ver docs/entrega/CUENTAS-DE-PRUEBA.md). */
export const ADMIN = { correo: 'admin@activagye.test', clave: 'ActivaAdmin2026!' };
export const NUTRI = { correo: 'nutri@activagye.test', clave: 'ActivaNutri2026!' };
export const PACIENTE = { correo: 'usuario@activagye.test', clave: 'ActivaUser2026!' };

export const FOTO_CUERPO = resolve('e2e/fixtures/cuerpo.jpg');
/** Comprobante de transferencia de prueba (PNG pequeño), para el flujo de pagos. */
export const COMPROBANTE = resolve('e2e/fixtures/comprobante.png');

export function esMovil(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1280) < 1024;
}

export async function ruta(page: Page): Promise<string> {
  return new URL(page.url()).pathname;
}

/** Correo único para cada registro (formato e2e+<Date.now()>@activagye.test). */
export function correoUnico(): string {
  return `e2e+${Date.now()}${Math.random().toString(36).slice(2, 7)}@activagye.test`;
}

/** Cierra sesión desde el menú de cuenta (escritorio) o el menú móvil. */
export async function salir(page: Page) {
  if (esMovil(page)) {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.locator('#menu-movil').getByRole('button', { name: 'Salir', exact: true }).click();
  } else {
    await page.getByRole('button', { name: /Menú de cuenta de/ }).click();
    await page.getByRole('banner').getByRole('button', { name: 'Salir', exact: true }).click();
  }
  // Desde una página protegida (admin) el cierre de sesión lleva a /ingresar.
  await expect.poll(() => ruta(page)).toMatch(/^\/(ingresar)?$/);
}

export async function ingresar(page: Page, correo: string, clave: string) {
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico', { exact: true }).fill(correo);
  await page.getByLabel('Contraseña', { exact: true }).fill(clave);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
}

/**
 * Cada prueba que registra pacientes gasta cupo en la base local. Si ya no queda cupo,
 * el admin lo sube 50 lugares para la prueba (la prueba de cupo de fase1 lo restaura).
 * Solo lo llama registrarCon, que ya corre dentro de conCandadoDeFases: así ninguna otra
 * prueba cambia el cupo mientras la prueba de cupo lo tiene fijado.
 */
export async function asegurarCupo(page: Page) {
  await page.goto('/registro');
  await expect(page.getByText(/Cupos disponibles:|Por ahora no hay cupos/)).toBeVisible();
  const boton = page.getByRole('button', { name: 'Crear cuenta', exact: true });
  if (await boton.isEnabled()) return;
  const antes = await fijarFases(page, {});
  await fijarFases(page, { patient_limit: antes.patient_limit + 50 });
  await page.goto('/registro');
}

/**
 * Registra una cuenta nueva con foto (obligatoria) y deja la sesión en la pantalla que corresponde:
 * paciente → /mi-plan/ficha; nutricionista (pendiente de revisión) → /perfil con el aviso de solicitud.
 */
export function registrarCon(
  page: Page,
  nombre: string,
  tipo: 'paciente' | 'nutricionista' = 'paciente',
): Promise<{ correo: string; clave: string }> {
  // Todo el registro corre con el candado: el cupo que otra prueba fija no cambia a mitad de camino.
  return conCandadoDeFases(() => registrarSinCandado(page, nombre, tipo));
}

async function registrarSinCandado(
  page: Page,
  nombre: string,
  tipo: 'paciente' | 'nutricionista',
): Promise<{ correo: string; clave: string }> {
  const correo = correoUnico();
  const clave = 'ClaveSegura2026';
  if (tipo === 'paciente') await asegurarCupo(page);
  else await page.goto('/registro?tipo=nutricionista');
  await page.getByRole('radio', { name: tipo === 'paciente' ? /Soy paciente/ : /Soy nutricionista/ }).check();
  await page.getByLabel('Nombre completo', { exact: true }).fill(nombre);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(correo);
  await page.getByLabel('Contraseña', { exact: true }).fill(clave);
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill(clave);
  await page.getByLabel('Fecha de nacimiento', { exact: true }).fill('2000-05-10');
  await page.locator('input[type="file"]').setInputFiles(FOTO_CUERPO);
  await page.getByLabel('Acepto los términos y la política de privacidad').check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect.poll(() => ruta(page)).toBe(tipo === 'paciente' ? '/mi-plan/ficha' : '/perfil');
  return { correo, clave };
}

/** Registra un paciente nuevo con foto y deja la sesión en /mi-plan/ficha. */
export async function registrar(page: Page, nombre: string): Promise<{ correo: string; clave: string }> {
  return registrarCon(page, nombre, 'paciente');
}

/** Llena y guarda la primera ficha (mayor de edad, sin foto salvo que se pase `foto`). Al guardar, la semana gratis empieza sola y se llega a Hoy. */
export async function llenarFicha(page: Page, opciones: { foto?: boolean } = {}) {
  await page.goto('/mi-plan/ficha');
  await expect(page.getByRole('heading', { name: 'Mi ficha', exact: true })).toBeVisible();
  await page.getByLabel('Género', { exact: true }).selectOption('femenino');
  await page.getByLabel('Peso (kg)', { exact: true }).fill('76.5');
  await page.getByLabel('Estatura (cm)', { exact: true }).fill('165');
  if (opciones.foto) {
    // La foto va dentro de «Más datos (opcional)», cerrado al entrar.
    await page.getByRole('button', { name: 'Más datos (opcional)', exact: true }).click();
    await page.locator('#ficha-foto').setInputFiles(FOTO_CUERPO);
    await page.getByLabel('Acepto que mi nutricionista vea esta foto para dar seguimiento a mi estado inicial.', { exact: false }).check();
  }
  await page.getByRole('button', { name: 'Guardar mi ficha', exact: true }).click();
  await expect.poll(() => ruta(page)).toBe('/mi-plan/hoy');
  await expect(page.getByRole('heading', { name: 'Día 1 de 7', exact: true })).toBeVisible();
}

/** Admin: lee y/o cambia las fases y el cupo en Admin → Fases. Devuelve los valores de antes. */
export async function fijarFases(
  page: Page,
  cambios: { phase1?: boolean; phase2?: boolean; phase3?: boolean; patient_limit?: number },
): Promise<{ phase1: boolean; phase2: boolean; phase3: boolean; patient_limit: number }> {
  await ingresar(page, ADMIN.correo, ADMIN.clave);
  await expect.poll(() => ruta(page)).toBe('/perfil');
  await page.goto('/admin/fases');
  const f1 = page.getByRole('checkbox', { name: /Fase 1 · / });
  const f2 = page.getByRole('checkbox', { name: /Fase 2 · / });
  const f3 = page.getByRole('checkbox', { name: /Fase 3 · / });
  const cupo = page.getByLabel('Cupo de pacientes (mientras la fase 3 está apagada)', { exact: true });
  await expect(f2).toBeVisible();
  await expect(cupo).not.toHaveValue('');

  const antes = {
    phase1: await f1.isChecked(),
    phase2: await f2.isChecked(),
    phase3: await f3.isChecked(),
    patient_limit: Number(await cupo.inputValue()),
  };

  const hayCambio =
    (cambios.phase1 !== undefined && cambios.phase1 !== antes.phase1) ||
    (cambios.phase2 !== undefined && cambios.phase2 !== antes.phase2) ||
    (cambios.phase3 !== undefined && cambios.phase3 !== antes.phase3) ||
    (cambios.patient_limit !== undefined && cambios.patient_limit !== antes.patient_limit);

  if (hayCambio) {
    if (cambios.phase1 !== undefined) await f1.setChecked(cambios.phase1);
    if (cambios.phase2 !== undefined) await f2.setChecked(cambios.phase2);
    if (cambios.phase3 !== undefined) await f3.setChecked(cambios.phase3);
    if (cambios.patient_limit !== undefined) await cupo.fill(String(cambios.patient_limit));
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Cambios guardados' })).toBeVisible();
  }
  await salir(page);
  return antes;
}

/**
 * Candado entre procesos: las pruebas que cambian fases o el cupo corren de una en una
 * (los workers de Playwright son procesos separados, así que se usa una carpeta como candado).
 */
const CANDADO = join(tmpdir(), 'activagye-e2e-fases.lock');

/** true mientras este proceso (un worker) tiene el candado: permite anidar sin bloquearse a sí mismo. */
let candadoPropio = false;

export async function conCandadoDeFases<T>(fn: () => Promise<T>): Promise<T> {
  if (candadoPropio) return fn();
  // La espera por el candado no es culpa de la prueba: no cuenta contra su presupuesto de tiempo.
  // El presupuesto se amplía ANTES de esperar (si no, el reloj de la prueba vence mientras espera)
  // y al obtener el candado queda en el original + lo esperado.
  let info: ReturnType<typeof test.info> | undefined;
  try {
    info = test.info();
  } catch {
    // Fuera de una prueba (p. ej. en un script): no hay presupuesto que ajustar.
  }
  const original = info?.timeout ?? 0;
  if (info && original > 0) info.setTimeout(original + 15 * 60_000);
  const inicio = Date.now();
  await tomarCandado();
  if (info && original > 0) info.setTimeout(original + (Date.now() - inicio));
  candadoPropio = true;
  try {
    return await fn();
  } finally {
    candadoPropio = false;
    rmSync(CANDADO, { recursive: true, force: true });
  }
}

async function tomarCandado(): Promise<void> {
  for (;;) {
    try {
      mkdirSync(CANDADO);
      break;
    } catch {
      // Candado huérfano: la carpeta tiene más de 10 min de antigüedad (su dueño murió).
      // Un candado joven se sigue esperando, aunque este proceso lleve mucho esperando.
      try {
        if (Date.now() - statSync(CANDADO).mtimeMs > 600_000) rmSync(CANDADO, { recursive: true, force: true });
      } catch {
        // El candado ya lo soltó su dueño entre el mkdir y el stat: se reintenta.
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

/** Botón de regreso visible en una página de detalle (chat, lugar, paciente, reporte…). */
export async function expectVolver(page: Page) {
  await expect(page.getByRole('link', { name: /Volver/ }).or(page.getByRole('button', { name: /Volver/ })).first()).toBeVisible();
}

/** Página principal cargada: su título se ve. Las páginas principales ya no tienen «Volver» (revisión UX 2026-12-07). */
export async function expectPagina(page: Page) {
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

/**
 * Nutricionista: acepta la solicitud del paciente `nombre` en «Sin asignar».
 * Si el cupo del plan está lleno, pide un plan, el admin lo aprueba y vuelve a aceptar. Deja la página en /nutri/pacientes/:id
 * y devuelve esa ruta.
 */
/**
 * Nutricionista en /nutri/solicitudes: recorre las pestañas Para ti, Sin asignar y Conversaciones
 * hasta ver una fila de `nombre` (una solicitud puede estar en cualquiera según su estado).
 */
export async function verSolicitudEnPestanas(page: Page, nombre: string) {
  await expect(page.getByRole('tab', { name: /^Para ti/ })).toBeVisible();
  await expect.poll(async () => {
    for (const pestana of [/^Para ti/, /^Sin asignar/, /^Conversaciones/]) {
      await page.getByRole('tab', { name: pestana }).click();
      if (await page.getByRole('listitem').filter({ hasText: nombre }).first().isVisible()) return true;
    }
    return false;
  }, { timeout: 15_000 }).toBe(true);
}

export async function aceptarSolicitudDe(page: Page, nombre: string, _stamp: number): Promise<string> {
  await ingresar(page, NUTRI.correo, NUTRI.clave);
  await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
  await page.goto('/nutri/solicitudes');
  await expectPagina(page);
  await page.getByRole('tab', { name: /^Sin asignar/ }).click();
  const fila = page.getByRole('listitem').filter({ hasText: nombre });
  await expect(fila).toBeVisible();

  await fila.getByRole('button', { name: 'Aceptar', exact: true }).click();
  // Con el cupo del plan lleno, el aceptar no abre la ficha y ofrece «Ver mi suscripción».
  const verSuscripcion = page.getByRole('link', { name: 'Ver mi suscripción' });
  await expect.poll(async () => (await ruta(page)).startsWith('/nutri/pacientes/') || (await verSuscripcion.isVisible())).toBe(true);
  if (!(await ruta(page)).startsWith('/nutri/pacientes/')) {
    // La nutricionista pide un plan (Mejorar, Solicitar o Renovar), el admin lo aprueba y vuelve a aceptar.
    await verSuscripcion.click();
    await expect.poll(() => ruta(page)).toBe('/nutri/suscripcion');
    const pedir = page.getByRole('button', { name: /^(Mejorar a este plan|Solicitar este plan|Renovar este plan)$/ }).first();
    await pedir.click();
    await expect(page.getByRole('status').filter({ hasText: 'Tu solicitud quedó registrada' })).toBeVisible();
    await salir(page);
    await aprobarSuscripcionDe(page, NUTRI.correo);
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
    await page.goto('/nutri/solicitudes');
    await expectPagina(page);
    await page.getByRole('tab', { name: /^Sin asignar/ }).click();
    await page.getByRole('listitem').filter({ hasText: nombre }).getByRole('button', { name: 'Aceptar', exact: true }).click();
  }
  await expect.poll(() => ruta(page)).toMatch(/^\/nutri\/pacientes\/.+/);
  return ruta(page);
}

/**
 * Nutricionista: finaliza la atención del paciente en `rutaPaciente` (/nutri/pacientes/:id).
 * Libera el cupo del plan para que las pruebas que siguen puedan aceptar pacientes.
 */
export async function finalizarAtencion(page: Page, rutaPaciente: string) {
  await ingresar(page, NUTRI.correo, NUTRI.clave);
  await expect.poll(() => ruta(page)).toMatch(/^\/(perfil|nutri\/solicitudes)$/);
  await page.goto(rutaPaciente);
  await page.getByRole('tab', { name: 'Ficha', exact: true }).click();
  await page.getByRole('button', { name: 'Finalizar atención', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Finalizar atención', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Finalizar atención', exact: true })).toHaveCount(0);
  await salir(page);
}

/**
 * Paciente: pide el plan por correo y el admin aprueba la solicitud en Admin → Suscripciones.
 * La agenda pagada (plan_days) solo se ve con suscripción activa. Idempotente: si ya está
 * «Suscripción activa», no hace nada.
 * Deja la sesión cerrada.
 */
export async function suscribirPaciente(page: Page, correo: string, clave: string) {
  await ingresar(page, correo, clave);
  await expect.poll(() => ruta(page)).toBe('/perfil');
  await page.goto('/mi-plan/suscripcion');
  const activa = page.getByText('Suscripción activa', { exact: true }).first();
  // Pagos con planes (XB3): elegir plan → continuar al pago → subir comprobante y número.
  const enviada = page.getByRole('status').filter({ hasText: /Tu solicitud (quedó|de suscripción está) registrada|Comprobante enviado/ });
  const pedir = page.getByRole('button', { name: /^Suscribirme al / }).first();
  // Con suscripción activa también salen los botones de otros planes: basta con que una de las tres esté visible.
  await expect(activa.or(enviada).or(pedir).first()).toBeVisible();
  if (await activa.isVisible()) {
    await salir(page);
    return;
  }
  if (!(await enviada.isVisible())) {
    await pedir.click();
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(enviada).toBeVisible();
  }
  await salir(page);
  await aprobarSuscripcionDe(page, correo);
}

/** Admin: aprueba la solicitud de suscripción por correo de esa persona (fila con su correo). Deja la sesión cerrada. */
export async function aprobarSuscripcionDe(page: Page, correo: string) {
  await ingresar(page, ADMIN.correo, ADMIN.clave);
  await expect.poll(() => ruta(page)).toBe('/perfil');
  await page.goto('/admin/suscripciones');
  const solicitud = page.getByRole('listitem').filter({ hasText: correo }).first();
  // Espera a que la lista cargue (si la fila no aparece, falla aquí en vez de no aprobar en silencio).
  await expect(solicitud).toBeVisible({ timeout: 15_000 });
  const aprobar = solicitud.getByRole('button', { name: 'Aprobar', exact: true });
  if ((await aprobar.count()) > 0) {
    await aprobar.click();
    await page.getByRole('button', { name: 'Sí, aprobar', exact: true }).click();
    await expect(aprobar).toHaveCount(0);
  }
  await salir(page);
}

/** Nombre del nutricionista de prueba (semilla de la base local). */
export const NOMBRE_NUTRI_PRUEBA = 'Nutricionista de prueba';

/**
 * Paciente suscrito (sesión iniciada): pide a «Nutricionista de prueba» desde la vitrina de Profesionales,
 * con `mensaje`. Llega a /solicitudes/:id y devuelve esa ruta. Deja la sesión del paciente abierta.
 */
export async function pedirNutricionistaDePrueba(page: Page, mensaje: string): Promise<string> {
  await page.goto('/profesionales');
  // Sin nutricionista elegido, la vitrina está detrás de «Elegir nutricionista». Esperar a que cargue antes de decidir.
  const elegir = page.getByRole('button', { name: 'Elegir nutricionista', exact: true });
  const tarjeta = page.getByRole('article', { name: NOMBRE_NUTRI_PRUEBA });
  await expect(elegir.or(tarjeta).first()).toBeVisible();
  if (await elegir.isVisible()) await elegir.click();
  await expect(tarjeta).toBeVisible();
  await tarjeta.getByRole('button', { name: `Solicitar a ${NOMBRE_NUTRI_PRUEBA}`, exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: `Solicitar a ${NOMBRE_NUTRI_PRUEBA}` });
  await expect(dialogo).toBeVisible();
  await dialogo.getByLabel('Tu mensaje', { exact: true }).fill(mensaje);
  await dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
  await expect.poll(() => ruta(page)).toMatch(/^\/solicitudes\/.+/);
  return ruta(page);
}

/** Elige un día en el calendario del diálogo «Pedir cita» (pasa de mes si hace falta). `iso` = 'AAAA-MM-DD'. */
export async function elegirDiaCita(dialogo: Locator, iso: string) {
  const dia = dialogo.locator(`button[data-date="${iso}"]`);
  for (let i = 0; i < 3 && (await dia.count()) === 0; i++) {
    await dialogo.getByRole('button', { name: 'Mes siguiente', exact: true }).click();
  }
  await dia.click();
  await expect(dialogo.getByText(/^Elegiste: /)).toBeVisible();
}
