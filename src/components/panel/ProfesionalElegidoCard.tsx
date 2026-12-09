import { useId, useState, type ReactNode } from 'react';
import { Button } from '../ui/Button';

/** Iniciales: primera letra de las dos primeras palabras. */
function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join('');
}

interface Props {
  nombre: string;
  rol: 'Nutricionista' | 'Psicólogo';
  /** Línea discreta, p. ej. «Te atiende desde 3 de diciembre de 2026». */
  linea: string;
  onSolicitarCita: () => void;
  /** Sin esta función no hay botón «Eliminar» (p. ej. psicólogo: no hay forma de dejarlo). */
  onEliminar?: () => void;
  /** Contenido del panel «Ver perfil» (se monta solo al abrirlo). */
  children: ReactNode;
}

/** Un profesional elegido: nombre, rol y tres acciones; «Ver perfil» despliega un panel dentro de la tarjeta. */
export default function ProfesionalElegidoCard({ nombre, rol, linea, onSolicitarCita, onEliminar, children }: Props) {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const perfilId = useId();

  return (
    <article aria-label={nombre} className="rounded-[1.75rem] bg-white p-6 shadow-xl shadow-navy-900/5">
      <div className="flex items-center gap-4">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sky-100 text-lg font-extrabold text-navy-900"
          aria-hidden="true"
        >
          {iniciales(nombre)}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-orange">{rol}</p>
          <h3 className="truncate text-lg font-extrabold text-navy-900">{nombre}</h3>
          <p className="text-sm text-slate-500">{linea}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="primary" size="md" onClick={onSolicitarCita}>
          Solicitar cita
        </Button>
        <Button variant="secondary" size="md" aria-expanded={perfilAbierto} aria-controls={perfilId} onClick={() => setPerfilAbierto((v) => !v)}>
          Ver perfil
        </Button>
        {onEliminar ? (
          <Button variant="danger" size="md" onClick={onEliminar}>
            Eliminar
          </Button>
        ) : null}
      </div>

      {perfilAbierto ? (
        <div id={perfilId} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          {children}
        </div>
      ) : null}
    </article>
  );
}
