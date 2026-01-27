import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGooglePlaces, PlacePrediction } from "@/hooks/use-google-places";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Client, Driver, Address, Route, DAYS_OF_WEEK, DAY_LABELS, InsertRoute, RideHistory, InsertRideHistory, UserProfile } from "@shared/schema";
import { MapPin, Clock, User, FileText, Car, Calendar, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Timer, DollarSign, Trash2, ChevronDown, ChevronRight, Plus, ArrowLeft } from "lucide-react";
import { ClientMultiSelect } from "@/components/client-multi-select";

interface CreateRouteSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (route: InsertRoute) => void;
  isPending: boolean;
  editingRoute?: Route | null;
  onUpdateRoute?: (id: string, route: InsertRoute) => void;
  editingRide?: RideHistory | null;
  onUpdateRide?: (ride: InsertRideHistory) => void;
  onDeleteRide?: (id: string) => void;
  isDeleting?: boolean;
  userProfile?: UserProfile | null;
}

type WizardStep = 1 | 2 | 3;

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
  
  // Wizard step state
  const [step, setStep] = useState<WizardStep>(1);
  
  // Schedule state
  const [scheduleExpanded, setScheduleExpanded] = useState(false);
  const [routeType, setRouteType] = useState<"recurring" | "one-time">("one-time");
  const [day, setDay] = useState<string>("sunday");
  const [scheduledDate, setScheduledDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  
  // Client state
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [manualClientName, setManualClientName] = useState("");
  
  // Driver state
  const [driverId, setDriverId] = useState<string>("");
  const [shareClientInfo, setShareClientInfo] = useState(false);
  
  // Address state
  const [fromAddressId, setFromAddressId] = useState<string>("");
  const [fromAddress, setFromAddress] = useState("");
  const [fromAddressName, setFromAddressName] = useState<string | null>(null);
  const [fromAddressIcon, setFromAddressIcon] = useState("other");
  const [toAddressId, setToAddressId] = useState<string>("");
  const [toAddress, setToAddress] = useState("");
  const [toAddressName, setToAddressName] = useState<string | null>(null);
  const [toAddressIcon, setToAddressIcon] = useState("other");
  const [stops, setStops] = useState<string[]>([]);
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  
  // Stops management sheet
  const [stopsSheetOpen, setStopsSheetOpen] = useState(false);
  // TempStops stores {name, address} for UI display - name is null for manually typed addresses
  const [tempStops, setTempStops] = useState<{name: string | null; address: string}[]>([]);
  const [focusedStopIndex, setFocusedStopIndex] = useState<number | null>(null);
  
  // Address focus state for inline suggestions
  const [focusedAddressField, setFocusedAddressField] = useState<"from" | "to" | null>(null);
  
  // Note state
  const [note, setNote] = useState("");
  
  // Dialog states
  const [showPastDateConfirm, setShowPastDateConfirm] = useState(false);
  const [pendingRouteData, setPendingRouteData] = useState<InsertRoute | null>(null);
  
  // For ride history editing
  const [duration, setDuration] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [historyDrivingSeconds, setHistoryDrivingSeconds] = useState(0);
  const [historyWaitingSeconds, setHistoryWaitingSeconds] = useState(0);
  const [historyStopsCount, setHistoryStopsCount] = useState(0);
  const [historyIsRoundTrip, setHistoryIsRoundTrip] = useState(false);
  const [priceOverride, setPriceOverride] = useState(false);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  const { data: savedAddresses = [] } = useQuery<Address[]>({
    queryKey: ["/api/addresses"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number }>({
    queryKey: ["/api/pricing"],
  });

  // Google Places autocomplete
  const { predictions: googlePredictions, search: searchGooglePlaces, clearPredictions, isReady: googleReady } = useGooglePlaces();

  // Track current search value for filtering saved addresses
  const [addressSearchValue, setAddressSearchValue] = useState("");

  // Filter saved addresses based on search input
  const filteredSavedAddresses = useMemo(() => {
    if (!addressSearchValue.trim()) {
      return savedAddresses;
    }
    const searchLower = addressSearchValue.toLowerCase();
    return savedAddresses.filter(
      (addr) =>
        addr.name.toLowerCase().includes(searchLower) ||
        addr.address.toLowerCase().includes(searchLower)
    );
  }, [savedAddresses, addressSearchValue]);

  // Handle address input change - search both saved and Google
  const handleAddressInputChange = (value: string, field: "from" | "to") => {
    setAddressSearchValue(value);
    if (field === "from") {
      setFromAddress(value);
      setFromAddressId("manual");
      setFromAddressName(null);
      setFromAddressIcon("other");
    } else {
      setToAddress(value);
      setToAddressId("manual");
      setToAddressName(null);
      setToAddressIcon("other");
    }
    // Search Google Places when user types (after 2+ characters)
    if (value.trim().length >= 2 && googleReady) {
      searchGooglePlaces(value);
    } else {
      clearPredictions();
    }
  };

  // Handle selecting a Google Places suggestion
  const handleSelectGooglePlace = (prediction: PlacePrediction, field: "from" | "to") => {
    if (field === "from") {
      setFromAddressId("google");
      setFromAddress(prediction.fullText);
      setFromAddressName(prediction.mainText);
      setFromAddressIcon("other");
    } else {
      setToAddressId("google");
      setToAddress(prediction.fullText);
      setToAddressName(prediction.mainText);
      setToAddressIcon("other");
    }
    setFocusedAddressField(null);
    setAddressSearchValue("");
    clearPredictions();
  };

  // Handle selecting a saved address
  const handleSelectSavedAddress = (addr: Address, field: "from" | "to") => {
    if (field === "from") {
      setFromAddressId(addr.id);
      setFromAddress(addr.address);
      setFromAddressName(addr.name);
      setFromAddressIcon(addr.icon);
    } else {
      setToAddressId(addr.id);
      setToAddress(addr.address);
      setToAddressName(addr.name);
      setToAddressIcon(addr.icon);
    }
    setFocusedAddressField(null);
    setAddressSearchValue("");
    clearPredictions();
  };

  // Clear search state when focus changes
  useEffect(() => {
    if (!focusedAddressField) {
      setAddressSearchValue("");
      clearPredictions();
    }
  }, [focusedAddressField, clearPredictions]);

  // Populate form when editing an existing route
  useEffect(() => {
    if (editingRoute && open) {
      // Reset step to 1 to ensure edit mode shows all fields at once
      setStep(1);
      setRouteType(editingRoute.isOneTime ? "one-time" : "recurring");
      setDay(editingRoute.day || "sunday");
      setScheduledDate(editingRoute.scheduledDate || "");
      setPickupTime(editingRoute.pickupTime);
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
      setStops(editingRoute.stops?.filter((s): s is string => s !== null) || []);
      setIsRoundTrip(editingRoute.isRoundTrip || false);
      setNote(editingRoute.note || "");
      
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
      
      // Expand schedule if time/date is set
      if (editingRoute.pickupTime || editingRoute.scheduledDate || editingRoute.day) {
        setScheduleExpanded(true);
      }
    }
  }, [editingRoute, open, savedAddresses]);

  // Populate form when editing a ride history entry
  useEffect(() => {
    if (editingRide && open) {
      // Reset step to 1 for history editing
      setStep(1);
      const dateObj = new Date(editingRide.completedAt);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      const hours = String(dateObj.getHours()).padStart(2, '0');
      const minutes = String(dateObj.getMinutes()).padStart(2, '0');
      
      setScheduledDate(`${year}-${month}-${day}`);
      setPickupTime(`${hours}:${minutes}`);
      if (editingRide.clientIds && editingRide.clientIds.length > 0) {
        setSelectedClientIds(editingRide.clientIds.filter((id): id is string => id !== null));
      } else {
        setSelectedClientIds([]);
      }
      setManualClientName("");
      setDriverId(editingRide.driverId || "none");
      setFromAddress(editingRide.fromAddress);
      setFromAddressName(editingRide.fromAddressName || null);
      setFromAddressIcon(editingRide.fromAddressIcon || "other");
      setToAddress(editingRide.toAddress);
      setToAddressName(editingRide.toAddressName || null);
      setToAddressIcon(editingRide.toAddressIcon || "other");
      setRouteType(editingRide.isRecurring ? "recurring" : "one-time");
      setDuration(editingRide.duration?.toString() || "");
      setPrice(editingRide.price?.toString() || "");
      setFromAddressId("manual");
      setToAddressId("manual");
      setScheduleExpanded(true);
      // New pricing breakdown fields - backfill from duration if no breakdown exists
      const hasPricingBreakdown = editingRide.drivingSeconds && editingRide.drivingSeconds > 0;
      if (hasPricingBreakdown) {
        setHistoryDrivingSeconds(editingRide.drivingSeconds || 0);
        setHistoryWaitingSeconds(editingRide.waitingSeconds || 0);
      } else {
        // Legacy ride without breakdown - estimate from duration (assume all driving)
        const durationSeconds = (editingRide.duration || 0) * 60;
        setHistoryDrivingSeconds(durationSeconds);
        setHistoryWaitingSeconds(0);
      }
      setHistoryStopsCount(editingRide.stopsCount || 0);
      setHistoryIsRoundTrip(editingRide.isRoundTrip || false);
      // Price override is opt-in, not default - user must explicitly choose to override
      setPriceOverride(false);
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
    setStep(1);
    setScheduleExpanded(false);
    setRouteType("one-time");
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
    setStops([]);
    setIsRoundTrip(false);
    setNote("");
    setDuration("");
    setPrice("");
    setFocusedAddressField(null);
    setHistoryDrivingSeconds(0);
    setHistoryWaitingSeconds(0);
    setHistoryStopsCount(0);
    setHistoryIsRoundTrip(false);
    setPriceOverride(false);
  };

  // Calculate price for history editing based on pricing breakdown
  const calculatedHistoryPrice = useMemo(() => {
    if (!pricing) return 0;
    
    const drivingHours = historyDrivingSeconds / 3600;
    const waitingHours = historyWaitingSeconds / 3600;
    const { hourlyDrivingRate, hourlyWaitingRate, pricePerStop, roundTripPercent } = pricing;
    
    let price: number;
    
    if (historyIsRoundTrip) {
      // Round-trip: driving × (1 + bonus%) + waiting × rate + stops × price
      price = (drivingHours * hourlyDrivingRate * (1 + roundTripPercent / 100)) +
              (waitingHours * hourlyWaitingRate) +
              (historyStopsCount * pricePerStop);
    } else {
      // One-way: driving × 2 × rate + stops × price (driver needs to return)
      price = (drivingHours * 2 * hourlyDrivingRate) +
              (historyStopsCount * pricePerStop);
    }
    
    return Math.round(price * 100) / 100;
  }, [historyDrivingSeconds, historyWaitingSeconds, historyStopsCount, historyIsRoundTrip, pricing]);

  // Format seconds as HH:MM
  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  // Increment/decrement time by minutes
  const adjustTime = (setter: (v: number) => void, current: number, deltaMinutes: number) => {
    const newValue = Math.max(0, current + (deltaMinutes * 60));
    setter(newValue);
  };

  const isPastDate = (dateStr: string): boolean => {
    if (!dateStr) return false;
    const [year, month, day] = dateStr.split('-').map(Number);
    const selected = new Date(year, month - 1, day, 0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selected < today;
  };

  const handleDurationChange = (newDuration: string) => {
    setDuration(newDuration);
    if (newDuration && pricing?.hourlyDrivingRate) {
      const durationMinutes = parseInt(newDuration);
      if (!isNaN(durationMinutes)) {
        const calculatedPrice = Math.round((durationMinutes / 60) * pricing.hourlyDrivingRate * 100) / 100;
        setPrice(calculatedPrice.toString());
      }
    }
  };

  // Get current time formatted for display
  const getCurrentTimeDisplay = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const getCurrentDateDisplay = () => {
    const now = new Date();
    return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // For immediate departures
  const getEffectivePickupTime = () => {
    if (pickupTime) return pickupTime;
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const getEffectiveScheduledDate = () => {
    if (scheduledDate) return scheduledDate;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  const handleSubmit = () => {
    const selectedClients = clients.filter(c => selectedClientIds.includes(c.id));
    const clientIds = selectedClients.length > 0 ? selectedClients.map(c => c.id) : (manualClientName ? [manualClientName] : undefined);
    const clientNames = selectedClients.length > 0 ? selectedClients.map(c => c.name) : (manualClientName ? [manualClientName] : undefined);
    
    const actualDriverId = driverId === "none" ? undefined : driverId;
    const selectedDriver = actualDriverId ? drivers.find(d => d.id === actualDriverId) : undefined;
    
    if (isEditingHistory && onUpdateRide) {
      const [year, month, day] = scheduledDate.split('-').map(Number);
      const [hours, minutes] = pickupTime.split(':').map(Number);
      const localDate = new Date(year, month - 1, day, hours, minutes, 0);
      const completedAtISO = localDate.toISOString();
      
      // Calculate total duration in minutes
      const totalDurationMinutes = Math.round((historyDrivingSeconds + historyWaitingSeconds) / 60);
      
      // Use override price if set, otherwise use calculated price
      const finalPrice = priceOverride && price ? parseFloat(price) : calculatedHistoryPrice;
      
      const rideData: InsertRideHistory = {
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
        completedAt: completedAtISO,
        isRecurring: routeType === "recurring",
        isRoundTrip: historyIsRoundTrip,
        price: finalPrice,
        duration: totalDurationMinutes || undefined,
        drivingSeconds: historyDrivingSeconds,
        waitingSeconds: historyWaitingSeconds,
        stopsCount: historyStopsCount,
      };
      onUpdateRide(rideData);
      resetForm();
      return;
    }
    
    const assignerName = userProfile ? `${userProfile.firstName} ${userProfile.lastName}`.trim() : undefined;
    const assignerPhone = userProfile?.phone || undefined;
    
    // Use effective values for immediate departures
    const effectivePickupTime = getEffectivePickupTime();
    const effectiveScheduledDate = routeType === "one-time" ? getEffectiveScheduledDate() : undefined;
    
    const routeData: InsertRoute = {
      day: routeType === "recurring" ? day as any : undefined,
      scheduledDate: effectiveScheduledDate,
      pickupTime: effectivePickupTime,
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
      stops: stops.length > 0 ? stops : undefined,
      note,
      isOneTime: routeType === "one-time",
      isRoundTrip,
      shareClientInfo: actualDriverId ? shareClientInfo : false,
      assignerName: actualDriverId ? assignerName : undefined,
      assignerPhone: actualDriverId ? assignerPhone : undefined,
      addToHistoryDirectly: false,
    };
    
    if (isEditingRoute && onUpdateRoute && editingRoute) {
      onUpdateRoute(editingRoute.id, routeData);
      resetForm();
      return;
    }
    
    if (routeType === "one-time" && isPastDate(effectiveScheduledDate || "")) {
      setPendingRouteData(routeData);
      setShowPastDateConfirm(true);
      return;
    }
    
    onSubmit(routeData);
    resetForm();
  };

  const handleConfirmPastDate = () => {
    if (pendingRouteData) {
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

  // Step 1 validation
  const isStep1Valid = selectedClientIds.length > 0 || manualClientName;
  
  // Step 2 validation
  const isStep2Valid = fromAddress && toAddress;

  // Open stops sheet
  const handleOpenStopsSheet = () => {
    // Convert stops (string[]) to temp format with name/address
    setTempStops(stops.map(s => ({ name: null, address: s })));
    setStopsSheetOpen(true);
  };

  // Save stops and close
  const handleSaveStops = () => {
    // Extract just addresses for storage
    setStops(tempStops.filter(s => s.address.trim()).map(s => s.address));
    setStopsSheetOpen(false);
    setFocusedStopIndex(null);
  };

  // Handle selecting a saved address for a stop
  const handleSelectStopAddress = (addr: typeof savedAddresses[0]) => {
    if (focusedStopIndex !== null) {
      const newStops = [...tempStops];
      newStops[focusedStopIndex] = { name: addr.name, address: addr.address };
      setTempStops(newStops);
      setFocusedStopIndex(null);
    }
  };

  // Handle confirming a manually entered stop
  const handleConfirmStop = () => {
    if (focusedStopIndex !== null && tempStops[focusedStopIndex]?.address?.trim()) {
      setFocusedStopIndex(null);
    }
  };

  // Add new stop input
  const handleAddStop = () => {
    if (tempStops.length < 5) {
      const newIndex = tempStops.length;
      setTempStops([...tempStops, { name: null, address: "" }]);
      setFocusedStopIndex(newIndex);
    }
  };

  // Track stop search value for Google Places
  const [stopSearchValue, setStopSearchValue] = useState("");

  // Update stop value (manual typing clears name) and search Google
  const handleStopChange = (index: number, value: string) => {
    const newStops = [...tempStops];
    newStops[index] = { name: null, address: value };
    setTempStops(newStops);
    setStopSearchValue(value);
    
    // Search Google Places when user types (after 2+ characters)
    if (value.trim().length >= 2 && googleReady) {
      searchGooglePlaces(value);
    } else {
      clearPredictions();
    }
  };

  // Handle selecting a Google Places suggestion for a stop
  const handleSelectStopGooglePlace = (prediction: PlacePrediction) => {
    if (focusedStopIndex !== null) {
      const newStops = [...tempStops];
      newStops[focusedStopIndex] = { name: prediction.mainText, address: prediction.fullText };
      setTempStops(newStops);
      setFocusedStopIndex(null);
      setStopSearchValue("");
      clearPredictions();
    }
  };

  // Filter saved addresses for stop search
  const filteredStopAddresses = useMemo(() => {
    if (!stopSearchValue.trim()) {
      return savedAddresses;
    }
    const searchLower = stopSearchValue.toLowerCase();
    return savedAddresses.filter(
      (addr) =>
        addr.name.toLowerCase().includes(searchLower) ||
        addr.address.toLowerCase().includes(searchLower)
    );
  }, [savedAddresses, stopSearchValue]);

  // Clear stop search when focus changes
  useEffect(() => {
    if (focusedStopIndex === null) {
      setStopSearchValue("");
      clearPredictions();
    }
  }, [focusedStopIndex, clearPredictions]);

  // Remove stop
  const handleRemoveStop = (index: number) => {
    setTempStops(tempStops.filter((_, i) => i !== index));
  };

  const sheetTitle = isEditingHistory ? "Edit Past Ride" : (isEditingRoute ? "Edit Route" : "Create Route");
  
  const getButtonText = () => {
    if (isPending) return "Saving...";
    if (isEditingHistory) return "Update Ride";
    if (isEditingRoute) return "Update Route";
    if (driverId && driverId !== "none") return "Assign Route";
    return "Save Route";
  };

  // Get the colored circle indicator for address type
  const getAddressIndicator = (type: "from" | "to" | "stop", size = "md") => {
    const sizeClasses = size === "sm" ? "h-2.5 w-2.5" : size === "md" ? "h-3 w-3" : "h-4 w-4";
    
    if (type === "from") {
      // Circle for pickup
      return <div className={`${sizeClasses} rounded-full border-2 border-foreground shrink-0`} />;
    } else if (type === "to") {
      // Square for drop-off
      return <div className={`${sizeClasses} border-2 border-foreground shrink-0`} />;
    } else {
      // Octagon for stops - proper regular octagon
      return (
        <svg viewBox="0 0 24 24" className={`${sizeClasses} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2.5">
          <polygon points="7,2 17,2 22,7 22,17 17,22 7,22 2,17 2,7" />
        </svg>
      );
    }
  };

  return (
    <>
      <Sheet open={open && !stopsSheetOpen} onOpenChange={handleOpenChange}>
        <SheetContent 
          side="bottom" 
          className="rounded-t-xl overflow-hidden flex flex-col h-[85vh]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {/* Header with back button for steps 2 and 3 */}
          <SheetHeader className="text-left flex-shrink-0 pb-4">
            <div className="flex items-center gap-3">
              {step > 1 && !isEditingHistory && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setStep((step - 1) as WizardStep)}
                  data-testid="button-back-step"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              )}
              <SheetTitle className="text-xl">{sheetTitle}</SheetTitle>
            </div>
            {!isEditingHistory && !isEditingRoute && (
              <div className="flex items-center gap-2 pt-2">
                {[1, 2, 3].map((s) => (
                  <div 
                    key={s} 
                    className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-primary' : 'bg-muted'}`}
                  />
                ))}
              </div>
            )}
          </SheetHeader>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto -mx-6 px-6 pb-safe">
            {/* STEP 1: Schedule, Client, Driver (New Route Only) */}
            {((step === 1 && !isEditingRoute) || isEditingHistory) && (
              <div className="space-y-6 pb-8">
                {/* Collapsible Schedule Section */}
                {!isEditingHistory ? (
                  <Collapsible open={scheduleExpanded} onOpenChange={setScheduleExpanded}>
                    <CollapsibleTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="w-full h-14 justify-between px-4"
                        data-testid="button-schedule-toggle"
                      >
                        <div className="flex items-center gap-3">
                          <Clock className="h-5 w-5 text-muted-foreground" />
                          <div className="text-left">
                            {scheduleExpanded ? (
                              <span className="font-medium">Schedule</span>
                            ) : (
                              <>
                                <span className="font-medium">Departs now</span>
                                <span className="text-sm text-muted-foreground ml-2">
                                  {getCurrentTimeDisplay()}, {getCurrentDateDisplay()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        {scheduleExpanded ? (
                          <ChevronDown className="h-5 w-5 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-4 pt-4">
                      <p className="text-sm text-muted-foreground">
                        Leave blank for immediate departure
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <Label htmlFor="recurring-toggle" className="flex items-center gap-2 cursor-pointer">
                          <Repeat className="h-4 w-4 text-muted-foreground" />
                          Recurring route
                        </Label>
                        <Switch 
                          id="recurring-toggle"
                          checked={routeType === "recurring"}
                          onCheckedChange={(checked) => setRouteType(checked ? "recurring" : "one-time")}
                          data-testid="switch-recurring"
                        />
                      </div>

                      {routeType === "recurring" ? (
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
                            className="h-12"
                            data-testid="input-date"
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
                          data-testid="input-pickup-time"
                        />
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  /* Ride history editing - show full schedule */
                  <div className="space-y-4">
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
                        data-testid="input-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        Time
                      </Label>
                      <Input
                        type="time"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="h-12"
                        data-testid="input-pickup-time"
                      />
                    </div>
                  </div>
                )}

                {/* Client Selection */}
                <div className="space-y-3">
                  <Label className="flex items-center gap-2 text-base">
                    <User className="h-5 w-5 text-muted-foreground" />
                    Select Clients
                    {selectedClientIds.length > 0 && (
                      <span className="text-sm text-muted-foreground">({selectedClientIds.length})</span>
                    )}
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

                {/* Driver Selection */}
                {drivers.length > 0 && !isEditingHistory && (
                  <div className="space-y-3">
                    <Label className="flex items-center gap-2 text-base">
                      <Car className="h-5 w-5 text-muted-foreground" />
                      Assign Driver
                      <span className="text-sm text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <Select value={driverId} onValueChange={setDriverId}>
                      <SelectTrigger className="h-12" data-testid="select-driver">
                        <SelectValue placeholder="Route goes to you if unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No driver (route goes to me)</SelectItem>
                        {drivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                            {driver.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {driverId && driverId !== "none" && (
                      <div className="flex items-center gap-3 pt-1">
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
                )}

                {/* Pricing and Addresses for ride history editing */}
                {isEditingHistory && (
                  <>
                    {/* Addresses with Google Places autocomplete */}
                    <div className="space-y-3">
                      <Label className="flex items-center gap-2 text-base">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        Addresses
                      </Label>
                      
                      {/* From Address */}
                      <div className="relative">
                        <div className="relative">
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                            {getAddressIcon(fromAddressIcon, "h-4 w-4")}
                          </div>
                          <Input
                            value={fromAddressName || fromAddress}
                            onChange={(e) => handleAddressInputChange(e.target.value, "from")}
                            onFocus={() => setFocusedAddressField("from")}
                            placeholder="Pickup location"
                            className="h-12 pl-10"
                            data-testid="input-from-address-history"
                          />
                        </div>
                        {focusedAddressField === "from" && (filteredSavedAddresses.length > 0 || googlePredictions.length > 0) && (
                          <div className="absolute z-50 w-full mt-1 bg-background border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {filteredSavedAddresses.map(addr => (
                              <button
                                key={addr.id}
                                type="button"
                                className="w-full px-3 py-2.5 text-left hover-elevate flex items-center gap-3"
                                onClick={() => {
                                  setFromAddressId(addr.id);
                                  setFromAddress(addr.address);
                                  setFromAddressName(addr.name);
                                  setFromAddressIcon(addr.icon);
                                  setFocusedAddressField(null);
                                  setAddressSearchValue("");
                                }}
                                data-testid={`saved-from-${addr.id}`}
                              >
                                {getAddressIcon(addr.icon, "h-4 w-4 text-muted-foreground")}
                                <div>
                                  <div className="font-medium text-sm">{addr.name}</div>
                                  <div className="text-xs text-muted-foreground truncate">{addr.address}</div>
                                </div>
                              </button>
                            ))}
                            {googlePredictions.map(prediction => (
                              <button
                                key={prediction.placeId}
                                type="button"
                                className="w-full px-3 py-2.5 text-left hover-elevate flex items-center gap-3"
                                onClick={() => handleSelectGooglePlace(prediction, "from")}
                                data-testid={`google-from-${prediction.placeId}`}
                              >
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <div className="font-medium text-sm">{prediction.mainText}</div>
                                  <div className="text-xs text-muted-foreground truncate">{prediction.secondaryText}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* To Address */}
                      <div className="relative">
                        <div className="relative">
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                            {getAddressIcon(toAddressIcon, "h-4 w-4")}
                          </div>
                          <Input
                            value={toAddressName || toAddress}
                            onChange={(e) => handleAddressInputChange(e.target.value, "to")}
                            onFocus={() => setFocusedAddressField("to")}
                            placeholder="Drop-off location"
                            className="h-12 pl-10"
                            data-testid="input-to-address-history"
                          />
                        </div>
                        {focusedAddressField === "to" && (filteredSavedAddresses.length > 0 || googlePredictions.length > 0) && (
                          <div className="absolute z-50 w-full mt-1 bg-background border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {filteredSavedAddresses.map(addr => (
                              <button
                                key={addr.id}
                                type="button"
                                className="w-full px-3 py-2.5 text-left hover-elevate flex items-center gap-3"
                                onClick={() => {
                                  setToAddressId(addr.id);
                                  setToAddress(addr.address);
                                  setToAddressName(addr.name);
                                  setToAddressIcon(addr.icon);
                                  setFocusedAddressField(null);
                                  setAddressSearchValue("");
                                }}
                                data-testid={`saved-to-${addr.id}`}
                              >
                                {getAddressIcon(addr.icon, "h-4 w-4 text-muted-foreground")}
                                <div>
                                  <div className="font-medium text-sm">{addr.name}</div>
                                  <div className="text-xs text-muted-foreground truncate">{addr.address}</div>
                                </div>
                              </button>
                            ))}
                            {googlePredictions.map(prediction => (
                              <button
                                key={prediction.placeId}
                                type="button"
                                className="w-full px-3 py-2.5 text-left hover-elevate flex items-center gap-3"
                                onClick={() => handleSelectGooglePlace(prediction, "to")}
                                data-testid={`google-to-${prediction.placeId}`}
                              >
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <div className="font-medium text-sm">{prediction.mainText}</div>
                                  <div className="text-xs text-muted-foreground truncate">{prediction.secondaryText}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Round Trip Toggle */}
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Repeat className="h-4 w-4 text-muted-foreground" />
                        <Label htmlFor="history-round-trip" className="font-medium cursor-pointer">Round Trip</Label>
                      </div>
                      <Switch
                        id="history-round-trip"
                        checked={historyIsRoundTrip}
                        onCheckedChange={(checked) => {
                          setHistoryIsRoundTrip(checked);
                          // Clear waiting time when switching to one-way (not applicable)
                          if (!checked) {
                            setHistoryWaitingSeconds(0);
                          }
                        }}
                        data-testid="switch-history-round-trip"
                      />
                    </div>
                    
                    {/* Time Breakdown */}
                    <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                      <Label className="flex items-center gap-2 text-base font-medium">
                        <Timer className="h-5 w-5 text-muted-foreground" />
                        Time Breakdown
                      </Label>
                      
                      {/* Driving Time */}
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Driving Time</span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => adjustTime(setHistoryDrivingSeconds, historyDrivingSeconds, -5)}
                            data-testid="btn-driving-minus"
                          >
                            -
                          </Button>
                          <span className="w-16 text-center font-mono text-sm">{formatTime(historyDrivingSeconds)}</span>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => adjustTime(setHistoryDrivingSeconds, historyDrivingSeconds, 5)}
                            data-testid="btn-driving-plus"
                          >
                            +
                          </Button>
                        </div>
                      </div>
                      
                      {/* Waiting Time - only for round trips */}
                      {historyIsRoundTrip && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Waiting Time</span>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              onClick={() => adjustTime(setHistoryWaitingSeconds, historyWaitingSeconds, -5)}
                              data-testid="btn-waiting-minus"
                            >
                              -
                            </Button>
                            <span className="w-16 text-center font-mono text-sm">{formatTime(historyWaitingSeconds)}</span>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              onClick={() => adjustTime(setHistoryWaitingSeconds, historyWaitingSeconds, 5)}
                              data-testid="btn-waiting-plus"
                            >
                              +
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      {/* Stops Count */}
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Extra Stops</span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => setHistoryStopsCount(Math.max(0, historyStopsCount - 1))}
                            data-testid="btn-stops-minus"
                          >
                            -
                          </Button>
                          <span className="w-16 text-center font-mono text-sm">{historyStopsCount}</span>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => setHistoryStopsCount(historyStopsCount + 1)}
                            data-testid="btn-stops-plus"
                          >
                            +
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Price Section */}
                    <div className="space-y-3 p-4 bg-primary/5 rounded-lg border border-primary/20">
                      <div className="flex items-center justify-between">
                        <Label className="flex items-center gap-2 text-base font-medium">
                          <DollarSign className="h-5 w-5 text-primary" />
                          Price
                        </Label>
                        <span className="text-2xl font-bold text-primary">
                          ${priceOverride && price ? parseFloat(price).toFixed(2) : calculatedHistoryPrice.toFixed(2)}
                        </span>
                      </div>
                      
                      {/* Pricing breakdown */}
                      {pricing && (
                        <div className="text-xs text-muted-foreground space-y-1">
                          {historyIsRoundTrip ? (
                            <>
                              <p>Driving: {formatTime(historyDrivingSeconds)} × ${pricing.hourlyDrivingRate}/hr × {(1 + pricing.roundTripPercent/100).toFixed(2)}</p>
                              {historyWaitingSeconds > 0 && (
                                <p>Waiting: {formatTime(historyWaitingSeconds)} × ${pricing.hourlyWaitingRate}/hr</p>
                              )}
                            </>
                          ) : (
                            <p>Driving: {formatTime(historyDrivingSeconds)} × 2 (return) × ${pricing.hourlyDrivingRate}/hr</p>
                          )}
                          {historyStopsCount > 0 && (
                            <p>Stops: {historyStopsCount} × ${pricing.pricePerStop}</p>
                          )}
                        </div>
                      )}
                      
                      {/* Price override */}
                      <div className="flex items-center gap-2 pt-2 border-t border-primary/10">
                        <Checkbox
                          id="price-override"
                          checked={priceOverride}
                          onCheckedChange={(checked) => {
                            setPriceOverride(checked === true);
                            if (!checked) setPrice("");
                          }}
                          data-testid="checkbox-price-override"
                        />
                        <Label htmlFor="price-override" className="text-sm cursor-pointer">Override calculated price</Label>
                      </div>
                      
                      {priceOverride && (
                        <Input
                          type="number"
                          step="0.01"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="Enter custom price"
                          className="h-10"
                          data-testid="input-price-override"
                        />
                      )}
                    </div>
                  </>
                )}

                {/* Next Step or Submit Button */}
                <div className="flex gap-3 pt-4">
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
                  {isEditingHistory ? (
                    <Button
                      type="button"
                      className="flex-1 h-12"
                      disabled={isPending || !scheduledDate || !pickupTime || !fromAddress || !toAddress}
                      onClick={handleSubmit}
                      data-testid="button-save-route"
                    >
                      {isPending ? "Saving..." : "Update Ride"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="flex-1 h-12"
                      disabled={!isStep1Valid}
                      onClick={() => setStep(2)}
                      data-testid="button-next-step"
                    >
                      Next Step
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: Addresses (Uber/Lyft style) - New Route Only */}
            {step === 2 && !isEditingHistory && !isEditingRoute && (
              <div className="space-y-4 pb-8">
                {/* Uber/Lyft style stacked address inputs in a card with connecting line */}
                <div className="border-2 border-border rounded-xl bg-card overflow-hidden">
                  <div className="flex">
                    {/* Left column: indicators with connecting line */}
                    <div className="flex flex-col items-center py-3 pl-4 pr-2">
                      {/* Pickup circle */}
                      {getAddressIndicator("from", "md")}
                      {/* Connecting line */}
                      <div className="flex-1 w-0.5 bg-border my-1 min-h-[16px]" />
                      {/* Drop-off square */}
                      {getAddressIndicator("to", "md")}
                    </div>

                    {/* Middle column: inputs */}
                    <div className="flex-1 flex flex-col min-w-0">
                      {/* Pickup Input */}
                      <div 
                        className={`flex-1 flex items-center py-3 pr-4 border-b transition-colors ${
                          focusedAddressField === "from" ? "bg-muted/50" : ""
                        }`}
                      >
                        <div className="flex-1 min-w-0 pl-1">
                          {fromAddressName && focusedAddressField !== "from" ? (
                            <div 
                              onClick={() => setFocusedAddressField("from")}
                              className="cursor-pointer"
                            >
                              <p className="text-sm font-bold text-foreground truncate">{fromAddressName}</p>
                              <p className="text-xs text-muted-foreground truncate">{fromAddress}</p>
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={focusedAddressField === "from" ? addressSearchValue : (fromAddressName || fromAddress)}
                              onChange={(e) => handleAddressInputChange(e.target.value, "from")}
                              onFocus={() => {
                                setFocusedAddressField("from");
                                setAddressSearchValue(fromAddressName || fromAddress);
                              }}
                              placeholder="Pickup location"
                              className="w-full bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
                              data-testid="input-from-address"
                            />
                          )}
                        </div>
                      </div>

                      {/* Display stops if any */}
                      {stops.length > 0 && (
                        <div className="border-b">
                          {stops.map((stop, idx) => (
                            <div key={idx} className="flex items-center py-2 pr-4 pl-1 text-sm">
                              <span className="truncate text-muted-foreground">{stop}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Drop-off Input */}
                      <div 
                        className={`flex items-center py-3 pr-4 transition-colors ${
                          focusedAddressField === "to" ? "bg-muted/50" : ""
                        }`}
                      >
                        <div className="flex-1 min-w-0 pl-1">
                          {toAddressName && focusedAddressField !== "to" ? (
                            <div 
                              onClick={() => setFocusedAddressField("to")}
                              className="cursor-pointer"
                            >
                              <p className="text-sm font-bold text-foreground truncate">{toAddressName}</p>
                              <p className="text-xs text-muted-foreground truncate">{toAddress}</p>
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={focusedAddressField === "to" ? addressSearchValue : (toAddressName || toAddress)}
                              onChange={(e) => handleAddressInputChange(e.target.value, "to")}
                              onFocus={() => {
                                setFocusedAddressField("to");
                                setAddressSearchValue(toAddressName || toAddress);
                              }}
                              placeholder="Drop-off location"
                              className="w-full bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
                              data-testid="input-to-address"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right column: (+) button centered vertically across both rows - Lyft style */}
                    <div className="flex items-center pr-3">
                      <button
                        type="button"
                        className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-muted/50 transition-colors"
                        onClick={handleOpenStopsSheet}
                        data-testid="button-add-stops"
                      >
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Round-trip toggle */}
                <div className="flex items-center justify-between px-1 py-2">
                  <div className="flex items-center gap-2">
                    <Repeat className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Round-trip</span>
                  </div>
                  <Switch
                    checked={isRoundTrip}
                    onCheckedChange={setIsRoundTrip}
                    data-testid="switch-round-trip"
                  />
                </div>
                {isRoundTrip && (
                  <p className="text-xs text-muted-foreground px-1 -mt-1">
                    Driver returns passenger to pickup location. Round-trip fee ({pricing?.roundTripPercent || 50}%) applies.
                  </p>
                )}

                {/* Inline address suggestions - saved addresses first, then Google results */}
                {focusedAddressField && (filteredSavedAddresses.length > 0 || googlePredictions.length > 0) && (
                  <div className="space-y-3">
                    {/* Saved addresses section */}
                    {filteredSavedAddresses.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground px-1">Saved locations</p>
                        <div className="space-y-1">
                          {filteredSavedAddresses.map((addr) => (
                            <button
                              key={addr.id}
                              type="button"
                              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                              onClick={() => handleSelectSavedAddress(addr, focusedAddressField)}
                              data-testid={`suggestion-${addr.id}`}
                            >
                              <div className="shrink-0">
                                {getAddressIcon(addr.icon, "h-5 w-5 text-muted-foreground")}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm">{addr.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{addr.address}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Google Places suggestions */}
                    {googlePredictions.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground px-1">Suggestions</p>
                        <div className="space-y-1">
                          {googlePredictions.map((prediction) => (
                            <button
                              key={prediction.placeId}
                              type="button"
                              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                              onClick={() => handleSelectGooglePlace(prediction, focusedAddressField)}
                              data-testid={`google-suggestion-${prediction.placeId}`}
                            >
                              <div className="shrink-0">
                                <MapPin className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm">{prediction.mainText}</p>
                                <p className="text-xs text-muted-foreground truncate">{prediction.secondaryText}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Next or Continue button */}
                <div className="flex gap-3 pt-4">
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
                    type="button"
                    className="flex-1 h-12"
                    disabled={!isStep2Valid}
                    onClick={() => {
                      setFocusedAddressField(null);
                      setStep(3);
                    }}
                    data-testid="button-next-step-2"
                  >
                    Next Step
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: Note and Save - New Route Only */}
            {step === 3 && !isEditingHistory && !isEditingRoute && (
              <div className="space-y-6 pb-8">
                <div className="space-y-3">
                  <Label className="flex items-center gap-2 text-base">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    Add Note
                    <span className="text-sm text-muted-foreground font-normal">(optional)</span>
                  </Label>
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Any special instructions for this route..."
                    rows={4}
                    className="resize-none"
                    data-testid="input-note"
                  />
                </div>

                {/* Summary */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Summary</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">From:</span> {fromAddressName || fromAddress}</p>
                    {stops.length > 0 && (
                      <p><span className="text-muted-foreground">Stops:</span> {stops.length} stop{stops.length > 1 ? 's' : ''}</p>
                    )}
                    <p><span className="text-muted-foreground">To:</span> {toAddressName || toAddress}</p>
                    <p><span className="text-muted-foreground">Client:</span> {clients.filter(c => selectedClientIds.includes(c.id)).map(c => c.name).join(", ") || manualClientName}</p>
                    {driverId && driverId !== "none" && (
                      <p><span className="text-muted-foreground">Driver:</span> {drivers.find(d => d.id === driverId)?.name}</p>
                    )}
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex gap-3 pt-4">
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
                    type="button"
                    className="flex-1 h-12"
                    disabled={isPending}
                    onClick={handleSubmit}
                    data-testid="button-save-route"
                  >
                    {getButtonText()}
                  </Button>
                </div>
              </div>
            )}

            {/* Edit Mode - Show all fields at once */}
            {isEditingRoute && (
              <div className="space-y-6 pb-8">
                {/* Schedule Section */}
                <Collapsible open={scheduleExpanded} onOpenChange={setScheduleExpanded}>
                  <CollapsibleTrigger asChild>
                    <Button 
                      variant="outline" 
                      className="w-full h-14 justify-between px-4"
                      data-testid="button-schedule-toggle"
                    >
                      <div className="flex items-center gap-3">
                        <Clock className="h-5 w-5 text-muted-foreground" />
                        <span className="font-medium">Schedule</span>
                      </div>
                      {scheduleExpanded ? (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="recurring-toggle-edit" className="flex items-center gap-2 cursor-pointer">
                        <Repeat className="h-4 w-4 text-muted-foreground" />
                        Recurring route
                      </Label>
                      <Switch 
                        id="recurring-toggle-edit"
                        checked={routeType === "recurring"}
                        onCheckedChange={(checked) => setRouteType(checked ? "recurring" : "one-time")}
                        data-testid="switch-recurring"
                      />
                    </div>

                    {routeType === "recurring" ? (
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
                          className="h-12"
                          data-testid="input-date"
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
                        data-testid="input-pickup-time"
                      />
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Client Selection */}
                <div className="space-y-3">
                  <Label className="flex items-center gap-2 text-base">
                    <User className="h-5 w-5 text-muted-foreground" />
                    Clients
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

                {/* Driver Selection */}
                {drivers.length > 0 && (
                  <div className="space-y-3">
                    <Label className="flex items-center gap-2 text-base">
                      <Car className="h-5 w-5 text-muted-foreground" />
                      Driver
                    </Label>
                    <Select value={driverId} onValueChange={setDriverId}>
                      <SelectTrigger className="h-12" data-testid="select-driver">
                        <SelectValue placeholder="No driver assigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No driver (route goes to me)</SelectItem>
                        {drivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                            {driver.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {driverId && driverId !== "none" && (
                      <div className="flex items-center gap-3 pt-1">
                        <Checkbox
                          id="share-client-info-edit"
                          checked={shareClientInfo}
                          onCheckedChange={(checked) => setShareClientInfo(checked === true)}
                          data-testid="checkbox-share-client-info"
                        />
                        <Label htmlFor="share-client-info-edit" className="text-sm font-normal cursor-pointer">
                          Share client contact info with driver
                        </Label>
                      </div>
                    )}
                  </div>
                )}

                {/* Addresses - Uber/Lyft style for edit mode with connecting line */}
                <div className="space-y-3">
                  <Label className="flex items-center gap-2 text-base">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    Addresses
                  </Label>
                  
                  {/* Uber/Lyft style stacked address inputs in a card with connecting line */}
                  <div className="border-2 border-border rounded-xl bg-card overflow-hidden">
                    <div className="flex">
                      {/* Left column: indicators with connecting line */}
                      <div className="flex flex-col items-center py-3 pl-4 pr-2">
                        {/* Pickup circle */}
                        {getAddressIndicator("from", "md")}
                        {/* Connecting line */}
                        <div className="flex-1 w-0.5 bg-border my-1 min-h-[16px]" />
                        {/* Drop-off square */}
                        {getAddressIndicator("to", "md")}
                      </div>

                      {/* Middle column: inputs */}
                      <div className="flex-1 flex flex-col min-w-0">
                        {/* Pickup Input */}
                        <div 
                          className={`flex-1 flex items-center py-3 pr-4 border-b transition-colors ${
                            focusedAddressField === "from" ? "bg-muted/50" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 pl-1">
                            {fromAddressName && focusedAddressField !== "from" ? (
                              <div 
                                onClick={() => setFocusedAddressField("from")}
                                className="cursor-pointer"
                              >
                                <p className="text-sm font-bold text-foreground truncate">{fromAddressName}</p>
                                <p className="text-xs text-muted-foreground truncate">{fromAddress}</p>
                              </div>
                            ) : (
                              <input
                                type="text"
                                value={focusedAddressField === "from" ? addressSearchValue : (fromAddressName || fromAddress)}
                                onChange={(e) => handleAddressInputChange(e.target.value, "from")}
                                onFocus={() => {
                                  setFocusedAddressField("from");
                                  setAddressSearchValue(fromAddressName || fromAddress);
                                }}
                                placeholder="Pickup location"
                                className="w-full bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
                                data-testid="input-from-address"
                              />
                            )}
                          </div>
                        </div>

                        {/* Display stops if any */}
                        {stops.length > 0 && (
                          <div className="border-b">
                            {stops.map((stop, idx) => (
                              <div key={idx} className="flex items-center py-2 pr-4 pl-1 text-sm">
                                <span className="truncate text-muted-foreground">{stop}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Drop-off Input */}
                        <div 
                          className={`flex items-center py-3 pr-4 transition-colors ${
                            focusedAddressField === "to" ? "bg-muted/50" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 pl-1">
                            {toAddressName && focusedAddressField !== "to" ? (
                              <div 
                                onClick={() => setFocusedAddressField("to")}
                                className="cursor-pointer"
                              >
                                <p className="text-sm font-bold text-foreground truncate">{toAddressName}</p>
                                <p className="text-xs text-muted-foreground truncate">{toAddress}</p>
                              </div>
                            ) : (
                              <input
                                type="text"
                                value={focusedAddressField === "to" ? addressSearchValue : (toAddressName || toAddress)}
                                onChange={(e) => handleAddressInputChange(e.target.value, "to")}
                                onFocus={() => {
                                  setFocusedAddressField("to");
                                  setAddressSearchValue(toAddressName || toAddress);
                                }}
                                placeholder="Drop-off location"
                                className="w-full bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
                                data-testid="input-to-address"
                              />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right column: (+) button centered vertically across both rows - Lyft style */}
                      <div className="flex items-center pr-3">
                        <button
                          type="button"
                          className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-muted/50 transition-colors"
                          onClick={handleOpenStopsSheet}
                          data-testid="button-add-stops"
                        >
                          <Plus className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Inline address suggestions - saved addresses first, then Google results */}
                  {focusedAddressField && (filteredSavedAddresses.length > 0 || googlePredictions.length > 0) && (
                    <div className="space-y-3">
                      {/* Saved addresses section */}
                      {filteredSavedAddresses.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground px-1">Saved locations</p>
                          <div className="space-y-1">
                            {filteredSavedAddresses.map((addr) => (
                              <button
                                key={addr.id}
                                type="button"
                                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                                onClick={() => handleSelectSavedAddress(addr, focusedAddressField)}
                                data-testid={`suggestion-${addr.id}`}
                              >
                                <div className="shrink-0">
                                  {getAddressIcon(addr.icon, "h-5 w-5 text-muted-foreground")}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm">{addr.name}</p>
                                  <p className="text-xs text-muted-foreground truncate">{addr.address}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Google Places suggestions */}
                      {googlePredictions.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground px-1">Suggestions</p>
                          <div className="space-y-1">
                            {googlePredictions.map((prediction) => (
                              <button
                                key={prediction.placeId}
                                type="button"
                                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                                onClick={() => handleSelectGooglePlace(prediction, focusedAddressField)}
                                data-testid={`google-suggestion-${prediction.placeId}`}
                              >
                                <div className="shrink-0">
                                  <MapPin className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm">{prediction.mainText}</p>
                                  <p className="text-xs text-muted-foreground truncate">{prediction.secondaryText}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Note */}
                <div className="space-y-3">
                  <Label className="flex items-center gap-2 text-base">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    Note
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

                {/* Update Button */}
                <div className="flex gap-3 pt-4">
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
                    type="button"
                    className="flex-1 h-12"
                    disabled={isPending || !fromAddress || !toAddress}
                    onClick={handleSubmit}
                    data-testid="button-save-route"
                  >
                    {getButtonText()}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Stops Management Sheet */}
      <Sheet open={stopsSheetOpen} onOpenChange={(open) => {
        setStopsSheetOpen(open);
        if (!open) setFocusedStopIndex(null);
      }}>
        <SheetContent 
          side="bottom" 
          className={`rounded-t-xl overflow-hidden flex flex-col transition-all duration-200 ${
            focusedStopIndex !== null ? "h-[85vh]" : "h-[70vh]"
          }`}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader className="text-left flex-shrink-0 pb-4">
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => {
                  if (focusedStopIndex !== null) {
                    // If focused on a stop, go back to normal view
                    if (!tempStops[focusedStopIndex]?.address?.trim()) {
                      // Remove empty stop
                      const newStops = tempStops.filter((_, i) => i !== focusedStopIndex);
                      setTempStops(newStops);
                    }
                    setFocusedStopIndex(null);
                  } else {
                    setStopsSheetOpen(false);
                  }
                }}
                data-testid="button-close-stops"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <SheetTitle className="text-xl">
                {focusedStopIndex !== null ? `Stop ${focusedStopIndex + 1}` : 'Manage Stops'}
              </SheetTitle>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto -mx-6 px-6 pb-safe">
            {/* Focused input mode - only show the input and suggestions */}
            {focusedStopIndex !== null ? (
              <div className="space-y-4 pt-1 pb-8">
                {/* Input field for the focused stop */}
                <div className="relative">
                  <Input
                    autoFocus
                    value={tempStops[focusedStopIndex]?.address || ""}
                    onChange={(e) => handleStopChange(focusedStopIndex, e.target.value)}
                    placeholder="Enter stop address"
                    className="h-14 pl-12 text-lg"
                    data-testid={`input-stop-${focusedStopIndex}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && tempStops[focusedStopIndex]?.address?.trim()) {
                        handleConfirmStop();
                      }
                    }}
                  />
                  <div className="absolute left-4 top-1/2 -translate-y-1/2">
                    {getAddressIndicator("stop", "lg")}
                  </div>
                </div>

                {/* Confirm button */}
                {tempStops[focusedStopIndex]?.address?.trim() && (
                  <Button
                    type="button"
                    className="w-full h-12"
                    onClick={handleConfirmStop}
                    data-testid="button-confirm-stop"
                  >
                    Confirm Stop
                  </Button>
                )}

                {/* Address suggestions - saved first, then Google */}
                {(filteredStopAddresses.length > 0 || googlePredictions.length > 0) && (
                  <div className="space-y-3 pt-2">
                    {/* Saved address suggestions */}
                    {filteredStopAddresses.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground px-1">Saved locations</p>
                        <div className="space-y-1">
                          {filteredStopAddresses.map((addr) => (
                            <button
                              key={addr.id}
                              type="button"
                              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                              onClick={() => handleSelectStopAddress(addr)}
                              data-testid={`button-select-stop-address-${addr.id}`}
                            >
                              {getAddressIcon(addr.icon, "h-5 w-5 text-muted-foreground shrink-0")}
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{addr.name}</p>
                                <p className="text-sm text-muted-foreground truncate">{addr.address}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Google Places suggestions */}
                    {googlePredictions.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground px-1">Suggestions</p>
                        <div className="space-y-1">
                          {googlePredictions.map((prediction) => (
                            <button
                              key={prediction.placeId}
                              type="button"
                              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                              onClick={() => handleSelectStopGooglePlace(prediction)}
                              data-testid={`google-stop-suggestion-${prediction.placeId}`}
                            >
                              <MapPin className="h-5 w-5 text-muted-foreground shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{prediction.mainText}</p>
                                <p className="text-sm text-muted-foreground truncate">{prediction.secondaryText}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Normal mode - show the route with stops */
              <div className="space-y-4 pb-8">
                <p className="text-sm text-muted-foreground">
                  Add up to 5 stops between pickup and drop-off
                </p>

                {/* Pickup display */}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  {getAddressIndicator("from")}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Pickup</p>
                    <p className="text-sm truncate">{fromAddress || "Not set"}</p>
                  </div>
                </div>

                {/* Stops list */}
                <div className="space-y-2">
                  {tempStops.map((stop, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                      {getAddressIndicator("stop", "sm")}
                      <div 
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => setFocusedStopIndex(idx)}
                      >
                        {stop.name ? (
                          <>
                            <p className="text-sm font-semibold truncate">{stop.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{stop.address}</p>
                          </>
                        ) : (
                          <p className="text-sm truncate">{stop.address || `Stop ${idx + 1}`}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        onClick={() => handleRemoveStop(idx)}
                        data-testid={`button-remove-stop-${idx}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}

                  {tempStops.length < 5 && (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-12"
                      onClick={handleAddStop}
                      data-testid="button-add-stop"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Stop
                    </Button>
                  )}
                </div>

                {/* Drop-off display */}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  {getAddressIndicator("to")}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Drop-off</p>
                    <p className="text-sm truncate">{toAddress || "Not set"}</p>
                  </div>
                </div>

                {/* Save button */}
                <div className="pt-4">
                  <Button
                    type="button"
                    className="w-full h-12"
                    onClick={handleSaveStops}
                    data-testid="button-save-stops"
                  >
                    Save Stops
                  </Button>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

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
    </>
  );
}
