import { CheckIcon } from "lucide-react";

/** Zielony znak za tytułem potwierdzenia. Rośnie razem z tekstem, w którym stoi. */
export function SuccessMark() {
  return (
    <span
      aria-hidden
      className="ml-[0.4em] inline-grid size-[1.2em] place-items-center rounded-full bg-green-600 text-white motion-safe:animate-in motion-safe:zoom-in-50"
    >
      <CheckIcon strokeWidth={3} className="size-[0.7em]" />
    </span>
  );
}
