import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { ActionButton } from "@/components/action-button";
import { X, DollarSign, AlertTriangle, ArrowDown, ArrowUp } from "lucide-react";
import { CLIENT_COLORS } from "@shared/schema";
import { useMemo } from "react";

interface RateSet {
  hourlyDrivingRate: number | null;
  hourlyWaitingRate: number | null;
  pricePerStop: number | null;
  roundTripPercent: number | null;
}

interface DriverPricing {
  driverId: string;
  offeredRate: RateSet;
  driverDefaults: RateSet;
  ratesDiffer: boolean;
  hasPerDriverPricing: boolean;
  hasAgreedRates: boolean;
  effectiveTollReimbursement?: boolean;
  driverExpectsTollReimbursement?: boolean;
  tollReimburseDiffers?: boolean;
  routeTollCostUsd?: number | null;
  tollMismatch?: boolean;
}

interface SaveClientSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  senderName: string;
  senderPhone: string;
  onSaveAndAccept: () => void;
  existingClientColors?: string[];
  loading?: boolean;
  driverPricing?: DriverPricing | null;
  pricingChanged?: boolean;
  isExistingClient?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits[0] === "1") {
    return `${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

function RateComparisonRow({ label, offered, defaultRate }: { label: string; offered: number | null; defaultRate: number | null; }) {
  const o = offered || 0;
  const d = defaultRate || 0;
  if (o === 0 && d === 0) return null;
  const isLower = o < d;
  const isHigher = o > d;
  const isSame = o === d;
  return (
    <div className="bg-background rounded-[12px] p-3">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <div className="flex items-center gap-1.5">
        <p className={`text-base font-bold ${isLower ? "text-red-500" : isHigher ? "text-green-600" : ""}`}>
          ${o}{label.includes("Rate") ? "/hr" : label.includes("Stop") ? "" : "%"}
        </p>
        {!isSame && (
          <>
            {isLower ? (
              <ArrowDown className="h-3.5 w-3.5 text-red-500" />
            ) : (
              <ArrowUp className="h-3.5 w-3.5 text-green-600" />
            )}
          </>
        )}
      </div>
      {!isSame && d > 0 && (
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Your rate: ${d}{label.includes("Rate") ? "/hr" : label.includes("Stop") ? "" : "%"}
        </p>
      )}
    </div>
  );
}

export function SaveClientSheet({
  open,
  onOpenChange,
  senderName,
  senderPhone,
  onSaveAndAccept,
  existingClientColors = [],
  loading = false,
  driverPricing = null,
  pricingChanged = false,
  isExistingClient = false,
}: SaveClientSheetProps) {
  const initials = getInitials(senderName);
  const bgColor = useMemo(() => {
    const usedColors = new Set(existingClientColors);
    return CLIENT_COLORS.find(c => !usedColors.has(c)) || CLIENT_COLORS[0];
  }, [existingClientColors]);

  const showPricingSection = pricingChanged && driverPricing;

  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />
        <AlertDialogPrimitive.Content
          className="fixed bottom-1 left-1 right-1 z-50 bg-background rounded-t-2xl rounded-b-lg shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom duration-300"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-muted flex items-center justify-center"
            data-testid="button-close-save-client"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>

          <div className="px-6 pt-4 pb-2">
            <AlertDialogPrimitive.Title className="text-xl font-bold text-foreground text-center">
              {showPricingSection
                ? (driverPricing.hasAgreedRates ? "Rate Changed" : "Rate Difference")
                : isExistingClient
                  ? "Accept Route"
                  : "New Contact"
              }
            </AlertDialogPrimitive.Title>
            <AlertDialogPrimitive.Description className="text-sm text-muted-foreground text-center mt-2 leading-relaxed">
              {showPricingSection
                ? (driverPricing.hasAgreedRates
                    ? `${senderName} has changed the rate for your services. Review the updated pricing below.`
                    : `${senderName} is offering a different rate than your default. Review and accept to continue.`)
                : isExistingClient
                  ? `Accept this route from ${senderName}?`
                  : "This is your first time accepting a route from this person. Would you like to save them as a client?"
              }
            </AlertDialogPrimitive.Description>
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-[20px]">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: bgColor }}
              >
                <span className="text-white text-sm font-bold">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-base truncate">{senderName}</p>
                {senderPhone && (
                  <p className="text-sm text-muted-foreground">{formatPhoneDisplay(senderPhone)}</p>
                )}
              </div>
            </div>
          </div>

          {showPricingSection && (
            <div className="px-6 pb-4">
              {driverPricing.hasAgreedRates && (
                <div className="flex items-center gap-2 mb-3 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-[12px]">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <p className="text-xs text-amber-700 dark:text-amber-400">Rate has changed since your last acceptance</p>
                </div>
              )}
              <div className="bg-muted/30 rounded-[16px] p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <p className="text-sm font-semibold">Offered Rate</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <RateComparisonRow
                    label="Driving Rate"
                    offered={driverPricing.offeredRate.hourlyDrivingRate}
                    defaultRate={driverPricing.driverDefaults.hourlyDrivingRate}
                  />
                  <RateComparisonRow
                    label="Waiting Rate"
                    offered={driverPricing.offeredRate.hourlyWaitingRate}
                    defaultRate={driverPricing.driverDefaults.hourlyWaitingRate}
                  />
                  <RateComparisonRow
                    label="Per Stop"
                    offered={driverPricing.offeredRate.pricePerStop}
                    defaultRate={driverPricing.driverDefaults.pricePerStop}
                  />
                  <RateComparisonRow
                    label="Round Trip"
                    offered={driverPricing.offeredRate.roundTripPercent}
                    defaultRate={driverPricing.driverDefaults.roundTripPercent}
                  />
                </div>
              </div>
            </div>
          )}

          {driverPricing?.tollMismatch && (
            <div className="px-6 pb-4">
              <div className="flex flex-col gap-2 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-[12px]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    Toll reimbursement mismatch
                  </p>
                </div>
                <div className="text-xs text-amber-700/80 dark:text-amber-400/80 space-y-0.5 pl-6">
                  <p>Driver expects: {driverPricing.driverExpectsTollReimbursement ? "Tolls reimbursed" : "No toll reimbursement"}</p>
                  <p>Your setting: {driverPricing.effectiveTollReimbursement ? "Reimburse tolls" : "No toll reimbursement"}</p>
                  {driverPricing.routeTollCostUsd != null && driverPricing.routeTollCostUsd > 0 && (
                    <p className="font-medium">Estimated toll: ${driverPricing.routeTollCostUsd.toFixed(2)}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="px-6 pt-2 pb-8">
            <ActionButton
              variant="dark"
              onClick={() => {
                onSaveAndAccept();
                onOpenChange(false);
              }}
              loading={loading}
              data-testid="button-save-and-accept"
            >
              {showPricingSection
                ? "Accept"
                : isExistingClient
                  ? "Accept"
                  : "Save & Accept"
              }
            </ActionButton>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
