import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { signupGreeting, signupWelcomeText } from "./_templates/signup-welcome.tsx";

Deno.test("greets by trimmed first name, or 'Hi there,' when none", () => {
  assertEquals(signupGreeting("  Sam "), "Hi Sam,");
  assertEquals(signupGreeting("   "), "Hi there,");
  assertEquals(signupGreeting(null), "Hi there,");
});

Deno.test("welcome text is the agreed wording with no dashes or emoji", () => {
  assertEquals(
    signupWelcomeText("Sam"),
    "Hi Sam,\n\nThank you so much for signing up for Zero Hero! I'm Gina, and I built it after we paid off more than $75K in debt. It took us four years, and I wish we'd had something like this back then.\n\nIf you ever have a question, an idea, or just want to tell me how your plan is going, reply to this email anytime. It comes straight to me and I read every one.\n\nThank you!\nGina",
  );
  assert(!/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(signupWelcomeText(null)));
});

Deno.test("the send is claimed once and released when sending fails", async () => {
  const source = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const claim = source.indexOf('.is("welcome_email_sent_at", null)');
  const send = source.indexOf("resend.emails.send");
  assert(claim > 0 && claim < send, "claim must happen before the send");
  assert(source.includes("update({ welcome_email_sent_at: null })"), "failed send releases the claim");
  assert(!source.includes("req.json"), "identity must come from the token, not the body");
});
