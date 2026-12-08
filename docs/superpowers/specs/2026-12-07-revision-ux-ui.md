# Revisión UX/UI de VITGO: menos clics, menos lugares y menos cortes

Fecha: 2026-12-07 · Estado: **propuesta, no implementada** · Base: main 574417a

## Por qué

Dani revisó la plataforma y señaló cuatro problemas:

- la diagramación y la composición de los elementos;
- la interacción y la intuición;
- **demasiados clics** para llegar a lo que el usuario quiere;
- **cortes que se ven mal**.

Este documento revisa el producto completo con un método profesional y propone cambios por fases. Cada fase se puede revisar y desplegar por separado. Antes de tocar código se comprobó cuánto afecta cada cambio.

## Método

1. **Recorrido automático.** Se recorrieron 68 pantallas con la base local y las cuentas de prueba:
   - 5 roles: visitante, paciente, nutricionista, psicólogo y administración;
   - 2 tamaños: celular de 360 px y computadora de 1280 px;
   - fases 2 y 3 encendidas, como en la nube.

   Por cada pantalla se midió:
   - alto en pantallas;
   - número de controles;
   - controles pequeños (menos de 40 px);
   - desbordes horizontales;
   - imágenes recortadas más de un 25 %;
   - textos cortados;
   - errores de consola.

   Además se guardó una captura de cada pantalla.
2. **Evaluación heurística** con las 10 heurísticas de Nielsen, sobre todo estas:
   - consistencia;
   - reconocer antes que recordar;
   - control del usuario;
   - diseño minimalista.
3. **Conteo de clics** de las tareas principales de cada rol.
4. **Revisión del código** para medir el impacto: archivos, enlaces y pruebas que cambian.

## Hallazgos

### H1. El paciente tiene sus cosas repartidas en 5 lugares (el problema principal)

| Lugar | Qué contiene |
|---|---|
| `/perfil` | datos, foto y una tarjeta «Abrir mi panel» |
| `/mi-panel` | pestañas Mi ficha · Calendario y progreso · Suscripción y pagos · Profesionales |
| `/mi-plan` | pestañas Hoy · Progreso · Agenda · Suscripción |
| `/solicitudes` | chats con profesionales |
| `/notificaciones` | avisos |

Hay contenido **duplicado** entre `/mi-panel` y `/mi-plan`:

- dos calendarios: «Calendario y progreso» y «Agenda»;
- dos progresos;
- dos suscripciones;
- el banner «¿Quieres seguir con un nutricionista? Suscribirme» aparece en 4 pantallas.

También hay **vueltas en círculo**:

- *Mi plan → Llenar mi ficha* lleva a Mi panel;
- *Mi panel → Mi semana gratis* lleva a Mi plan;
- *Perfil → Abrir mi panel* lleva a Mi panel.

El usuario no sabe dónde está cada cosa. Esto es el «demasiados clics» que señaló Dani.

### H2. Con sesión iniciada, lo propio queda escondido y el menú muestra publicidad

- La barra superior sigue mostrando Inicio, Deportes, Conócenos, Contacto y «Explorar actividades».
- Todo lo del usuario está dentro del menú del avatar, a **2 clics como mínimo**.
- En el celular está detrás de la hamburguesa, mezclado con los enlaces públicos.
- El nutricionista tiene 3 entradas distintas en ese menú: Solicitudes, Panel nutricionista y Citas. Su panel repite las mismas pestañas.

### H3. Encabezados dobles y botones «Volver» que no llevan a ningún lado útil

- **Mi plan → Agenda** tiene dos encabezados:
  - el de la página, con el título «Mi semana»;
  - otro bloque oscuro con el título «Agenda» y el botón «Volver a hoy».

  Con eso, el calendario empieza en la mitad de la pantalla. Además, el título es «Mi semana» en las 4 pestañas, aunque el contenido cambie.
- Las páginas principales (Perfil, Solicitudes, Mi panel, Tablero) muestran «← Volver» aunque no vienen de ningún lado.

### H4. Listas largas sin filtros

| Pantalla | Alto en celular | Problema |
|---|---|---|
| Nutri → Solicitudes | 9,7 pantallas | 23 solicitudes en fila; las nuevas, las del pool y las conversaciones están mezcladas |
| Psicólogo → Mis citas | 8,6 pantallas | pendientes, aceptadas y pasadas en una sola lista |
| Admin → Usuarios | 10,6 pantallas | 280 controles, sin buscador |
| Admin → Suscripciones | 12,4 pantallas | sin filtro por estado |
| Lugares | 19 pantallas | tarjetas muy altas |
| Guía | 17 pantallas | sin índice ni saltos |

