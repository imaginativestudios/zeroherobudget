import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));
const quoted = (text: string) => [...text.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();

Deno.test("the email log accepts every type the logger can send", async () => {
  const logger = await read("../_shared/emailLogger.ts");
  const types = quoted(logger.match(/export type EmailType = ([^;]+);/)![1]);

  const dir = new URL("../../migrations/", import.meta.url);
  const names = [...Deno.readDirSync(dir)].map((f) => f.name).filter((n) => n.endsWith(".sql")).sort();
  let allowed = "";
  for (const name of names) {
    const sql = await Deno.readTextFile(new URL(name, dir));
    for (const m of sql.matchAll(/CHECK \(email_type IN \(([^)]+)\)\)/g)) allowed = m[1];
  }
  assertEquals(quoted(allowed), types);
});

// Resend v4 ignores `reply_to` without an error.
Deno.test("every billing email sets replyTo", async () => {
  const source = await read("./index.ts");
  assertEquals(source.includes("reply_to:"), false);
  assertEquals(source.split("emails.send(").length, source.split("replyTo:").length);
});
