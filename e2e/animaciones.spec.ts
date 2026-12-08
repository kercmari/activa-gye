import { expect, test, type Locator, type Page } from '@playwright/test';
import { conCandadoDeFases, ingresar, PACIENTE, ruta } from './helpers';

// Movimiento de las portadas (ronda 19). Las animaciones solo cambian CÓMO aparecen las cosas:
// a los 1,5 s el título y el botón principal ya se ven; con «reducir movimiento» todo queda en su
// estado final; a 360 px no hay scroll horizontal; y los videos de portada son los de siempre.
// Psicología depende de la fase 3: se prueba solo con ella encendida (sin cambiar fases) y, si está
// apagada, la prueba se salta con motivo explícito.

interface Portada {
  ruta: string;
  /** Nombre accesible del h1 de hoy. */
  titulo: string;
  /** Botón principal de la portada. */
  boton: string;
  /** Archivo de video de fondo, si la portada tiene video. */
  video?: string;
  /** true si la página depende de la fase 3 (Psicología). */
  fase3?: boolean;
}

const PORTADAS: Portada[] = [
  { ruta: '/', titulo: 'Vitalidad para tu cuerpo y tu mente', boton: 'Comenzar', video: '/video/inicio-portada.mp4' },
  { ruta: '/nutricion', titulo: 'Acompañamiento nutricional', boton: 'Empezar mi semana gratis', video: '/video/nutricion-portada.mp4' },
  { ruta: '/psicologia', titulo: 'Tu bienestar emocional también cuenta', boton: 'Crear mi cuenta', video: '/video/psicologia-portada.mp4', fase3: true },
  { ruta: '/deportes', titulo: 'Encuentra tu espacio, activa tu pasión.', boton: 'Explorar lugares' },
];

/** Opacidad efectiva: el producto de la opacidad computada del elemento y la de sus ancestros. */
function opacidadEfectiva(el: Element): number {
  let opacidad = 1;
  for (let e: Element | null = el; e; e = e.parentElement) opacidad *= Number(getComputedStyle(e).opacity);
  return opacidad;
}

/**
 * Abre la portada y espera a que aparezca. Si es Psicología y la fase 3 está apagada, salta la prueba
 * con motivo (la página muestra el candado en vez de la portada).
 */
async function abrirPortada(page: Page, p: Portada) {
  await page.goto(p.ruta);
  const titulo = page.getByRole('heading', { level: 1, name: p.titulo });
  if (p.fase3) {
    const bloqueada = page.getByTestId('fase-3-bloqueada');
    await expect(bloqueada.or(titulo)).toBeVisible();
    test.skip(await bloqueada.isVisible(), 'La fase 3 está apagada en la base local: Psicología solo se prueba con ella encendida (no se cambian las fases aquí).');
  }
  await expect(titulo).toBeVisible();
  return titulo;
}

async function expectVisibleConOpacidad1(el: Locator) {
  await expect(el).toBeVisible();
  expect(await el.evaluate(opacidadEfectiva)).toBe(1);
}

test.describe('portadas: a los 1,5 s el título y el botón principal se ven', () => {
  for (const p of PORTADAS) {
    test(`${p.ruta} → título y «${p.boton}» con opacidad 1 a los 1,5 s`, async ({ page }) => {
      await conCandadoDeFases(async () => {
        const titulo = await abrirPortada(page, p);
        await page.waitForTimeout(1500);
        await expectVisibleConOpacidad1(titulo);
        await expectVisibleConOpacidad1(page.getByRole('button', { name: p.boton, exact: true }).or(page.getByRole('link', { name: p.boton, exact: true })).first());
      });
    });
  }
});

test.describe('con reducir movimiento', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const p of PORTADAS) {
    test(`${p.ruta} → el título tiene opacidad 1 desde la primera medición y sin transform`, async ({ page }) => {
      await conCandadoDeFases(async () => {
        const titulo = await abrirPortada(page, p);
        const medicion = await titulo.evaluate((el) => ({
          opacidad: (() => {
            let o = 1;
            for (let e: Element | null = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
            return o;
          })(),
          transform: getComputedStyle(el).transform,
        }));
        expect(medicion.opacidad).toBe(1);
        expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(medicion.transform);
      });
    });
  }
});

test.describe('360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  for (const p of PORTADAS) {
    test(`${p.ruta} → sin scroll horizontal`, async ({ page }) => {
      await conCandadoDeFases(async () => {
        await abrirPortada(page, p);
        const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(ancho).toBeLessThanOrEqual(360);
      });
    });
  }

  test('/mi-plan/ficha con un paciente de prueba → sin scroll horizontal', async ({ page }) => {
    await ingresar(page, PACIENTE.correo, PACIENTE.clave);
    await expect.poll(() => ruta(page)).toBe('/perfil');
    await page.goto('/mi-plan/ficha');
    await expect(page.getByRole('heading', { name: /Mi ficha inicial|Mi ficha/ }).first()).toBeVisible();
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(ancho).toBeLessThanOrEqual(360);
  });
});

test.describe('videos de portada', () => {
  for (const p of PORTADAS.filter((x) => x.video)) {
    test(`${p.ruta} → el video de fondo es ${p.video}`, async ({ page }) => {
      await conCandadoDeFases(async () => {
        await abrirPortada(page, p);
        await expect(page.locator('[data-portada="medio"] video')).toHaveAttribute('src', p.video!);
      });
    });
  }
});
