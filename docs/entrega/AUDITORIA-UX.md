# Auditoría UX/UI: armonía, móvil y escritorio (2026-12-10)

Revisión de las rutas públicas (/, /lugares, /lugares/<uno>, /deportes, /deportes/<uno>, /nutricion, /psicologia,
/conocenos, /contacto, /guia, /comparar, /ingresar, /registro) a 360, 768 y 1280 px con Playwright, contra el servidor
de desarrollo. Se midió desborde horizontal, elementos que salen del ancho de la pantalla, alturas de secciones y
alturas de botones, y se revisaron capturas de pantalla completa.

## Errores encontrados, de mayor a menor gravedad

| # | Gravedad | Hallazgo | Estado | Dónde |
|---|---|---|---|---|
| 1 | Alta | En /lugares de móvil, el panel de filtros siempre estaba desplegado y ocupaba casi una pantalla completa antes de la lista (la página medía 9.982 px de alto a 360 px). | Corregido: botón «Filtros» en móvil (con `aria-expanded`); en escritorio el panel siempre se ve. | `src/pages/LugaresPage.tsx` (+ prueba en `src/pages/LugaresPage.test.tsx`) |
| 2 | Media | Las secciones de las páginas públicas usaban separaciones verticales distintas (`py-10`, `py-16`, `py-20`, `pb-16 pt-16`, `py-10 md:py-14`), lo que hacía que el ritmo de la página cambiara de una ruta a otra. | Corregido: `py-12 md:py-16` en Inicio, Lugares, Deportes, Conócenos y Guía. El contenedor ya era `mx-auto max-w-6xl px-4` en todas partes. | `src/pages/HomePage.tsx`, `src/pages/LugaresPage.tsx`, `src/pages/DeportesPage.tsx`, `src/pages/ConocenosPage.tsx`, `src/pages/GuiaPage.tsx` |
| 3 | Media | En la captura de escritorio de Inicio aparece un bloque oscuro vacío de unos 800 px entre la portada y «Elige tu servicio». Probablemente es la escena con desplazamiento (las tarjetas se muestran al bajar), pero no se confirmó. | Pendiente de verificar en navegador con desplazamiento real. | `src/pages/HomePage.tsx`, `src/components/home/EscenaInicio.tsx` |
| 4 | Baja | El botón principal de la portada mide 56 px de alto; los demás botones principales, 44 px. | Pendiente (decisión de diseño; no se cambió). | Portada de `src/pages/HomePage.tsx` |
| 5 | Baja | /comparar no tiene encabezado `h1` (la página muestra solo la tabla o el aviso de selección). | Pendiente. | `src/pages/CompararPage.tsx` |
| 6 | Baja | En /lugares/<uno> los mosaicos del mapa Leaflet pasan del ancho del contenedor. No hay desborde de la página: el contenedor los recorta. | Sin cambio. | Mapa de `src/pages/LugarPage.tsx` |

Falsos positivos descartados: el enlace «Saltar al contenido» (solo visible al recibir foco) y los textos
`sr-only` aparecen como elementos fuera de pantalla en la medición, pero no se ven.

Resultado tras las correcciones: ninguna ruta pública tiene desborde horizontal de la página a 360, 768 ni 1280 px.
/psicologia muestra la tarjeta «Próximamente» porque la fase 3 está apagada; es el comportamiento esperado.

## Autenticidad de las fotos

- Las fotos de los lugares son reales, tomadas en Ecuador, con licencia libre y crédito. Están listadas una por una
  en `docs/entrega/CREDITOS-FOTOS-LUGARES.md`.
- Las portadas de deportes tienen su origen y crédito en `docs/entrega/CREDITOS-PORTADAS.md`.
- Video de la portada (`public/video/inicio-portada.mp4`): origen pendiente de confirmar por la dueña; no se
  cambió en esta auditoría.
- No se usaron fotos de Google Maps, Instagram ni Facebook.

## Capturas

- `docs/entrega/auditoria/antes-lugares-360.png`: /lugares a 360 px antes (filtros desplegados).
- `docs/entrega/auditoria/despues-lugares-360.png`: /lugares a 360 px después (filtros plegados en el botón «Filtros»).