### H5. Cortes que se ven mal

- **Imágenes.** En Deportes, la foto principal pierde un 59 % en el celular. Las tarjetas de deporte (Gimnasios, Yoga, Funcional…) pierden entre 36 y 48 %.

  Todas usan `object-cover` centrado y ninguna define el punto de interés: solo 3 de las 14 imágenes con recorte lo hacen. Por eso se cortan cabezas y cuerpos.
- **Pestañas cortadas en el celular.** Pasa en Mi panel («Su…»), en el panel del nutricionista y en Administración («Panel…»). Se pueden deslizar, pero nada lo indica.
- **Textos cortados:** correos largos en Admin → Usuarios y nombres en Suscripciones.
- **Inicio en el celular:** la sección «Elige tu servicio» deja un hueco blanco grande antes de que aparezcan las tarjetas animadas.

### H6. Errores pequeños

- **Abrir directamente `/notificaciones` lleva a `/perfil`.** La página decide antes de saber si la fase 2 está encendida. Pasa al entrar desde un enlace o al recargar.
- La administración ve **«Mi panel» con la ficha del paciente**, que no usa.
- **Controles pequeños:**
  - en la computadora, el menú superior y los chips mide menos de 40 px;
  - en el celular, los filtros de la Guía y los días de la Agenda.

## Clics por tarea: hoy y con la propuesta

| Rol | Tarea | Hoy | Propuesta |
|---|---|---|---|
| Paciente | Registrar el día de hoy | 3 (avatar → Mi plan → Hoy) | **1** (barra inferior «Hoy») |
| Paciente | Completar la ficha | 3–4 (avatar → Mi panel → pestaña; o la vuelta desde Mi plan) | **2** |
| Paciente | Ver la respuesta del profesional | 3 (avatar → Solicitudes → chat) | **2** («Mensajes» → chat) |
| Paciente | Pedir un nutricionista | 5–6 y desplazarse (avatar → Solicitudes → Ver profesionales → /nutricion → tarjeta → enviar) | **3** (Agenda o Mensajes → elegir → Solicitar) |
| Nutricionista | Responder una solicitud nueva | 3 y desplazarse por 23 tarjetas | **2** (pestaña «Nuevas» → chat) |
| Psicólogo | Aceptar una cita pendiente | 2 y desplazarse por 8 pantallas | **2** sin desplazarse (filtro «Pendientes» primero) |
| Admin | Encontrar un usuario | 3 y desplazarse por 10 pantallas | **2** (buscador) |

## Opciones consideradas

1. **Solo retoques visuales** (cortes, pestañas, tamaños). Es poco riesgo, pero no resuelve los clics ni la confusión de H1 y H2.
2. **Rehacer la navegación de todos los roles a la vez.** Tiene el mayor impacto, pero también el mayor riesgo: unas 48 referencias a `/mi-panel` y 28 a `/mi-plan`, y muchas pruebas e2e que cambian juntas.
3. **Por fases, de menor a mayor riesgo, sin romper enlaces (recomendada).** Primero los arreglos visuales. Después, la navegación por rol. Al final, se unifica el espacio del paciente. Cada fase se prueba y se despliega por separado, y las rutas viejas redirigen a las nuevas.

## Plan por fases (opción 3)

Para todas las fases:

- no se cambia la base de datos ni la nube;
- solo cambia el frontend;
- las rutas viejas siguen funcionando;
- una sola ronda de revisión.

### Fase A: cortes y pulido (riesgo bajo, unas 2 h)

1. **Punto de interés de cada imagen.** Se agrega `object-position` por foto en un mapa `src/lib/encuadres.ts`. Afecta a la foto principal de Deportes, las tarjetas de deporte, las portadas de Nutrición, Psicología e Inicio, y las fotos de Lugares. En el celular, la foto principal de Deportes se hace más alta para recortar menos.
2. **Pestañas en el celular.** Pasan a 2 filas cuando no caben, o muestran un degradado y una flecha que indique que se pueden deslizar. Afecta a Mi panel, el panel del nutricionista y Administración, con un solo componente compartido.
3. **Encabezado de Mi plan.** Se quita el bloque oscuro duplicado de Agenda y se deja un solo título según la pestaña: Hoy, Agenda, Progreso o Suscripción.
4. **«Volver».** Se quita de las páginas principales y se deja solo en las páginas de detalle, como un chat, un lugar o un paciente.
5. **Banner «Suscribirme».** Aparece en un solo lugar (Mi plan → Hoy) y se oculta si el paciente ya tiene un plan activo.
6. **Error de `/notificaciones`.** Se espera a que carguen las fases antes de redirigir. Se revisan las demás páginas protegidas por fase.
7. **Textos y tamaños.** Los correos largos pasan a la línea siguiente en lugar de cortarse. Los controles miden al menos 44 px en el celular.
8. **Inicio.** Las tarjetas de «Elige tu servicio» se ven aunque la animación no se haya disparado. El hueco desaparece.

