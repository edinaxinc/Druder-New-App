import { useEffect, useRef, useState, useCallback } from "react";
import { useTheme } from "./theme-provider";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Route } from "@shared/schema";

const LIGHT_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "administrative.land_parcel", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#eeeeee" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#e5e5e5" }] },
  { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#dadada" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
  { featureType: "transit.line", elementType: "geometry", stylers: [{ color: "#e5e5e5" }] },
  { featureType: "transit.station", elementType: "geometry", stylers: [{ color: "#eeeeee" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9c9c9" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
];

const DARK_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#212121" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#212121" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#757575" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#9e9e9e" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#2a2a2a" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1a1a1a" }] },
  { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { featureType: "road", elementType: "geometry.fill", stylers: [{ color: "#2c2c2c" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8a8a8a" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#373737" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3c3c3c" }] },
  { featureType: "road.highway.controlled_access", elementType: "geometry", stylers: [{ color: "#4e4e4e" }] },
  { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { featureType: "transit", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#000000" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#3d3d3d" }] },
];

function createDotMarker(color: string, borderColor: string, size: number = 14): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}" viewBox="0 0 ${size * 2} ${size * 2}">
    <circle cx="${size}" cy="${size}" r="${size - 1}" fill="${color}" stroke="${borderColor}" stroke-width="2"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createStopDotMarker(isDark: boolean): string {
  const fill = isDark ? "#ffffff" : "#000000";
  const border = isDark ? "#444444" : "#cccccc";
  return createDotMarker(fill, border, 8);
}

function formatPickupTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}

function extractAddressParts(address: string, addressName?: string | null): { street: string; area: string } {
  const parts = address.split(",").map(p => p.trim());
  if (addressName) {
    return { street: addressName, area: parts.slice(1, 3).join(", ") || "" };
  }
  return { street: parts[0] || address, area: parts.slice(1, 3).join(", ") || "" };
}

function getVisibleMapDimensions(snapPercent: number) {
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 400;
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
  const topPadding = 70;
  const bottomPadding = 20;
  const sidePadding = 40;
  const actualDrawerH = Math.round(viewportH * snapPercent);
  const actualVisibleH = viewportH - actualDrawerH - topPadding - bottomPadding;
  const actualVisibleCenterY = topPadding + Math.max(actualVisibleH, 0) / 2;
  const mapCenterY = viewportH / 2;
  const offsetY = mapCenterY - actualVisibleCenterY;
  const zoomSnapCap = Math.min(snapPercent, 0.6);
  const zoomDrawerH = Math.round(viewportH * zoomSnapCap);
  const zoomVisibleH = viewportH - zoomDrawerH - topPadding - bottomPadding;
  const visibleW = viewportW - sidePadding * 2;
  return { visibleW: Math.max(visibleW, 100), visibleH: Math.max(zoomVisibleH, 150), offsetY, drawerH: actualDrawerH };
}

function latRad(lat: number): number {
  const sin = Math.sin((lat * Math.PI) / 180);
  const radX2 = Math.log((1 + sin) / (1 - sin)) / 2;
  return Math.max(Math.min(radX2, Math.PI), -Math.PI) / 2;
}

function computeZoomLevel(mapPx: number, worldPx: number, fraction: number): number {
  return Math.log(mapPx / worldPx / fraction) / Math.LN2;
}

function getBoundsZoomLevel(bounds: any, mapDim: { width: number; height: number }): number {
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const latFraction = (latRad(ne.lat()) - latRad(sw.lat())) / Math.PI;
  const lngDiff = ne.lng() - sw.lng();
  const lngFraction = (lngDiff < 0 ? lngDiff + 360 : lngDiff) / 360;
  const latZoom = computeZoomLevel(mapDim.height, 256, latFraction);
  const lngZoom = computeZoomLevel(mapDim.width, 256, lngFraction);
  return Math.min(latZoom, lngZoom, 20);
}

function latToWorldY(lat: number): number {
  const sinLat = Math.sin((lat * Math.PI) / 180);
  return 256 * (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI));
}

function worldYToLat(worldY: number): number {
  const n = Math.PI - (2 * Math.PI * worldY) / 256;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function getOffsetCenter(bounds: any, offsetYPx: number, zoom: number): { lat: number; lng: number } {
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const centerLat = (ne.lat() + sw.lat()) / 2;
  const centerLng = (ne.lng() + sw.lng()) / 2;
  const scale = Math.pow(2, zoom);
  const centerWorldY = latToWorldY(centerLat) * scale;
  const adjustedWorldY = centerWorldY + offsetYPx;
  const adjustedLat = worldYToLat(adjustedWorldY / scale);
  return { lat: adjustedLat, lng: centerLng };
}

function createAddressLabelOverlay(
  gmaps: any,
  map: any,
  position: any,
  street: string,
  area: string,
  isDark: boolean,
  type: "pickup" | "dropoff" | "stop",
  pickupTime?: string | null,
): any {
  class AddressLabel extends gmaps.OverlayView {
    position: any;
    div: HTMLDivElement | null = null;

    constructor(pos: any) {
      super();
      this.position = pos;
      this.setMap(map);
    }

    onAdd() {
      this.div = document.createElement("div");
      this.div.style.position = "absolute";
      this.div.style.cursor = "default";
      this.div.style.whiteSpace = "nowrap";
      this.div.style.zIndex = type === "pickup" ? "20" : type === "dropoff" ? "15" : "10";

      const bgColor = isDark ? "#1a1a1a" : "#ffffff";
      const textColor = isDark ? "#ffffff" : "#000000";
      const subTextColor = isDark ? "#999999" : "#666666";
      const borderColor = isDark ? "#333333" : "#e0e0e0";
      const badgeBg = isDark ? "#333333" : "#f0f0f0";
      const badgeText = isDark ? "#cccccc" : "#444444";
      const chevronColor = isDark ? "#666666" : "#999999";

      const dotColor = type === "pickup" ? (isDark ? "#ffffff" : "#000000") : type === "dropoff" ? "transparent" : (isDark ? "#ffffff" : "#000000");
      const dotBorder = type === "dropoff" ? `2px solid ${isDark ? "#ffffff" : "#000000"}` : "none";
      const dotSize = type === "stop" ? "6px" : "8px";

      const timeHtml = type === "pickup" && pickupTime
        ? `<div style="display:flex;align-items:center;gap:3px;background:${badgeBg};border-radius:6px;padding:1px 5px;margin-left:auto;flex-shrink:0;">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="${badgeText}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span style="font-size:10px;font-weight:600;color:${badgeText};font-family:Inter,system-ui,sans-serif;letter-spacing:0.01em;">${pickupTime}</span>
          </div>`
        : "";

      this.div.innerHTML = `
        <div style="display:flex;align-items:center;gap:0;">
          <div style="display:flex;align-items:center;gap:0;">
            <div style="width:${dotSize};height:${dotSize};border-radius:50%;background:${dotColor};border:${dotBorder};flex-shrink:0;"></div>
            <div style="width:8px;height:2px;background:${borderColor};"></div>
          </div>
          <div style="display:flex;flex-direction:column;background:${bgColor};border:1px solid ${borderColor};border-radius:10px;padding:6px 8px 6px 10px;box-shadow:0 2px 8px rgba(0,0,0,${isDark ? '0.4' : '0.12'});max-width:220px;min-width:0;">
            <div style="display:flex;align-items:center;gap:4px;">
              <div style="font-size:13px;font-weight:600;color:${textColor};font-family:Inter,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3;flex:1;min-width:0;">${street}</div>
              ${timeHtml}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${chevronColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </div>
            ${area ? `<div style="font-size:11px;color:${subTextColor};font-family:Inter,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3;margin-top:1px;">${area}</div>` : ""}
          </div>
        </div>
      `;

      const panes = this.getPanes();
      panes?.overlayMouseTarget?.appendChild(this.div);
    }

    draw() {
      if (!this.div) return;
      const projection = this.getProjection();
      if (!projection) return;
      const point = projection.fromLatLngToDivPixel(this.position);
      if (!point) return;
      this.div.style.left = `${point.x}px`;
      this.div.style.top = `${point.y - (this.div.offsetHeight / 2)}px`;
    }

    onRemove() {
      if (this.div?.parentNode) {
        this.div.parentNode.removeChild(this.div);
      }
      this.div = null;
    }
  }

  return new AddressLabel(position);
}

interface RouteMapViewProps {
  route: Route | null;
  visible: boolean;
  onClose?: () => void;
  drawerSnap?: number | string | null;
}

export function RouteMapView({ route, visible, onClose, drawerSnap }: RouteMapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const overlaysRef = useRef<any[]>([]);
  const directionsRendererRef = useRef<any>(null);
  const boundsRef = useRef<any>(null);
  const { resolvedTheme } = useTheme();
  const [mapReady, setMapReady] = useState(false);
  const prevRouteIdRef = useRef<string | null>(null);
  const isDark = resolvedTheme === "dark";

  const snapPercent = typeof drawerSnap === "number" ? drawerSnap : 0.55;
  const snapPercentRef = useRef(snapPercent);
  snapPercentRef.current = snapPercent;

  const clearMap = useCallback(() => {
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    overlaysRef.current.forEach((o) => o.setMap(null));
    overlaysRef.current = [];
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setMap(null);
      directionsRendererRef.current = null;
    }
    boundsRef.current = null;
  }, []);

  useEffect(() => {
    if (!visible || !mapRef.current) return;

    const initMap = () => {
      if (!mapRef.current || mapInstanceRef.current) return;
      const styles = isDark ? DARK_MAP_STYLES : LIGHT_MAP_STYLES;
      const map = new (window as any).google.maps.Map(mapRef.current, {
        center: { lat: 40.7128, lng: -74.006 },
        zoom: 12,
        disableDefaultUI: true,
        zoomControl: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        gestureHandling: "greedy",
        styles,
      });
      mapInstanceRef.current = map;
      setMapReady(true);
    };

    if ((window as any).google?.maps) {
      initMap();
    } else {
      const checkInterval = setInterval(() => {
        if ((window as any).google?.maps) {
          clearInterval(checkInterval);
          initMap();
        }
      }, 200);
      return () => clearInterval(checkInterval);
    }
  }, [visible, isDark]);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const styles = isDark ? DARK_MAP_STYLES : LIGHT_MAP_STYLES;
    mapInstanceRef.current.setOptions({ styles });
  }, [isDark]);

  const smoothFitBounds = useCallback((bounds: any, snap: number, animate: boolean = true) => {
    const map = mapInstanceRef.current;
    if (!map || !bounds) return;
    const { visibleW, visibleH, offsetY } = getVisibleMapDimensions(snap);
    const zoom = Math.floor(getBoundsZoomLevel(bounds, { width: visibleW, height: visibleH }));
    const clampedZoom = Math.max(3, Math.min(zoom, 18));
    const center = getOffsetCenter(bounds, offsetY, clampedZoom);
    if (animate) {
      map.panTo(center);
      if (map.getZoom() !== clampedZoom) {
        map.setZoom(clampedZoom);
      }
    } else {
      map.setCenter(center);
      map.setZoom(clampedZoom);
    }
  }, []);

  useEffect(() => {
    if (mapInstanceRef.current && boundsRef.current) {
      smoothFitBounds(boundsRef.current, snapPercent, true);
    }
  }, [snapPercent, smoothFitBounds]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !route || !visible) return;

    if (prevRouteIdRef.current === route.id) return;
    prevRouteIdRef.current = route.id;

    clearMap();

    let cancelled = false;
    const map = mapInstanceRef.current;
    const gmaps = (window as any).google.maps;
    const directionsService = new gmaps.DirectionsService();
    const routeLineColor = isDark ? "#ffffff" : "#000000";

    const stops = route.stops?.filter((s: string | null) => s && s.trim()) || [];
    const waypoints = stops.map((stop: string) => ({
      location: stop,
      stopover: true,
    }));

    const pickupParts = extractAddressParts(route.fromAddress, route.fromAddressName);
    const dropoffParts = extractAddressParts(route.toAddress, route.toAddressName);

    directionsService.route(
      {
        origin: route.fromAddress,
        destination: route.toAddress,
        waypoints,
        travelMode: gmaps.TravelMode.DRIVING,
        optimizeWaypoints: false,
      },
      (result: any, status: any) => {
        if (cancelled) return;
        if (status === gmaps.DirectionsStatus.OK && result) {
          const renderer = new gmaps.DirectionsRenderer({
            map,
            directions: result,
            suppressMarkers: true,
            polylineOptions: {
              strokeColor: routeLineColor,
              strokeWeight: 5,
              strokeOpacity: 1,
            },
          });
          directionsRendererRef.current = renderer;

          const legs = result.routes[0]?.legs;
          if (!legs) return;

          const pickupOverlay = createAddressLabelOverlay(
            gmaps, map, legs[0].start_location,
            pickupParts.street, pickupParts.area,
            isDark, "pickup", route.pickupTime ? formatPickupTime(route.pickupTime) : null
          );
          overlaysRef.current.push(pickupOverlay);

          stops.forEach((_: string, i: number) => {
            const stopParts = extractAddressParts(stops[i]);
            const stopOverlay = createAddressLabelOverlay(
              gmaps, map, legs[i].end_location,
              stopParts.street, stopParts.area,
              isDark, "stop"
            );
            overlaysRef.current.push(stopOverlay);
          });

          const lastLeg = legs[legs.length - 1];
          const dropoffOverlay = createAddressLabelOverlay(
            gmaps, map, lastLeg.end_location,
            dropoffParts.street, dropoffParts.area,
            isDark, "dropoff"
          );
          overlaysRef.current.push(dropoffOverlay);

          const bounds = result.routes[0].bounds;
          if (bounds) {
            boundsRef.current = bounds;
            smoothFitBounds(bounds, snapPercentRef.current, false);
          }
        } else {
          const geocoder = new gmaps.Geocoder();
          const addresses = [route.fromAddress, ...stops, route.toAddress];
          const bounds = new gmaps.LatLngBounds();
          let resolved = 0;

          addresses.forEach((addr: string, index: number) => {
            geocoder.geocode({ address: addr }, (results: any, geoStatus: any) => {
              if (cancelled) return;
              resolved++;
              if (geoStatus === "OK" && results?.[0]) {
                const pos = results[0].geometry.location;
                bounds.extend(pos);

                const parts = extractAddressParts(addr, index === 0 ? route.fromAddressName : index === addresses.length - 1 ? route.toAddressName : null);
                const type = index === 0 ? "pickup" : index === addresses.length - 1 ? "dropoff" : "stop";
                const overlay = createAddressLabelOverlay(
                  gmaps, map, pos,
                  parts.street, parts.area,
                  isDark, type,
                  index === 0 && route.pickupTime ? formatPickupTime(route.pickupTime) : null
                );
                overlaysRef.current.push(overlay);
              }

              if (resolved === addresses.length) {
                boundsRef.current = bounds;
                smoothFitBounds(bounds, snapPercentRef.current, false);
              }
            });
          });
        }
      }
    );

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, route, visible, isDark, clearMap, smoothFitBounds]);

  useEffect(() => {
    if (!visible) {
      prevRouteIdRef.current = null;
      clearMap();
      mapInstanceRef.current = null;
      setMapReady(false);
    }
  }, [visible, clearMap]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-30 bg-background">
      <div ref={mapRef} className="w-full h-full" />

      <button
        onClick={onClose}
        className={cn(
          "absolute top-4 right-4 z-[60] w-10 h-10 rounded-full flex items-center justify-center",
          "bg-white dark:bg-neutral-800 shadow-lg border border-border/50",
          "active:scale-95 transition-transform"
        )}
        data-testid="button-close-map"
      >
        <X className="h-5 w-5 text-foreground" />
      </button>
    </div>
  );
}
