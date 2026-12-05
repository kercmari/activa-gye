# Manual corto para la administración: aprobar psicólogos

Para aprobar a un psicólogo que se registró con su propia cuenta. Lo puede hacer cualquier cuenta de administración (la de Fases solo la tiene la dueña, pero aprobar psicólogos no necesita ese permiso). Las fases que se usan están en [`FASES.md`](FASES.md).

## Antes de empezar

- Un psicólogo se registra desde la pantalla de registro con la opción **«Soy psicólogo»**. Esa opción aparece solo con la **fase 3 encendida**.
- Al registrarse pide **Especialidad** (de 3 a 80 caracteres) y **Años de experiencia** (de 0 a 60). La cuenta queda **pendiente**: todavía no puede atender, ni aparece en la vitrina, ni ve su panel.
- Hasta que se apruebe, no puede agendar citas ni recibir solicitudes.

## Pasos

1. Entra con tu cuenta de administración.
2. Abre **Admin → Aprobaciones**. El contador del menú muestra cuántas cosas quedan por aprobar.
3. Busca la sección **«Profesionales por aprobar»**. Cada fila muestra:
   - el nombre;
   - el correo;
   - el **rol pedido**: «Psicólogo» o «Nutricionista»;
   - la **especialidad**;
   - la fecha de la solicitud.
4. Revisa que la cuenta sea de una persona real que conoces o que pudiste verificar.
5. Pulsa:
   - **Aprobar**: la cuenta pasa a ser psicóloga. Al entrar, ve su panel `/psico`, y su perfil aparece en la vitrina de `/psicologia` (solo con la fase 3 encendida).
   - **Rechazar**: la cuenta no se activa. La persona no recibe acceso de profesional.

Si la sección está vacía, dice «No hay nada por aprobar».

## Qué no debes hacer

- **No compartas correos** de los profesionales fuera de la administración.
- **No busques ni leas los chats** de las citas. La administración no los puede leer: es atención de salud. La base de datos lo impide.
- Si un psicólogo aprobado no aparece en la vitrina, revisa que la **fase 3** esté encendida en Admin → Fases.

## Si algo sale mal

- Si la lista o una acción da error, pulsa **Reintentar** o vuelve a cargar la página. No pulses otra vez el mismo botón varias veces seguidas.
