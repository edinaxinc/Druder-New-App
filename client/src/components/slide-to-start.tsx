import { useState, useRef, useCallback, useEffect } from "react";
import { FaArrowRight } from "react-icons/fa";

interface SlideToStartProps {
  onSlideComplete: () => void;
  label?: string;
  color?: string;
  disabled?: boolean;
  "data-testid"?: string;
}

const THUMB_WIDTH = 100;
const THUMB_HEIGHT = 52;
const TRACK_PADDING = 4;

export function SlideToStart({
  onSlideComplete,
  label = "Start your route",
  color = "#4285F4",
  disabled = false,
  "data-testid": testId,
}: SlideToStartProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [completed, setCompleted] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const maxSlideRef = useRef(0);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, []);

  const getMaxSlide = useCallback(() => {
    if (!trackRef.current) return 0;
    return trackRef.current.offsetWidth - THUMB_WIDTH - TRACK_PADDING * 2;
  }, []);

  const resolveSlide = useCallback((currentOffset: number) => {
    const maxSlide = getMaxSlide();
    if (currentOffset >= maxSlide * 0.85) {
      setOffsetX(maxSlide);
      setCompleted(true);
      setTimeout(() => onSlideComplete(), 200);
    } else {
      setOffsetX(0);
    }
    setIsDragging(false);
  }, [getMaxSlide, onSlideComplete]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled || completed) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX - offsetX;
    maxSlideRef.current = getMaxSlide();
    setIsDragging(true);
  }, [disabled, completed, offsetX, getMaxSlide]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging || disabled || completed) return;
    const touch = e.touches[0];
    const newOffset = Math.max(0, Math.min(touch.clientX - startXRef.current, maxSlideRef.current));
    setOffsetX(newOffset);
  }, [isDragging, disabled, completed]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging || disabled || completed) return;
    resolveSlide(offsetX);
  }, [isDragging, disabled, completed, offsetX, resolveSlide]);

  const handleTouchCancel = useCallback(() => {
    if (!isDragging) return;
    setOffsetX(0);
    setIsDragging(false);
  }, [isDragging]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled || completed || e.button !== 0) return;
    e.preventDefault();
    startXRef.current = e.clientX - offsetX;
    maxSlideRef.current = getMaxSlide();
    setIsDragging(true);

    const handleMouseMove = (ev: MouseEvent) => {
      const newOffset = Math.max(0, Math.min(ev.clientX - startXRef.current, maxSlideRef.current));
      setOffsetX(newOffset);
    };

    const cleanup = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      cleanupRef.current = null;
    };

    const handleMouseUp = () => {
      cleanup();
      setOffsetX((current) => {
        const maxSlide = getMaxSlide();
        if (current >= maxSlide * 0.85) {
          setCompleted(true);
          setTimeout(() => onSlideComplete(), 200);
          return maxSlide;
        }
        return 0;
      });
      setIsDragging(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    cleanupRef.current = cleanup;
  }, [disabled, completed, offsetX, getMaxSlide, onSlideComplete]);

  const progress = maxSlideRef.current > 0 ? offsetX / maxSlideRef.current : 0;
  const textOpacity = Math.max(0, 1 - progress * 2.5);

  return (
    <div
      ref={trackRef}
      className="relative w-full rounded-[20px] select-none overflow-hidden"
      style={{
        height: THUMB_HEIGHT + TRACK_PADDING * 2,
        backgroundColor: "hsl(var(--muted))",
      }}
      data-testid={testId}
    >
      <span
        className="absolute inset-0 flex items-center justify-center text-muted-foreground font-medium text-base pointer-events-none"
        style={{
          opacity: textOpacity,
          transition: isDragging ? "none" : "opacity 0.3s ease",
          paddingLeft: THUMB_WIDTH + TRACK_PADDING,
        }}
      >
        {label}
      </span>

      <div
        className="absolute rounded-[16px] flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{
          width: THUMB_WIDTH,
          height: THUMB_HEIGHT,
          top: TRACK_PADDING,
          left: TRACK_PADDING,
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? "none" : "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          backgroundColor: color,
          touchAction: "none",
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onMouseDown={handleMouseDown}
      >
        <FaArrowRight className="h-6 w-6 text-white" />
      </div>
    </div>
  );
}
