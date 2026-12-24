"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { cn } from "@/lib/utils";

/** Pole z etykietą i błędem pod spodem. Sprawdza je `validate`, a nie przeglądarka, bo jej komunikaty bywają w innym języku. */
export function Field({
  label,
  name,
  hint,
  validate,
  className,
  ...input
}: FieldPrimitive.Control.Props & {
  label: string;
  name: string;
  hint?: string;
  /** Drugi argument to wartości całego formularza. */
  validate?: (value: string, all: Record<string, unknown>) => string | null;
  className?: string;
}) {
  return (
    <FieldPrimitive.Root
      name={name}
      validate={validate && ((value, all) => validate(String(value ?? ""), all))}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <FieldPrimitive.Label className="font-medium">{label}</FieldPrimitive.Label>
      <FieldPrimitive.Control
        className="min-h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 read-only:bg-muted data-invalid:border-destructive"
        {...input}
      />
      {hint && <FieldPrimitive.Description className="text-sm text-muted-foreground">{hint}</FieldPrimitive.Description>}
      <FieldPrimitive.Error className="text-sm text-destructive" />
    </FieldPrimitive.Root>
  );
}
