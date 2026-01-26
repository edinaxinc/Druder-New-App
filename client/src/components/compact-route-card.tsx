import { Route } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { cn, formatTime } from "@/lib/utils";
import { Clock, Repeat, Check, X, RotateCcw } from "lucide-react";

/**
 * Extracts city/area name from a full address
 * Examples:
 * - "445 Park Ave., NYC, NY" -> "NYC"
 * - "224 Lafayette Ave, Lakewood, New Jersey" -> "Lakewood"
 * - "123 Main St" -> "123 Main St" (no city found, return as-is truncated)
 */
function extractCityFromAddress(address: string | null | undefined, addressName: string | null | undefined): string {
  // If there's an address name (like "Home", "School"), use it
  if (addressName && addressName.trim()) {
    return addressName;
  }
  
  if (!address) return "Unknown";
  
  // Try to extract city from comma-separated address parts
  const parts = address.split(",").map(p => p.trim());
  
  if (parts.length >= 2) {
    // Usually format is: Street, City, State or Street, City, State ZIP
    // Try the second part (typically the city)
    const potentialCity = parts[1];
    
    // Check if it looks like a state abbreviation or state name (skip it)
    const stateAbbrs = ["NY", "NJ", "CA", "TX", "FL", "PA", "OH", "IL", "GA", "NC", "MI", "VA", "WA", "AZ", "MA", "TN", "IN", "MO", "MD", "WI", "CO", "MN", "SC", "AL", "LA", "KY", "OR", "OK", "CT", "UT", "IA", "NV", "AR", "MS", "KS", "NM", "NE", "ID", "WV", "HI", "NH", "ME", "MT", "RI", "DE", "SD", "ND", "AK", "VT", "WY", "DC"];
    const stateNames = ["New York", "New Jersey", "California", "Texas", "Florida", "Pennsylvania", "United States", "USA"];
    
    // Remove any ZIP codes from potential city
    const cleanCity = potentialCity.replace(/\d{5}(-\d{4})?/, "").trim();
    
    if (cleanCity && !stateAbbrs.includes(cleanCity.toUpperCase()) && !stateNames.some(s => cleanCity.toLowerCase() === s.toLowerCase())) {
      return cleanCity;
    }
    
    // If second part was a state, try third part if available
    if (parts.length >= 3) {
      const thirdPart = parts[2].replace(/\d{5}(-\d{4})?/, "").trim();
      if (thirdPart && !stateAbbrs.includes(thirdPart.toUpperCase())) {
        return parts[1]; // Return the city part before state
      }
    }
    
    // Just return the second part cleaned up
    return cleanCity || parts[0].substring(0, 20);
  }
  
  // No commas - just return truncated address
  return address.length > 20 ? address.substring(0, 20) + "..." : address;
}

interface CompactRouteCardProps {
  route: Route;
  onClick: () => void;
  showAssignmentStatus?: boolean;
  showCompletedStatus?: boolean;
  clientColors?: string[];
}

function MultiColorStripe({ colors }: { colors: string[] }) {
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

export function CompactRouteCard({ 
  route, 
  onClick, 
  showAssignmentStatus = false,
  showCompletedStatus = false,
  clientColors = []
}: CompactRouteCardProps) {
  const isCompleted = route.isCompleted;
  const isDisabled = route.isDisabled;
  const isRecurring = !route.isOneTime;
  
  // Extract simplified city names
  const fromCity = extractCityFromAddress(route.fromAddress, route.fromAddressName);
  const toCity = extractCityFromAddress(route.toAddress, route.toAddressName);
  
  // Count stops
  const stopsCount = route.stops?.length || 0;
  
  // Client names
  const clientNames = route.clientNames?.filter((n): n is string => !!n).join(", ");
  
  return (
    <div 
      className={cn(
        "p-3 bg-muted/50 rounded-lg hover-elevate active-elevate-2 cursor-pointer relative",
        isDisabled && "opacity-50",
        isCompleted && "bg-green-500/5"
      )}
      style={clientColors.length > 0 ? { paddingLeft: '1rem' } : undefined}
      onClick={onClick}
      data-testid={`compact-route-${route.id}`}
    >
      {/* Color stripe for client colors */}
      <MultiColorStripe colors={clientColors} />
      
      {/* Top row: Time badge, date, recurring, and status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
          {/* Time badge - prominent black/white */}
          <Badge className="flex items-center gap-1 bg-black text-white dark:bg-white dark:text-black font-semibold px-2 py-0.5 text-xs">
            <Clock className="h-3 w-3" />
            {formatTime(route.pickupTime)}
          </Badge>
          
          {/* Date badge for one-time routes */}
          {route.scheduledDate && (
            <Badge variant="secondary" className="text-xs px-2 py-0.5">
              {new Date(route.scheduledDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Badge>
          )}
          
          {/* Recurring badge */}
          {isRecurring && (
            <Badge variant="default" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <Repeat className="h-3 w-3" />
            </Badge>
          )}
          
          {/* Round-trip badge */}
          {route.isRoundTrip && (
            <Badge variant="secondary" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <RotateCcw className="h-3 w-3" />
            </Badge>
          )}
        </div>
        
        {/* Status badges */}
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
      
      {/* Location row - MORE PRONOUNCED */}
      <div className="flex items-center gap-1.5 mt-2">
        <p className="text-sm font-medium text-foreground truncate">
          {fromCity}
        </p>
        {stopsCount > 0 && (
          <span className="text-xs text-muted-foreground font-medium shrink-0">
            +{stopsCount}
          </span>
        )}
        <span className="text-muted-foreground shrink-0">→</span>
        <p className="text-sm font-medium text-foreground truncate">
          {toCity}
        </p>
      </div>
      
      {/* Client names row */}
      {clientNames && (
        <p className="text-xs text-muted-foreground/70 mt-1 truncate">
          {clientNames}
        </p>
      )}
    </div>
  );
}

// Export the helper for potential reuse
export { extractCityFromAddress };
