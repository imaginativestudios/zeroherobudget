import { describe, expect, it } from "vitest";
import { isFocusedPage } from "@/lib/focusedPages";

const roots = [
  "/auth",
  "/reset-password",
  "/accept-invite",
  "/onboarding",
  "/plaid-oauth",
  "/checkout-success",
  "/unavailable",
  "/admin",
  "/internal",
  "/style-guide",
];

describe("pages that hide the Feedback and Ask Zoe buttons", () => {
  it.each(roots)("hides them on %s, with or without a trailing slash", (root) => {
    expect(isFocusedPage(root)).toBe(true);
    expect(isFocusedPage(`${root}/`)).toBe(true);
  });

  it.each(roots)("hides them on a page under %s", (root) => {
    expect(isFocusedPage(`${root}/anything`)).toBe(true);
    expect(isFocusedPage(`${root}/anything/deeper/`)).toBe(true);
  });

  it("covers the page /join redirects to", () => {
    expect(isFocusedPage("/internal/join-beta")).toBe(true);
    expect(isFocusedPage("/accept-invite/abc123")).toBe(true);
  });

  it.each(["/", "/dashboard", "/transactions", "/pricing", "/help", "/articles", "/learn", "/legal", "/privacy"])(
    "keeps them on %s",
    (path) => {
      expect(isFocusedPage(path)).toBe(false);
      expect(isFocusedPage(`${path}/`)).toBe(false);
    },
  );

  it.each(["/administrator", "/onboarding-tips", "/authors", "/internal-notes", "/style-guides", "/help/auth"])(
    "matches whole path segments only, so %s keeps them",
    (path) => {
      expect(isFocusedPage(path)).toBe(false);
    },
  );
});
