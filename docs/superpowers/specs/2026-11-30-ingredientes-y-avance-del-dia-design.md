# Ingredientes de las comidas principales + aviso claro para abrir el día siguiente — diseño (30/11/2026)

Pedidos de la dueña:
1. «detalles de la comida: poner bien los ingredientes en lista y un tip de preparación saludable; solo aplica a las 3 comidas principales».
2. «Para abrir el Día 3 · Haz tu chequeo de hoy · Marca al menos 4 de 7 ítems (6 marcados): ¿qué significa hacer su chequeo hoy? Cuando guardo debe estar un visto y desbloquea el otro día, y se desbloquea al comenzar el día».

## 1. Ingredientes y tip (solo desayuno, almuerzo y cena)
- Las 3 comidas principales son los ítems `kind = 'comida'` cuyo título está en `scripts/data/comidas-principales.json` (23 platos: 7 desayunos 07:30, 8 almuerzos 13:00, 8 cenas 19:30). Las colaciones (10:30 y 16:30) NO cambian.
- Sin columnas nuevas: el `detail` (texto) gana un formato fijo, para que los editores de la nutricionista sigan funcionando:
  ```
  <porción tal como estaba>

  Ingredientes:
  - <ingrediente 1>
  - <ingrediente 2>

  Tip de preparación saludable: <tip>
  ```
- Migración nueva generada por `scripts/comidas-principales.mjs` desde el JSON: agrega ese bloque a `plan_template_items` y a `trial_items` (semanas ya asignadas) cuyo título coincide y cuyo `detail` aún no contiene `Ingredientes:`. Idempotente. No toca otros ítems. Respeta `char_length(detail) <= 1000`.
- Pantalla: un componente `MealDetail` interpreta el formato: la porción como párrafo, «Ingredientes» como subtítulo + lista con viñetas (`<ul>`), y el tip en un recuadro verde suave con ícono (`Leaf` o `Lightbulb`) y el rótulo «Tip de preparación saludable». Un texto sin ese formato se muestra como hoy (párrafo con saltos de línea). Se usa en `TrialItemRow` («Ver detalle»), `DayActivities` y la lista de `DayEditor`.

## 2. Aviso «Para abrir el Día N»
- «Chequeo» no se entiende. Se llama **«registro de hoy»** (ánimo, peso y vasos de agua) en el paciente: la tarjeta del formulario, su botón y el aviso.
- El aviso «Para abrir el Día N+1»:
  - Fila 1: sin registro → «Guarda tu registro de hoy (ánimo, peso y agua)» + botón «Ir a mi registro» que hace scroll suave a la tarjeta del formulario (id `registro-de-hoy`) y le da foco. Con registro → ✓ «Registro de hoy guardado».
  - Fila 2: «Marca al menos {mínimo} de tus {total} actividades (llevas {hechas})», ✓ verde cuando se cumple.
  - Pie: «El Día N+1 se abre al comenzar el día de mañana (00:00, hora de Guayaquil), cuando cumplas los dos puntos.»
- Cumplido (día completado): recuadro verde con ✓ «¡Día N completado! El Día N+1 se abre mañana al comenzar el día (00:00, hora de Guayaquil).» y el encabezado del día sigue mostrando ✓ «Día completado».
- Tras guardar el registro, la tarjeta muestra ✓ «Registro de hoy guardado» en su título.
- La lógica de la base (mitad de ítems + registro → día completado, el siguiente `unlocked_on = mañana`) NO cambia.
- Textos del aviso previo («Cada día se abre cuando haces tu chequeo…») pasan a «registro de hoy». La vista de la nutricionista puede seguir diciendo «chequeos».

## 3. Recetas sin repetir (pedido: «las recetas están en el panel anterior, no hay que repetir información»)
- La Agenda (`/mi-plan/agenda`) deja de mostrar el bloque «Mis recetas / Recetas de tu nutricionista».
- La lista de recetas entregadas (`MisRecetas`) vive solo en **Hoy** (`/mi-plan/hoy`), debajo de «Receta de hoy», con la fase 2 encendida, y **solo si el paciente tiene al menos una receta** (sin el estado vacío «Aún no tienes recetas»; mientras carga no ocupa lugar; con error muestra el error con Reintentar). Decisión del orquestador: no se pierde la lista, solo deja de repetirse.

