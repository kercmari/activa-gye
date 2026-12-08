/** Crédito de la foto de un lugar: dice si es del lugar o referencial, y nombra autor y licencia con enlace a la fuente. */
import type { PhotoCredit } from '../../data';

export function esReferencial(credito: PhotoCredit | null | undefined): boolean {
  return credito?.kind === 'referencial';
}

export default function CreditoFoto({ credito }: { credito: PhotoCredit | null | undefined }) {
  if (!credito) return null;
  const titulo = credito.kind === 'referencial' ? 'Foto referencial de la actividad, no del lugar.' : 'Foto del lugar.';
  return (
    <p className="mt-2 text-xs text-slate-500">
      {titulo}{' '}
      <a href={credito.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy-900">
        {credito.author}
      </a>
      {' · '}
      {credito.license_url ? (
        <a href={credito.license_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy-900">
          {credito.license}
        </a>
      ) : (
        credito.license
      )}
    </p>
  );
}
