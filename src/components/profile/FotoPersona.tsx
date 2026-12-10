import { useState } from 'react';
import { useAvatarUrl } from './useAvatarUrl';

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
  /** Ruta de la foto en el bucket privado `avatars` (profiles.avatar_path). */
  path: string | null | undefined;
  /** Nombre de la persona: sus iniciales se muestran si no hay foto o no carga. */
  nombre: string;
  /** Tamaño, forma y colores los decide quien la usa. */
  className?: string;
}

/** Foto de perfil real (URL firmada) o, si no hay foto, las iniciales. Decorativa: el nombre ya va en el texto. */
export default function FotoPersona({ path, nombre, className }: Props) {
  const url = useAvatarUrl(path);
  // Guarda la URL que falló: otra URL (otra foto) vuelve a intentarse sola.
  const [fallida, setFallida] = useState<string | null>(null);
  const mostrar = url && url !== fallida ? url : null;

  return (
    <span aria-hidden="true" className={`flex items-center justify-center overflow-hidden ${className ?? ''}`}>
      {mostrar ? (
        <img src={mostrar} alt="" className="h-full w-full object-cover" onError={() => setFallida(mostrar)} />
      ) : (
        iniciales(nombre)
      )}
    </span>
  );
}
