import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Route, Kid, Driver, Address, DAYS_OF_WEEK, DAY_LABELS, InsertRoute } from "@shared/schema";
import { MapPin, Clock, User, FileText, Car, Calendar, Repeat, AlertCircle, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Check } from "lucide-react";

interface EditRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, route: InsertRoute) => void;
  isPending: boolean;
}

export function EditRouteSheet({ route, open, onOpenChange, onSubmit, isPending }: EditRouteSheetProps) {
  const [routeType, setRouteType] = useState<"recurring" | "one-time">("recurring");
  const [day, setDay] = useState<string>("sunday");
  const [scheduledDate, setScheduledDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [selectedKidIds, setSelectedKidIds] = useState<string[]>([]);
  const [manualKidName, setManualKidName] = useState("");
  const [driverId, setDriverId] = useState<string>("");
  const [fromAddressId, setFromAddressId] = useState<string>("");
  const [fromAddress, setFromAddress] = useState("");
  const [fromAddressName, setFromAddressName] = useState<string | null>(null);
  const [fromAddressIcon, setFromAddressIcon] = useState("other");
  const [toAddressId, setToAddressId] = useState<string>("");
  const [toAddress, setToAddress] = useState("");
  const [toAddressName, setToAddressName] = useState<string | null>(null);
  const [toAddressIcon, setToAddressIcon] = useState("other");
  const [note, setNote] = useState("");

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  const { data: savedAddresses = [] } = useQuery<Address[]>({
    queryKey: ["/api/addresses"],
  });

  const getAddressIcon = (iconId: string, className = "h-4 w-4") => {
    switch (iconId) {
      case "home": return <Home className={className} />;
      case "school": return <School className={className} />;
      case "synagogue": return <Church className={className} />;
      case "restaurant": return <UtensilsCrossed className={className} />;
      case "store": return <Store className={className} />;
      case "office": return <Building2 className={className} />;
      case "park": return <Trees className={className} />;
      case "hospital": return <Hospital className={className} />;
      case "other":
      default: return <MapPin className={className} />;
    }
  };

  useEffect(() => {
    if (route && open) {
      setRouteType(route.isOneTime ? "one-time" : "recurring");
      setDay(route.day || "sunday");
      setScheduledDate(route.scheduledDate || "");
      setPickupTime(route.pickupTime);
      // Handle both old single kid and new multi-kid format
      if (route.kidIds && route.kidIds.length > 0) {
        setSelectedKidIds(route.kidIds.filter((id): id is string => id !== null));
      } else {
        setSelectedKidIds([]);
      }
      setManualKidName("");
      setDriverId(route.driverId || "");
      setFromAddress(route.fromAddress);
      setFromAddressName(route.fromAddressName || null);
      setFromAddressIcon(route.fromAddressIcon || "other");
      setToAddress(route.toAddress);
      setToAddressName(route.toAddressName || null);
      setToAddressIcon(route.toAddressIcon || "other");
      setNote(route.note || "");
      
      // Try to match saved addresses and update names/icons
      const matchedFrom = savedAddresses.find(a => a.address === route.fromAddress);
      const matchedTo = savedAddresses.find(a => a.address === route.toAddress);
      setFromAddressId(matchedFrom?.id || "manual");
      setToAddressId(matchedTo?.id || "manual");
      
      // If matched, use the saved address name and icon
      if (matchedFrom) {
        setFromAddressName(matchedFrom.name);
        setFromAddressIcon(matchedFrom.icon);
      }
      if (matchedTo) {
        setToAddressName(matchedTo.name);
        setToAddressIcon(matchedTo.icon);
      }
    }
  }, [route, open, savedAddresses]);

  const resetForm = () => {
    setRouteType("recurring");
    setDay("sunday");
    setScheduledDate("");
    setPickupTime("");
    setSelectedKidIds([]);
    setManualKidName("");
    setDriverId("");
    setFromAddressId("");
    setFromAddress("");
    setFromAddressName(null);
    setFromAddressIcon("other");
    setToAddressId("");
    setToAddress("");
    setToAddressName(null);
    setToAddressIcon("other");
    setNote("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!route) return;
    
    // Get selected kids' IDs and names
    const selectedKids = kids.filter(k => selectedKidIds.includes(k.id));
    const kidIds = selectedKids.length > 0 ? selectedKids.map(k => k.id) : (manualKidName ? [manualKidName] : undefined);
    const kidNames = selectedKids.length > 0 ? selectedKids.map(k => k.name) : (manualKidName ? [manualKidName] : undefined);
    
    const selectedDriver = drivers.find(d => d.id === driverId);
    
    const routeData: InsertRoute = {
      day: routeType === "recurring" ? day as any : undefined,
      scheduledDate: routeType === "one-time" ? scheduledDate : undefined,
      pickupTime,
      kidIds: kidIds,
      kidNames: kidNames,
      driverId: driverId || undefined,
      driverName: selectedDriver?.name || undefined,
      fromAddress,
      fromAddressName,
      fromAddressIcon,
      toAddress,
      toAddressName,
      toAddressIcon,
      note,
      isOneTime: routeType === "one-time",
      addToHistoryDirectly: false,
    };
    
    onSubmit(route.id, routeData);
  };
  
  const toggleKidSelection = (kidId: string) => {
    setSelectedKidIds(prev => 
      prev.includes(kidId) 
        ? prev.filter(id => id !== kidId)
        : [...prev, kidId]
    );
  };

  const handleFromAddressChange = (addressId: string) => {
    setFromAddressId(addressId);
    if (addressId === "manual") {
      setFromAddress("");
      setFromAddressName(null);
      setFromAddressIcon("other");
    } else {
      const addr = savedAddresses.find(a => a.id === addressId);
      if (addr) {
        setFromAddress(addr.address);
        setFromAddressName(addr.name);
        setFromAddressIcon(addr.icon);
      }
    }
  };

  const handleToAddressChange = (addressId: string) => {
    setToAddressId(addressId);
    if (addressId === "manual") {
      setToAddress("");
      setToAddressName(null);
      setToAddressIcon("other");
    } else {
      const addr = savedAddresses.find(a => a.id === addressId);
      if (addr) {
        setToAddress(addr.address);
        setToAddressName(addr.name);
        setToAddressIcon(addr.icon);
      }
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const isValid = pickupTime && (selectedKidIds.length > 0 || manualKidName) && fromAddress && toAddress && 
    (routeType === "recurring" ? day : scheduledDate);

  if (!route) return null;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] rounded-t-xl overflow-y-auto">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-xl">Edit Route</SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-3">
            <Label>Route Type</Label>
            <RadioGroup value={routeType} onValueChange={(v) => setRouteType(v as "recurring" | "one-time")} className="flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="recurring" id="edit-recurring" data-testid="edit-radio-recurring" />
                <Label htmlFor="edit-recurring" className="flex items-center gap-2 cursor-pointer">
                  <Repeat className="h-4 w-4" />
                  Recurring
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="one-time" id="edit-one-time" data-testid="edit-radio-one-time" />
                <Label htmlFor="edit-one-time" className="flex items-center gap-2 cursor-pointer">
                  <AlertCircle className="h-4 w-4" />
                  One-time
                </Label>
              </div>
            </RadioGroup>
          </div>

          {routeType === "recurring" ? (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Day of Week
              </Label>
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger className="h-12" data-testid="edit-select-day">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((d) => (
                    <SelectItem key={d} value={d} data-testid={`edit-option-day-${d}`}>
                      {DAY_LABELS[d]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Date
              </Label>
              <Input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="h-12"
                data-testid="edit-input-date"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Pickup Time
            </Label>
            <Input
              type="time"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
              className="h-12"
              data-testid="edit-input-pickup-time"
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              Kids {selectedKidIds.length > 0 && <span className="text-xs text-muted-foreground">({selectedKidIds.length} selected)</span>}
            </Label>
            {kids.length > 0 ? (
              <div className="space-y-2 p-3 border rounded-lg bg-muted/30">
                {kids.map((kid) => {
                  const isSelected = selectedKidIds.includes(kid.id);
                  return (
                  <div 
                    key={kid.id}
                    className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                    onClick={() => toggleKidSelection(kid.id)}
                    data-testid={`edit-checkbox-kid-${kid.id}`}
                  >
                    <div 
                      className={`h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 ${
                        isSelected 
                          ? 'bg-primary border-primary text-primary-foreground' 
                          : 'border-muted-foreground'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <div 
                      className="w-5 h-5 rounded-full shrink-0" 
                      style={{ backgroundColor: kid.color }}
                    />
                    <span className="font-medium">{kid.name}</span>
                  </div>
                  );
                })}
              </div>
            ) : (
              <Input
                value={manualKidName}
                onChange={(e) => setManualKidName(e.target.value)}
                placeholder="Enter kid's name"
                className="h-12"
                data-testid="edit-input-kid-name"
              />
            )}
            {kids.length > 0 && selectedKidIds.length === 0 && (
              <Input
                value={manualKidName}
                onChange={(e) => setManualKidName(e.target.value)}
                placeholder="Or enter a new name"
                className="h-12 mt-2"
                data-testid="edit-input-kid-name-manual"
              />
            )}
          </div>

          {drivers.length > 0 && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Car className="h-4 w-4 text-muted-foreground" />
                Driver (optional)
              </Label>
              <Select value={driverId} onValueChange={setDriverId}>
                <SelectTrigger className="h-12" data-testid="edit-select-driver">
                  <SelectValue placeholder="Select a driver" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No driver assigned</SelectItem>
                  {drivers.map((driver) => (
                    <SelectItem key={driver.id} value={driver.id} data-testid={`edit-option-driver-${driver.id}`}>
                      {driver.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              Pickup Address
            </Label>
            {savedAddresses.length > 0 ? (
              <>
                <Select value={fromAddressId} onValueChange={handleFromAddressChange}>
                  <SelectTrigger className="h-12" data-testid="edit-select-from-address">
                    <SelectValue placeholder="Select a saved address">
                      {fromAddressId === "manual" ? (
                        "Enter manually"
                      ) : fromAddressId ? (
                        <div className="flex items-center gap-2 min-w-0">
                          {getAddressIcon(fromAddressIcon, "h-4 w-4 shrink-0")}
                          <span className="truncate">{fromAddressName || fromAddress}</span>
                        </div>
                      ) : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Enter manually</SelectItem>
                    {savedAddresses.map((addr) => (
                      <SelectItem key={addr.id} value={addr.id} data-testid={`edit-option-from-${addr.id}`}>
                        <div className="flex items-center gap-2 text-left">
                          {getAddressIcon(addr.icon, "h-4 w-4 shrink-0")}
                          <div className="flex flex-col items-start">
                            <span className="font-medium">{addr.name}</span>
                            <span className="text-xs text-muted-foreground">{addr.address}</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fromAddressId === "manual" && (
                  <Input
                    value={fromAddress}
                    onChange={(e) => setFromAddress(e.target.value)}
                    placeholder="Enter pickup address"
                    className="h-12 mt-2"
                    data-testid="edit-input-from-address"
                  />
                )}
              </>
            ) : (
              <Input
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder="e.g., Lincoln Elementary School"
                className="h-12"
                data-testid="edit-input-from-address"
              />
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              Drop-off Address
            </Label>
            {savedAddresses.length > 0 ? (
              <>
                <Select value={toAddressId} onValueChange={handleToAddressChange}>
                  <SelectTrigger className="h-12" data-testid="edit-select-to-address">
                    <SelectValue placeholder="Select a saved address">
                      {toAddressId === "manual" ? (
                        "Enter manually"
                      ) : toAddressId ? (
                        <div className="flex items-center gap-2 min-w-0">
                          {getAddressIcon(toAddressIcon, "h-4 w-4 shrink-0")}
                          <span className="truncate">{toAddressName || toAddress}</span>
                        </div>
                      ) : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Enter manually</SelectItem>
                    {savedAddresses.map((addr) => (
                      <SelectItem key={addr.id} value={addr.id} data-testid={`edit-option-to-${addr.id}`}>
                        <div className="flex items-center gap-2 text-left">
                          {getAddressIcon(addr.icon, "h-4 w-4 shrink-0")}
                          <div className="flex flex-col items-start">
                            <span className="font-medium">{addr.name}</span>
                            <span className="text-xs text-muted-foreground">{addr.address}</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {toAddressId === "manual" && (
                  <Input
                    value={toAddress}
                    onChange={(e) => setToAddress(e.target.value)}
                    placeholder="Enter drop-off address"
                    className="h-12 mt-2"
                    data-testid="edit-input-to-address"
                  />
                )}
              </>
            ) : (
              <Input
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value)}
                placeholder="e.g., 123 Main Street"
                className="h-12"
                data-testid="edit-input-to-address"
              />
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Notes (optional)
            </Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Any special instructions..."
              rows={3}
              className="resize-none"
              data-testid="edit-input-note"
            />
          </div>

          <SheetFooter className="flex flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-12"
              onClick={() => handleOpenChange(false)}
              data-testid="edit-button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 h-12"
              disabled={isPending || !isValid}
              data-testid="edit-button-save-route"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
