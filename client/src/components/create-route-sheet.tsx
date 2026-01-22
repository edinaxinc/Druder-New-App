import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Client, Driver, Address, Route, DAYS_OF_WEEK, DAY_LABELS, InsertRoute, RideHistory, InsertRideHistory, UserProfile } from "@shared/schema";
import { MapPin, Clock, User, FileText, Car, Calendar, Repeat, AlertCircle, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Timer, DollarSign, Trash2 } from "lucide-react";
import { ClientMultiSelect } from "@/components/client-multi-select";

interface CreateRouteSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (route: InsertRoute) => void;
  isPending: boolean;
  // For editing existing routes
  editingRoute?: Route | null;
  onUpdateRoute?: (id: string, route: InsertRoute) => void;
  // For editing ride history
  editingRide?: RideHistory | null;
  onUpdateRide?: (ride: InsertRideHistory) => void;
  onDeleteRide?: (id: string) => void;
  isDeleting?: boolean;
  // User profile for assigner info
  userProfile?: UserProfile | null;
}

export function CreateRouteSheet({ 
  open, 
  onOpenChange, 
  onSubmit, 
  isPending,
  editingRoute,
  onUpdateRoute,
  editingRide,
  onUpdateRide,
  onDeleteRide,
  isDeleting,
  userProfile
}: CreateRouteSheetProps) {
  const isEditingHistory = !!editingRide;
  const isEditingRoute = !!editingRoute;
  
  const [routeType, setRouteType] = useState<"recurring" | "one-time">("recurring");
  const [day, setDay] = useState<string>("sunday");
  const [scheduledDate, setScheduledDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [manualClientName, setManualClientName] = useState("");
  const [driverId, setDriverId] = useState<string>("");
  const [shareClientInfo, setShareClientInfo] = useState(false);
  const [fromAddressId, setFromAddressId] = useState<string>("");
  const [fromAddress, setFromAddress] = useState("");
  const [fromAddressName, setFromAddressName] = useState<string | null>(null);
  const [fromAddressIcon, setFromAddressIcon] = useState("other");
  const [toAddressId, setToAddressId] = useState<string>("");
  const [toAddress, setToAddress] = useState("");
  const [toAddressName, setToAddressName] = useState<string | null>(null);
  const [toAddressIcon, setToAddressIcon] = useState("other");
  const [note, setNote] = useState("");
  const [showPastDateConfirm, setShowPastDateConfirm] = useState(false);
  const [pendingRouteData, setPendingRouteData] = useState<InsertRoute | null>(null);
  
  // For ride history editing
  const [duration, setDuration] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Dynamic sheet height - two-phase expansion
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number>(0);
  
  // Handle touch start to track gesture beginning
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };
  
  // Handle touch move - expand sheet first, then allow scroll
  const handleTouchMove = (e: React.TouchEvent) => {
    if (isAnimating) {
      e.preventDefault();
      return;
    }
    
    const currentY = e.touches[0].clientY;
    const deltaY = touchStartY.current - currentY; // positive = scrolling up/swiping up
    const scrollTop = scrollContainerRef.current?.scrollTop || 0;
    
    // Phase 1: If not expanded and user swipes up, expand the sheet (prevent content scroll)
    if (!isExpanded && deltaY > 20) {
      e.preventDefault();
      setIsAnimating(true);
      setIsExpanded(true);
      // Allow scrolling after animation completes
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }
    
    // Phase 2: If expanded and at top of content, user swipes down -> collapse sheet
    if (isExpanded && scrollTop <= 0 && deltaY < -30) {
      e.preventDefault();
      setIsAnimating(true);
      setIsExpanded(false);
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }
  };
  
  // Prevent wheel scroll from scrolling content when not expanded
  const handleWheel = (e: React.WheelEvent) => {
    if (isAnimating) {
      e.preventDefault();
      return;
    }
    
    const scrollTop = scrollContainerRef.current?.scrollTop || 0;
    
    // Phase 1: If not expanded and scrolling down (deltaY > 0), expand first
    if (!isExpanded && e.deltaY > 0) {
      e.preventDefault();
      setIsAnimating(true);
      setIsExpanded(true);
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }
    
    // Phase 2: If expanded and at top, scrolling up -> collapse
    if (isExpanded && scrollTop <= 0 && e.deltaY < 0) {
      e.preventDefault();
      setIsAnimating(true);
      setIsExpanded(false);
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }
  };
  
  // Reset expanded state when sheet opens/closes
  useEffect(() => {
    if (!open) {
      setIsExpanded(false);
      setIsAnimating(false);
    }
  }, [open]);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  const { data: savedAddresses = [] } = useQuery<Address[]>({
    queryKey: ["/api/addresses"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyRate: number }>({
    queryKey: ["/api/pricing"],
  });

  // Populate form when editing an existing route
  useEffect(() => {
    if (editingRoute && open) {
      setRouteType(editingRoute.isOneTime ? "one-time" : "recurring");
      setDay(editingRoute.day || "sunday");
      setScheduledDate(editingRoute.scheduledDate || "");
      setPickupTime(editingRoute.pickupTime);
      // Handle both old single client and new multi-client format
      if (editingRoute.clientIds && editingRoute.clientIds.length > 0) {
        setSelectedClientIds(editingRoute.clientIds.filter((id): id is string => id !== null));
      } else {
        setSelectedClientIds([]);
      }
      setManualClientName("");
      setDriverId(editingRoute.driverId || "");
      setShareClientInfo(editingRoute.shareClientInfo || false);
      setFromAddress(editingRoute.fromAddress);
      setFromAddressName(editingRoute.fromAddressName || null);
      setFromAddressIcon(editingRoute.fromAddressIcon || "other");
      setToAddress(editingRoute.toAddress);
      setToAddressName(editingRoute.toAddressName || null);
      setToAddressIcon(editingRoute.toAddressIcon || "other");
      setNote(editingRoute.note || "");
      
      // Try to match saved addresses
      const matchedFrom = savedAddresses.find(a => a.address === editingRoute.fromAddress);
      const matchedTo = savedAddresses.find(a => a.address === editingRoute.toAddress);
      setFromAddressId(matchedFrom?.id || "manual");
      setToAddressId(matchedTo?.id || "manual");
      
      if (matchedFrom) {
        setFromAddressName(matchedFrom.name);
        setFromAddressIcon(matchedFrom.icon);
      }
      if (matchedTo) {
        setToAddressName(matchedTo.name);
        setToAddressIcon(matchedTo.icon);
      }
    }
  }, [editingRoute, open, savedAddresses]);

  // Populate form when editing a ride history entry
  useEffect(() => {
    if (editingRide && open) {
      const dateObj = new Date(editingRide.completedAt);
      // Use local date methods to avoid timezone conversion issues
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      const hours = String(dateObj.getHours()).padStart(2, '0');
      const minutes = String(dateObj.getMinutes()).padStart(2, '0');
      
      setScheduledDate(`${year}-${month}-${day}`);
      setPickupTime(`${hours}:${minutes}`);
      // Handle both old single client and new multi-client format
      if (editingRide.clientIds && editingRide.clientIds.length > 0) {
        setSelectedClientIds(editingRide.clientIds.filter((id): id is string => id !== null));
      } else {
        setSelectedClientIds([]);
      }
      setManualClientName("");
      setDriverId(editingRide.driverId || "none");
      setFromAddress(editingRide.fromAddress);
      setToAddress(editingRide.toAddress);
      setRouteType(editingRide.isRecurring ? "recurring" : "one-time");
      setDuration(editingRide.duration?.toString() || "");
      setPrice(editingRide.price?.toString() || "");
      // Set address IDs for manual entry since we don't have saved address reference
      setFromAddressId("manual");
      setToAddressId("manual");
    }
  }, [editingRide, open]);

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

  const resetForm = () => {
    setRouteType("recurring");
    setDay("sunday");
    setScheduledDate("");
    setPickupTime("");
    setSelectedClientIds([]);
    setManualClientName("");
    setDriverId("");
    setShareClientInfo(false);
    setFromAddressId("");
    setFromAddress("");
    setFromAddressName(null);
    setFromAddressIcon("other");
    setToAddressId("");
    setToAddress("");
    setToAddressName(null);
    setToAddressIcon("other");
    setNote("");
    setDuration("");
    setPrice("");
  };

  const isPastDate = (dateStr: string): boolean => {
    if (!dateStr) return false;
    // Parse the date string as local date (YYYY-MM-DD format)
    const [year, month, day] = dateStr.split('-').map(Number);
    const selected = new Date(year, month - 1, day, 0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selected < today;
  };

  // Auto-calculate price when duration changes (for one-time routes / ride history)
  const handleDurationChange = (newDuration: string) => {
    setDuration(newDuration);
    if (newDuration && pricing?.hourlyRate) {
      const durationMinutes = parseInt(newDuration);
      if (!isNaN(durationMinutes)) {
        const calculatedPrice = Math.round((durationMinutes / 60) * pricing.hourlyRate * 100) / 100;
        setPrice(calculatedPrice.toString());
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get selected clients' IDs and names
    const selectedClients = clients.filter(c => selectedClientIds.includes(c.id));
    const clientIds = selectedClients.length > 0 ? selectedClients.map(c => c.id) : (manualClientName ? [manualClientName] : undefined);
    const clientNames = selectedClients.length > 0 ? selectedClients.map(c => c.name) : (manualClientName ? [manualClientName] : undefined);
    
    const actualDriverId = driverId === "none" ? undefined : driverId;
    const selectedDriver = actualDriverId ? drivers.find(d => d.id === actualDriverId) : undefined;
    
    // If editing ride history, update the ride
    if (isEditingHistory && onUpdateRide) {
      // Create a proper Date object from local time and convert to ISO string
      // This ensures the timezone is correctly handled
      const [year, month, day] = scheduledDate.split('-').map(Number);
      const [hours, minutes] = pickupTime.split(':').map(Number);
      const localDate = new Date(year, month - 1, day, hours, minutes, 0);
      const completedAtISO = localDate.toISOString();
      
      const rideData: InsertRideHistory = {
        clientIds: clientIds,
        clientNames: clientNames,
        driverId: actualDriverId || undefined,
        driverName: selectedDriver?.name || undefined,
        fromAddress,
        toAddress,
        completedAt: completedAtISO,
        isRecurring: routeType === "recurring",
        price: price ? parseFloat(price) : undefined,
        duration: duration ? parseInt(duration) : undefined,
      };
      onUpdateRide(rideData);
      resetForm();
      return;
    }
    
    // Construct assigner name from profile
    const assignerName = userProfile ? `${userProfile.firstName} ${userProfile.lastName}`.trim() : undefined;
    const assignerPhone = userProfile?.phone || undefined;
    
    const routeData: InsertRoute = {
      day: routeType === "recurring" ? day as any : undefined,
      scheduledDate: routeType === "one-time" ? scheduledDate : undefined,
      pickupTime,
      clientIds: clientIds,
      clientNames: clientNames,
      driverId: actualDriverId || undefined,
      driverName: selectedDriver?.name || undefined,
      fromAddress,
      fromAddressName,
      fromAddressIcon,
      toAddress,
      toAddressName,
      toAddressIcon,
      note,
      isOneTime: routeType === "one-time",
      shareClientInfo: actualDriverId ? shareClientInfo : false,
      assignerName: actualDriverId ? assignerName : undefined,
      assignerPhone: actualDriverId ? assignerPhone : undefined,
      addToHistoryDirectly: false,
    };
    
    // If editing an existing route, update it
    if (isEditingRoute && onUpdateRoute && editingRoute) {
      onUpdateRoute(editingRoute.id, routeData);
      resetForm();
      return;
    }
    
    // Check if one-time route with past date
    if (routeType === "one-time" && isPastDate(scheduledDate)) {
      setPendingRouteData(routeData);
      setShowPastDateConfirm(true);
      return;
    }
    
    onSubmit(routeData);
    resetForm();
  };

  const handleConfirmPastDate = () => {
    if (pendingRouteData) {
      // Add flag to tell server to add directly to history
      onSubmit({ ...pendingRouteData, addToHistoryDirectly: true });
      resetForm();
    }
    setShowPastDateConfirm(false);
    setPendingRouteData(null);
  };

  const handleCancelPastDate = () => {
    setShowPastDateConfirm(false);
    setPendingRouteData(null);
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


  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (editingRide && onDeleteRide) {
      onDeleteRide(editingRide.id);
    }
    setShowDeleteConfirm(false);
  };

  const isValid = pickupTime && (selectedClientIds.length > 0 || manualClientName) && fromAddress && toAddress && 
    (isEditingHistory ? scheduledDate : (routeType === "recurring" ? day : scheduledDate));

  const sheetTitle = isEditingHistory ? "Edit Past Ride" : (isEditingRoute ? "Edit Route" : "Create New Route");

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTimeout(() => {
      e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent 
        side="bottom" 
        className={`rounded-t-xl overflow-hidden flex flex-col transition-[height] duration-300 ease-out ${
          isExpanded ? 'h-[95vh]' : 'h-[60vh]'
        }`}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Fixed Header */}
        <SheetHeader className="text-left flex-shrink-0 pb-4">
          <SheetTitle className="text-xl">{sheetTitle}</SheetTitle>
        </SheetHeader>

        {/* Scrollable Form Container */}
        <div 
          className={`flex-1 overflow-x-hidden -mx-6 px-6 pb-safe ${isExpanded ? 'overflow-y-auto' : 'overflow-y-hidden'}`}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onWheel={handleWheel}
          ref={scrollContainerRef}
        >
        <form onSubmit={handleSubmit} className="space-y-6 w-full pb-8">
          {/* Schedule Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Schedule</h3>
            
            {!isEditingHistory && (
              <div className="space-y-3">
                <Label>Route Type</Label>
                <RadioGroup value={routeType} onValueChange={(v) => setRouteType(v as "recurring" | "one-time")} className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="recurring" id="recurring" data-testid="radio-recurring" />
                    <Label htmlFor="recurring" className="flex items-center gap-2 cursor-pointer">
                      <Repeat className="h-4 w-4" />
                      Recurring
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="one-time" id="one-time" data-testid="radio-one-time" />
                    <Label htmlFor="one-time" className="flex items-center gap-2 cursor-pointer">
                      <AlertCircle className="h-4 w-4" />
                      One-time
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            {!isEditingHistory && routeType === "recurring" ? (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  Day of Week
                </Label>
                <Select value={day} onValueChange={setDay}>
                  <SelectTrigger className="h-12" data-testid="select-day">
                    <SelectValue placeholder="Select day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((d) => (
                      <SelectItem key={d} value={d} data-testid={`option-day-${d}`}>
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
                  className="h-12 max-w-full box-border"
                  data-testid="input-date"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                {isEditingHistory ? "Time" : "Pickup Time"}
              </Label>
              <Input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="h-12 max-w-full box-border"
                data-testid="input-pickup-time"
              />
            </div>
          </div>

          {/* Clients Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Clients</h3>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                Select Clients {selectedClientIds.length > 0 && <span className="text-xs text-muted-foreground">({selectedClientIds.length} selected)</span>}
              </Label>
              <ClientMultiSelect
                clients={clients}
                selectedClientIds={selectedClientIds}
                onSelectionChange={setSelectedClientIds}
                manualClientName={manualClientName}
                onManualClientNameChange={setManualClientName}
                showManualInput={true}
                data-testid="select-clients"
              />
            </div>
          </div>

          {/* Driver Section */}
          {drivers.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Driver</h3>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Car className="h-4 w-4 text-muted-foreground" />
                  Assign Driver (optional)
                </Label>
                <Select value={driverId} onValueChange={setDriverId}>
                  <SelectTrigger className="h-12" data-testid="select-driver">
                    <SelectValue placeholder="Select a driver" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No driver assigned</SelectItem>
                    {drivers.map((driver) => (
                      <SelectItem key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                        {driver.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {driverId && driverId !== "none" && (
                  <div className="flex items-center gap-3 pt-2">
                    <Checkbox
                      id="share-client-info"
                      checked={shareClientInfo}
                      onCheckedChange={(checked) => setShareClientInfo(checked === true)}
                      data-testid="checkbox-share-client-info"
                    />
                    <Label htmlFor="share-client-info" className="text-sm font-normal cursor-pointer">
                      Share client contact info with driver
                    </Label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Addresses Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Addresses</h3>
            
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                {isEditingHistory ? "From" : "Pickup Address"}
              </Label>
              {savedAddresses.length > 0 && !isEditingHistory ? (
                <>
                  <Select value={fromAddressId} onValueChange={handleFromAddressChange}>
                    <SelectTrigger className="h-12" data-testid="select-from-address">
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
                        <SelectItem key={addr.id} value={addr.id} data-testid={`option-from-${addr.id}`}>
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
                      data-testid="input-from-address"
                    />
                  )}
                </>
              ) : (
                <Input
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                  placeholder="e.g., Lincoln Elementary School"
                  className="h-12"
                  data-testid="input-from-address"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                {isEditingHistory ? "To" : "Drop-off Address"}
              </Label>
              {savedAddresses.length > 0 && !isEditingHistory ? (
                <>
                  <Select value={toAddressId} onValueChange={handleToAddressChange}>
                    <SelectTrigger className="h-12" data-testid="select-to-address">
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
                        <SelectItem key={addr.id} value={addr.id} data-testid={`option-to-${addr.id}`}>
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
                      data-testid="input-to-address"
                    />
                  )}
                </>
              ) : (
                <Input
                  value={toAddress}
                  onChange={(e) => setToAddress(e.target.value)}
                  placeholder="e.g., 123 Main Street"
                  className="h-12"
                  data-testid="input-to-address"
                />
              )}
            </div>
          </div>

          {/* Duration and Price for ride history editing */}
          {isEditingHistory && (
            <>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-muted-foreground" />
                  Duration (minutes)
                </Label>
                <Input
                  type="number"
                  value={duration}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  placeholder="Enter trip duration"
                  className="h-12"
                  data-testid="input-duration"
                />
                {pricing?.hourlyRate && (
                  <p className="text-xs text-muted-foreground">
                    Price will be calculated at ${pricing.hourlyRate}/hour
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  Price
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Auto-calculated or enter manually"
                  className="h-12"
                  data-testid="input-price"
                />
              </div>
            </>
          )}

          {/* Notes Section */}
          {!isEditingHistory && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Notes</h3>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Additional Notes (optional)
                </Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any special instructions..."
                  rows={3}
                  className="resize-none"
                  data-testid="input-note"
                />
              </div>
            </div>
          )}

          <SheetFooter className="flex flex-row gap-3 pt-4">
            {isEditingHistory && onDeleteRide && (
              <Button
                type="button"
                variant="destructive"
                className="h-12"
                onClick={handleDelete}
                disabled={isDeleting}
                data-testid="button-delete-ride"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-12"
              onClick={() => handleOpenChange(false)}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 h-12"
              disabled={isPending || !isValid}
              data-testid="button-save-route"
            >
              {isPending ? "Saving..." : isEditingHistory ? "Update Ride" : (isEditingRoute ? "Update Route" : "Save Route")}
            </Button>
          </SheetFooter>
        </form>
        </div>
      </SheetContent>

      <AlertDialog open={showPastDateConfirm} onOpenChange={setShowPastDateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add Past Ride?</AlertDialogTitle>
            <AlertDialogDescription>
              This date is in the past. The ride will be added directly to your ride history as a completed trip.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelPastDate} data-testid="button-cancel-past-date">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPastDate} data-testid="button-confirm-past-date">
              Add to History
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this ride?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this ride from your history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="button-confirm-delete">
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
