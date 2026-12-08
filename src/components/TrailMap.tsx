import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type * as Leaflet from "leaflet";
import { Church, House, Landmark, MapPin } from "lucide-react";
import type { MarkerGroup, TrailIcon } from "@/lib/trail";

const PLOIESTI: [number, number] = [44.9416, 26.0225];
/** Names would pile up on each other when zoomed out further than this. */
const NAMES_FROM_ZOOM = 16;
const ICONS = { church: Church, house: House, monument: Landmark, pin: MapPin };

export type TrailMarker<B> = MarkerGroup<B> & { title: string; name: string };

/**
 * The Trail's markers on an OpenStreetMap map. Leaflet needs the browser, so it
 * is loaded in an effect and the server renders only the empty box.
 */
export function TrailMap<B>({
  markers,
  icon,
  label,
  renderPopup,
}: {
  markers: TrailMarker<B>[];
  icon: TrailIcon;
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
  // The elements inside the markers, for React to draw the icon into.
  const [faces, setFaces] = useState<{ node: HTMLElement; count: number }[]>([]);
  const Icon = ICONS[icon];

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
      const toggleNames = () =>
        box.current?.classList.toggle("trail-map--names", map!.getZoom() >= NAMES_FROM_ZOOM);
      map.on("zoomend", toggleNames);
      toggleNames();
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
    const drawn: { node: HTMLElement; count: number }[] = [];
    for (const marker of markers) {
      const face = document.createElement("span");
      drawn.push({ node: face, count: marker.items.length });
      const divIcon = L.divIcon({
        className: `trail-marker${marker.approximate ? " trail-marker--approximate" : ""}`,
        html: face,
        iconSize: [34, 34],
        popupAnchor: [0, -17],
        tooltipAnchor: [17, 0],
      });
      const node = document.createElement("div");
      // Set as text: Leaflet would read a string as HTML.
      const name = document.createElement("span");
      name.textContent = marker.name;
      const pin = L.marker([marker.lat, marker.lng], { icon: divIcon, title: marker.title })
        .bindPopup(node, { minWidth: 220, maxWidth: 260, maxHeight: 320 })
        .bindTooltip(name, { permanent: true, direction: "right", className: "trail-name" })
        .addTo(layer);
      pin.on("popupopen", ({ popup }) => setOpen({ marker, popup, node }));
    }
    setFaces(drawn);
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
      {faces.map(({ node, count }, i) =>
        createPortal(
          <>
            <Icon aria-hidden className="h-[18px] w-[18px]" />
            {count > 1 && <span className="trail-marker-count">{count}</span>}
          </>,
          node,
          String(i),
        ),
      )}
      {open && createPortal(renderPopup(open.marker), open.node)}
    </>
  );
}
