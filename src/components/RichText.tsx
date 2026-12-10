import { richBlocks } from "@/lib/rich-text";

/** The look shared by the long-form bodies (Building history, stories, articles). */
export const RICH_BODY_CLASS =
  "rich-text-content max-w-none font-serif text-foreground text-lg sm:text-xl leading-[1.7]";

/**
 * A stored rich-text value on a public page. The only place on the public side
 * that injects HTML, and only ever sanitized HTML (see `richBlocks`). Legacy
 * plain text is shown as paragraphs, or with its line breaks kept when
 * `plain="pre-line"` (short fields such as names and roles).
 */
export function RichText({
  value,
  className,
  plain = "paragraphs",
}: {
  value: string;
  className?: string;
  plain?: "paragraphs" | "pre-line";
}) {
  const block = richBlocks(value);
  if (block.kind === "html") {
    return <div className={className} dangerouslySetInnerHTML={{ __html: block.html }} />;
  }
  if (plain === "pre-line") {
    return <div className={`${className ?? ""} whitespace-pre-line`}>{value}</div>;
  }
  return (
    <div className={className}>
      {block.paragraphs.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
    </div>
  );
}