### Fase B: navegación por rol (riesgo medio, unas 3 h)

- **Con sesión iniciada, la barra superior muestra los destinos del rol.** Inicio, Deportes, Conócenos y Contacto quedan en el pie de página y en «Explorar».

| Rol | Destinos directos |
|---|---|
| Paciente | Hoy · Agenda · Mensajes (solicitudes, citas y avisos, con contador) · Perfil |
| Nutricionista | Solicitudes · Pacientes · Citas · Perfil |
| Psicólogo | Citas · Perfil |
| Admin | Administración · Solicitudes · Usuarios |

- **En el celular, una barra inferior fija** con esos mismos destinos, con iconos y texto. Es el patrón que ya usa Mi plan, extendido a toda la cuenta.
- **El menú del avatar** queda solo para Mi perfil, Notificaciones y Salir.

```
Celular, paciente:
┌──────────────────────────────┐
│ VITGO                 🔔  ☰  │
│ …contenido…                  │
├──────────────────────────────┤
│  Hoy   Agenda  Mensajes  Yo  │
└──────────────────────────────┘
```

### Fase C: un solo espacio del paciente (riesgo medio-alto, unas 4 h)

- `/mi-plan` pasa a ser **el** espacio del paciente, con 5 pestañas: **Hoy · Agenda · Progreso · Mi ficha · Plan y pagos**.
- Lo que cambia:
  - Mi ficha se mueve desde Mi panel;
  - Plan y pagos une la «Suscripción» de las dos pantallas;
  - el Calendario de Mi panel se reemplaza por la Agenda;
  - «Profesionales» se mueve a Mensajes.
- `/mi-panel?tab=…` redirige a la pestaña equivalente, así que no se rompe ningún enlace, ni los de los correos.
- `/perfil` queda solo para los datos de la cuenta y la foto.
- La administración deja de ver la ficha del paciente. Sus citas con profesionales se quedan en «Administración».

### Fase D: listas de los profesionales y de la administración (riesgo bajo-medio, unas 3 h)

- **Nutri → Solicitudes:** pestañas **Nuevas · Bolsa · Conversaciones**, con contador, y filas compactas en lugar de tarjetas altas.
- **Psicólogo → Mis citas:** pestañas **Pendientes · Próximas · Pasadas**. Pendientes aparece primero.
- **Admin → Usuarios:** buscador por nombre o correo y filtro por rol. **Admin → Suscripciones:** filtro por estado.
- **Lugares:** tarjeta más compacta en el celular y «Ver más» cada 20 resultados.
- **Guía:** índice de categorías fijo y «Volver arriba».

## Impacto en el código (comprobado)

| Fase | Archivos aproximados | Pruebas afectadas | Base de datos |
|---|---|---|---|
| A | unos 15 componentes y páginas, sin cambiar ninguna ruta | unitarias de AgendaPage, NotificacionesPage y Header; casi ninguna e2e | no |
| B | `Header.tsx` y un componente nuevo de barra inferior | Header.test y el helper `salir()` de las e2e (los menús cambian) | no |
| C | `MiPanelPage`, `PlanLayout`, `PerfilPage` y unos 48 enlaces a `/mi-panel` (se mantienen con redirección) | unas 10 e2e con `/mi-panel` y las unitarias de esas páginas | no |
| D | 4 páginas de listas | unitarias de esas páginas y e2e de solicitudes y citas | no |

## Qué no cambia

- Los colores y la marca VITGO.
- Las funciones, los planes y los precios.
- Las reglas de acceso por fase y por rol.
- Los textos legales.
- Todo sigue gratis y sin IA.

## Cómo se ejecuta

- Cada fase es una ronda de la cadena habitual: haiku implementa en paralelo por áreas y opus revisa una sola vez.
- Cada bloque dura 15 minutos como máximo.
- Después de cada fase:
  - pruebas unitarias;
  - e2e completas, una sola corrida a la vez;
  - capturas antes y después, con el mismo recorrido de este análisis.
- Cada despliegue lo aprueba la dueña.
