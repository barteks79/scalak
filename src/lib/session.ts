import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Zalogowana osoba albo null. */
export async function getUser() {
  const requestHeaders = await headers();
  // Better Auth porównuje ważność sesji z bieżącym czasem, więc sprawdzenie nie może trafić do pobranej z góry strony.
  await io();
  const session = await auth.api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

/** Dla stron i akcji panelu. Każda sprawdza to sama, bo układ strony nie renderuje się przy każdym przejściu. */
export async function requireAdmin() {
  const user = await getUser();
  if (!user) redirect("/logowanie");
  if (user.role !== "admin") redirect("/profil");
}
