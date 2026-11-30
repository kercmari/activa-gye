# Inicio «Vitalidad» + Psicología (demo) — diseño corto

Fecha: 2026-11-29. Pedido de la dueña durante la presentación al cliente.

## Qué y por qué
VITGO deja de ser solo nutrición: el inicio presenta la idea de **vitalidad** y ofrece dos servicios, **Nutricionista** y **Psicólogo**. Nutrición conserva todo lo que ya existe; Psicología se muestra como demo para el cliente.

## Decisiones (de la dueña)
- Psicólogos: **demo fija** en el código (6 personas inventadas, marcadas «Perfiles de demostración»). Sin base, sin cuentas, sin panel.
- Fotos: **iniciales con aro de color** (como el aro arcoíris de la referencia). Se cambian por fotos más adelante.
- Fase 2 deja activos Pagos y Suscripción (ya es así; no cambia).

## Rutas
- `/` → `HomePage` nueva: portada «Vitalidad» con botón **Comenzar** que baja (scroll suave) a `#servicios`, con dos tarjetas: **Nutricionista** → `/nutricion`, **Psicólogo** → `/psicologia`.
- `/nutricion` → `NutricionPage` (la portada anterior, sin cambios de contenido).
- `/psicologia` → `PsicologiaPage`: video `public/video/psicologia-portada.mp4` (autoplay, muted, loop, playsInline, poster `psicologia-portada.jpg`), luego sección **Empezar**; al pulsar **Empezar** aparece la lista de tarjetas de psicólogos.

## Tarjeta de persona (referencia: imagen de la dueña, tarjetas de perfil)
Tarjeta blanca, esquinas muy redondeadas, sombra suave: franja de portada arriba (degradado claro tipo cielo), avatar circular con iniciales y aro de color que sobresale de la franja, nombre en negrita, especialidad en una línea gris, fila de 3 cifras en celdas (Pacientes · Años de exp. · Calificación), fila de íconos sociales (Instagram, X/Twitter, sitio) y botón pill arriba a la derecha **Contactar +** que lleva a `/contacto`.

## Fuera de alcance
Cuentas de psicólogo, citas, pagos de psicología, fotos reales.

## Approaches
1. Demo fija en el código (elegida): rápida, sin migraciones.
2. Lista editable por la admin: tabla + pantalla admin. Descartada por ahora.
3. Cuentas reales de psicólogo: proyecto grande. Descartada por ahora.
