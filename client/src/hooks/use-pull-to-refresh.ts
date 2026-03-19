import { useState, useRef, useCallback, useEffect } from "react";

const PULL_THRESHOLD_RAW = 60;
const MAX_PULL = 100;
const RESISTANCE = 0.45;

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
}

interface UsePullToRefreshReturn {
  pullDistance: number;
  isRefreshing: boolean;
  isPulling: boolean;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
}

export function usePullToRefresh({ onRefresh, disabled = false }: UsePullToRefreshOptions): UsePullToRefreshReturn {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const rawDeltaYRef = useRef<number>(0);
  const directionLockedRef = useRef<"vertical" | "horizontal" | null>(null);
  const pullingRef = useRef(false);

  const reset = useCallback(() => {
    startYRef.current = null;
    startXRef.current = null;
    rawDeltaYRef.current = 0;
    directionLockedRef.current = null;
    pullingRef.current = false;
    setPullDistance(0);
    setIsPulling(false);
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled || isRefreshing) return;
    if (window.scrollY > 2) return;
    const touch = e.touches[0];
    startYRef.current = touch.clientY;
    startXRef.current = touch.clientX;
    rawDeltaYRef.current = 0;
    directionLockedRef.current = null;
    pullingRef.current = false;
  }, [disabled, isRefreshing]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (disabled || isRefreshing || startYRef.current === null || startXRef.current === null) return;

    const touch = e.touches[0];
    const deltaY = touch.clientY - startYRef.current;
    const deltaX = touch.clientX - startXRef.current;

    if (!directionLockedRef.current) {
      if (Math.abs(deltaX) > Math.abs(deltaY) + 5) {
        directionLockedRef.current = "horizontal";
        return;
      }
      if (Math.abs(deltaY) > 5) {
        directionLockedRef.current = "vertical";
      } else {
        return;
      }
    }

    if (directionLockedRef.current !== "vertical") return;
    if (deltaY <= 0) {
      if (pullingRef.current) {
        pullingRef.current = false;
        rawDeltaYRef.current = 0;
        setIsPulling(false);
        setPullDistance(0);
      }
      return;
    }

    pullingRef.current = true;
    rawDeltaYRef.current = deltaY;
    setIsPulling(true);
    const pulled = Math.min(deltaY * RESISTANCE, MAX_PULL);
    setPullDistance(pulled);
  }, [disabled, isRefreshing]);

  const onTouchEnd = useCallback(async () => {
    if (disabled || !pullingRef.current) {
      reset();
      return;
    }

    const rawDelta = rawDeltaYRef.current;
    reset();

    if (rawDelta >= PULL_THRESHOLD_RAW) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        await new Promise(r => setTimeout(r, 400));
        setIsRefreshing(false);
      }
    }
  }, [disabled, onRefresh, reset]);

  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  return { pullDistance, isRefreshing, isPulling, onTouchStart, onTouchMove, onTouchEnd };
}
