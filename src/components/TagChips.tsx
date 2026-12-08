import { sortTags, tagName, type Tag } from "@/lib/tags";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function TagChips({ tags, className }: { tags: Tag[]; className?: string }) {
  const { lang } = useI18n();
  if (tags.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {sortTags(tags, lang).map((tag) => (
        <li
          key={tag.id}
          className="rounded-sm border border-border/80 bg-secondary/60 px-2.5 py-1 text-xs uppercase tracking-widest text-foreground"
        >
          {tagName(tag, lang)}
        </li>
      ))}
    </ul>
  );
}
