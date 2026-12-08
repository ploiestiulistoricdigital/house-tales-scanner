import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type * as Leaflet from "leaflet";
import type { MarkerGroup } from "@/lib/trail";

const PLOIESTI: [number, number] = [44.9416, 26.0225];

export type TrailMarker<B> = MarkerGroup<B> & { title: string };

/**
 * The Trail's markers on an OpenStreetMap map. Leaflet needs the browser, so it
 * is loaded in an effect and the server renders only the empty box.
 */
export function TrailMap<B>({
  markers,
  label,
  renderPopup,
}: {
  markers: TrailMarker<B>[];
  label: string;
  renderPopup: (marker: TrailMarker<B>) => ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [leaflet, setLeaflet] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [open, setOpen] = useState<{
    marker: TrailMarker<B>;
    popup: Leaflet.Popup;
    node: HTMLElement;
  } | null>(null);

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let cancelled = false;
    import("leaflet").then(({ default: L }) => {
      if (cancelled || !box.current) return;
      map = L.map(box.current).setView(PLOIESTI, 13);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      setLeaflet({ L, map });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!leaflet) return;
    const { L, map } = leaflet;
    const layer = L.layerGroup().addTo(map);
    for (const marker of markers) {
      const count = marker.items.length;
      const icon = L.divIcon({
        className: `trail-marker${marker.approximate ? " trail-marker--approximate" : ""}`,
        html: count > 1 ? String(count) : "",
        iconSize: [28, 28],
        popupAnchor: [0, -14],
      });
      const node = document.createElement("div");
      const pin = L.marker([marker.lat, marker.lng], { icon, title: marker.title })
        .bindPopup(node, { minWidth: 220, maxWidth: 260, maxHeight: 320 })
        .addTo(layer);
      pin.on("popupopen", ({ popup }) => setOpen({ marker, popup, node }));
    }
    if (markers.length) {
      map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), {
        padding: [32, 32],
        maxZoom: 17,
      });
    } else {
      map.setView(PLOIESTI, 13);
    }
    return () => {
      layer.remove();
      setOpen(null);
    };
  }, [leaflet, markers]);

  // The popup was sized while empty; measure it again once React has filled it.
  useEffect(() => {
    open?.popup.update();
  }, [open]);

  return (
    <>
      {/* `isolate` keeps Leaflet's high z-indexes below the site header. */}
      <div
        ref={box}
        role="region"
        aria-label={label}
        className="trail-map isolate relative z-0 h-[60dvh] min-h-80 w-full rounded-md border border-border/70 bg-muted sm:h-[32rem]"
      />
      {open && createPortal(renderPopup(open.marker), open.node)}
    </>
  );
}
