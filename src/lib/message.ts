// Zasady wiadomości z formularza kontaktowego, wspólne dla formularza i serwera.
import { check } from "./order.ts";

/** Najdłuższa wiadomość razem z podpisem mieści się w ciasteczku gościa, także gdy każdy znak zajmuje trzy bajty. */
export const MAX_BODY = 800;

export type MessageInput = { name: string; email: string; body: string };

/** Komunikat błędu albo null, gdy treść jest poprawna. Nowe wiersze i tabulatory są dozwolone. */
export function checkBody(value: string) {
  const text = value.trim();
  if (!text) return "Napisz, w czym możemy pomóc.";
  if (text.length > MAX_BODY) return `Skróć do ${MAX_BODY} znaków. Teraz jest ${text.length}.`;
  return /[^\P{Cc}\n\r\t]|\p{Cs}/u.test(text) ? "Usuń znaki specjalne." : null;
}

/** Wiadomość gotowa do zapisu albo null, gdy coś się nie zgadza. */
export function parseMessage(input: MessageInput) {
  const { name, email, body } = Object(input) as MessageInput;
  if ([name, email, body].some((value) => typeof value !== "string")) return null;
  if (check("name", name) || check("email", email) || checkBody(body)) return null;
  return { name: name.trim(), email: email.trim(), body: body.trim() };
}
