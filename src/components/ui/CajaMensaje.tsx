import { useId, type FormEvent } from 'react';
import { Send } from 'lucide-react';

interface Props {
  value: string;
  onChange: (texto: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  enviando: boolean;
  maxLength: number;
  error?: string | null;
}

/** Caja de escribir de los chats, tipo WhatsApp: una línea con el botón «Enviar» al lado. Enter envía; Shift+Enter hace salto de línea. */
export default function CajaMensaje({ value, onChange, onSubmit, enviando, maxLength, error }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <form onSubmit={onSubmit} noValidate className="border-t border-slate-100 px-3 py-2 md:px-4">
      <div className="flex items-end gap-2">
        <label htmlFor={id} className="sr-only">Escribe un mensaje</label>
        <textarea
          id={id}
          rows={1}
          value={value}
          maxLength={maxLength}
          placeholder="Escribe un mensaje"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`max-h-32 min-h-11 flex-1 resize-none rounded-2xl border bg-slate-50 px-4 py-2.5 text-sm text-navy-900 outline-none placeholder:text-slate-400 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 ${error ? 'border-red-500' : 'border-slate-200'}`}
        />
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-orange px-4 text-sm font-bold text-white transition-colors hover:bg-brand-orange-dark disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {enviando ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
      {error ? <p id={errorId} className="mt-1 text-sm font-semibold text-red-600">{error}</p> : null}
    </form>
  );
}
