// Zoe's replies: line breaks, bold and simple lists, with no raw Markdown left.
import { describe, expect, test } from "vitest";
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseChatMarkdown, parseInline } from "@/lib/chatMarkdown";
import { ChatMessageContent } from "@/components/ChatMessageContent";

const ANSWER = [
  "Here is how to choose:",
  "",
  "* **Choose Debt Snowball if:** you want quick wins.",
  "* **Choose Debt Avalanche if:** you want to pay less interest.",
  "",
  "Next steps:",
  "1. List your debts",
  "2. Pick a *strategy*",
  "Then stick with it.",
].join("\n");

describe("Zoe's formatting", () => {
  test("bullets, numbers and bold become real elements with no asterisks left", () => {
    const { container } = render(<ChatMessageContent text={ANSWER} />);
    expect(container.textContent).not.toContain("*");
    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
    expect(container.querySelectorAll("ol > li")).toHaveLength(2);
    const bold = [...container.querySelectorAll("strong")].map((el) => el.textContent);
    expect(bold).toEqual(["Choose Debt Snowball if:", "Choose Debt Avalanche if:"]);
    expect(container.querySelector("ul > li")?.textContent).toBe("Choose Debt Snowball if: you want quick wins.");
    // Single asterisks are dropped, never turned into italics.
    expect(container.querySelector("em, i")).toBeNull();
    expect(container.querySelector("ol")?.textContent).toContain("Pick a strategy");
  });

  test("blank lines separate paragraphs and single breaks stay as line breaks", () => {
    const { container } = render(<ChatMessageContent text={"First line\nSecond line\n\nNew paragraph"} />);
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(container.querySelectorAll("p")[0]?.querySelectorAll("br")).toHaveLength(1);
  });

  test("a half-finished bold shows as bold text without its asterisks", () => {
    expect(parseInline("**Choose Debt Snow")).toEqual([{ text: "Choose Debt Snow", bold: true }]);
    expect(parseInline("Pay **the small")).toEqual([
      { text: "Pay ", bold: false },
      { text: "the small", bold: true },
    ]);
    // Markers that arrive before their text draw nothing.
    expect(parseInline("Pay the smallest **")).toEqual([{ text: "Pay the smallest ", bold: false }]);
    expect(parseInline("Pay the smallest *")).toEqual([{ text: "Pay the smallest ", bold: false }]);
    expect(parseChatMarkdown("Intro\n*")).toEqual([{ type: "paragraph", lines: [[{ text: "Intro", bold: false }]] }]);
    expect(parseChatMarkdown("Intro\n* **Cho")).toEqual([
      { type: "paragraph", lines: [[{ text: "Intro", bold: false }]] },
      { type: "bullets", items: [[{ text: "Cho", bold: true }]] },
    ]);
  });

  test("every step of a streaming answer is free of asterisks", () => {
    for (let end = 1; end <= ANSWER.length; end++) {
      const text = parseChatMarkdown(ANSWER.slice(0, end))
        .flatMap((block) => (block.type === "paragraph" ? block.lines : block.items))
        .flat()
        .map((span) => span.text)
        .join("");
      expect(text).not.toContain("*");
    }
  });

  test("markup in an answer is shown as text, and numbering continues from its first number", () => {
    const { container } = render(<ChatMessageContent text={'<img src=x onerror="alert(1)">\n\n3. Third\n4. Fourth'} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
    expect(container.querySelector("ol")?.getAttribute("start")).toBe("3");
  });

  test("the chat window builds replies from elements, never raw HTML", () => {
    for (const file of ["src/components/ChatbotWidget.tsx", "src/components/ChatMessageContent.tsx"]) {
      expect(readFileSync(path.resolve(__dirname, "../..", file), "utf8")).not.toContain("dangerouslySetInnerHTML");
    }
  });
});
