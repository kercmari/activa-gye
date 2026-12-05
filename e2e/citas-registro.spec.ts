import { expect, test, type Page } from '@playwright/test';
import {
  ADMIN,
  COMPROBANTE,
  FOTO_CUERPO,
  NUTRI,
  aprobarSuscripcionDe,
  conCandadoDeFases,
  correoUnico,
  fijarFases,
  finalizarAtencion,
  ingresar,
  registrar,
  ruta,
  salir,
} from './helpers';

// Citas con el nutricionista asignado, acceso ajeno a una cita, registro «Soy psicólogo» y la
// fase 3 apagada. Cada paso cambia solo lo que necesita y al final deja las fases como estaban.
// Los correos y nombres son únicos (cada corrida usa su propio paciente y su propio psicólogo).

test.describe.configure({ mode: 'serial' });
test.setTimeout(420_000);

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

/** Fecha dentro de `dias` días con el formato del campo «Día preferido» (AAAA-MM-DD, hora local). */
function fechaEn(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Nutricionista: abre la cita `rutaCita` desde /nutri/citas (la tarjeta del paciente) y la rechaza con un mensaje. */
async function rechazarDesdeNutri(page: Page, nombrePaciente: string, rutaCita: string, motivo: string) {
  await ingresar(page, NUTRI.correo, NUTRI.clave);
  await expect.poll(() => ruta(page)).toBe('/perfil');
  await page.goto('/nutri/citas');
  const tarjeta = page.getByRole('listitem').filter({ hasText: nombrePaciente });
  await expect(tarjeta).toBeVisible({ timeout: 15_000 });
  await tarjeta.getByRole('link', { name: 'Abrir chat', exact: true }).click();
  await expect.poll(() => ruta(page)).toBe(rutaCita);

  await page.getByRole('button', { name: 'Rechazar', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Rechazar cita' })).toBeVisible();
  await page.getByLabel('Motivo o mensaje para tu paciente', { exact: true }).fill(motivo);
  await page.getByRole('button', { name: 'Confirmar rechazo', exact: true }).click();

  // El chat queda cerrado: no hay campo para escribir y se ve el aviso.
  await expect(page.getByText('Esta conversación está cerrada.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Escribe un mensaje', { exact: true })).toHaveCount(0);
  await expect(page.getByText(motivo, { exact: false }).first()).toBeVisible();
}

test('citas y registro: nutricionista rechaza con mensaje → tercero sin acceso → «Soy psicólogo» → admin aprueba → fase 3 apagada', async ({ page }) => {
  let rutaPaciente = '';
  await conCandadoDeFases(async () => {
    const stamp = Date.now();
    const nombrePaciente = `Paciente Citas ${stamp}`;
    const mensajeCita = `Quiero revisar mi plan de comidas ${stamp}`;
    const motivoRechazo = `No atiendo esta semana, escríbeme el martes ${stamp}`;

    // 0. Admin enciende la fase 2 (nutrición) y apaga la 3 mientras el paciente se suscribe.
    fasesAntes = await fijarFases(page, { phase1: true, phase2: true, phase3: false });

    // 4a. Paciente nuevo se suscribe con el Plan básico y elige «Nutricionista de prueba».
    const paciente = await registrar(page, nombrePaciente);
    await page.goto('/mi-panel?tab=pagos');
    await page.locator('li').filter({ hasText: 'Plan básico' }).getByRole('button', { name: /^Suscribirme al / }).click();
    await expect(page.getByRole('heading', { name: 'Elige tu nutricionista' })).toBeVisible();
    const tarjetaNutri = page.locator('label').filter({ hasText: 'Nutricionista de prueba' });
    await tarjetaNutri.scrollIntoViewIfNeeded();
    await tarjetaNutri.click();
    await page.getByRole('button', { name: 'Continuar al pago', exact: true }).click();
    await page.getByLabel('Foto o PDF del comprobante', { exact: true }).setInputFiles(COMPROBANTE);
    await page.getByLabel('Número de comprobante', { exact: true }).fill(`TRF-CIT-${stamp}`);
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Comprobante enviado' })).toBeVisible();
    await salir(page);

    // El admin aprueba la suscripción: el nutricionista queda asignado.
    await aprobarSuscripcionDe(page, paciente.correo);

    // 4b. El paciente pide una cita con su nutricionista asignado.
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-panel?tab=nutricionista');
    await expect(page.getByRole('heading', { name: 'Nutricionista de prueba' })).toBeVisible();
    await page.getByRole('button', { name: 'Agendar cita con tu nutricionista', exact: true }).click();
    const dialogo = page.getByRole('dialog', { name: 'Pedir cita con Nutricionista de prueba' });
    await expect(dialogo).toBeVisible();
    await dialogo.getByLabel('Día preferido', { exact: true }).fill(fechaEn(3));
    await dialogo.getByLabel('Mensaje', { exact: true }).fill(mensajeCita);
    await dialogo.getByRole('button', { name: 'Enviar solicitud', exact: true }).click();
    await expect.poll(() => ruta(page)).toMatch(/^\/citas\/.+/);
    const rutaCita = await ruta(page);
    await expect(page.getByText(mensajeCita, { exact: true })).toBeVisible();
    await salir(page);

    // 4c. El nutricionista asignado rechaza la cita con un mensaje: el chat queda cerrado.
    await rechazarDesdeNutri(page, nombrePaciente, rutaCita, motivoRechazo);
    await salir(page);

    // El paciente ve la cita rechazada, el motivo y el chat cerrado.
    await ingresar(page, paciente.correo, paciente.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto(rutaCita);
    await expect(page.getByText('Rechazada', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(motivoRechazo, { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Esta conversación está cerrada.', { exact: true })).toBeVisible();
    await salir(page);

    // Ruta del paciente en el tablero del nutricionista, para liberar su cupo al final.
    await ingresar(page, NUTRI.correo, NUTRI.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/nutri/pacientes');
    await page.getByRole('listitem').filter({ hasText: nombrePaciente }).getByRole('link', { name: 'Ver ficha' }).click();
    await expect.poll(() => ruta(page)).toMatch(/^\/nutri\/pacientes\/.+/);
    rutaPaciente = await ruta(page);
    await salir(page);

    // 5. Un tercero (otro paciente) abre la cita ajena y ve «No tienes acceso».
    await registrar(page, `Tercero Citas ${stamp}`);
    await page.goto(rutaCita);
    await expect(page.getByText('No tienes acceso', { exact: false }).first()).toBeVisible();
    await expect(page.getByText(mensajeCita, { exact: true })).toHaveCount(0);
    await salir(page);

    // 6. Registro «Soy psicólogo» con la fase 3 encendida: queda pendiente y la admin lo aprueba.
    await fijarFases(page, { phase3: true });
    const correoPsicologo = correoUnico();
    const nombrePsicologo = `Psicologo Citas ${stamp}`;
    await page.goto('/registro?tipo=psicologo');
    await expect(page.getByRole('radio', { name: /Soy psicólogo/ })).toBeChecked();
    await page.getByLabel('Nombre completo', { exact: true }).fill(nombrePsicologo);
    await page.getByLabel('Correo electrónico', { exact: true }).fill(correoPsicologo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveSegura2026');
    await page.getByLabel('Confirmar contraseña', { exact: true }).fill('ClaveSegura2026');
    await page.getByLabel('Fecha de nacimiento', { exact: true }).fill('1990-03-15');
    await page.getByLabel('Especialidad', { exact: true }).fill('Psicología clínica');
    await page.getByLabel('Años de experiencia', { exact: true }).fill('4');
    await page.locator('input[type="file"]').setInputFiles(FOTO_CUERPO);
    await page.getByLabel('Acepto los términos y la política de privacidad').check();
    await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await salir(page);

    // La admin ve al psicólogo en «Profesionales por aprobar» y lo aprueba.
    await ingresar(page, ADMIN.correo, ADMIN.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/admin/aprobaciones');
    await expect(page.getByRole('heading', { name: 'Profesionales por aprobar', exact: true })).toBeVisible();
    const pendiente = page.getByRole('listitem').filter({ hasText: correoPsicologo }).first();
    await expect(pendiente).toBeVisible({ timeout: 15_000 });
    await expect(pendiente.getByText(/Psicólogo/)).toBeVisible();
    await pendiente.getByRole('button', { name: 'Aprobar', exact: true }).click();
    await page.getByRole('button', { name: 'Sí, aprobar', exact: true }).click();
    await expect(pendiente.getByRole('button', { name: 'Aprobar', exact: true })).toHaveCount(0);
    await salir(page);

    // 7. Con la fase 3 apagada no hay «Soy psicólogo» ni psicólogos en la vitrina.
    await fijarFases(page, { phase3: false });

    await page.goto('/registro');
    await expect(page.getByRole('radio', { name: /Soy paciente/ })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Soy psicólogo/ })).toHaveCount(0);
    await page.goto('/registro?tipo=psicologo');
    await expect(page.getByRole('radio', { name: /Soy psicólogo/ })).toHaveCount(0);
    await expect(page.getByRole('radio', { name: /Soy paciente/ })).toBeChecked();

    await page.goto('/psicologia');
    await expect(page.getByTestId('fase-3-bloqueada')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Agendar cita', exact: true })).toHaveCount(0);
    await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
  });

  // Libera el cupo del nutricionista para las pruebas que siguen (fuera del candado: no toca fases).
  await finalizarAtencion(page, rutaPaciente);
});
