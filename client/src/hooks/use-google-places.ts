import { useState, useEffect, useCallback, useRef } from "react";

export interface PlacePrediction {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
}

interface UseGooglePlacesOptions {
  debounceMs?: number;
}

declare global {
  interface Window {
    google: any;
    initGoogleMaps: () => void;
  }
}

let googleMapsPromise: Promise<void> | null = null;

function loadGoogleMapsScript(): Promise<void> {
  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  if (window.google?.maps?.places) {
    return Promise.resolve();
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      reject(new Error("Google Maps API key not found"));
      return;
    }

    window.initGoogleMaps = () => {
      resolve();
    };

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGoogleMaps`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export function useGooglePlaces(options: UseGooglePlacesOptions = {}) {
  const { debounceMs = 300 } = options;
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const autocompleteServiceRef = useRef<any>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const sessionTokenRef = useRef<any>(null);

  useEffect(() => {
    loadGoogleMapsScript()
      .then(() => {
        autocompleteServiceRef.current = new window.google.maps.places.AutocompleteService();
        sessionTokenRef.current = new window.google.maps.places.AutocompleteSessionToken();
        setIsReady(true);
      })
      .catch((err) => {
        setError(err.message);
      });

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const search = useCallback((input: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!input.trim()) {
      setPredictions([]);
      return;
    }

    if (!autocompleteServiceRef.current || !isReady) {
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      setIsLoading(true);

      autocompleteServiceRef.current!.getPlacePredictions(
        {
          input,
          sessionToken: sessionTokenRef.current!,
          types: ["address"],
        },
        (results: any[] | null, status: string) => {
          setIsLoading(false);

          if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            const formattedPredictions: PlacePrediction[] = results.map((prediction: any) => ({
              placeId: prediction.place_id,
              mainText: prediction.structured_formatting.main_text,
              secondaryText: prediction.structured_formatting.secondary_text || "",
              fullText: prediction.description,
            }));
            setPredictions(formattedPredictions);
          } else if (status === window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
            setPredictions([]);
          }
        }
      );
    }, debounceMs);
  }, [debounceMs, isReady]);

  const clearPredictions = useCallback(() => {
    setPredictions([]);
  }, []);

  const resetSession = useCallback(() => {
    if (window.google?.maps?.places) {
      sessionTokenRef.current = new window.google.maps.places.AutocompleteSessionToken();
    }
  }, []);

  return {
    predictions,
    isLoading,
    isReady,
    error,
    search,
    clearPredictions,
    resetSession,
  };
}
