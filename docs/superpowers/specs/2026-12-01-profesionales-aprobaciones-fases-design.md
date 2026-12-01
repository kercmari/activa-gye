# Profesionales, panel de aprobaciones y fases solo para la dueña — diseño (01/12/2026)

Pedido de la dueña:
1. La vista de profesionales debe ser general: cuando alguien ya está suscrito, puede elegir su nutricionista y puede elegir un psicólogo, de la forma más fácil.
2. La suscripción la aprueba la administración, que tiene un panel de aprobación.
3. Su compañera también puede ser admin, pero el menú de Fases no lo puede ver ella; solo la dueña.

## 1. Pestaña «Profesionales» (Mi panel)
- La pestaña «Mi nutricionista» pasa a llamarse **«Profesionales»** (id `profesionales`). `?tab=nutricionista` sigue funcionando: abre la misma pestaña. Es de fase 2, como hoy.
- **Sección «Tu nutricionista»:**
  - Lo de hoy (solicitud, nutricionista asignado, seguimientos, reseñas, cancelar) se conserva igual.
  - **Con suscripción activa vigente:** botón **«Cambiar de nutricionista»**. Abre la lista `ElegirNutricionista` de los nutricionistas con cupo, sin la opción «Que VITGO me asigne uno» y sin el nutricionista actual. Al confirmar (diálogo «¿Cambiar a <nombre>?») llama `repo.changeMyNutritionist(id)`, y el cambio es inmediato.
    - Sin nutricionista asignado, el botón dice **«Elegir mi nutricionista»** y hace lo mismo.
    - Si no hay nadie con cupo: «Por ahora no hay nutricionistas con cupo».
  - **Sin suscripción activa:** se ve lo de hoy más una franja **«Suscríbete para elegir tu nutricionista»**, con el botón naranja «Suscribirme» → `/mi-panel?tab=pagos`.
- **Sección «Psicólogos» (solo con la fase 3 encendida):**
  - **Con suscripción activa:** se ven las mismas tarjetas `PsicologoCard` de `src/data/psicologos.ts`, con el título «Elige tu psicólogo». Elegir es **contactar por WhatsApp**: el botón de la tarjeta, sin número y con el mensaje con su nombre, como hoy. No se guarda la elección, porque son perfiles de demostración.
  - **Sin suscripción:** la franja «Suscríbete para elegir tu psicólogo», con el botón «Suscribirme».
  - La página pública `/psicologia` no cambia.
- Fase 2 apagada: la pestaña no existe (como hoy). Fase 3 apagada: no hay nada de psicólogos.

### SQL `public.change_my_nutritionist(p_nutri uuid) returns void`
- Requiere sesión y fase 2.
- Requiere una suscripción de paciente `activa` con `current_period_end > now()`. Si no: `SIN_SUSCRIPCION`.
- `p_nutri` debe ser nutricionista con cupo, contando el cupo igual que `choose_patient_plan`, con el candado por nutricionista. Si no: `NUTRI_NO_DISPONIBLE`. Si ya es su nutricionista: `YA_ES_TU_NUTRI`.
- Efecto:
  - las `abierta` del paciente pasan a `cancelada`;
  - la `aceptada` con otro nutricionista pasa a `finalizada`;
  - se inserta la `aceptada` con `p_nutri` y `accepted_at = now()`;
  - `patient_subscriptions.nutritionist_id = p_nutri`;
  - se avisa al paciente, al nuevo nutricionista y al anterior con `notify`, con el patrón de la migración 25.

## 2. Panel «Aprobaciones» (admin)
- Va primero en el menú de admin, después de Resumen: **«Aprobaciones»**, en `/admin/aprobaciones`, con un contador de pendientes.
- `usePendingCount` pasa a contar las suscripciones pendientes más las solicitudes de nutricionista pendientes.
- La página tiene dos secciones:
  - **«Suscripciones por aprobar»:**
    - las mismas filas y acciones que las pendientes de Admin → Suscripciones: plan, monto, nutricionista elegido o «VITGO asigna», número de comprobante, «Ver comprobante», aprobar y anular, con los mismos textos;
    - **reutiliza el componente**: se extrae la fila pendiente de `AdminSuscripcionesPage` a `src/components/admin/FilaSuscripcionPendiente.tsx`, y las dos páginas la usan.
  - **«Nutricionistas por aprobar»:**
    - las cuentas con `nutri_status = 'pendiente'`, con nombre, correo y fecha;
    - botones «Aprobar» y «Rechazar», que llaman `admin_review_nutri`;
    - se reutiliza lo que hoy hace Admin → Usuarios si ya existe; si no, el repo que ya llama a `admin_review_nutri`.
  - Las dos secciones tienen su estado vacío «No hay nada por aprobar».
- Admin → Resumen tiene una tarjeta destacada «Aprobaciones pendientes: N» con un enlace al panel.
- Admin → Suscripciones se queda para el historial y las activas.

## 3. Fases solo para la dueña
- Columna nueva `profiles.manages_phases boolean not null default false`.
  - Ningún usuario la puede cambiar desde la app: se revoca el `update` de esa columna a `authenticated`, o se usa un trigger que la congele salvo para `postgres`/`service_role`.
  - Se pone en `true` a mano en la nube, solo para la cuenta de la dueña, al desplegar. Los correos no van en el repo.
- Función `public.manages_phases() returns boolean`, que devuelve `is_admin() and profiles.manages_phases` del usuario actual.
- `admin_set_settings` (fases y cupo de pacientes) exige `manages_phases()`. Si no: `SOLO_DUENA` (42501).
- La sesión trae `profile.manages_phases`, y el repo lo mapea.
- UI:
  - el menú admin muestra «Fases» solo si `manages_phases`;
  - en Admin → Resumen, la tarjeta de Fases también;
  - `/admin/fases` abierto a mano sin permiso muestra «No tienes acceso» con salida a `/admin`.
- La otra admin ve y hace todo lo demás: aprobaciones, suscripciones, planes, lugares y usuarios.
- Seed local: el admin de prueba (`admin@activagye.test`) tiene `manages_phases = true`, para que los e2e de fases sigan funcionando. Las pruebas de «otra admin sin fases» crean su propia cuenta dentro del pgTAP, o usan una segunda admin de prueba nueva en el seed (`admin2@activagye.test`, documentada en `docs/entrega/CUENTAS-DE-PRUEBA.md`).

## Lo que no debe pasar
- Un admin sin `manages_phases` que ve «Fases» o cambia fases o el cupo, aunque llame la RPC directo.
- Un usuario que se pone `manages_phases` a sí mismo.
- Cambiar de nutricionista sin suscripción activa, o a uno sin cupo.
- Un paciente con dos nutricionistas aceptados.
- Psicólogos visibles con la fase 3 apagada.
- Romper el pago, el «Suscribirme» o la «Guía de hoy».
- Scroll horizontal a 360 px.
