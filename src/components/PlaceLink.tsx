import { useState, type MouseEvent } from "react";
import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { mapsEmbedUrl, mapsUrl } from "@/lib/location";

/** A Building's address, which opens a map of the place over the page. */
export function PlaceLink({
  label,
  name,
  location,
  address,
}: {
  label: string;
  name: string;
  location: string | null;
  /** The Romanian address, which is what the map searches for. */
  address: string | null;
}) {
  const [open, setOpen] = useState(false);
  const { t, lang } = useI18n();
  const url = mapsUrl(location, address);
  const embedUrl = mapsEmbedUrl(location, address, lang);
  if (!url || !embedUrl) return <span>{label}</span>;

  // A modified click keeps its usual meaning: open Google Maps in a new tab.
  function onClick(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-haspopup="dialog"
        onClick={onClick}
        className="underline underline-offset-4"
      >
        {label}
      </a>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-3 rounded-md p-4 font-sans not-italic text-foreground sm:p-6 [&>button]:right-2 [&>button]:top-2 [&>button]:p-3">
          <DialogHeader className="pr-9 text-left">
            <DialogTitle className="font-display text-xl leading-tight sm:text-2xl">{name}</DialogTitle>
            <DialogDescription className="text-sm sm:text-base">{label}</DialogDescription>
          </DialogHeader>
          <iframe
            src={embedUrl}
            title={`${t("map.title")}: ${name}`}
            className="h-[60dvh] min-h-0 w-full rounded-sm border border-border/70 bg-muted sm:h-[28rem]"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">{t("map.notice")}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <ExternalLink className="h-4 w-4" /> {t("map.openInGoogle")}
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
