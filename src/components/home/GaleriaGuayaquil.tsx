import { Link } from 'react-router';

/**
 * Fotos reales de lugares de Guayaquil con `photo_credit.kind === 'lugar'` (migración 20261210000041_lugares_50_sin_repetidas.sql).
 * Lista fija: `id` = id del lugar publicado; `foto` = `photo_url` de la migración; autor y licencia = crédito corto.
 */
const FOTOS_GUAYAQUIL = [
  { id: 'osm-way-434545840', nombre: '44KO Boxing Club', foto: '/img/lugares/way-434545840-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-node-4286202039', nombre: 'Carla Sala Dance', foto: '/img/lugares/node-4286202039-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-way-1213325689', nombre: 'Cancha de Fútbol', foto: '/img/lugares/way-1213325689-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-way-429505244', nombre: 'Crossfit Guayaquil', foto: '/img/lugares/way-429505244-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-node-4311473887', nombre: 'Karinska Academia de Danza', foto: '/img/lugares/node-4311473887-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-way-35402805', nombre: 'Estadio Monumental Banco Pichincha', foto: '/img/lugares/way-35402805.webp', autor: 'Murray Foubister', licencia: 'CC BY-SA 2.0' },
  { id: 'osm-way-665820747', nombre: 'Estadio Christian Benítez Betancourt', foto: '/img/lugares/way-665820747.webp', autor: 'Darb95', licencia: 'CC BY-SA 4.0' },
  { id: 'osm-node-4325536988', nombre: 'Bailoterapia', foto: '/img/lugares/node-4325536988-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
] as const;

/** Inicio: «Guayaquil en movimiento», un video corto y una galería de lugares reales de la ciudad. */
export default function GaleriaGuayaquil() {
  return (
    <section data-galeria="guayaquil" aria-labelledby="guayaquil-en-movimiento" className="w-full bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 id="guayaquil-en-movimiento" className="display text-center text-3xl text-navy-900 md:text-4xl">
          Guayaquil en movimiento
        </h2>

        <div className="mt-8 overflow-hidden rounded-[1.75rem] bg-navy-900 shadow-xl shadow-navy-900/5">
          <video
            src="/video/inicio-portada.mp4"
            poster="/video/inicio-portada.jpg"
            preload="none"
            muted
            playsInline
            controls
            aria-label="Video: Guayaquil en movimiento"
            className="aspect-video h-auto w-full object-cover"
          />
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {FOTOS_GUAYAQUIL.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-[1.75rem] bg-white shadow-xl shadow-navy-900/5">
              <figure className="flex h-full flex-col">
                <img
                  src={item.foto}
                  alt={`Foto de ${item.nombre} en Guayaquil`}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="flex flex-1 flex-col gap-1 p-3 md:p-4">
                  <Link to={`/lugares/${item.id}`} className="font-bold text-navy-900 hover:text-brand-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
                    {item.nombre}
                  </Link>
                  <span className="text-xs text-slate-500">{item.autor} · {item.licencia}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
