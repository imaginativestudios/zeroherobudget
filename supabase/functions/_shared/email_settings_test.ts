import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));
const quoted = (text: string) => [...text.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();

Deno.test("the email log accepts every type the logger can send", async () => {
  const logger = await read("./emailLogger.ts");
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

// Resend v4 reads `replyTo` and ignores `reply_to` without an error. Older
// versions do the opposite, so every function stays on v4.
Deno.test("every email sent through Resend sets a reply address it will use", async () => {
  const root = new URL("../", import.meta.url);
  let checked = 0;
  for (const dir of Deno.readDirSync(root)) {
    if (!dir.isDirectory || dir.name === "_shared") continue;
    const source = await Deno.readTextFile(new URL(`${dir.name}/index.ts`, root));
    const sends = source.split("emails.send(").length - 1;
    if (sends === 0) continue;
    checked++;
    assertEquals(source.match(/npm:resend@(\d+)/)?.[1], "4", dir.name);
    assertEquals(source.includes("reply_to:"), false, dir.name);
    assertEquals(source.split("replyTo:").length - 1, sends, dir.name);
  }
  assertEquals(checked > 0, true);
});
