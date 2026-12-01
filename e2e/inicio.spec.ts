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
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Psicólogo: ir a Psicología' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toBeVisible();

  await page.goto('/psicologia');
  await expect(page.getByTestId('fase-3-bloqueada')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
});

test('desde el inicio, Nutricionista lleva a Nutrición', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' }).click();
  await expect.poll(() => ruta(page)).toBe('/nutricion');
  await expect(page.getByRole('heading', { level: 1, name: 'Acompañamiento nutricional' })).toBeVisible();
});

test('con la fase 3 encendida: Comenzar → Psicólogo → video → Empezar (portada) → 6 tarjetas → WhatsApp', async ({ page }) => {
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
      await expect(page.locator('article')).toHaveCount(6);
      await expect(page.getByText('Perfiles de demostración', { exact: true })).toBeVisible();

      const primera = page.locator('article').first();
      const nombre = await primera.getAttribute('aria-label');
      expect(nombre).toBeTruthy();
      const whatsapp = primera.getByRole('link', { name: `Contactar a ${nombre} por WhatsApp` });
      await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/);
      await expect(whatsapp).toHaveAttribute('target', '_blank');
    } finally {
      await fijarFases(page, { phase3: antes.phase3 });
    }
  });
});
