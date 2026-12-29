// Turns the light Markdown in Zoe's replies into plain blocks the chat window
// draws with React elements. Only line breaks, bold and simple lists are kept;
// every other asterisk is dropped, and nothing is ever treated as HTML.

export interface Span {
  text: string;
  bold: boolean;
}

export type Block =
  | { type: 'paragraph'; lines: Span[][] }
  | { type: 'bullets'; items: Span[][] }
  | { type: 'numbers'; start: number; items: Span[][] };

/** Bold runs between ** pairs. A ** still waiting for its partner (an answer
 *  that is streaming in) bolds the rest of its line. */
export function parseInline(line: string): Span[] {
  const spans: Span[] = [];
  line.split('**').forEach((part, index) => {
    const text = part.replace(/\*/g, '');
    const bold = index % 2 === 1;
    if (text === '' || (bold && text.trim() === '')) return;
    const last = spans[spans.length - 1];
    if (last && last.bold === bold) last.text += text;
    else spans.push({ text, bold });
  });
  return spans;
}

const BULLET = /^[*\-•]\s+(.*)$/;
const NUMBER = /^(\d{1,3})[.)]\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*)$/;
// A list marker or rule with nothing after it yet.
const EMPTY_MARKER = /^([*\-•]|[-*_]{3,})$/;

export function parseChatMarkdown(text: string): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line === '') {
      current = null;
      continue;
    }
    if (EMPTY_MARKER.test(line)) continue;

    const bullet = BULLET.exec(line);
    const number = bullet ? null : NUMBER.exec(line);
    const heading = bullet || number ? null : HEADING.exec(line);

    if (bullet) {
      const spans = parseInline(bullet[1] ?? '');
      if (spans.length === 0) continue;
      if (current?.type !== 'bullets') {
        current = { type: 'bullets', items: [] };
        blocks.push(current);
      }
      current.items.push(spans);
    } else if (number) {
      const spans = parseInline(number[2] ?? '');
      if (spans.length === 0) continue;
      if (current?.type !== 'numbers') {
        current = { type: 'numbers', start: Number(number[1]), items: [] };
        blocks.push(current);
      }
      current.items.push(spans);
    } else {
      const spans = heading
        ? parseInline(heading[1] ?? '').map((span) => ({ ...span, bold: true }))
        : parseInline(line);
      if (spans.length === 0) continue;
      if (current?.type !== 'paragraph') {
        current = { type: 'paragraph', lines: [] };
        blocks.push(current);
      }
      current.lines.push(spans);
    }
  }
  return blocks;
}
