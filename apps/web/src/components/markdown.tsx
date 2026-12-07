import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Server-side Markdown rendering. react-markdown produces React elements and
// never parses raw HTML (no rehype-raw), so HTML in the source renders as
// literal text — the "disable raw HTML" safeguard from the architecture doc.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose prose-zinc max-w-none dark:prose-invert">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
