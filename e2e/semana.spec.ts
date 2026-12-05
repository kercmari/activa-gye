import { expect, test, type Page } from '@playwright/test';
import {
  conCandadoDeFases,
  fijarFases,
  ingresar,
  llenarFicha,
  NOMBRE_NUTRI_PRUEBA,
  NUTRI,
  pedirNutricionistaDePrueba,
  registrar,
  ruta,
  salir,
  suscribirPaciente,
} from './helpers';

// Semana gratis de punta a punta: registro → ficha → Día 1 → chequeo → Agenda (candado y muro) →
// condiciones de salud (sin plan automático) → cuenta con la semana completa → suscripción → nutricionista.
// Cada prueba va dentro del candado de fases porque registra pacientes y puede cambiar el cupo.
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const SEMANA_DEMO = { correo: 'semana@activagye.test', clave: 'ActivaSemana2026!' };

test.afterAll(async ({ browser }) => {
  const page = await browser.newPage();
  await conCandadoDeFases(() => fijarFases(page, { phase1: true, phase2: false, phase3: false }));
  await page.close();
});

/** Etiqueta de una celda del calendario de la Agenda: «d de mes de año». */
function etiquetaDia(diasDesdeHoy: number): string {
  const d = new Date();
  d.setDate(d.getDate() + diasDesdeHoy);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

/** Agenda: abre la celda del día (desplaza el mes si hace falta). */
async function abrirDiaAgenda(page: Page, diasDesdeHoy: number) {
  await page.goto('/mi-plan/agenda');
  // Espera el calendario ya cargado antes de decidir si hay que cambiar de mes.
  const siguiente = page.getByRole('button', { name: 'Mes siguiente', exact: true }).first();
  await expect(siguiente).toBeVisible();
  const celda = page.getByRole('button', { name: etiquetaDia(diasDesdeHoy), exact: true }).first();
  for (let i = 0; i < 2 && !(await celda.isVisible()); i++) {
    await siguiente.click();
  }
  await celda.click();
}

test('registro → ficha → semana gratis → Día 1 → chequeo → Agenda con candado y fin de la semana gratis', async ({ page }) => {
  await conCandadoDeFases(async () => {
    await fijarFases(page, { phase1: true, phase2: false, phase3: false });

    // 1. Registro nuevo y ficha sin condiciones de salud.
    await registrar(page, 'Paciente Semana E2E');
    await llenarFicha(page);
    await expect(page.getByRole('link', { name: 'Ver mi semana gratis', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Ver mi semana gratis', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe('/mi-plan/hoy');

    // 2. La semana se genera al tocar el botón y Hoy muestra el Día 1 con sus ítems.
    await page.getByRole('button', { name: 'Generar mi semana gratis', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Día 1 de 7', exact: true })).toBeVisible();
    const items = page.getByRole('checkbox');
    const total = await items.count();
    expect(total).toBeGreaterThan(0);

    // 3. Marcar la mitad de los ítems (redondeo hacia arriba) y guardar el registro de hoy.
    const minimo = Math.ceil(total / 2);
    for (let i = 0; i < minimo; i++) {
      // El cambio se guarda en el servidor: esperamos a que la casilla quede marcada.
      await items.nth(i).click();
      await expect(items.nth(i)).toBeChecked();
    }
    await page.getByRole('button', { name: '4 de 5, Bien', exact: true }).click();
    await page.getByRole('button', { name: 'Guardar mi registro de hoy', exact: true }).click();
    await expect(page.getByText('Registro de hoy guardado')).toBeVisible();
    // El Día 1 ya cumple: el recuadro verde dice el texto exacto del diseño (con datos reales de la base).
    await expect(
      page.getByText('¡Día 1 completado! El Día 2 se abre mañana al comenzar el día (00:00, hora de Guayaquil).', { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Día 1', level: 2 }).first()).toBeVisible();
    await expect(page.getByText('Vuelve mañana:', { exact: false })).toHaveCount(0);

    // 4. Agenda: Día 1 con ítems, Día 2 con candado, un día 8 o más con el aviso de fin.
    await abrirDiaAgenda(page, 0);
    await expect(page.getByText(/^[1-9]\d* actividades?$/).first()).toBeVisible();
    await abrirDiaAgenda(page, 1);
    await expect(page.getByText('Este día se abre cuando completes el anterior')).toBeVisible();
    await abrirDiaAgenda(page, 7);
    // Fase 2 apagada: el día 8 no muestra «Próximamente», solo dice que la semana gratis terminó.
    await expect(page.getByText('Tu semana gratis terminó en el día 7.')).toBeVisible();
    await expect(page.getByTestId('paywall-proximamente')).toHaveCount(0);
    await salir(page);
  });
});

test('paciente en Hoy: «Guía de hoy» en el registro, despliega un consejo y «Ver toda la guía» abre /guia', async ({ page }) => {
  await conCandadoDeFases(async () => {
    await fijarFases(page, { phase1: true, phase2: false, phase3: false });
    await registrar(page, 'Paciente Guia Hoy E2E');
    await llenarFicha(page);
    await page.getByRole('link', { name: 'Ver mi semana gratis', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe('/mi-plan/hoy');
    await page.getByRole('button', { name: 'Generar mi semana gratis', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Día 1 de 7', exact: true })).toBeVisible();

    // La guía va dentro del registro diario de Hoy, con el día del plan en el encabezado.
    await expect(page.getByText(/^Guía de hoy · Día \d+$/)).toBeVisible();
    await expect(page.getByText('Contenido general; no reemplaza a tu nutricionista.', { exact: false })).toBeVisible();

    // Despliega el consejo: el botón queda expandido y su detalle se muestra.
    const ver = page.getByRole('button', { name: 'Ver consejo', exact: true }).first();
    await ver.click();
    await expect(ver).toHaveAttribute('aria-expanded', 'true');
    const detalle = page.locator(`[id="${await ver.getAttribute('aria-controls')}"]`);
    await expect(detalle).toBeVisible();

    // «Ver toda la guía» lleva a la guía pública.
    await page.getByRole('link', { name: 'Ver toda la guía', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe('/guia');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await salir(page);
  });
});

test('ficha con Diabetes: recibe su semana gratis (migración 19, sin aviso a la nutricionista)', async ({ page }) => {
  await conCandadoDeFases(async () => {
    await fijarFases(page, { phase1: true, phase2: false, phase3: false });
    await registrar(page, 'Paciente Diabetes E2E');
    await page.goto('/mi-panel?tab=ficha');
    await page.getByLabel('Género', { exact: true }).selectOption('femenino');
    await page.getByLabel('Peso (kg)', { exact: true }).fill('76.5');
    await page.getByLabel('Estatura (cm)', { exact: true }).fill('165');
    await page.getByRole('checkbox', { name: 'Diabetes', exact: true }).check();
    await page.getByRole('button', { name: 'Guardar mi ficha', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Ficha guardada' })).toBeVisible();

    await page.goto('/mi-plan/hoy');
    await page.getByRole('button', { name: 'Generar mi semana gratis', exact: true }).click();
    // La condición de salud ya no bloquea la semana gratis: se genera el día 1 de 7 y no hay aviso a la nutricionista.
    await expect(page.getByRole('heading', { name: 'Día 1 de 7' })).toBeVisible();
    await expect(page.getByText('Por tu condición de salud', { exact: false })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Pedir atención a una nutricionista', exact: true })).toHaveCount(0);
    await salir(page);
  });
});

test('cuenta con semana completada: muro de suscripción, pago y solicitud para la nutricionista', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'Flujo de pago completo: se prueba una vez en escritorio.');
  await conCandadoDeFases(async () => {
    await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 1. Semana completada: Hoy lo dice y ofrece suscribirse.
    await ingresar(page, SEMANA_DEMO.correo, SEMANA_DEMO.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-plan/hoy');
    await expect(page.getByRole('heading', { name: '¡Semana completada!', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Suscribirme para seguir', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe('/mi-plan/suscripcion');

    // 2 y 3. Pide el plan por correo y el admin lo aprueba (si ya está activa, no se repite).
    await salir(page);
    await suscribirPaciente(page, SEMANA_DEMO.correo, SEMANA_DEMO.clave);

    // 3b. La paciente pide nutricionista (si aún no hay una solicitud pendiente).
    await ingresar(page, SEMANA_DEMO.correo, SEMANA_DEMO.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-panel?tab=profesionales');
    const pedirNutri = page.getByRole('button', { name: `Solicitar a ${NOMBRE_NUTRI_PRUEBA}`, exact: true });
    const enviada = page.getByText(/Solicitud enviada|esperando a un nutricionista/).first();
    // Tras el pago pueden verse las dos cosas a la vez (la espera de la bolsa y la vitrina): basta una.
    await expect(pedirNutri.or(enviada).first()).toBeVisible();
    if (await pedirNutri.isVisible()) {
      await pedirNutricionistaDePrueba(page, 'Quiero comenzar mi plan de semana gratis.');
    }
    await salir(page);

    // 4. La nutricionista ve la solicitud de la paciente de la semana demo.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/nutri/solicitudes');
    await expect(page.getByRole('listitem').filter({ hasText: 'Paciente semana demo' }).first()).toBeVisible();
    await salir(page);
  });
});
