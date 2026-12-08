import { expect, test } from '@playwright/test';
import { expectPagina, ingresar, PACIENTE, ruta } from './helpers';

// La guía antigua (/nutricion/nueva y las solicitudes de guía) se retiró.
// /nutricion queda como página informativa y el flujo nuevo vive en /mi-plan/ficha.
test('/nutricion va al grano: «Empezar mi semana gratis» lleva a Hoy, que pide la ficha si falta; la ruta vieja ya no existe', async ({ page }) => {
  await ingresar(page, PACIENTE.correo, PACIENTE.clave);
  await expect.poll(() => ruta(page)).toBe('/perfil');

  await page.goto('/nutricion');
  await expect(page.getByRole('link', { name: 'Empezar mi semana gratis', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Empezar mi semana gratis', exact: true }).click();
  await expect.poll(() => ruta(page)).toBe('/mi-plan/hoy');
  await expectPagina(page);

  await page.goto('/nutricion/nueva');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
});
