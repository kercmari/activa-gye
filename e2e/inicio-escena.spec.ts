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

/**
 * Lados y radio de un `inset(… round …)` computado. Chrome abrevia el shorthand («inset(9% 5% 9% 5%)» llega como
 * «inset(9% 5% round 28px)»), así que se expande a [arriba, derecha, abajo, izquierda] antes de comparar.
 */
function recorte(clip: string): { lados: number[]; radio: number[] } | null {
  const m = clip.match(/^inset\((.*)\)$/);
  if (!m) return null;
  const [lados = '', radio = ''] = m[1].split(/\s+round\s+/);
  const [t, r = t, b = t, l = r] = lados.trim().split(/\s+/).map(parseFloat);
  return { lados: [t, r, b, l], radio: radio.trim().split(/\s+/).map(parseFloat) };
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

  test('al terminar el pin, el marco tiene el recorte exacto (11 % arriba, 9 % abajo, radio 28 px)', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    // El pin dura 110 % de la pantalla (800 px = 880 px); a partir de ahí la escena ya llegó a su estado final.
    await bajarA(page, 1100);
    const clip = await page.locator('[data-escena="marco"]').evaluate((el) => getComputedStyle(el).clipPath);
    expect(recorte(clip)).toEqual({ lados: [11, 5, 9, 5], radio: [28] });
  });

  test('sin franja vacía: al soltar el pin, el borde superior de #servicios queda por encima del borde inferior del marco', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    await bajarA(page, 880);
    const medidas = await page.evaluate(() => {
      const marco = document.querySelector<HTMLElement>('[data-escena="marco"]');
      const servicios = document.querySelector<HTMLElement>('#servicios');
      if (!marco || !servicios) return null;
      const caja = marco.getBoundingClientRect();
      return { clip: getComputedStyle(marco).clipPath, marcoTop: caja.top, marcoAlto: caja.height, serviciosTop: servicios.getBoundingClientRect().top };
    });
    expect(medidas).not.toBeNull();
    if (!medidas) return;
    // El borde inferior visible es el de la caja menos el inset inferior del recorte (lados[2]).
    const abajo = recorte(medidas.clip)?.lados[2];
    expect(abajo).toBeDefined();
    const bordeInferior = medidas.marcoTop + medidas.marcoAlto * (1 - (abajo ?? 0) / 100);
    expect(medidas.serviciosTop).toBeLessThan(bordeInferior);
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

  test('al terminar la portada, el marco tiene el recorte móvil exacto (6 %, radio 24 px)', async ({ page }) => {
    await abrirInicio(page);
    await page.waitForTimeout(1800);
    // Sin pin: la escena móvil va de «arriba de la portada» a «abajo de la portada».
    const alto = await page.evaluate(() => document.querySelector<HTMLElement>('[data-escena="escena"] > section')?.offsetHeight ?? 0);
    expect(alto).toBeGreaterThan(0);
    // Un poco más allá del final: la escena ya está clavada en su estado final (sin el residuo del scrub).
    await bajarA(page, alto + 60);
    const clip = await page.locator('[data-escena="marco"]').evaluate((el) => getComputedStyle(el).clipPath);
    // GSAP interpola el string y redondea a 4 decimales (23.9999 px): se compara con tolerancia de 0,1.
    const r = recorte(clip);
    expect(r).not.toBeNull();
    if (!r) return;
    expect(r.lados).toHaveLength(4);
    [6, 5, 6, 5].forEach((v, i) => expect(r.lados[i]).toBeCloseTo(v, 1));
    expect(r.radio).toHaveLength(1);
    expect(r.radio[0]).toBeCloseTo(24, 1);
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
