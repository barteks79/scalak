import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Line, Loading } from "@/components/loading";
import { date } from "@/components/orders";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { readVisitor, savesToDatabase } from "@/lib/demo";
import { shortName } from "@/lib/order";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Wiadomości w panelu" };

const list = "divide-y rounded-xl border";

export default function MessagesPage() {
  return (
    <Suspense fallback={<MessagesSkeleton />}>
      <Messages />
    </Suspense>
  );
}

/** Od najnowszej. W wersji pokazowej tylko te, które gość wysłał z tej przeglądarki. */
// shortcut: tylko 50 ostatnich, dodać strony jak w zamówieniach, gdy wiadomości będzie więcej.
async function readMessages() {
  if (savesToDatabase)
    return db
      .select({ createdAt: messages.createdAt, name: messages.name, body: messages.body })
      .from(messages)
      .orderBy(desc(messages.id))
      .limit(50);
  const visitor = await readVisitor();
  return visitor.messages.map((m) => ({ ...m, createdAt: new Date(m.createdAt * 1000) })).reverse();
}

async function Messages() {
  await requireAdmin();
  const shown = await readMessages();
  return (
    <>
      <h2 className="sr-only">Wiadomości</h2>
      {shown.length === 0 ? (
        <p className="rounded-xl border bg-muted p-8 text-2xl font-medium">Nie ma jeszcze żadnych wiadomości.</p>
      ) : (
        <ul aria-label="Lista wiadomości" className={list}>
          {shown.map(({ createdAt, name, body }, i) => (
            <li key={i} className="p-4 lg:p-6">
              <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                <strong className="font-medium">{shortName(name)}</strong>
                <span className="text-sm text-muted-foreground">{date.format(createdAt)}</span>
              </p>
              <p className="mt-2 max-w-[75ch] wrap-anywhere whitespace-pre-line">{body}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-muted-foreground">Adresy e-mail są ukryte, bo hasło do tego konta jest jawne.</p>
    </>
  );
}

function MessagesSkeleton() {
  return (
    <Loading>
      <div className={list}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="p-4 lg:p-6">
            <Line className="w-32" />
            <Line className="mt-2 w-full max-w-xl" />
          </div>
        ))}
      </div>
      <Line className="mt-6 w-lg" />
    </Loading>
  );
}
