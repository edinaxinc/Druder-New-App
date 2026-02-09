import { Route } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatTime } from "@/lib/utils";
import { Clock, MoreVertical, Repeat, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddressCard } from "@/components/address-card";
import { ClientContactCard } from "@/components/client-contact-card";

interface ContactInfo {
  name: string;
  phone: string;
}

interface RouteCardProps {
  route: Route;
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  clientColors?: string[];
  showDetails?: boolean;
  contactInfo?: ContactInfo | null;
  secondaryContactInfo?: ContactInfo | null;
}

function MultiColorBorder({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;
  if (colors.length === 1) {
    return (
      <div 
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg"
        style={{ backgroundColor: colors[0] }}
      />
    );
  }
  
  const stripeHeight = 100 / colors.length;
  return (
    <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg overflow-hidden">
      {colors.map((color, index) => (
        <div 
          key={index}
          className="w-full"
          style={{ 
            backgroundColor: color, 
            height: `${stripeHeight}%`,
          }}
        />
      ))}
    </div>
  );
}

export function RouteCard({ route, onToggleComplete, onOpenActions, clientColors = [], showDetails = true, contactInfo, secondaryContactInfo }: RouteCardProps) {
  const isDisabled = route.isDisabled;
  const isCompleted = route.isCompleted;
  const isRecurring = !route.isOneTime;
  
  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";

  return (
    <Card
      className={cn(
        "p-4 hover-elevate active-elevate-2 cursor-pointer transition-all duration-200 relative",
        isDisabled && "opacity-50",
        isCompleted && "bg-muted/50"
      )}
      style={clientColors.length > 0 ? { paddingLeft: '1.25rem' } : undefined}
      onClick={() => onOpenActions(route)}
      data-testid={`card-route-${route.id}`}
    >
      <MultiColorBorder colors={clientColors} />
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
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
          </div>

          <h3
            className={cn(
              "font-semibold text-base",
              isCompleted && "line-through text-muted-foreground"
            )}
            data-testid={`text-client-name-${route.id}`}
          >
            {displayNames}
          </h3>
        </div>

        <Button
          size="icon"
          variant="ghost"
          className="shrink-0 -mr-2 -mt-1"
          onClick={(e) => {
            e.stopPropagation();
            onOpenActions(route);
          }}
          data-testid={`button-actions-${route.id}`}
        >
          <MoreVertical className="h-5 w-5" />
        </Button>
      </div>

      <div className="space-y-2">
        <AddressCard
          label="From"
          addressName={route.fromAddressName}
          address={route.fromAddress}
          iconId={route.fromAddressIcon}
          isCompleted={isCompleted}
          showNavigate={showDetails}
          data-testid={`address-from-${route.id}`}
        />

        {route.stops && route.stops.length > 0 && (
          route.stops.filter((s): s is string => !!s).map((stop, index) => (
            <AddressCard
              key={index}
              label={`Stop ${index + 1}`}
              address={stop}
              isCompleted={isCompleted}
              showNavigate={showDetails}
              variant="stop"
              data-testid={`address-stop-${index}-${route.id}`}
            />
          ))
        )}

        <AddressCard
          label="To"
          addressName={route.toAddressName}
          address={route.toAddress}
          iconId={route.toAddressIcon}
          isCompleted={isCompleted}
          showNavigate={showDetails}
          data-testid={`address-to-${route.id}`}
        />

        {route.isRoundTrip && (
          <AddressCard
            label="Return"
            addressName={route.fromAddressName}
            address={route.fromAddress}
            iconId={route.fromAddressIcon}
            isCompleted={isCompleted}
            showNavigate={showDetails}
            data-testid={`address-return-${route.id}`}
          />
        )}
      </div>

      {showDetails && (contactInfo?.phone || secondaryContactInfo?.phone || route.note) && (
        <div className="mt-3 space-y-3">
          {contactInfo?.phone && (
            <ClientContactCard
              name={contactInfo.name}
              phone={contactInfo.phone}
              label={secondaryContactInfo?.phone ? "Dispatcher" : "Contact"}
              isCompleted={isCompleted}
              data-testid={`contact-card-${route.id}`}
            />
          )}
          {secondaryContactInfo?.phone && (
            <ClientContactCard
              name={secondaryContactInfo.name}
              phone={secondaryContactInfo.phone}
              sharedFrom={route.assignerName}
              isCompleted={isCompleted}
              data-testid={`contact-card-secondary-${route.id}`}
            />
          )}
          {route.note && (
            <div className="flex items-center gap-2">
              <StickyNote className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Note</span>
                <p className={cn("text-sm font-medium", isCompleted && "line-through text-muted-foreground")}>
                  {route.note}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
