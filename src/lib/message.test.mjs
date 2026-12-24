import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBody, MAX_BODY, parseMessage } from "./message.ts";

const message = { name: " Jan Kowalski ", email: " jan@poczta.example ", body: "  Zalany MacBook.\n\tNie włącza się. " };

test("poprawna wiadomość traci tylko zbędne odstępy na brzegach", () => {
  assert.deepEqual(parseMessage(message), {
    name: "Jan Kowalski",
    email: "jan@poczta.example",
    body: "Zalany MacBook.\n\tNie włącza się.",
  });
});

test("serwer odrzuca puste, za długie i podrobione wiadomości", () => {
  for (const wrong of [
    { name: "Jan" },
    { email: "jan" },
    { body: " \n " },
    { body: "a".repeat(MAX_BODY + 1) },
    { body: "a\0b" },
    { body: "a\ud800b" },
    { body: 5 },
    { name: ["Jan Kowalski"] },
  ])
    assert.equal(parseMessage({ ...message, ...wrong }), null, JSON.stringify(wrong));
  for (const wrong of [null, undefined, "tekst", []]) assert.equal(parseMessage(wrong), null);
  assert.equal(checkBody(` ${"a".repeat(MAX_BODY)} `), null);
});
