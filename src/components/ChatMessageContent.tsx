import { Fragment } from "react";
import { parseChatMarkdown, type Span } from "@/lib/chatMarkdown";

function Spans({ spans }: { spans: Span[] }) {
  return (
    <>
      {spans.map((span, index) =>
        span.bold ? (
          <strong key={index} className="font-semibold">{span.text}</strong>
        ) : (
          <Fragment key={index}>{span.text}</Fragment>
        ),
      )}
    </>
  );
}

/** Zoe's reply with line breaks, bold and simple lists, built from elements only. */
export function ChatMessageContent({ text }: { text: string }) {
  const blocks = parseChatMarkdown(text);
  return (
    <div className="space-y-2 break-words">
      {blocks.map((block, index) => {
        if (block.type === "bullets") {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.items.map((item, i) => (
                <li key={i}><Spans spans={item} /></li>
              ))}
            </ul>
          );
        }
        if (block.type === "numbers") {
          return (
            <ol key={index} start={block.start} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, i) => (
                <li key={i}><Spans spans={item} /></li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index}>
            {block.lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                <Spans spans={line} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
