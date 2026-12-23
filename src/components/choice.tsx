import { formatPrice } from "@/lib/products";
import { pl } from "@/lib/shop";

/** Pola wyboru w postaci kart z nazwą, opisem i ewentualną ceną. */
export function Choice<Id extends string>({
  label,
  name,
  options,
  value,
  onChange,
}: {
  label: string;
  name: string;
  options: Record<Id, { name: string; note: string; price?: number }>;
  value?: Id;
  onChange: (id: Id) => void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{label}</legend>
      {(Object.keys(options) as Id[]).map((id) => {
        const { name: title, note, price } = options[id];
        return (
          <label
            key={id}
            className="flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="size-5 shrink-0 cursor-pointer accent-primary outline-none"
            />
            <span className="flex-1">
              <span className="block font-medium">{title}</span>
              <span className="block text-sm text-muted-foreground">{pl(note)}</span>
            </span>
            {price !== undefined && <span className="font-medium">{formatPrice(price)}</span>}
          </label>
        );
      })}
    </fieldset>
  );
}