## Lo que no debe pasar
- Ingredientes o tip en colaciones, rutinas o hábitos.
- Pisar un detalle que la nutricionista ya cambió (si ya tiene «Ingredientes:» no se toca; si el título cambió no coincide).
- Un detalle sin formato que se rompa o desaparezca.
- La palabra «chequeo» en lo que ve el paciente en Hoy.
- Cambiar cuándo se abre un día.
- El bloque de recetas en la Agenda, o el estado vacío de recetas en Hoy.

## 4. Guía como columna lateral en Mi plan (ronda 12; decisión de la dueña: «Columna lateral en Mi plan»)
- «Guía» sale del menú superior (escritorio y móvil). La página `/guia` sigue existiendo (enlace «Ver toda la guía»), con su botón de volver.
- En **Hoy** (`/mi-plan/hoy`) y **Agenda** (`/mi-plan/agenda`), desde `lg` (≥ 1024 px) el contenido va en 2 columnas: principal (≈ 2/3) y a la derecha una columna `aside` «Consejos de esta semana» (≈ 1/3, `sticky top-24`). En móvil la columna va debajo del contenido.
- Qué consejos: las entradas publicadas de la guía ordenadas por `sort`; la semana del paciente = `floor((hoy − started_on de su semana gratis) / 7)` (0 si no hay semana); se muestran 3 entradas empezando en `(semana × 3) mod total`, dando la vuelta. Cada una como tarjeta compacta: ícono de su categoría, título, resumen y «Ver consejo» que despliega Sí / Evita / Pasos (o usa `GuideEntryCard` si ya tiene modo compacto). Pie: enlace «Ver toda la guía» → `/guia`. Rótulo pequeño «Contenido general; no reemplaza a tu nutricionista.».
- Con cargando: esqueleto/`Loading` pequeño; con error: mensaje + «Reintentar»; con 0 entradas: la columna no aparece.
- No debe pasar: «Guía» en el menú superior; scroll horizontal a 360 px; la columna tapando el contenido; consejos distintos entre Hoy y Agenda el mismo día.

## 5. Psicología más simple (ronda 12; pedido: «unificar: poner el botón Empezar arriba y luego enviar abajo al listado de psicólogos; la palabra en azul se pierde con el fondo; al listado quitarle los íconos de abajo, solo agregar redes sociales si ese psicólogo tiene»)
- Se quita la sección separada «Empieza hoy». El botón **«Empezar»** va en la portada (sobre el video), debajo del subtítulo «Psicólogos que te acompañan paso a paso.», con el estilo del botón «Comenzar» del inicio. Al pulsarlo hace scroll suave al listado `#psicologos` (y le da foco); el listado se ve siempre (no hay que «revelarlo»).
- El rótulo «PSICOLOGÍA» sobre el video deja de ser azul: blanco (o naranja de la marca) con buen contraste sobre el video oscurecido (contraste AA ≥ 4.5:1 contra el overlay).
- Tarjetas: se quitan los 3 íconos decorativos de abajo (cámara, @, globo). `Psicologo` gana `redes?: { instagram?: string; facebook?: string; tiktok?: string; web?: string }` (URLs); la fila de redes aparece SOLO si el psicólogo tiene alguna, y cada ícono es un enlace real (`target="_blank" rel="noopener noreferrer"`, `aria-label` «Instagram de <nombre>»…). Los 6 perfiles de demostración no tienen redes → no se muestra ninguna fila. Nunca enlaces inventados.
- Sin cambios en la regla de fases (Psicología solo con fase 3).

## 6. Arreglos tras las revisiones de las rondas 11 y 12 (ronda 13)
- **Recuadro «¡Día N completado!» con datos reales:** cuando el día se completa, la base devuelve `current_day = null` (busca el menor día sin `completed_at`). Por eso Hoy muestra «Vuelve mañana: tu Día N+1 se abre el …» y nunca el recuadro verde. Arreglo: en la rama `current_day === null`, si hay un día `siguiente` con `unlocked_on` > hoy y el día anterior a ese (`siguiente.day_number - 1`) tiene `completed_at`, mostrar el recuadro verde ✓ «¡Día {siguiente-1} completado! El Día {siguiente} se abre mañana al comenzar el día (00:00, hora de Guayaquil).» (si `unlocked_on` no es mañana, «…se abre el {fecha larga} al comenzar el día»). El encabezado de Hoy en ese estado muestra el día completado (no «Día N de 7» de un día cerrado). Los mocks de Vitest deben reproducir el estado real (`current_day: null` y `completed_at` puesto), y un e2e lo comprueba de punta a punta.
- **Sin parpadeo de consejos:** `GuiaSemanal` se monta solo cuando la semana del paciente ya terminó de cargar (con semana o sin semana); mientras carga no se pinta la columna.
