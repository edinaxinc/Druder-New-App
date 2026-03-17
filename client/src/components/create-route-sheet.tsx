import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useGooglePlaces, PlacePrediction } from "@/hooks/use-google-places";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ConfirmSheet } from "@/components/confirm-sheet";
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
import { useNetworkStatus } from "@/hooks/use-network-status";
import { MapPin, Clock, User, FileText, Car, Calendar, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Timer, DollarSign, Trash2, ChevronDown, ChevronRight, Plus, ArrowLeft, Check, Search, GripVertical, X, UserPlus, Users, Gavel, AlertTriangle, TrendingUp, TrendingDown, Loader2 } from "lucide-react";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { CreateClientSheet } from "@/components/create-client-sheet";
import { CreateDriverSheet } from "@/components/create-driver-sheet";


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

type WizardStep = 1 | 2 | 3 | 4;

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
  const isEditingCompletedRoute = isEditingRoute && editingRoute?.isCompleted;
  // Use 4-step wizard for history or completed routes (needs pricing), 3-step for new/incomplete
  const needsPricingStep = isEditingHistory || isEditingCompletedRoute;
  const { isOnline } = useNetworkStatus();
  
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
  
  // Sub-view state
  const [clientSubView, setClientSubView] = useState(false);
  const [driverSubView, setDriverSubView] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [driverSearch, setDriverSearch] = useState("");
  const [selectedDriverIds, setSelectedDriverIds] = useState<string[]>([]);

  // Driver state
  const [assignmentType, setAssignmentType] = useState<"specific" | "open" | "bid">("specific");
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
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const [createClientSheetOpen, setCreateClientSheetOpen] = useState(false);
  const [createDriverSheetOpen, setCreateDriverSheetOpen] = useState(false);
  
  // For ride history editing
  const [duration, setDuration] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [historyDrivingSeconds, setHistoryDrivingSeconds] = useState(0);
  const [historyWaitingSeconds, setHistoryWaitingSeconds] = useState(0);
  const [historyStopsCount, setHistoryStopsCount] = useState(0);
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

  interface PreviewProjection {
    drivingMinutes: number;
    regularPrice: number;
    driverCost: number | null;
    driverCostLabel: string;
    margin: number | null;
    marginPercent: number | null;
    stopsCount: number;
    isRoundTrip: boolean;
    tollCostUsd: number | null;
    tollHandling: string;
    regularRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number };
    driverRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number } | null;
  }

  const shouldFetchPreview = step === 3 && !needsPricingStep && !isEditingRoute && fromAddress && toAddress;

  const { data: previewProjection, isLoading: previewLoading } = useQuery<PreviewProjection>({
    queryKey: ["/api/routes/preview-projection", fromAddress, toAddress, JSON.stringify(stops), isRoundTrip, assignmentType, driverId],
    queryFn: async () => {
      const res = await apiRequest("POST", "/api/routes/preview-projection", {
        fromAddress,
        toAddress,
        stops: stops.filter(s => !!s),
        isRoundTrip,
        assignmentType,
        driverId: driverId || undefined,
      });
      return res.json();
    },
    enabled: !!shouldFetchPreview && isOnline,
    staleTime: 60000,
  });

  const handleClientCreated = (newClient: Client) => {
    setSelectedClientIds(prev => [...prev, newClient.id]);
    setClientSearch("");
  };

  const handleDriverCreated = (newDriver: Driver) => {
    setSelectedDriverIds([newDriver.id]);
    setDriverSubView(false);
    setDriverSearch("");
  };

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

  // Sync selectedDriverIds -> driverId for submit logic
  useEffect(() => {
    if (selectedDriverIds.includes("__self__")) {
      setDriverId("none");
    } else if (selectedDriverIds.length > 0) {
      setDriverId(selectedDriverIds[0]);
    } else {
      setDriverId("");
    }
  }, [selectedDriverIds]);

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
      setAssignmentType((editingRoute.assignmentType as "specific" | "open" | "bid") || "specific");
      setDriverId(editingRoute.driverId || "");
      if (editingRoute.driverId === "none") {
        setSelectedDriverIds(["__self__"]);
      } else if (editingRoute.driverId) {
        setSelectedDriverIds([editingRoute.driverId]);
      } else {
        setSelectedDriverIds([]);
      }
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
      if (editingRide.driverId === "none" || !editingRide.driverId) {
        setSelectedDriverIds(["__self__"]);
      } else {
        setSelectedDriverIds([editingRide.driverId]);
      }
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
      setIsRoundTrip(editingRide.isRoundTrip || false);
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
    setAssignmentType("specific");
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
    setPriceOverride(false);
    setClientSubView(false);
    setDriverSubView(false);
    setClientSearch("");
    setDriverSearch("");
    setSelectedDriverIds([]);
  };

  // Calculate price for history editing based on pricing breakdown
  // Uses isRoundTrip (synced with Step 2) for consistency
  const calculatedHistoryPrice = useMemo(() => {
    if (!pricing) return 0;
    
    const drivingHours = historyDrivingSeconds / 3600;
    const waitingHours = historyWaitingSeconds / 3600;
    const { hourlyDrivingRate, hourlyWaitingRate, pricePerStop, roundTripPercent } = pricing;
    
    const drivingBasePrice = drivingHours * 2 * hourlyDrivingRate;
    const stopsCost = historyStopsCount * pricePerStop;
    
    let price: number;
    
    if (isRoundTrip) {
      price = (drivingBasePrice * (1 + roundTripPercent / 100)) +
              (waitingHours * hourlyWaitingRate) +
              stopsCost;
    } else {
      price = drivingBasePrice + stopsCost;
    }
    
    return Math.round(price * 100) / 100;
  }, [historyDrivingSeconds, historyWaitingSeconds, historyStopsCount, isRoundTrip, pricing]);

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
        isRoundTrip: isRoundTrip,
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
      driverId: assignmentType === "specific" ? (actualDriverId || undefined) : undefined,
      driverName: assignmentType === "specific" ? (selectedDriver?.name || undefined) : undefined,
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
      assignmentType,
      shareClientInfo: (assignmentType === "specific" && actualDriverId) ? shareClientInfo : false,
      assignerName: (assignmentType === "specific" && actualDriverId) ? assignerName : undefined,
      assignerPhone: (assignmentType === "specific" && actualDriverId) ? assignerPhone : undefined,
      addToHistoryDirectly: false,
    };
    
    if (isEditingRoute && onUpdateRoute && editingRoute) {
      // For completed routes, include pricing data
      if (isEditingCompletedRoute) {
        const totalDurationMinutes = Math.round((historyDrivingSeconds + historyWaitingSeconds) / 60);
        const finalPrice = priceOverride && price ? parseFloat(price) : calculatedHistoryPrice;
        
        const completedRouteData: InsertRoute = {
          ...routeData,
          duration: totalDurationMinutes || undefined,
          drivingSeconds: historyDrivingSeconds,
          waitingSeconds: historyWaitingSeconds,
          stopsCount: historyStopsCount,
          price: finalPrice,
          isRoundTrip: isRoundTrip,
        };
        onUpdateRoute(editingRoute.id, completedRouteData);
      } else {
        onUpdateRoute(editingRoute.id, routeData);
      }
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

  const hasUnsavedChanges = useMemo(() => {
    if (isEditingRoute || isEditingHistory) return false;
    return !!(
      pickupTime ||
      selectedClientIds.length > 0 ||
      manualClientName ||
      fromAddress ||
      toAddress ||
      stops.length > 0 ||
      note ||
      scheduledDate ||
      selectedDriverIds.length > 0 ||
      driverId ||
      shareClientInfo ||
      isRoundTrip ||
      routeType === "recurring"
    );
  }, [isEditingRoute, isEditingHistory, pickupTime, selectedClientIds, manualClientName, fromAddress, toAddress, stops, note, scheduledDate, selectedDriverIds, driverId, shareClientInfo, isRoundTrip, routeType]);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && (clientSubView || driverSubView || createClientSheetOpen || createDriverSheetOpen)) {
      return;
    }
    if (!newOpen && hasUnsavedChanges) {
      setShowDiscardConfirm(true);
      return;
    }
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const confirmDiscard = () => {
    setShowDiscardConfirm(false);
    resetForm();
    onOpenChange(false);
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
          onInteractOutside={(e) => {
            if (createClientSheetOpen || createDriverSheetOpen) {
              e.preventDefault();
            }
          }}
          onPointerDownOutside={(e) => {
            if (createClientSheetOpen || createDriverSheetOpen) {
              e.preventDefault();
            }
          }}
          onFocusOutside={(e) => {
            if (createClientSheetOpen || createDriverSheetOpen) {
              e.preventDefault();
            }
          }}
        >
          {/* Header with back button */}
          <SheetHeader className="text-left flex-shrink-0 pb-4">
            <div className="flex items-center gap-3">
              {(step > 1 || clientSubView || driverSubView) && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => {
                    if (clientSubView) { setClientSubView(false); setClientSearch(""); }
                    else if (driverSubView) { setDriverSubView(false); setDriverSearch(""); }
                    else setStep((step - 1) as WizardStep);
                  }}
                  data-testid="button-back-step"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              )}
              <SheetTitle className="text-xl">
                {clientSubView ? "Select Client" : driverSubView ? "Assign To" : sheetTitle}
              </SheetTitle>
            </div>
            <div className="flex items-center gap-2 pt-2">
              {(needsPricingStep ? [1, 2, 3, 4] : [1, 2, 3]).map((s) => (
                <div 
                  key={s} 
                  className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-primary' : 'bg-muted'}`}
                />
              ))}
            </div>
          </SheetHeader>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto -mx-6 px-6 pb-safe">
            {/* STEP 1: Schedule, Client, Driver */}
            {step === 1 && clientSubView ? (
              <div className="flex flex-col h-full">
                <div className="space-y-4 flex-1 overflow-y-auto pb-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Select Client</p>
                  
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Search Client by Name / Phone"
                      className="w-full h-12 pl-11 pr-4 border border-border rounded-[20px] bg-transparent text-sm outline-none focus:border-ring"
                      data-testid="input-search-clients"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    {clients
                      .filter(c => {
                        if (!clientSearch.trim()) return true;
                        const search = clientSearch.toLowerCase();
                        return c.name.toLowerCase().includes(search) || (c.phone || "").includes(search);
                      })
                      .map((client) => {
                        const isSelected = selectedClientIds.includes(client.id);
                        const initials = client.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
                        return (
                          <button
                            key={client.id}
                            type="button"
                            className="w-full flex items-center gap-3 p-3 border border-border rounded-[20px] hover-elevate text-left"
                            onClick={() => {
                              if (isSelected) {
                                setSelectedClientIds(selectedClientIds.filter(id => id !== client.id));
                              } else {
                                setSelectedClientIds([...selectedClientIds, client.id]);
                              }
                            }}
                            data-testid={`select-client-${client.id}`}
                          >
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                              style={{ backgroundColor: client.color || "#3B82F6" }}
                            >
                              <span className="text-white text-sm font-bold">{initials}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-base truncate">{client.name}</p>
                              <p className="text-sm text-muted-foreground">{client.phone ? client.phone.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3") : "No phone"}</p>
                            </div>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected ? 'bg-primary border-primary' : 'border-muted-foreground/40'
                            }`}>
                              {isSelected && <Check className="h-3.5 w-3.5 text-primary-foreground" />}
                            </div>
                          </button>
                        );
                      })}

                    <button
                      type="button"
                      className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium text-primary"
                      onClick={() => setCreateClientSheetOpen(true)}
                      data-testid="button-create-new-client"
                    >
                      <Plus className="h-4 w-4" />
                      New Client
                    </button>
                  </div>
                </div>
                
                <div className="shrink-0 pt-4 pb-6">
                  <ActionButton
                    variant="dark"
                    onClick={() => { setClientSubView(false); setClientSearch(""); }}
                    data-testid="button-client-done"
                  >
                    Done
                  </ActionButton>
                </div>
              </div>
            ) : step === 1 && driverSubView ? (
              <div className="flex flex-col h-full">
                <div className="space-y-4 flex-1 overflow-y-auto pb-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Assign To</p>
                  
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={driverSearch}
                      onChange={(e) => setDriverSearch(e.target.value)}
                      placeholder="Search Driver by Name"
                      className="w-full h-12 pl-11 pr-4 border border-border rounded-[20px] bg-transparent text-sm outline-none focus:border-ring"
                      data-testid="input-search-drivers"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    {(!driverSearch.trim() || "assign to me".includes(driverSearch.toLowerCase())) && (
                      <button
                        type="button"
                        className="w-full flex items-center gap-3 p-3 border border-border rounded-[20px] hover-elevate text-left"
                        onClick={() => {
                          setSelectedDriverIds(["__self__"]);
                          setDriverSubView(false);
                          setDriverSearch("");
                        }}
                        data-testid="select-driver-self"
                      >
                        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-black dark:bg-white">
                          <User className="h-5 w-5 text-white dark:text-black" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-base truncate">Assign to me</p>
                        </div>
                      </button>
                    )}
                    
                    {drivers
                      .filter(d => {
                        if (!driverSearch.trim()) return true;
                        return d.name.toLowerCase().includes(driverSearch.toLowerCase());
                      })
                      .map((driver) => {
                        const initials = driver.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
                        return (
                          <button
                            key={driver.id}
                            type="button"
                            className="w-full flex items-center gap-3 p-3 border border-border rounded-[20px] hover-elevate text-left"
                            onClick={() => {
                              setSelectedDriverIds([driver.id]);
                              setDriverSubView(false);
                              setDriverSearch("");
                            }}
                            data-testid={`select-driver-${driver.id}`}
                          >
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                              style={{ backgroundColor: driver.color || "#6B7280" }}
                            >
                              <span className="text-white text-sm font-bold">{initials}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-base truncate">{driver.name}</p>
                              <p className="text-sm text-muted-foreground">{driver.phone ? driver.phone.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3") : ""}</p>
                            </div>
                          </button>
                        );
                      })}

                    <button
                      type="button"
                      className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium text-primary"
                      onClick={() => setCreateDriverSheetOpen(true)}
                      data-testid="button-create-new-driver"
                    >
                      <Plus className="h-4 w-4" />
                      New Driver
                    </button>
                  </div>
                </div>
                
                <div className="shrink-0 pt-4 pb-6">
                  <ActionButton
                    variant="outline"
                    onClick={() => { setDriverSubView(false); setDriverSearch(""); }}
                    data-testid="button-driver-back"
                  >
                    Back
                  </ActionButton>
                </div>
              </div>
            ) : step === 1 && (
              <>
                  <div className="space-y-5 pb-8">
                    {/* Schedule Section */}
                    {!needsPricingStep && !isEditingRoute ? (
                      <Collapsible open={scheduleExpanded} onOpenChange={setScheduleExpanded}>
                        <div className="rounded-[20px] overflow-hidden shadow-md dark:shadow-lg dark:shadow-black/30">
                          <CollapsibleTrigger asChild>
                            <button
                              type="button"
                              className="w-full flex items-center justify-between px-5 py-4 bg-black dark:bg-white hover-elevate"
                              data-testid="button-schedule-toggle"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full border border-white/30 dark:border-black/20 flex items-center justify-center shrink-0">
                                  <Clock className="h-4 w-4 text-white dark:text-black" />
                                </div>
                                <div className="text-left">
                                  <p className="font-semibold text-base text-white dark:text-black leading-tight">
                                    {scheduleExpanded ? "Schedule" : "Departs now"}
                                  </p>
                                  {!scheduleExpanded && (
                                    <p className="text-xs text-white/50 dark:text-black/40 mt-0.5">Tap to set a time</p>
                                  )}
                                </div>
                              </div>
                              {scheduleExpanded ? (
                                <ChevronDown className="h-5 w-5 text-white/60 dark:text-black/40" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-white/60 dark:text-black/40" />
                              )}
                            </button>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="px-4 pb-4 space-y-4 bg-card border border-border border-t-0 rounded-b-[20px] pt-4">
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
                                  <Label className="flex items-center gap-2 text-sm">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    Day of Week
                                  </Label>
                                  <Select value={day} onValueChange={setDay}>
                                    <SelectTrigger className="h-12 rounded-[16px]" data-testid="select-day">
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
                                  <Label className="flex items-center gap-2 text-sm">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    Date
                                  </Label>
                                  <Input
                                    type="date"
                                    value={scheduledDate}
                                    onChange={(e) => setScheduledDate(e.target.value)}
                                    className="h-12 rounded-[16px]"
                                    data-testid="input-date"
                                  />
                                </div>
                              )}

                              <div className="space-y-2">
                                <Label className="flex items-center gap-2 text-sm">
                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                  Pickup Time
                                </Label>
                                <Input
                                  type="time"
                                  value={pickupTime}
                                  onChange={(e) => setPickupTime(e.target.value)}
                                  className="h-12 rounded-[16px]"
                                  data-testid="input-pickup-time"
                                />
                              </div>
                            </div>
                          </CollapsibleContent>
                        </div>
                      </Collapsible>
                    ) : (
                      <div className="shadow-md dark:shadow-lg dark:shadow-black/30 rounded-[20px] p-4 space-y-4 bg-card border border-border/50">
                        {isEditingRoute && !isEditingCompletedRoute && (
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
                        )}

                        {isEditingCompletedRoute && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Repeat className="h-4 w-4" />
                            <span>{routeType === "recurring" ? "Recurring Route" : "One-Time Ride"}</span>
                          </div>
                        )}

                        {routeType === "recurring" && !isEditingHistory ? (
                          <div className="space-y-2">
                            <Label className="flex items-center gap-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              Day of Week
                            </Label>
                            <Select value={day} onValueChange={setDay} disabled={isEditingCompletedRoute}>
                              <SelectTrigger className="h-12 rounded-[16px]" data-testid="select-day">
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
                            <Label className="flex items-center gap-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              Date
                            </Label>
                            <Input
                              type="date"
                              value={scheduledDate}
                              onChange={(e) => setScheduledDate(e.target.value)}
                              className="h-12 rounded-[16px]"
                              data-testid="input-date"
                            />
                          </div>
                        )}
                        
                        <div className="space-y-2">
                          <Label className="flex items-center gap-2 text-sm">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            {needsPricingStep ? "Time" : "Pickup Time"}
                          </Label>
                          <Input
                            type="time"
                            value={pickupTime}
                            onChange={(e) => setPickupTime(e.target.value)}
                            className="h-12 rounded-[16px]"
                            data-testid="input-pickup-time"
                          />
                        </div>
                      </div>
                    )}

                    {/* Client Selection */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-muted-foreground/70 pl-1">Client</p>
                      {selectedClientIds.length > 0 ? (
                        <div className="space-y-2">
                          {clients.filter(c => selectedClientIds.includes(c.id)).map((client) => {
                            const initials = client.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
                            return (
                              <div key={client.id} className="flex items-center gap-3 p-3 shadow-sm dark:shadow-md dark:shadow-black/20 border border-border/50 rounded-[20px] bg-card">
                                <div
                                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: client.color || "#3B82F6" }}
                                >
                                  <span className="text-white text-sm font-bold">{initials}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-base truncate">{client.name}</p>
                                  <p className="text-sm text-muted-foreground">{client.phone ? client.phone.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3") : ""}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedClientIds(selectedClientIds.filter(id => id !== client.id))}
                                  className="shrink-0 p-1"
                                  data-testid={`button-remove-client-${client.id}`}
                                >
                                  <X className="h-4 w-4 text-muted-foreground" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="w-full flex items-center gap-3 px-4 py-3.5 shadow-sm dark:shadow-md dark:shadow-black/20 border border-border/50 rounded-[20px] bg-card hover-elevate"
                          onClick={() => setClientSubView(true)}
                          data-testid="select-clients"
                        >
                          <div className="w-10 h-10 rounded-full bg-black dark:bg-white flex items-center justify-center shrink-0">
                            <UserPlus className="h-4.5 w-4.5 text-white dark:text-black" />
                          </div>
                          <span className="font-medium text-base text-muted-foreground">Select Client</span>
                        </button>
                      )}
                    </div>

                    {/* Driver Assignment */}
                    {!needsPricingStep && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-medium text-muted-foreground/70 pl-1">Assign To</p>
                        <div className="space-y-2">
                          {/* Specific Driver */}
                          <button
                            type="button"
                            className={`w-full flex items-center gap-3 px-4 py-3.5 shadow-sm dark:shadow-md dark:shadow-black/20 rounded-[20px] bg-card hover-elevate transition-colors ${assignmentType === "specific" ? "ring-2 ring-foreground" : "border border-border/50"}`}
                            onClick={() => setAssignmentType("specific")}
                            data-testid="select-assignment-specific"
                          >
                            <div className="w-10 h-10 rounded-full bg-black dark:bg-white flex items-center justify-center shrink-0">
                              <User className="h-4.5 w-4.5 text-white dark:text-black" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-semibold text-base">Specific Driver</p>
                              <p className="text-xs text-muted-foreground">Pick a driver from your list</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${assignmentType === "specific" ? "border-foreground" : "border-muted-foreground/40"}`}>
                              {assignmentType === "specific" && <div className="w-2.5 h-2.5 rounded-full bg-foreground" />}
                            </div>
                          </button>

                          {/* Open to All */}
                          <button
                            type="button"
                            className={`w-full flex items-center gap-3 px-4 py-3.5 shadow-sm dark:shadow-md dark:shadow-black/20 rounded-[20px] bg-card hover-elevate transition-colors ${assignmentType === "open" ? "ring-2 ring-foreground" : "border border-border/50"}`}
                            onClick={() => { setAssignmentType("open"); setSelectedDriverIds([]); }}
                            data-testid="select-assignment-open"
                          >
                            <div className="w-10 h-10 rounded-full bg-black dark:bg-white flex items-center justify-center shrink-0">
                              <Users className="h-4.5 w-4.5 text-white dark:text-black" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-semibold text-base">Open to All</p>
                              <p className="text-xs text-muted-foreground">First driver to accept gets the route</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${assignmentType === "open" ? "border-foreground" : "border-muted-foreground/40"}`}>
                              {assignmentType === "open" && <div className="w-2.5 h-2.5 rounded-full bg-foreground" />}
                            </div>
                          </button>

                          {/* Accept Bids */}
                          <button
                            type="button"
                            className={`w-full flex items-center gap-3 px-4 py-3.5 shadow-sm dark:shadow-md dark:shadow-black/20 rounded-[20px] bg-card hover-elevate transition-colors ${assignmentType === "bid" ? "ring-2 ring-foreground" : "border border-border/50"}`}
                            onClick={() => { setAssignmentType("bid"); setSelectedDriverIds([]); }}
                            data-testid="select-assignment-bid"
                          >
                            <div className="w-10 h-10 rounded-full bg-black dark:bg-white flex items-center justify-center shrink-0">
                              <Gavel className="h-4.5 w-4.5 text-white dark:text-black" />
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-semibold text-base">Accept Bids</p>
                              <p className="text-xs text-muted-foreground">Drivers bid on the route price</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${assignmentType === "bid" ? "border-foreground" : "border-muted-foreground/40"}`}>
                              {assignmentType === "bid" && <div className="w-2.5 h-2.5 rounded-full bg-foreground" />}
                            </div>
                          </button>
                        </div>

                        {/* Driver picker — only shown for Specific Driver */}
                        {assignmentType === "specific" && (
                          <div className="space-y-2 pt-1">
                            {selectedDriverIds.length > 0 ? (
                              <div className="space-y-2">
                                {selectedDriverIds.includes("__self__") ? (
                                  <div className="flex items-center gap-3 p-3 shadow-sm dark:shadow-md dark:shadow-black/20 border border-border/50 rounded-[20px] bg-card">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-black dark:bg-white">
                                      <User className="h-5 w-5 text-white dark:text-black" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-base truncate">Assigned to me</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDriverIds([])}
                                      className="shrink-0 p-1"
                                      data-testid="button-remove-driver-self"
                                    >
                                      <X className="h-4 w-4 text-muted-foreground" />
                                    </button>
                                  </div>
                                ) : (
                                  drivers.filter(d => selectedDriverIds.includes(d.id)).map((driver) => {
                                    const initials = driver.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
                                    return (
                                      <div key={driver.id} className="flex items-center gap-3 p-3 shadow-sm dark:shadow-md dark:shadow-black/20 border border-border/50 rounded-[20px] bg-card">
                                        <div
                                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                                          style={{ backgroundColor: driver.color || "#6B7280" }}
                                        >
                                          <span className="text-white text-sm font-bold">{initials}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="font-semibold text-base truncate">{driver.name}</p>
                                          <p className="text-sm text-muted-foreground">{driver.phone ? driver.phone.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3") : ""}</p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedDriverIds([])}
                                          className="shrink-0 p-1"
                                          data-testid={`button-remove-driver-${driver.id}`}
                                        >
                                          <X className="h-4 w-4 text-muted-foreground" />
                                        </button>
                                      </div>
                                    );
                                  })
                                )}
                                {driverId && driverId !== "none" && !selectedDriverIds.includes("__self__") && (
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
                            ) : (
                              <button
                                type="button"
                                className="w-full flex items-center gap-3 px-4 py-3.5 shadow-sm dark:shadow-md dark:shadow-black/20 border border-border/50 rounded-[20px] bg-card hover-elevate"
                                onClick={() => setDriverSubView(true)}
                                data-testid="select-driver"
                              >
                                <div className="w-10 h-10 rounded-full bg-black dark:bg-white flex items-center justify-center shrink-0">
                                  <User className="h-4.5 w-4.5 text-white dark:text-black" />
                                </div>
                                <span className="font-medium text-base text-muted-foreground">Select Driver</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Next Step Button */}
                    <div className="pt-4">
                      <ActionButton
                        variant="dark"
                        onClick={() => setStep(2)}
                        disabled={!isStep1Valid}
                        data-testid="button-next-step"
                      >
                        Next
                      </ActionButton>
                    </div>
                  </div>
              </>
            )}

            {/* STEP 2: Addresses (Uber/Lyft style) */}
            {step === 2 && (
              <div className="space-y-4 pb-8">
                {/* Uber/Lyft style stacked address inputs in a card with connecting line */}
                <div className="border-2 border-border rounded-[20px] bg-card overflow-hidden">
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

                {/* Next button */}
                <ActionButton
                  variant="dark"
                  disabled={!isStep2Valid}
                  onClick={() => {
                    setFocusedAddressField(null);
                    setStep(3);
                  }}
                  data-testid="button-next-step-2"
                >
                  Next
                </ActionButton>
              </div>
            )}

            {/* STEP 3: Note and Summary */}
            {step === 3 && (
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
                    className="resize-none rounded-[20px]"
                    data-testid="input-note"
                  />
                </div>

                {/* Summary */}
                <div className="bg-muted/50 rounded-[20px] p-4 space-y-2">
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

                {shouldFetchPreview && (
                  <div className="bg-muted/50 rounded-[20px] p-4 space-y-3" data-testid="margin-preview-card">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      Pricing Preview
                    </h4>
                    {!isOnline ? (
                      <div className="space-y-2 opacity-70">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Est. drive time</span>
                          <span className="font-medium">—</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Client revenue</span>
                          <span className="font-medium">—</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Driver cost</span>
                          <span className="font-medium">—</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Estimated tolls</span>
                          <span className="font-medium">—</span>
                        </div>
                        <p className="text-xs text-muted-foreground pt-1">
                          Connect to the internet to see accurate estimates.
                        </p>
                      </div>
                    ) : previewLoading ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Calculating estimated prices...
                      </div>
                    ) : previewProjection ? (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Est. drive time</span>
                          <span className="font-medium">{previewProjection.drivingMinutes} min{previewProjection.isRoundTrip ? " (+ return)" : ""}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Client revenue</span>
                          <span className="font-medium text-foreground">${previewProjection.regularPrice.toFixed(2)}</span>
                        </div>
                        {previewProjection.driverCost !== null ? (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                Driver cost
                                {previewProjection.driverCostLabel && (
                                  <span className="ml-1 text-xs opacity-70">({previewProjection.driverCostLabel})</span>
                                )}
                              </span>
                              <span className="font-medium text-foreground">${previewProjection.driverCost.toFixed(2)}</span>
                            </div>
                            <div className="border-t border-border pt-2 flex justify-between text-sm">
                              <span className="font-medium">Your margin</span>
                              <span className={`font-semibold flex items-center gap-1 ${
                                previewProjection.margin !== null && previewProjection.margin < 0
                                  ? "text-red-500"
                                  : previewProjection.margin !== null && previewProjection.margin > 0
                                  ? "text-green-600"
                                  : "text-muted-foreground"
                              }`}>
                                {previewProjection.margin !== null && previewProjection.margin > 0 && <TrendingUp className="h-3.5 w-3.5" />}
                                {previewProjection.margin !== null && previewProjection.margin < 0 && <TrendingDown className="h-3.5 w-3.5" />}
                                ${previewProjection.margin?.toFixed(2)}
                                {previewProjection.marginPercent !== null && (
                                  <span className="text-xs font-normal ml-1">({previewProjection.marginPercent}%)</span>
                                )}
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-muted-foreground italic">
                            {assignmentType === "open"
                              ? "Driver cost will depend on which driver claims this route"
                              : "Select a driver to see margin estimate"}
                          </p>
                        )}
                        {previewProjection.margin !== null && previewProjection.margin < 0 && (
                          <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3 mt-1" data-testid="negative-margin-warning">
                            <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                            <p className="text-xs text-red-600 dark:text-red-400">
                              The driver costs more than what you're charging the client. You'll lose ${Math.abs(previewProjection.margin).toFixed(2)} on this route.
                            </p>
                          </div>
                        )}
                        {assignmentType === "bid" && previewProjection.driverCost !== null && (
                          <p className="text-xs text-muted-foreground italic">
                            Bid baseline — actual cost may vary based on driver bid adjustments.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Save Button - for new routes, save here; for history, go to Step 4 */}
                {needsPricingStep ? (
                  <ActionButton
                    variant="dark"
                    onClick={() => setStep(4)}
                    data-testid="button-next-pricing"
                  >
                    Set Pricing
                  </ActionButton>
                ) : (
                  <ActionButton
                    variant="dark"
                    disabled={isPending}
                    loading={isPending}
                    onClick={handleSubmit}
                    data-testid="button-save-route"
                  >
                    {getButtonText()}
                  </ActionButton>
                )}
              </div>
            )}

            {/* STEP 4: Pricing Adjustment - History and Completed Routes */}
            {step === 4 && needsPricingStep && (
              <div className="space-y-6 pb-8">
                {/* Round Trip Toggle - synced with Step 2 toggle */}
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-[20px]">
                  <div className="flex items-center gap-3">
                    <Repeat className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <Label htmlFor="pricing-round-trip" className="font-medium cursor-pointer">Round Trip</Label>
                      <p className="text-xs text-muted-foreground">Adds {pricing?.roundTripPercent || 50}% to base price + waiting time</p>
                    </div>
                  </div>
                  <Switch
                    id="pricing-round-trip"
                    checked={isRoundTrip}
                    onCheckedChange={(checked) => {
                      setIsRoundTrip(checked);
                      if (!checked) {
                        setHistoryWaitingSeconds(0);
                      }
                    }}
                    data-testid="switch-pricing-round-trip"
                  />
                </div>
                
                {/* Time Breakdown */}
                <div className="space-y-4 p-4 bg-muted/30 rounded-[20px]">
                  <Label className="flex items-center gap-2 text-base font-medium">
                    <Timer className="h-5 w-5 text-muted-foreground" />
                    Time Breakdown
                  </Label>
                  
                  {/* Driving Time */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Driving Time</span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => adjustTime(setHistoryDrivingSeconds, historyDrivingSeconds, -5)}
                        data-testid="btn-driving-minus"
                      >
                        -
                      </Button>
                      <span className="w-20 text-center font-mono text-base font-medium">{formatTime(historyDrivingSeconds)}</span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => adjustTime(setHistoryDrivingSeconds, historyDrivingSeconds, 5)}
                        data-testid="btn-driving-plus"
                      >
                        +
                      </Button>
                    </div>
                  </div>
                  
                  {/* Waiting Time - only for round trips */}
                  {isRoundTrip && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Waiting Time</span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          onClick={() => adjustTime(setHistoryWaitingSeconds, historyWaitingSeconds, -5)}
                          data-testid="btn-waiting-minus"
                        >
                          -
                        </Button>
                        <span className="w-20 text-center font-mono text-base font-medium">{formatTime(historyWaitingSeconds)}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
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
                    <span className="text-sm font-medium">Extra Stops</span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => setHistoryStopsCount(Math.max(0, historyStopsCount - 1))}
                        data-testid="btn-stops-minus"
                      >
                        -
                      </Button>
                      <span className="w-20 text-center font-mono text-base font-medium">{historyStopsCount}</span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => setHistoryStopsCount(historyStopsCount + 1)}
                        data-testid="btn-stops-plus"
                      >
                        +
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* Price Section */}
                <div className="space-y-4 p-4 bg-primary/5 rounded-[20px] border border-primary/20">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2 text-base font-medium">
                      <DollarSign className="h-5 w-5 text-primary" />
                      Total Price
                    </Label>
                    <span className="text-3xl font-bold text-primary">
                      ${priceOverride && price ? parseFloat(price).toFixed(2) : calculatedHistoryPrice.toFixed(2)}
                    </span>
                  </div>
                  
                  {/* Pricing breakdown - shows correct formula */}
                  {pricing && (
                    <div className="text-sm text-muted-foreground space-y-1 pt-2 border-t border-primary/10">
                      <p>Base: {formatTime(historyDrivingSeconds)} × 2 × ${pricing.hourlyDrivingRate}/hr</p>
                      {isRoundTrip ? (
                        <>
                          <p>Round-trip bonus: +{pricing.roundTripPercent}%</p>
                          {historyWaitingSeconds > 0 && (
                            <p>Waiting: {formatTime(historyWaitingSeconds)} × ${pricing.hourlyWaitingRate}/hr</p>
                          )}
                        </>
                      ) : (
                        <p className="text-xs italic">One-way (driver returns empty)</p>
                      )}
                      {historyStopsCount > 0 && (
                        <p>Stops: {historyStopsCount} × ${pricing.pricePerStop}/stop</p>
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
                      className="h-12 rounded-[20px]"
                      data-testid="input-price-override"
                    />
                  )}
                </div>
                
                {/* Save Button */}
                <div className="space-y-3 pt-4">
                  <ActionButton
                    variant="dark"
                    disabled={isPending}
                    loading={isPending}
                    onClick={handleSubmit}
                    data-testid="button-save-ride"
                  >
                    {isEditingHistory ? "Save Ride" : "Update Route"}
                  </ActionButton>
                  {isEditingHistory && onDeleteRide && (
                    <ActionButton
                      variant="outline"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      loading={isDeleting}
                      className="text-destructive border-destructive"
                      data-testid="button-delete-ride"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Ride
                    </ActionButton>
                  )}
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
                    className="h-14 pl-12 text-lg rounded-[20px]"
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
                  <ActionButton
                    variant="dark"
                    onClick={handleConfirmStop}
                    data-testid="button-confirm-stop"
                  >
                    Confirm Stop
                  </ActionButton>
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
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-[20px]">
                  {getAddressIndicator("from")}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Pickup</p>
                    <p className="text-sm truncate">{fromAddress || "Not set"}</p>
                  </div>
                </div>

                {/* Stops list */}
                <div className="space-y-2">
                  {tempStops.map((stop, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-3 bg-muted/30 rounded-[20px]">
                      <GripVertical className="h-4 w-4 text-muted-foreground/50 shrink-0" />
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
                      <button
                        type="button"
                        className="shrink-0 p-1"
                        onClick={() => handleRemoveStop(idx)}
                        data-testid={`button-remove-stop-${idx}`}
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                  ))}

                  {tempStops.length < 5 && (
                    <ActionButton
                      variant="outline"
                      size="compact"
                      onClick={handleAddStop}
                      data-testid="button-add-stop"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Stop
                    </ActionButton>
                  )}
                </div>

                {/* Drop-off display */}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-[20px]">
                  {getAddressIndicator("to")}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Drop-off</p>
                    <p className="text-sm truncate">{toAddress || "Not set"}</p>
                  </div>
                </div>

                {/* Save button */}
                <ActionButton
                  variant="dark"
                  onClick={handleSaveStops}
                  data-testid="button-save-stops"
                >
                  Save Stops
                </ActionButton>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={showPastDateConfirm}
        onOpenChange={setShowPastDateConfirm}
        title="Add Past Ride?"
        description="This date is in the past. The ride will be added directly to your ride history as a completed trip."
        confirmLabel="Add to History"
        onConfirm={handleConfirmPastDate}
        onCancel={handleCancelPastDate}
        data-testid-confirm="button-confirm-past-date"
        data-testid-cancel="button-cancel-past-date"
      />

      <ConfirmSheet
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete this ride?"
        description="This will permanently remove this ride from your history. This action cannot be undone."
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        onConfirm={confirmDelete}
        variant="destructive"
        loading={isDeleting}
        data-testid-confirm="button-confirm-delete"
        data-testid-cancel="button-cancel-delete"
      />

      <ConfirmSheet
        open={showDiscardConfirm}
        onOpenChange={setShowDiscardConfirm}
        title="Discard changes?"
        description="You have unsaved information. Are you sure you want to close? Your changes will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        onConfirm={confirmDiscard}
        variant="destructive"
        data-testid-confirm="button-confirm-discard"
        data-testid-cancel="button-cancel-discard"
      />

      <CreateClientSheet
        open={createClientSheetOpen}
        onOpenChange={setCreateClientSheetOpen}
        onCreated={handleClientCreated}
        clientCount={clients.length}
      />

      <CreateDriverSheet
        open={createDriverSheetOpen}
        onOpenChange={setCreateDriverSheetOpen}
        onCreated={handleDriverCreated}
      />
    </>
  );
}
