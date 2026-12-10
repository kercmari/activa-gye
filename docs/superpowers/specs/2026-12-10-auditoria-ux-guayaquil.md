# Auditoría UX/UI — armonía, móvil = escritorio, contenido real de Guayaquil (2026-12-10)

Pedido de la dueña: una evaluación técnica observó cortes, contenedores desalineados, desbordes, bloques en blanco,
móvil distinto a escritorio, fotos genéricas, y pidió integrar video y galerías reales de Guayaquil. «Recuerda tener
armonía en todo». La sugerencia de UI va en Contáctanos o abajo de todo.

Reglas fijas: todo gratis, sin IA en el producto; fotos SOLO reales, tomadas en Ecuador, con licencia libre y crédito
(nunca inventar ni usar fotos de Google Maps/Instagram/Facebook); no instalar dependencias; no leer `.env*`; no push ni
deploy; commits como kercmari SIN línea Co-Authored-By; tests de Vitest y Playwright existentes deben seguir pasando
(actualízalos si cambias un texto que prueban). Tailwind v4 con las clases que ya usa el proyecto (no CSS suelto nuevo
salvo en src/index.css si hace falta un token compartido).

## Parte A — Contacto con «sugerencia de diseño» + galería «Guayaquil en movimiento»
1. `src/components/ContactForm.tsx`: arriba del formulario, 3 botones de tema (tipo píldora, role radiogroup accesible):
   «Consulta», «Sugerencia», «Idea para la página (diseño)». Al elegir uno se rellena «Asunto» si está vacío o si
   tenía otro tema. El panel azul dice «¿Tienes una consulta, sugerencia o idea de diseño?». Formulario compacto como
   el resto (TextArea rows=4, gap-4, padding p-6 md:p-8). En móvil el panel azul se vuelve una franja corta (sin la
   lista de 3 ítems o con ella en fila), para que el formulario se vea sin mucho scroll.
2. Nueva sección `src/components/home/GaleriaGuayaquil.tsx` al final de Inicio (antes del pie / del formulario de
   contacto si lo hay): título «Guayaquil en movimiento», un video corto (usa `public/video/inicio-portada.mp4` con
   `poster` = su .jpg, `preload="none"`, `muted playsInline controls`, aspect-video, sin autoplay) y una galería de
   6–8 fotos reales de lugares de Guayaquil tomadas de los lugares publicados con `photo_credit.kind === 'lugar'`
   (consulta el repo de datos existente; si no hay forma simple, usa una lista fija de 6–8 `photo_url` + crédito
   copiados de `supabase/migrations/20261210000041_lugares_50_sin_repetidas.sql` cuyo kind sea 'lugar' y cuyo
   lugar esté en Guayaquil). Cada foto: `loading="lazy"`, aspect fijo (4/3), object-cover, pie con nombre y crédito
   corto (autor · licencia) y enlace al lugar. Grid: 2 columnas móvil, 3–4 escritorio, mismo radio y sombra que las
   tarjetas del sitio. Sin carrusel automático.
3. Test de Vitest para cada componente (temas rellenan asunto; galería muestra N fotos con crédito y video con poster
   y preload none).

## Parte B — Auditoría visual y correcciones de armonía
1. Con Playwright (el proyecto ya lo tiene; levanta el dev server como hacen los e2e) toma capturas de las rutas
   públicas (/, /lugares, /lugares/<uno>, /deportes, /deportes/<uno>, /nutricion, /psicologia, /conocenos, /contacto,
   /guia, /comparar, /ingresar, /registro) a 360, 768 y 1280 px. Busca: desborde horizontal
   (scrollWidth > clientWidth), textos cortados, contenedores con anchos/márgenes distintos, bloques en blanco grandes,
   secciones que en móvil cambian de orden o desaparecen respecto a escritorio, botones de tamaños distintos.
2. Corrige lo que encuentres unificando: contenedor `mx-auto max-w-6xl px-4`, separación vertical de secciones
   `py-12 md:py-16`, radios `rounded-2xl`/`rounded-[1.75rem]` según el patrón existente, títulos de sección con la
   misma clase. No rediseñes páginas enteras: ajustes mínimos y coherentes.
3. En /lugares móvil: los filtros se pliegan en un botón «Filtros» (abierto en escritorio).
4. Escribe `docs/entrega/AUDITORIA-UX.md` (español, para la evaluadora): errores encontrados de mayor a menor gravedad,
   qué se corrigió y dónde (archivo), qué queda pendiente; sección de autenticidad de fotos (todas reales de Ecuador
   con crédito en docs/entrega/CREDITOS-FOTOS-LUGARES.md; portadas de deportes y videos: indicar su origen).
   Guarda 2–3 capturas antes/después en docs/entrega/auditoria/ (png, ≤ 300 KB cada una).
5. No toques ContactForm.tsx ni GaleriaGuayaquil (son de la Parte A).
