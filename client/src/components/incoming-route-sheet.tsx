import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Route } from "@shared/schema";
import { ActionButton } from "@/components/action-button";
import { Check, X, Clock, Repeat, Car, StickyNote } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import { AddressCard } from "@/components/address-card";
import { ClientContactCard } from "@/components/client-contact-card";

interface ContactInfo {
  name: string;
  phone: string;
}

interface IncomingRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isPending?: boolean;
  clientColors?: string[];
  contactInfo?: ContactInfo | null;
  secondaryContactInfo?: ContactInfo | null;
}

export function IncomingRouteSheet({
  route,
  open,
  onOpenChange,
  onAccept,
  onReject,
  isPending = false,
  clientColors = [],
  contactInfo,
  secondaryContactInfo,
}: IncomingRouteSheetProps) {
  if (!route) return null;

  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const isRecurring = !route.isOneTime;

  const handleAccept = () => {
    onAccept(route.id);
    onOpenChange(false);
  };

  const handleReject = () => {
    onReject(route.id);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-xl h-[90vh] flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader className="text-left pb-2 shrink-0">
          <SheetTitle className="text-lg">Incoming Route Request</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto scrollbar-hide pb-4 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="flex items-center gap-1 bg-black text-white dark:bg-white dark:text-black font-semibold px-3 py-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(route.pickupTime)}
              </Badge>
              {isRecurring && (
                <Badge variant="default" className="flex items-center gap-1 font-semibold px-3 py-1">
                  <Repeat className="h-3.5 w-3.5" />
                  Recurring
                </Badge>
              )}
              {route.isRoundTrip && (
                <Badge variant="secondary" className="flex items-center gap-1 font-semibold px-3 py-1">
                  <Car className="h-3.5 w-3.5" />
                  Round-trip
                </Badge>
              )}
              {route.assignmentStatus === "pending" && (
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30 font-semibold px-3 py-1">
                  Pending
                </Badge>
              )}
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Route</h3>
            <div className="space-y-2">
              <AddressCard
                label="From"
                addressName={route.fromAddressName}
                address={route.fromAddress}
                iconId={route.fromAddressIcon}
                showNavigate
                data-testid="address-from"
              />

              {route.stops && route.stops.length > 0 && (
                route.stops.filter((s): s is string => !!s).map((stop, index) => (
                  <AddressCard
                    key={index}
                    label={`Stop ${index + 1}`}
                    address={stop}
                    showNavigate
                    variant="stop"
                    data-testid={`address-stop-${index}`}
                  />
                ))
              )}

              <AddressCard
                label="To"
                addressName={route.toAddressName}
                address={route.toAddress}
                iconId={route.toAddressIcon}
                showNavigate
                data-testid="address-to"
              />

              {route.isRoundTrip && (
                <AddressCard
                  label="Return"
                  addressName={route.fromAddressName}
                  address={route.fromAddress}
                  iconId={route.fromAddressIcon}
                  showNavigate
                  data-testid="address-return"
                />
              )}
            </div>
          </section>

          {displayNames && displayNames !== "Unknown" && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Passengers</h3>
                <p className="text-base font-medium">{displayNames}</p>
              </section>
            </>
          )}

          {(contactInfo?.phone || secondaryContactInfo?.phone) && (
            <>
              <Separator />
              <section className="space-y-3">
                {contactInfo?.phone && (
                  <ClientContactCard
                    name={contactInfo.name}
                    phone={contactInfo.phone}
                    label={secondaryContactInfo?.phone ? "Dispatcher" : "Contact"}
                    data-testid="contact-card-primary"
                  />
                )}
                {secondaryContactInfo?.phone && (
                  <ClientContactCard
                    name={secondaryContactInfo.name}
                    phone={secondaryContactInfo.phone}
                    sharedFrom={route.assignerName}
                    data-testid="contact-card-secondary"
                  />
                )}
              </section>
            </>
          )}

          {route.note && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Notes</h3>
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <StickyNote className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">{route.note}</p>
                </div>
              </section>
            </>
          )}

          <Separator />

          <section className="space-y-3">
            <ActionButton
              variant="dark"
              onClick={handleAccept}
              loading={isPending}
              data-testid="button-accept-incoming"
            >
              <Check className="h-5 w-5 mr-2" />
              Accept Route
            </ActionButton>
            <ActionButton
              variant="outline"
              onClick={handleReject}
              loading={isPending}
              className="text-red-600 border-red-200 dark:border-red-800"
              data-testid="button-reject-incoming"
            >
              <X className="h-5 w-5 mr-2" />
              Decline Route
            </ActionButton>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
