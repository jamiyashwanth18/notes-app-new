/**
 * Shared rich-text support for notes (US-007, AC-014): a small, serialisable
 * formatting language -- "# " starts a heading, "- " starts a bulleted list item,
 * and "**text**" marks bold text -- plus the editor toolbar that writes it and the
 * renderer that reads it back with its formatting preserved.
 *
 * The format is plain text, so it round-trips exactly through `content` on
 * NoteCreateRequest / NoteResponse with nothing lost and nothing to parse on the
 * server.
 */
import * as React from "react";

export type RichTextFormat = "bold" | "heading" | "list";

/** Where the toolbar inserts: the caret, or the current text selection. */
export interface RichTextSelection {
  start: number;
  end: number;
}

/**
 * Applies one formatting action to `value` at `selection`, the way the toolbar
 * buttons do: wraps the selection in `**...**` for bold, or prefixes the current
 * line with "# " (heading) or "- " (list). Pure, so it is easy to unit test and to
 * reuse between the editor and anything that drives it programmatically.
 */
export function applyRichTextFormat(
  value: string,
  selection: RichTextSelection,
  format: RichTextFormat,
): { next: string; caret: number } {
  const { start, end } = selection;
  if (format === "bold") {
    const selected = value.slice(start, end) || "important";
    const next = value.slice(0, start) + "**" + selected + "**" + value.slice(end);
    return { next, caret: start + selected.length + 4 };
  }
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const prefix = format === "heading" ? "# " : "- ";
  const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
  return { next, caret: start + prefix.length };
}

export interface RichTextEditorProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
  className?: string;
}

/**
 * The note composer's rich-text input: a toolbar (heading, bold, bulleted list)
 * over a plain textarea that stores the formatting marks the toolbar writes.
 * Content typed or inserted here is exactly what is sent as `content` on
 * POST /spaces/{id}/notes, so nothing is lost between what the member saw while
 * writing and what every member of the space reads afterwards.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  rows = 10,
  placeholder,
  className = "",
}: RichTextEditorProps) {
  const ref = React.useRef<HTMLTextAreaElement | null>(null);

  function format(kind: RichTextFormat) {
    const ta = ref.current;
    const start = ta ? ta.selectionStart : value.length;
    const end = ta ? ta.selectionEnd : value.length;
    const { next, caret } = applyRichTextFormat(value, { start, end }, kind);
    onChange(next);
    requestAnimationFrame(() => {
      if (ta) {
        ta.focus();
        ta.setSelectionRange(caret, caret);
      }
    });
  }

  return (
    <div className={className}>
      <div role="group" aria-label="Formatting" className="flex flex-wrap gap-2">
        <button type="button" onClick={() => format("heading")}>
          Heading
        </button>
        <button type="button" onClick={() => format("bold")}>
          Bold
        </button>
        <button type="button" onClick={() => format("list")}>
          Bulleted list
        </button>
      </div>
      <p className="mt-2 text-xs">
        Headings start with #, list items with a dash, bold text sits between double asterisks.
      </p>
      <textarea
        id={id}
        ref={ref}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full"
      />
    </div>
  );
}

type RichTextBlock =
  | { kind: "h"; key: number; text: string }
  | { kind: "list"; key: number; items: string[] }
  | { kind: "p"; key: number; text: string };

/** Parses the toolbar's format into blocks a renderer can walk. */
export function parseRichText(content: string): RichTextBlock[] {
  const blocks: RichTextBlock[] = [];
  content.split("\n").forEach((line, i) => {
    if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "list") last.items.push(line.slice(2));
      else blocks.push({ kind: "list", key: i, items: [line.slice(2)] });
    } else if (line.startsWith("# ")) {
      blocks.push({ kind: "h", key: i, text: line.slice(2) });
    } else if (line.trim()) {
      blocks.push({ kind: "p", key: i, text: line });
    }
  });
  return blocks;
}

function inlineMarks(text: string, base: string): React.ReactNode[] {
  return text.split("**").map((part, i) =>
    i % 2 === 1 ? (
      <strong key={`${base}-${i}`} className="font-bold">
        {part}
      </strong>
    ) : (
      <React.Fragment key={`${base}-${i}`}>{part}</React.Fragment>
    ),
  );
}

export interface RichTextContentProps {
  content: string;
  className?: string;
}

/**
 * Renders a note's `content` with its formatting preserved (AC-014): headings,
 * bulleted lists and bold text, read back from the same marks the editor writes.
 */
export function RichTextContent({ content, className = "" }: RichTextContentProps) {
  const blocks = parseRichText(content);
  if (blocks.length === 0) return null;
  return (
    <div className={"space-y-4 " + className}>
      {blocks.map((b) =>
        b.kind === "h" ? (
          <h3 key={b.key} className="text-2xl font-semibold">
            {b.text}
          </h3>
        ) : b.kind === "list" ? (
          <ul key={b.key} className="list-disc space-y-1 pl-5">
            {b.items.map((it, j) => (
              <li key={j}>{inlineMarks(it, `${b.key}-${j}`)}</li>
            ))}
          </ul>
        ) : (
          <p key={b.key} className="leading-relaxed">
            {inlineMarks(b.text, String(b.key))}
          </p>
        ),
      )}
    </div>
  );
}
