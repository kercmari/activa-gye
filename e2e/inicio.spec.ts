import { expect, test } from '@playwright/test';
import { ruta } from './helpers';

// Inicio «Vitalidad» (/) → Comenzar → servicios → Psicología (demo) y Nutrición.
// Pruebas públicas: sin sesión y sin base de datos ni fases.

test('el inicio muestra la portada Vitalidad', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Vitalidad para tu cuerpo y tu mente' })).toBeVisible();
});

test('Comenzar baja a los servicios', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click();
  await expect(page.locator('#servicios')).toBeInViewport();
});

test('desde el inicio, Psicólogo lleva a Psicología', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click();
  await page.getByRole('link', { name: 'Psicólogo: ir a Psicología' }).click();
  await expect.poll(() => ruta(page)).toBe('/psicologia');
});

test('Psicología: video silenciado con su portada y el botón Empezar', async ({ page }) => {
  await page.goto('/psicologia');
  const video = page.locator('video');
  await expect(video).toHaveAttribute('src', '/video/psicologia-portada.mp4');
  await expect(video).toHaveJSProperty('muted', true);
  await expect(page.getByRole('button', { name: 'Empezar', exact: true })).toBeVisible();
});

test('Psicología: sin Empezar no hay tarjetas; con Empezar aparecen seis con la etiqueta de demostración', async ({ page }) => {
  await page.goto('/psicologia');
  await expect(page.locator('article')).toHaveCount(0);
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await expect(page.locator('article')).toHaveCount(6);
  await expect(page.getByText('Perfiles de demostración', { exact: true })).toBeVisible();
});

test('cada psicólogo tiene Contactar y lleva a /contacto', async ({ page }) => {
  await page.goto('/psicologia');
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  const primera = page.locator('article').first();
  const nombre = await primera.getAttribute('aria-label');
  expect(nombre).toBeTruthy();
  await primera.getByRole('link', { name: `Contactar a ${nombre}` }).click();
  await expect.poll(() => ruta(page)).toBe('/contacto');
});

test('desde el inicio, Nutricionista lleva a Nutrición', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' }).click();
  await expect.poll(() => ruta(page)).toBe('/nutricion');
  await expect(page.getByRole('heading', { level: 1, name: 'Acompañamiento nutricional' })).toBeVisible();
});
