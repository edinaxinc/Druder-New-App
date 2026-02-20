import { useEffect, useRef, useState, useCallback } from "react";
import { useTheme } from "./theme-provider";
import { X, MapPin, Flag } from "lucide-react";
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

function extractShortAddress(address: string, addressName?: string | null): string {
  if (addressName) return addressName;
  const parts = address.split(",");
  return parts[0]?.trim() || address;
}

function getDrawerBottomPx(snapPercent: number): number {
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
  return Math.round(viewportH * snapPercent) + 30;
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
  const directionsRendererRef = useRef<any>(null);
  const boundsRef = useRef<any>(null);
  const { resolvedTheme } = useTheme();
  const [mapReady, setMapReady] = useState(false);
  const prevRouteIdRef = useRef<string | null>(null);
  const isDark = resolvedTheme === "dark";

  const snapPercent = typeof drawerSnap === "number" ? drawerSnap : 0.55;

  const clearMap = useCallback(() => {
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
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

  useEffect(() => {
    if (mapInstanceRef.current && boundsRef.current) {
      const bottomPx = getDrawerBottomPx(snapPercent);
      mapInstanceRef.current.fitBounds(boundsRef.current, { top: 100, bottom: bottomPx, left: 50, right: 50 });
    }
  }, [snapPercent]);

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
    const bottomPx = getDrawerBottomPx(snapPercent);

    const stops = route.stops?.filter((s: string | null) => s && s.trim()) || [];
    const waypoints = stops.map((stop: string) => ({
      location: stop,
      stopover: true,
    }));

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

          const pickupDot = createDotMarker(routeLineColor, isDark ? "#444" : "#fff", 12);
          const pickupMarker = new gmaps.Marker({
            position: legs[0].start_location,
            map,
            icon: {
              url: pickupDot,
              scaledSize: new gmaps.Size(24, 24),
              anchor: new gmaps.Point(12, 12),
            },
            zIndex: 10,
          });
          markersRef.current.push(pickupMarker);

          stops.forEach((_: string, i: number) => {
            const stopDot = createStopDotMarker(isDark);
            const marker = new gmaps.Marker({
              position: legs[i].end_location,
              map,
              icon: {
                url: stopDot,
                scaledSize: new gmaps.Size(16, 16),
                anchor: new gmaps.Point(8, 8),
              },
              zIndex: 5,
            });
            markersRef.current.push(marker);
          });

          const dropoffDot = createDotMarker(routeLineColor, isDark ? "#444" : "#fff", 12);
          const lastLeg = legs[legs.length - 1];
          const dropoffMarker = new gmaps.Marker({
            position: lastLeg.end_location,
            map,
            icon: {
              url: dropoffDot,
              scaledSize: new gmaps.Size(24, 24),
              anchor: new gmaps.Point(12, 12),
            },
            zIndex: 10,
          });
          markersRef.current.push(dropoffMarker);

          const bounds = result.routes[0].bounds;
          if (bounds) {
            boundsRef.current = bounds;
            map.fitBounds(bounds, { top: 100, bottom: bottomPx, left: 50, right: 50 });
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

                let icon: string;
                let size: number;

                if (index === 0 || index === addresses.length - 1) {
                  icon = createDotMarker(routeLineColor, isDark ? "#444" : "#fff", 12);
                  size = 24;
                } else {
                  icon = createStopDotMarker(isDark);
                  size = 16;
                }

                const marker = new gmaps.Marker({
                  position: pos,
                  map,
                  icon: {
                    url: icon,
                    scaledSize: new gmaps.Size(size, size),
                    anchor: new gmaps.Point(size / 2, size / 2),
                  },
                });
                markersRef.current.push(marker);
              }

              if (resolved === addresses.length) {
                boundsRef.current = bounds;
                map.fitBounds(bounds, { top: 100, bottom: bottomPx, left: 50, right: 50 });
              }
            });
          });
        }
      }
    );

    return () => { cancelled = true; };
  }, [mapReady, route, visible, isDark, clearMap, snapPercent]);

  useEffect(() => {
    if (!visible) {
      prevRouteIdRef.current = null;
      clearMap();
      mapInstanceRef.current = null;
      setMapReady(false);
    }
  }, [visible, clearMap]);

  if (!visible) return null;

  const pickupLabel = route ? extractShortAddress(route.fromAddress, route.fromAddressName) : "";
  const dropoffLabel = route ? extractShortAddress(route.toAddress, route.toAddressName) : "";

  return (
    <div className="fixed inset-0 z-30 bg-background">
      <div ref={mapRef} className="w-full h-full" />

      <button
        onClick={onClose}
        className={cn(
          "absolute top-4 right-4 z-40 w-10 h-10 rounded-full flex items-center justify-center",
          "bg-white dark:bg-neutral-800 shadow-lg border border-border/50",
          "active:scale-95 transition-transform"
        )}
        data-testid="button-close-map"
      >
        <X className="h-5 w-5 text-foreground" />
      </button>

      {route && (
        <div className="absolute top-4 left-4 right-16 z-40 pointer-events-none">
          <div className="bg-white dark:bg-neutral-800 rounded-[16px] shadow-lg border border-border/40 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <div className="w-3 h-3 rounded-full bg-foreground border-2 border-background" />
                <div className="w-0.5 h-4 bg-border" />
                <div className="w-3 h-3 rounded-full border-2 border-foreground bg-background" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium text-foreground truncate">{pickupLabel}</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex items-center gap-2">
                  <Flag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium text-foreground truncate">{dropoffLabel}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
