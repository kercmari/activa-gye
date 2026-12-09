# Progreso claro (2026-12-09)

Pedido del dueño: «el progreso también hay que corregir… hay muchas cards que no se entienden». Regla de siempre: secciones, capas, ordenado, pocos clics, sin jerga, sin scroll infinito.

## Qué se ve hoy (src/pages/plan/ProgresoPage.tsx)

Pestañas Resumen / Mis registros / Mi plan nutricional.

1. **Resumen:** son 3 tarjetas.
   - **Tarjeta de cifras:** «Días cumplidos 3 de 7», «Actividades 43 %», «Te sientes 🙂» y «Peso +1,2 kg». No dice de qué son las actividades, que el ánimo es un promedio, ni desde cuándo cambió el peso.
   - **Barras «Por día»:** van con etiquetas D1…D7 y colores azul/naranja sin leyenda.
   - **Gráficos «Ánimo» y «Peso»:** van en 2 columnas incluso a 360 px, así que quedan diminutos. El de peso sale vacío si no hay pesos.
2. **Mis registros:** es una tabla con ánimo «4/5» y un ancho mínimo de 26rem, así que en celular hay scroll horizontal.
3. **Mi plan nutricional** (CalendarioTab) tiene 4 bloques:
   - «Tu progreso del mes»;
   - el calendario;
   - el detalle del día;
   - **«Mi peso»** (ProgressTab), con un segundo formulario «Agregar registro» (fecha, peso, minutos activos, actividad, nota) y una segunda lista «Mis registros».

   Así quedan **dos lugares distintos para registrar** y dos listas con el mismo nombre. El peso ya se anota en Hoy («Agregar peso o nota»).

## Cambios

### A. Resumen: una tarjeta que se lee como frases
- Reemplazar la grilla de cifras por frases cortas, una por línea, con ícono:
  - «Cumpliste **3 de 7** días» con una barra de progreso;
  - «Hiciste **12 de 28** actividades»;
  - «Casi siempre te sentiste **🙂 Bien**» (promedio de tus registros, redondeado);
  - «Tu peso: **bajó 1,2 kg** desde el 21/11», o «subió» / «se mantiene». Solo aparece con 2 pesos o más.
- Reemplazar «Por día» por una fila de 7 círculos con el texto «Día 1…Día 7»:
  - ✓ verde si el día está cumplido;
  - medio lleno si tiene actividades hechas;
  - vacío si no.
  - Debajo, una leyenda en una línea: «✓ cumplido · ◐ a medias · ○ pendiente».
  - Cada círculo es un enlace a ese día en Hoy, si la ruta lo permite; si no, solo se muestra.
- Gráficos: «Cómo te has sentido» a lo ancho. «Tu peso» solo con 2 pesos o más, debajo del otro y nunca en 2 columnas en celular (`grid-cols-1 md:grid-cols-2`).
- Sin semana gratis: una tarjeta con «Aún no empiezas» y el botón «Empezar mi semana» → /mi-plan/hoy (sin cambio de lógica).

### B. Mis registros: lista, no tabla
- Cada registro es una fila: fecha a la izquierda; carita + palabra («🙂 Bien»), peso si hay y nota si hay a la derecha o debajo.
- Sin «4/5» y sin scroll horizontal a 360 px.
- Una línea arriba: «Para anotar cómo te sientes o tu peso, ve a **Hoy**», con enlace.

### C. Mi plan nutricional: calendario y nada más
- Quitar la sección «Mi peso» (ProgressTab) de CalendarioTab. Hay un solo lugar para registrar (Hoy) y una sola lista (Mis registros).
  - ProgressTab y sus datos no se borran; solo deja de mostrarse aquí.
- «Tu progreso del mes» pasa a ser una línea encima del calendario: «Cumpliste 5 de 12 días este mes · Racha: 2 días», con su barra fina. Ya no es una tarjeta grande aparte.
- Los botones del mes quedan como «‹», «Hoy» y «›», con aria-label «Mes anterior» / «Mes siguiente», en una línea con el título del mes.
- Sin días planificados: un mensaje corto con «Tu nutricionista aún no arma tu calendario» y el botón «Ver mis profesionales» → /profesionales.

## Fuera de alcance
Datos y migraciones (no cambian), el panel de la nutricionista y Hoy.

## Pruebas
- Unitarias:
  - actualizar ProgresoPage.test.tsx a los textos nuevos;
  - probar que no aparecen «D1», «4/5» ni «Agregar registro»;
  - probar que la frase de peso aparece solo con 2 pesos.
- e2e:
  - ajustar los textos en fase2/fase3 si los usan;
  - a 360 px, «Mis registros» sin scroll horizontal (scrollWidth ≤ clientWidth).
