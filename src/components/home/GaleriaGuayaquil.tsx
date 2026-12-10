import { Link } from 'react-router';

/**
 * Fotos reales de lugares de Guayaquil con `photo_credit.kind === 'lugar'` (migración 20261210000041_lugares_50_sin_repetidas.sql).
 * Lista fija: `id` = id (uuid) del lugar publicado, igual en local y en la nube; `foto` = `photo_url` de la migración; autor y licencia = crédito corto.
 */
const FOTOS_GUAYAQUIL = [
  { id: '0ca0bdd8-4ff4-12cf-fda9-0cd9a3970f89', nombre: '44KO Boxing Club', foto: '/img/lugares/way-434545840-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: '99f9cd65-e400-8e86-dd54-eb878c024bfe', nombre: 'Carla Sala Dance', foto: '/img/lugares/node-4286202039-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'cea64b4c-2a22-3e0d-8e49-2a152c9c18ca', nombre: 'Cancha de Fútbol', foto: '/img/lugares/way-1213325689-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: 'd420cddc-8f71-fda0-81d4-fd007b6bab32', nombre: 'Crossfit Guayaquil', foto: '/img/lugares/way-429505244-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: '04f2b7d4-ffae-7e9e-07c3-15ff0a1149d4', nombre: 'Karinska Academia de Danza', foto: '/img/lugares/node-4311473887-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
  { id: '2df2984a-c2d5-1783-42f0-45d984ce779f', nombre: 'Estadio Monumental Banco Pichincha', foto: '/img/lugares/way-35402805.webp', autor: 'Murray Foubister', licencia: 'CC BY-SA 2.0' },
  { id: '6af80e57-6700-2e2f-a617-25640165ef60', nombre: 'Estadio Christian Benítez Betancourt', foto: '/img/lugares/way-665820747.webp', autor: 'Darb95', licencia: 'CC BY-SA 4.0' },
  { id: 'cbca6d6d-5a38-de39-27f0-e131471c6c24', nombre: 'Bailoterapia', foto: '/img/lugares/node-4325536988-mly1.webp', autor: 'kaartcam (Mapillary)', licencia: 'CC BY-SA 4.0' },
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
            src="/video/psicologia-portada.mp4"
            poster="/video/psicologia-portada.jpg"
            preload="none"
            muted
            playsInline
            controls
            aria-label="Video: Bosque Protector Cerro Blanco, Guayaquil"
            className="aspect-video h-auto w-full object-cover"
          />
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">Bosque Protector Cerro Blanco, Guayaquil · Crotopaxi · CC BY-SA 4.0</p>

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
