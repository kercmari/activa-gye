import { expect, test } from '@playwright/test';
import { conCandadoDeFases, fijarFases, ruta } from './helpers';

// Inicio «Vitalidad» (/) → Comenzar → servicios → Psicología (demo, con la fase 3) y Nutrición.
// Pruebas públicas: sin sesión. Las que encienden la fase 3 usan el candado y la dejan como estaba.

test('el inicio muestra la portada Vitalidad', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeVisible();
});

test('Comenzar baja a los servicios', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click();
  await expect(page.locator('#servicios')).toBeInViewport();
});

test('con la fase 3 apagada, el inicio no muestra Psicólogo y /psicologia muestra el candado', async ({ page }) => {
  // Con el candado: otra prueba no puede encender la fase 3 a mitad de esta.
  await conCandadoDeFases(async () => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Psicólogo: ir a Psicología' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toBeVisible();

    await page.goto('/psicologia');
    await expect(page.getByTestId('fase-3-bloqueada')).toBeVisible();
    await expect(page.locator('video')).toHaveCount(0);
  });
});

test('desde el inicio, Nutricionista lleva a Nutrición', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' }).click();
  await expect.poll(() => ruta(page)).toBe('/nutricion');
  await expect(page.getByRole('heading', { level: 1, name: 'Acompañamiento nutricional' })).toBeVisible();
});

test('con la fase 3 encendida: Comenzar → Psicólogo → video → Empezar (portada) → tarjetas, sin WhatsApp', async ({ page }) => {
  await conCandadoDeFases(async () => {
    const antes = await fijarFases(page, { phase3: true });
    try {
      await page.goto('/');
      await page.getByRole('button', { name: 'Comenzar', exact: true }).click();
      await page.getByRole('link', { name: 'Psicólogo: ir a Psicología' }).click();
      await expect.poll(() => ruta(page)).toBe('/psicologia');

      const video = page.locator('video');
      await expect(video).toHaveAttribute('src', '/video/psicologia-portada.mp4');
      await expect(video).toHaveJSProperty('muted', true);

      await page.getByRole('button', { name: 'Empezar', exact: true }).click();
      await expect(page.locator('#psicologos')).toBeInViewport();
      // Con el psicólogo aprobado, la vitrina muestra los psicólogos reales (ya no los de demostración) y sin WhatsApp.
      await expect(page.getByRole('article', { name: 'Psicología de prueba' })).toBeVisible();
      await expect(page.getByText('Perfiles de demostración', { exact: true })).toHaveCount(0);
      await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
    } finally {
      await fijarFases(page, { phase3: antes.phase3 });
    }
  });
});
