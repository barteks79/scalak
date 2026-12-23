import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Hasła do kont pokazowych są jawne, więc zmiana hasła albo lista sesji (z adresami IP innych gości) nie może być dostępna.
const open = ["/api/auth/sign-in/email", "/api/auth/sign-out", "/api/auth/get-session"];

export const { GET, POST } = toNextJsHandler(async (request: Request) =>
  open.includes(new URL(request.url).pathname) ? auth.handler(request) : new Response(null, { status: 404 }),
);
