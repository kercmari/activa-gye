/** Video de fondo de una portada: en bucle, sin sonido, decorativo. `nombre` = archivo en `public/video/<nombre>.mp4` (y su `.jpg` como imagen fija). */
export default function PortadaVideo({ nombre, className = '' }: { nombre: string; className?: string }) {
  return (
    <video
      src={`/video/${nombre}.mp4`}
      poster={`/video/${nombre}.jpg`}
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}
