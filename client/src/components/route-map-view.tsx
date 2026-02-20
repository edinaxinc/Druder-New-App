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

function createMarkerSvg(label: string, color: string, textColor: string = "#fff"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
    <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 24 16 24s16-12 16-24C32 7.163 24.837 0 16 0z" fill="${color}"/>
    <circle cx="16" cy="15" r="9" fill="${textColor}" opacity="0.25"/>
    <text x="16" y="19" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="${textColor}">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createStopMarkerSvg(letter: string, isDark: boolean): string {
  const bgColor = isDark ? "#ffffff" : "#000000";
  const textColor = isDark ? "#000000" : "#ffffff";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="13" fill="${bgColor}" stroke="${isDark ? '#333' : '#ccc'}" stroke-width="1"/>
    <text x="14" y="18.5" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${textColor}">${letter}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function extractShortAddress(address: string, addressName?: string | null): string {
  if (addressName) return addressName;
  const parts = address.split(",");
  return parts[0]?.trim() || address;
}

interface RouteMapViewProps {
  route: Route | null;
  visible: boolean;
  onClose?: () => void;
}

export function RouteMapView({ route, visible, onClose }: RouteMapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const directionsRendererRef = useRef<any>(null);
  const { resolvedTheme } = useTheme();
  const [mapReady, setMapReady] = useState(false);
  const prevRouteIdRef = useRef<string | null>(null);
  const isDark = resolvedTheme === "dark";

  const clearMap = useCallback(() => {
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setMap(null);
      directionsRendererRef.current = null;
    }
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
              strokeWeight: 4,
              strokeOpacity: 0.9,
            },
          });
          directionsRendererRef.current = renderer;

          const legs = result.routes[0]?.legs;
          if (!legs) return;

          const pickupIcon = createMarkerSvg("P", isDark ? "#ffffff" : "#000000", isDark ? "#000000" : "#ffffff");
          const pickupMarker = new gmaps.Marker({
            position: legs[0].start_location,
            map,
            icon: {
              url: pickupIcon,
              scaledSize: new gmaps.Size(32, 40),
              anchor: new gmaps.Point(16, 40),
            },
            zIndex: 10,
          });
          markersRef.current.push(pickupMarker);

          stops.forEach((_: string, i: number) => {
            const letter = String.fromCharCode(65 + i);
            const stopIcon = createStopMarkerSvg(letter, isDark);
            const marker = new gmaps.Marker({
              position: legs[i].end_location,
              map,
              icon: {
                url: stopIcon,
                scaledSize: new gmaps.Size(28, 28),
                anchor: new gmaps.Point(14, 14),
              },
              zIndex: 5,
            });
            markersRef.current.push(marker);
          });

          const dropoffIcon = createMarkerSvg("D", isDark ? "#ffffff" : "#000000", isDark ? "#000000" : "#ffffff");
          const lastLeg = legs[legs.length - 1];
          const dropoffMarker = new gmaps.Marker({
            position: lastLeg.end_location,
            map,
            icon: {
              url: dropoffIcon,
              scaledSize: new gmaps.Size(32, 40),
              anchor: new gmaps.Point(16, 40),
            },
            zIndex: 10,
          });
          markersRef.current.push(dropoffMarker);

          const bounds = result.routes[0].bounds;
          if (bounds) {
            map.fitBounds(bounds, { top: 80, bottom: 380, left: 50, right: 50 });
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
                let size: any;
                let anchor: any;

                if (index === 0) {
                  icon = createMarkerSvg("P", isDark ? "#ffffff" : "#000000", isDark ? "#000000" : "#ffffff");
                  size = new gmaps.Size(32, 40);
                  anchor = new gmaps.Point(16, 40);
                } else if (index === addresses.length - 1) {
                  icon = createMarkerSvg("D", isDark ? "#ffffff" : "#000000", isDark ? "#000000" : "#ffffff");
                  size = new gmaps.Size(32, 40);
                  anchor = new gmaps.Point(16, 40);
                } else {
                  const letter = String.fromCharCode(64 + index);
                  icon = createStopMarkerSvg(letter, isDark);
                  size = new gmaps.Size(28, 28);
                  anchor = new gmaps.Point(14, 14);
                }

                const marker = new gmaps.Marker({
                  position: pos,
                  map,
                  icon: { url: icon, scaledSize: size, anchor },
                });
                markersRef.current.push(marker);
              }

              if (resolved === addresses.length) {
                map.fitBounds(bounds, { top: 80, bottom: 380, left: 50, right: 50 });
              }
            });
          });
        }
      }
    );

    return () => { cancelled = true; };
  }, [mapReady, route, visible, isDark, clearMap]);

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
        <div className="absolute top-4 left-4 z-40 flex flex-col gap-2 pointer-events-none max-w-[75%]">
          <div className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-neutral-800 rounded-full shadow-md border border-border/40">
            <div className="w-6 h-6 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
              <MapPin className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm font-medium text-foreground truncate">{pickupLabel}</span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-neutral-800 rounded-full shadow-md border border-border/40">
            <div className="w-6 h-6 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
              <Flag className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm font-medium text-foreground truncate">{dropoffLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}
