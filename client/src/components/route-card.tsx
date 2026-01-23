import { Route, Client } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatTime } from "@/lib/utils";
import { MapPin, Clock, MoreVertical, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Phone, StickyNote, Navigation, Copy, Check, Octagon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

function getAddressIcon(iconId: string | null | undefined) {
  const iconClass = "h-5 w-5 text-primary shrink-0";
  switch (iconId) {
    case "home": return <Home className={iconClass} />;
    case "school": return <School className={iconClass} />;
    case "synagogue": return <Church className={iconClass} />;
    case "restaurant": return <UtensilsCrossed className={iconClass} />;
    case "store": return <Store className={iconClass} />;
    case "office": return <Building2 className={iconClass} />;
    case "park": return <Trees className={iconClass} />;
    case "hospital": return <Hospital className={iconClass} />;
    case "other":
    default: return <MapPin className={iconClass} />;
  }
}

function openGoogleMaps(address: string, e: { stopPropagation: () => void }) {
  e.stopPropagation();
  const encodedAddress = encodeURIComponent(address);
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
}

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
  const { toast } = useToast();
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const isDisabled = route.isDisabled;
  const isCompleted = route.isCompleted;
  const isRecurring = !route.isOneTime;
  
  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";

  const handleCopyPhone = (phone: string, contactId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(phone);
    setCopiedPhone(contactId);
    toast({ title: "Phone number copied", variant: "success" });
    setTimeout(() => setCopiedPhone(null), 2000);
  };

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

      <div className="bg-muted/50 dark:bg-muted/30 rounded-lg p-3 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
            {getAddressIcon(route.fromAddressIcon)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">From</span>
            </div>
            {route.fromAddressName ? (
              <>
                <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
                  {route.fromAddressName}
                </p>
                <p className={cn("text-xs text-muted-foreground truncate", isCompleted && "line-through")}>
                  {route.fromAddress}
                </p>
              </>
            ) : (
              <p className={cn("font-medium truncate", isCompleted && "line-through text-muted-foreground")}>
                {route.fromAddress}
              </p>
            )}
          </div>
          {showDetails && (
            <Button
              size="icon"
              variant="ghost"
              className="shrink-0"
              onClick={(e) => openGoogleMaps(route.fromAddress, e)}
              data-testid={`button-maps-from-${route.id}`}
            >
              <Navigation className="h-4 w-4 text-primary" />
            </Button>
          )}
        </div>
        
        {/* Stops section */}
        {route.stops && route.stops.length > 0 && (
          <>
            <div className="border-t border-border/50" />
            {route.stops.filter((s): s is string => !!s).map((stop, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-amber-500/10 dark:bg-amber-500/20">
                  <Octagon className="h-5 w-5 text-amber-500 shrink-0" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wide">Stop {index + 1}</span>
                  </div>
                  <p className={cn("font-medium truncate", isCompleted && "line-through text-muted-foreground")}>
                    {stop}
                  </p>
                </div>
                {showDetails && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="shrink-0"
                    onClick={(e) => openGoogleMaps(stop, e)}
                    data-testid={`button-maps-stop-${index}-${route.id}`}
                  >
                    <Navigation className="h-4 w-4 text-primary" />
                  </Button>
                )}
              </div>
            ))}
          </>
        )}
        
        <div className="border-t border-border/50" />
        
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
            {getAddressIcon(route.toAddressIcon)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">To</span>
            </div>
            {route.toAddressName ? (
              <>
                <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
                  {route.toAddressName}
                </p>
                <p className={cn("text-xs text-muted-foreground truncate", isCompleted && "line-through")}>
                  {route.toAddress}
                </p>
              </>
            ) : (
              <p className={cn("font-medium truncate", isCompleted && "line-through text-muted-foreground")}>
                {route.toAddress}
              </p>
            )}
          </div>
          {showDetails && (
            <Button
              size="icon"
              variant="ghost"
              className="shrink-0"
              onClick={(e) => openGoogleMaps(route.toAddress, e)}
              data-testid={`button-maps-to-${route.id}`}
            >
              <Navigation className="h-4 w-4 text-primary" />
            </Button>
          )}
        </div>
      </div>

      {showDetails && (contactInfo?.phone || secondaryContactInfo?.phone || route.note) && (
        <div className="mt-3 space-y-2">
          {contactInfo?.phone && (
            <div 
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg cursor-pointer hover-elevate"
              onClick={(e) => handleCopyPhone(contactInfo.phone, "primary", e)}
              data-testid={`contact-card-${route.id}`}
            >
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">
                  {secondaryContactInfo?.phone ? "Dispatcher" : "Contact"}
                </span>
                <p className={cn("text-sm font-medium", isCompleted && "line-through text-muted-foreground")}>
                  {contactInfo.name}
                </p>
                <p className="text-sm text-muted-foreground">{contactInfo.phone}</p>
              </div>
              <div className="shrink-0">
                {copiedPhone === "primary" ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>
          )}
          {secondaryContactInfo?.phone && (
            <div 
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg cursor-pointer hover-elevate"
              onClick={(e) => handleCopyPhone(secondaryContactInfo.phone, "secondary", e)}
              data-testid={`contact-card-secondary-${route.id}`}
            >
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs text-muted-foreground uppercase tracking-wide">Client</span>
                <p className={cn("text-sm font-medium", isCompleted && "line-through text-muted-foreground")}>
                  {secondaryContactInfo.name}
                </p>
                <p className="text-sm text-muted-foreground">{secondaryContactInfo.phone}</p>
              </div>
              <div className="shrink-0">
                {copiedPhone === "secondary" ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>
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
