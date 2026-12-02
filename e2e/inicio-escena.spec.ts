import { expect, test, type Locator, type Page } from '@playwright/test';

// Escena de Inicio (ronda 20): la apertura de cine (A) y el video que se convierte en la página (B).
// Las pruebas miden con getComputedStyle (clip-path, opacity) y con el scroll real de la página.
// Las interfaces que usan: `Portada` con `apertura`, y los atributos data-escena="escena|marco|texto|servicios|tarjeta".
// Con reducir movimiento todo queda en su estado final, sin pin; a 360 px no hay scroll horizontal.

const HOY_NAME = 'Vitalidad para tu cuerpo y tu mente';

/** Opacidad efectiva: el producto de la opacidad computada del elemento y la de sus ancestros. */
function opacidadEfectiva(el: Element): number {
  let opacidad = 1;
  for (let e: Element | null = el; e; e = e.parentElement) opacidad *= Number(getComputedStyle(e).opacity);
  return opacidad;
}

/** Un clip-path sin recorte: «none» o un inset(0…) (Chrome lo serializa como inset(0px)). */
function sinRecorte(clip: string): boolean {
  return clip === 'none' || clip.startsWith('inset(0');
}

async function abrirInicio(page: Page) {
  await page.goto('/');
  const titulo = page.getByRole('heading', { level: 1, name: HOY_NAME });
  await expect(titulo).toBeVisible();
  return titulo;
}

async function expectVisibleConOpacidad1(el: Locator) {
  await expect(el).toBeVisible();
  expect(await el.evaluate(opacidadEfectiva)).toBe(1);
}

/** Espera a que el scrub del pin alcance la posición (el scrub de 0,6 s va con retraso). */
async function bajarA(page: Page, y: number) {
  await page.evaluate((pos) => window.scrollTo(0, pos), y);
  await page.waitForTimeout(900);
}

test.describe('apertura de cine (A)', () => {
  test('a los 2 s el título tiene opacidad 1 y el marco no tiene recorte', async ({ page }) => {
    const titulo = await abrirInicio(page);
    await page.waitForTimeout(2000);
    await expectVisibleConOpacidad1(titulo);
    const clip = await page.locator('[data-escena="marco"]').evaluate((el) => getComputedStyle(el).clipPath);
    expect(sinRecorte(clip)).toBe(true);
  });
});

test.describe('escena al bajar (B) · 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('después de medio scroll de pantalla, el marco tiene recorte redondeado', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    await bajarA(page, 400);
    const clip = await page.locator('[data-escena="marco"]').evaluate((el) => getComputedStyle(el).clipPath);
    expect(clip).not.toBe('none');
    expect(clip).toContain('round');
  });

  test('al final, #servicios está visible y la tarjeta de Nutricionista lleva a /nutricion', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    await bajarA(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await expect(page.locator('#servicios')).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' })).toHaveAttribute('href', '/nutricion');
  });

  test('volver a Inicio no deja espacio extra en la página', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    const primera = await page.evaluate(() => document.documentElement.scrollHeight);

    await page.getByRole('link', { name: 'Nutricionista: ir a Nutrición' }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/nutricion');

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: HOY_NAME })).toBeVisible();
    await page.waitForTimeout(1800);
    const vuelta = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(Math.abs(vuelta - primera)).toBeLessThanOrEqual(2);
  });
});

test.describe('360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('Inicio → sin scroll horizontal, también al final de la página', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await bajarA(page, await page.evaluate(() => document.documentElement.scrollHeight));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });

  test('las tarjetas de servicio son visibles y clicables', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    await bajarA(page, await page.evaluate(() => document.documentElement.scrollHeight));
    const tarjetas = page.locator('[data-escena="tarjeta"]');
    const cuantas = await tarjetas.count();
    expect(cuantas).toBeGreaterThan(0);
    for (let i = 0; i < cuantas; i++) {
      const tarjeta = tarjetas.nth(i);
      await expect(tarjeta).toBeVisible();
      await tarjeta.click({ trial: true });
    }
  });
});

test.describe('con reducir movimiento', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('el marco sin recorte, sin pin y todo visible desde la primera medición', async ({ page }) => {
    const titulo = await abrirInicio(page);
    await expectVisibleConOpacidad1(titulo);

    const clip = await page.locator('[data-escena="marco"]').evaluate((el) => getComputedStyle(el).clipPath);
    expect(sinRecorte(clip)).toBe(true);

    // ScrollTrigger deja un .pin-spacer al fijar la portada: con reducir movimiento no debe haber ninguno.
    expect(await page.locator('.pin-spacer').count()).toBe(0);

    await expect(page.locator('#servicios')).toBeVisible();
    const tarjetas = page.locator('[data-escena="tarjeta"]');
    const cuantas = await tarjetas.count();
    expect(cuantas).toBeGreaterThan(0);
    for (let i = 0; i < cuantas; i++) {
      await expectVisibleConOpacidad1(tarjetas.nth(i));
    }
  });
});

test.describe('teclado', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('desde el inicio, Tab llega a «Comenzar» antes que a la primera tarjeta', async ({ page }) => {
    // Se prueba durante la apertura: el foco no espera a la animación.
    await abrirInicio(page);
    let comenzar = -1;
    let tarjeta = -1;
    for (let paso = 0; paso < 25 && (comenzar === -1 || tarjeta === -1); paso++) {
      await page.keyboard.press('Tab');
      const foco = await page.evaluate(() => {
        const el = document.activeElement;
        return {
          boton: el?.tagName === 'BUTTON' && el.textContent?.trim() === 'Comenzar',
          tarjeta: el?.getAttribute('data-escena') === 'tarjeta',
        };
      });
      if (foco.boton && comenzar === -1) comenzar = paso;
      if (foco.tarjeta && tarjeta === -1) tarjeta = paso;
    }
    expect(comenzar).toBeGreaterThanOrEqual(0);
    if (tarjeta !== -1) expect(comenzar).toBeLessThan(tarjeta);
  });
});
