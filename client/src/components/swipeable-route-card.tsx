import { useState, useRef, useCallback } from "react";
import { Route } from "@shared/schema";
import { CompactRouteCard } from "@/components/compact-route-card";
import { Check, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const SWIPE_THRESHOLD = 100;
const RESISTANCE_FACTOR = 0.6;

interface SwipeableRouteCardProps {
  route: Route;
  onClick: () => void;
  clientColors?: string[];
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  disabled?: boolean;
}

export function SwipeableRouteCard({
  route,
  onClick,
  clientColors = [],
  onAccept,
  onReject,
  disabled = false,
}: SwipeableRouteCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"accept" | "reject" | null>(null);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const currentXRef = useRef(0);
  const isHorizontalRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    currentXRef.current = 0;
    isHorizontalRef.current = null;
    didSwipeRef.current = false;
    setIsSwiping(false);
  }, [disabled]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (disabled) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - startXRef.current;
    const deltaY = touch.clientY - startYRef.current;

    if (isHorizontalRef.current === null) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        isHorizontalRef.current = Math.abs(deltaX) > Math.abs(deltaY);
      }
      return;
    }

    if (!isHorizontalRef.current) return;

    e.preventDefault();
    setIsSwiping(true);
    didSwipeRef.current = true;

    const resistedDelta = deltaX * RESISTANCE_FACTOR;
    currentXRef.current = resistedDelta;
    setOffsetX(resistedDelta);
  }, [disabled]);

  const handleTouchEnd = useCallback(() => {
    if (disabled || !isHorizontalRef.current) {
      setIsSwiping(false);
      return;
    }

    const finalOffset = currentXRef.current;

    if (finalOffset > SWIPE_THRESHOLD) {
      setConfirmAction("accept");
    } else if (finalOffset < -SWIPE_THRESHOLD) {
      setConfirmAction("reject");
    }

    setIsSwiping(false);
    setOffsetX(0);
    currentXRef.current = 0;
    isHorizontalRef.current = null;
  }, [disabled]);

  const handleConfirm = () => {
    if (confirmAction === "accept") {
      onAccept(route.id);
    } else if (confirmAction === "reject") {
      onReject(route.id);
    }
    setConfirmAction(null);
  };

  const progress = Math.min(Math.abs(offsetX) / SWIPE_THRESHOLD, 1);
  const isSwipingRight = offsetX > 0;
  const isSwipingLeft = offsetX < 0;

  return (
    <>
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-[10px]"
        style={{ touchAction: "pan-y" }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        data-testid={`swipeable-route-${route.id}`}
      >
        {isSwipingRight && (
          <div
            className="absolute inset-0 flex items-center justify-start pl-6 rounded-[10px]"
            style={{
              backgroundColor: `rgba(34, 197, 94, ${0.15 + progress * 0.25})`,
            }}
          >
            <div
              className="flex items-center gap-2"
              style={{ opacity: 0.4 + progress * 0.6 }}
            >
              <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                <Check className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-green-700 dark:text-green-400 text-sm">
                Accept
              </span>
            </div>
          </div>
        )}

        {isSwipingLeft && (
          <div
            className="absolute inset-0 flex items-center justify-end pr-6 rounded-[10px]"
            style={{
              backgroundColor: `rgba(239, 68, 68, ${0.15 + progress * 0.25})`,
            }}
          >
            <div
              className="flex items-center gap-2"
              style={{ opacity: 0.4 + progress * 0.6 }}
            >
              <span className="font-bold text-red-700 dark:text-red-400 text-sm">
                Decline
              </span>
              <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                <X className="h-5 w-5 text-white" />
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            transform: `translateX(${offsetX}px)`,
            transition: isSwiping ? "none" : "transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
            willChange: isSwiping ? "transform" : "auto",
          }}
        >
          <CompactRouteCard
            route={route}
            onClick={() => {
              if (!didSwipeRef.current) {
                onClick();
              }
            }}
            clientColors={clientColors}
            showAssignmentStatus={true}
          />
        </div>
      </div>

      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "accept" ? "Accept this route?" : "Decline this route?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "accept"
                ? "This route will be added to your schedule. You can start driving it anytime."
                : "This route will be declined and removed from your incoming requests."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-confirm">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className={confirmAction === "reject" ? "bg-red-600 text-white" : ""}
              data-testid={`button-confirm-${confirmAction}`}
            >
              {confirmAction === "accept" ? "Accept" : "Decline"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
