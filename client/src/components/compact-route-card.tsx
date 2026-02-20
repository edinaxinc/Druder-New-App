import { Route } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { cn, formatTime } from "@/lib/utils";
import { Clock, Repeat, Check, X, RotateCcw } from "lucide-react";
import carImage from "@assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png";

function extractCityFromAddress(address: string | null | undefined, addressName: string | null | undefined): string {
  if (addressName && addressName.trim()) {
    return addressName;
  }
  
  if (!address) return "Unknown";
  
  const parts = address.split(",").map(p => p.trim());
  
  if (parts.length >= 2) {
    const potentialCity = parts[1];
    
    const stateAbbrs = ["NY", "NJ", "CA", "TX", "FL", "PA", "OH", "IL", "GA", "NC", "MI", "VA", "WA", "AZ", "MA", "TN", "IN", "MO", "MD", "WI", "CO", "MN", "SC", "AL", "LA", "KY", "OR", "OK", "CT", "UT", "IA", "NV", "AR", "MS", "KS", "NM", "NE", "ID", "WV", "HI", "NH", "ME", "MT", "RI", "DE", "SD", "ND", "AK", "VT", "WY", "DC"];
    const stateNames = ["New York", "New Jersey", "California", "Texas", "Florida", "Pennsylvania", "United States", "USA"];
    
    const cleanCity = potentialCity.replace(/\d{5}(-\d{4})?/, "").trim();
    
    if (cleanCity && !stateAbbrs.includes(cleanCity.toUpperCase()) && !stateNames.some(s => cleanCity.toLowerCase() === s.toLowerCase())) {
      return cleanCity;
    }
    
    if (parts.length >= 3) {
      const thirdPart = parts[2].replace(/\d{5}(-\d{4})?/, "").trim();
      if (thirdPart && !stateAbbrs.includes(thirdPart.toUpperCase())) {
        return parts[1];
      }
    }
    
    return cleanCity || parts[0].substring(0, 20);
  }
  
  return address.length > 20 ? address.substring(0, 20) + "..." : address;
}

interface CompactRouteCardProps {
  route: Route;
  onClick: () => void;
  showAssignmentStatus?: boolean;
  showCompletedStatus?: boolean;
  clientColors?: string[];
  displayLabel?: string;
}

function MultiColorStripe({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;
  if (colors.length === 1) {
    return (
      <div 
        className="w-1 shrink-0 self-stretch rounded-l-[10px]"
        style={{ backgroundColor: colors[0] }}
      />
    );
  }
  
  return (
    <div className="w-1 shrink-0 self-stretch flex flex-col rounded-l-[10px] overflow-hidden">
      {colors.map((color, index) => (
        <div 
          key={index}
          className="w-full"
          style={{ 
            backgroundColor: color, 
            flex: 1,
          }}
        />
      ))}
    </div>
  );
}

export function CompactRouteCard({ 
  route, 
  onClick, 
  showAssignmentStatus = false,
  showCompletedStatus = false,
  clientColors = [],
  displayLabel
}: CompactRouteCardProps) {
  const isCompleted = route.isCompleted;
  const isDisabled = route.isDisabled;
  const isRecurring = !route.isOneTime;
  
  const fromCity = extractCityFromAddress(route.fromAddress, route.fromAddressName);
  const toCity = extractCityFromAddress(route.toAddress, route.toAddressName);
  
  const stopsCount = route.stops?.length || 0;
  
  const clientNames = displayLabel || route.clientNames?.filter((n): n is string => !!n).join(", ");
  
  const hasColors = clientColors.length > 0;
  
  return (
    <div 
      className={cn(
        "rounded-[10px] hover-elevate active-elevate-2 cursor-pointer flex",
        "bg-muted/50 dark:bg-muted/30",
        isDisabled && "opacity-50",
        isCompleted && "bg-green-500/5"
      )}
      onClick={onClick}
      data-testid={`compact-route-${route.id}`}
    >
      <MultiColorStripe colors={clientColors} />
      
      <div className={cn("flex-1 flex gap-4 items-start p-4", hasColors && "pl-3")}>
      <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
        <img 
          src={carImage} 
          alt="" 
          className="w-[64px] h-[64px] object-contain pointer-events-none"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-card border border-border/60 rounded-lg">
            <Clock className="h-3.5 w-3.5 text-foreground/70" />
            <span className="text-sm font-medium text-foreground">{formatTime(route.pickupTime)}</span>
            {route.scheduledDate && (
              <span className="text-sm font-light text-foreground/70">
                {new Date(route.scheduledDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
          </div>

          {isRecurring && (
            <Badge variant="default" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <Repeat className="h-3 w-3" />
            </Badge>
          )}
          
          {route.isRoundTrip && (
            <Badge variant="secondary" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <RotateCcw className="h-3 w-3" />
            </Badge>
          )}

          {showCompletedStatus && isCompleted && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 text-xs shrink-0">
              <Check className="h-3 w-3 mr-1" />
              Done
            </Badge>
          )}
          
          {showAssignmentStatus && route.assignmentStatus === "pending" && (
            <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30 text-xs shrink-0">
              Pending
            </Badge>
          )}
          {showAssignmentStatus && route.assignmentStatus === "accepted" && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 text-xs shrink-0">
              Accepted
            </Badge>
          )}
          {showAssignmentStatus && route.assignmentStatus === "rejected" && (
            <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 text-xs shrink-0">
              Rejected
            </Badge>
          )}
          {showAssignmentStatus && !route.assignmentStatus && (
            <Badge variant="outline" className="text-xs shrink-0">
              Assigned
            </Badge>
          )}
        </div>

        <p className={cn(
          "text-sm font-bold text-foreground tracking-tight",
          isCompleted && "line-through text-muted-foreground"
        )}>
          {fromCity}
          {stopsCount > 0 && (
            <span className="text-xs text-muted-foreground font-medium"> +{stopsCount}</span>
          )}
          {" → "}
          {toCity}
        </p>
        
        {clientNames && (
          <p className="text-sm font-medium text-muted-foreground truncate">
            {clientNames}
          </p>
        )}
      </div>
      </div>
    </div>
  );
}

export { extractCityFromAddress };
