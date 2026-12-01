import { Leaf } from 'lucide-react';

export interface ParsedMealDetail {
  intro: string;
  ingredients: string[];
  tip: string | null;
}

const INGREDIENTS_HEADER = 'Ingredientes:';
const TIP_PREFIX = 'Tip de preparación saludable:';

/**
 * Interpreta el texto del detalle de una comida con el formato:
 *   <porción>
 *
 *   Ingredientes:
 *   - <ingrediente>
 *
 *   Tip de preparación saludable: <tip>
 * Sin la línea «Ingredientes:» el texto se devuelve tal cual, como párrafo.
 */
export function parseMealDetail(text: string): ParsedMealDetail {
  const lines = text.split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim() === INGREDIENTS_HEADER);
  if (headerIndex === -1) {
    return { intro: text, ingredients: [], tip: null };
  }

  const intro = lines.slice(0, headerIndex).join('\n').trim();
  const ingredients: string[] = [];
  let tip: string | null = null;

  for (const raw of lines.slice(headerIndex + 1)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith(TIP_PREFIX)) {
      const value = line.slice(TIP_PREFIX.length).trim();
      tip = value || null;
    } else if (line.startsWith('- ')) {
      const item = line.slice(2).trim();
      if (item) ingredients.push(item);
    }
  }

  return { intro, ingredients, tip };
}

/** Detalle de una comida principal: porción, lista de ingredientes y tip de preparación saludable. */
export default function MealDetail({ text, id }: { text: string; id?: string }) {
  const { intro, ingredients, tip } = parseMealDetail(text);
  const formatted = text.split(/\r?\n/).some((line) => line.trim() === INGREDIENTS_HEADER);

  if (!formatted) {
    return (
      <p id={id} className="whitespace-pre-line text-sm text-slate-600">
        {text}
      </p>
    );
  }

  return (
    <div id={id} className="space-y-3 text-sm text-slate-600">
      {intro ? <p className="whitespace-pre-line">{intro}</p> : null}
      {ingredients.length > 0 ? (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Ingredientes</p>
          <ul className="mt-1 list-disc pl-5">
            {ingredients.map((ingredient, i) => (
              <li key={`${i}-${ingredient}`}>{ingredient}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {tip ? (
        <div className="flex gap-2 rounded-xl bg-emerald-50 text-emerald-900 p-3">
          <Leaf aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-bold">Tip de preparación saludable</span>
            <span className="block">{tip}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
