import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/auth-context";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { Client, Driver, Address, InsertAddress, ADDRESS_ICONS, InvoiceBranding, UserProfile, InsertUserProfile, generatePastelColor } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Plus, Trash2, Phone, AlertTriangle, Sun, Moon, Monitor, ChevronRight, ChevronLeft, Upload, X, Mail, Search, Camera, Pencil, Settings2, MapPin } from "lucide-react";
import { FaUser, FaUsers, FaIdCard, FaDollarSign, FaMapMarkerAlt, FaFileInvoiceDollar, FaPalette, FaSignOutAlt, FaHome, FaSchool, FaChurch, FaUtensils, FaStore, FaBuilding, FaTree, FaHospital } from "react-icons/fa";
import { Switch } from "@/components/ui/switch";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { CreateClientSheet } from "@/components/create-client-sheet";
import { CreateDriverSheet } from "@/components/create-driver-sheet";

type SheetView = "list" | "form";

export default function SettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { user, logout } = useAuth();
  const { isOnline } = useNetworkStatus();
  
  const [clientsSheetOpen, setClientsSheetOpen] = useState(false);
  const [driversSheetOpen, setDriversSheetOpen] = useState(false);
  const [addressesSheetOpen, setAddressesSheetOpen] = useState(false);
  const [pricingSheetOpen, setPricingSheetOpen] = useState(false);
  const [pricingHubSheetOpen, setPricingHubSheetOpen] = useState(false);
  const [bidPricingSheetOpen, setBidPricingSheetOpen] = useState(false);
  const [brandingSheetOpen, setBrandingSheetOpen] = useState(false);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [systemSheetOpen, setSystemSheetOpen] = useState(false);
  const [routeSettingsSheetOpen, setRouteSettingsSheetOpen] = useState(false);
  
  const logoInputRef = useRef<HTMLInputElement>(null);
  
  const [addressesView, setAddressesView] = useState<SheetView>("list");
  
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  
  const [createClientSheetOpen, setCreateClientSheetOpen] = useState(false);
  const [createDriverSheetOpen, setCreateDriverSheetOpen] = useState(false);
  const [weeklyRate, setWeeklyRate] = useState("0");
  const [hourlyDrivingRate, setHourlyDrivingRate] = useState("0");
  const [hourlyWaitingRate, setHourlyWaitingRate] = useState("0");
  const [pricePerStop, setPricePerStop] = useState("0");
  const [roundTripPercent, setRoundTripPercent] = useState("50");
  const [tollHandling, setTollHandling] = useState<"include" | "driver_absorbs" | "passthrough">("driver_absorbs");
  const [reimburseTolls, setReimburseTolls] = useState(false);

  const [bidHourlyDrivingRate, setBidHourlyDrivingRate] = useState("0");
  const [bidHourlyWaitingRate, setBidHourlyWaitingRate] = useState("0");
  const [bidPricePerStop, setBidPricePerStop] = useState("0");
  const [bidRoundTripPercent, setBidRoundTripPercent] = useState("50");
  const [bidReimburseTolls, setBidReimburseTolls] = useState(false);
  const [addressName, setAddressName] = useState("");
  const [addressValue, setAddressValue] = useState("");
  const [addressIcon, setAddressIcon] = useState("other");
  
  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#3B82F6");
  const [contactEmail, setContactEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [paymentDetails, setPaymentDetails] = useState("");
  const [invoiceNote, setInvoiceNote] = useState("");
  
  const [profileFirstName, setProfileFirstName] = useState("");
  const [profileLastName, setProfileLastName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  
  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);

  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [driverSearchQuery, setDriverSearchQuery] = useState("");
  const [driverSearchResults, setDriverSearchResults] = useState<{ id: string; fullName: string; phone: string; profilePhotoUrl?: string | null }[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);
  const [driverPrefillUser, setDriverPrefillUser] = useState<{ id: string; fullName: string; phone: string; profilePhotoUrl?: string | null } | null>(null);
  const [driverMatchConfirmUser, setDriverMatchConfirmUser] = useState<{ id: string; fullName: string; phone: string; profilePhotoUrl?: string | null } | null>(null);
  const [isUploadingProfilePhoto, setIsUploadingProfilePhoto] = useState(false);
  const [photoActionSheetOpen, setPhotoActionSheetOpen] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const [isHeaderStuck, setIsHeaderStuck] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsHeaderStuck(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [swipeOffsets, setSwipeOffsets] = useState<Record<string, number>>({});
  const [swipingItemId, setSwipingItemId] = useState<string | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; isHorizontal: boolean | null; didSwipe: boolean }>({ x: 0, y: 0, isHorizontal: null, didSwipe: false });

  const handleSwipeStart = useCallback((e: React.TouchEvent, itemId: string) => {
    const touch = e.touches[0];
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY, isHorizontal: null, didSwipe: false };
    setSwipingItemId(itemId);
  }, []);

  const handleSwipeMove = useCallback((e: React.TouchEvent, itemId: string) => {
    const touch = e.touches[0];
    const deltaX = touch.clientX - swipeStartRef.current.x;
    const deltaY = touch.clientY - swipeStartRef.current.y;

    if (swipeStartRef.current.isHorizontal === null) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        swipeStartRef.current.isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);
      }
      return;
    }
    if (!swipeStartRef.current.isHorizontal) return;

    e.preventDefault();
    swipeStartRef.current.didSwipe = true;
    const resisted = deltaX * 0.6;
    if (resisted < 0) {
      setSwipeOffsets((prev) => ({ ...prev, [itemId]: resisted }));
    }
  }, []);

  const handleDriverSwipeEnd = useCallback((driver: Driver) => {
    const offset = swipeOffsets[driver.id] || 0;
    if (offset < -100) {
      setDriverToDelete(driver);
    }
    setSwipeOffsets((prev) => ({ ...prev, [driver.id]: 0 }));
    setSwipingItemId(null);
    swipeStartRef.current = { x: 0, y: 0, isHorizontal: null, didSwipe: false };
  }, [swipeOffsets]);

  const handleClientSwipeEnd = useCallback((client: Client) => {
    const offset = swipeOffsets[client.id] || 0;
    if (offset < -100) {
      setClientToDelete(client);
    }
    setSwipeOffsets((prev) => ({ ...prev, [client.id]: 0 }));
    setSwipingItemId(null);
    swipeStartRef.current = { x: 0, y: 0, isHorizontal: null, didSwipe: false };
  }, [swipeOffsets]);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number; tollHandling: "include" | "driver_absorbs" | "passthrough"; reimburseTolls?: boolean }>({
    queryKey: ["/api/pricing"],
  });

  const { data: bidPricing } = useQuery<{ hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number; reimburseTolls?: boolean }>({
    queryKey: ["/api/bid-pricing"],
  });

  const { data: savedAddresses = [] } = useQuery<Address[]>({
    queryKey: ["/api/addresses"],
  });

  const { data: branding } = useQuery<InvoiceBranding>({
    queryKey: ["/api/invoice-branding"],
  });

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: allRoutes = [] } = useQuery<any[]>({
    queryKey: ["/api/routes"],
  });

  const { data: rideHistoryData = [] } = useQuery<any[]>({
    queryKey: ["/api/ride-history"],
  });

  useEffect(() => {
    if (!driverSearchQuery.trim() || driverSearchQuery.length < 2) {
      setDriverSearchResults([]);
      return;
    }
    const timeout = setTimeout(async () => {
      setIsSearchingDrivers(true);
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(driverSearchQuery.trim())}`);
        const data = await res.json();
        setDriverSearchResults(data.users || []);
      } catch {
        setDriverSearchResults([]);
      }
      setIsSearchingDrivers(false);
    }, 400);
    return () => clearTimeout(timeout);
  }, [driverSearchQuery]);

  const handleDriverSearchSelect = (user: { id: string; fullName: string; phone: string; profilePhotoUrl?: string | null }) => {
    setDriverMatchConfirmUser(user);
  };

  const handleConfirmDriverMatch = () => {
    if (driverMatchConfirmUser) {
      setDriverPrefillUser(driverMatchConfirmUser);
      setDriverMatchConfirmUser(null);
      setDriverSearchQuery("");
      setDriverSearchResults([]);
      setCreateDriverSheetOpen(true);
    }
  };

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isOnline) {
      toast({ title: "Photo upload requires a connection", description: "Please reconnect and try again.", variant: "destructive" });
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Photo must be under 5MB", variant: "destructive" });
      return;
    }
    setIsUploadingProfilePhoto(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const photoData = reader.result as string;
        await apiRequest("POST", "/api/profile/photo", { photo: photoData });
        queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
        toast({ title: "Profile photo updated", variant: "success" });
        setIsUploadingProfilePhoto(false);
      };
      reader.readAsDataURL(file);
    } catch {
      toast({ title: "Failed to upload photo", variant: "destructive" });
      setIsUploadingProfilePhoto(false);
    }
  };

  const handleRemoveProfilePhoto = async () => {
    setIsRemovingPhoto(true);
    try {
      await apiRequest("PUT", "/api/profile", {
        ...profile,
        profilePhotoUrl: null,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({ title: "Profile photo removed", variant: "success" });
      setPhotoActionSheetOpen(false);
    } catch {
      toast({ title: "Failed to remove photo", variant: "destructive" });
    } finally {
      setIsRemovingPhoto(false);
    }
  };

  useEffect(() => {
    if (pricing) {
      setWeeklyRate(pricing.weeklyRate.toString());
      setHourlyDrivingRate(pricing.hourlyDrivingRate.toString());
      setHourlyWaitingRate(pricing.hourlyWaitingRate.toString());
      setPricePerStop(pricing.pricePerStop.toString());
      setRoundTripPercent(pricing.roundTripPercent.toString());
      setTollHandling(pricing.tollHandling || "driver_absorbs");
      setReimburseTolls(pricing.reimburseTolls ?? false);
    }
  }, [pricing]);

  useEffect(() => {
    if (bidPricing) {
      setBidHourlyDrivingRate(bidPricing.hourlyDrivingRate.toString());
      setBidHourlyWaitingRate(bidPricing.hourlyWaitingRate.toString());
      setBidPricePerStop(bidPricing.pricePerStop.toString());
      setBidRoundTripPercent(bidPricing.roundTripPercent.toString());
      setBidReimburseTolls(bidPricing.reimburseTolls ?? false);
    }
  }, [bidPricing]);

  useEffect(() => {
    if (branding) {
      setCompanyName(branding.companyName || "");
      setCompanyAddress(branding.companyAddress || "");
      setCompanyLogoUrl(branding.companyLogoUrl || "");
      setPrimaryColor(branding.primaryColor || "#3B82F6");
      setContactEmail(branding.contactEmail || "");
      setPhoneNumber(branding.phoneNumber || "");
      setTaxId(branding.taxId || "");
      setPaymentDetails(branding.paymentDetails || "");
      setInvoiceNote(branding.invoiceNote || "");
    }
  }, [branding]);

  useEffect(() => {
    if (profile) {
      setProfileFirstName(profile.firstName || "");
      setProfileLastName(profile.lastName || "");
      setProfileEmail(profile.email || "");
      setProfilePhone(profile.phone || "");
    }
  }, [profile]);

  useEffect(() => {
    if (!clientsSheetOpen) {
      const timer = setTimeout(() => {
        setClientSearchQuery("");
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [clientsSheetOpen]);

  useEffect(() => {
    if (!addressesSheetOpen) {
      const timer = setTimeout(() => setAddressesView("list"), 300);
      return () => clearTimeout(timer);
    }
  }, [addressesSheetOpen]);

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client deleted", variant: "success" });
    },
  });

  const deleteDriverMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/drivers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver deleted", variant: "success" });
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: async (address: InsertAddress) => {
      const res = await apiRequest("POST", "/api/addresses", address);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setAddressesView("list");
      resetAddressForm();
      toast({ title: "Address added successfully", variant: "success" });
    },
  });

  const updateAddressMutation = useMutation({
    mutationFn: async ({ id, address }: { id: string; address: InsertAddress }) => {
      const res = await apiRequest("PUT", `/api/addresses/${id}`, address);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setAddressesView("list");
      resetAddressForm();
      toast({ title: "Address updated successfully", variant: "success" });
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/addresses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      toast({ title: "Address deleted", variant: "success" });
    },
  });

  const updatePricingMutation = useMutation({
    mutationFn: async (data: { weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number; tollHandling: string }) => {
      const res = await apiRequest("PUT", "/api/pricing", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing"] });
      setPricingSheetOpen(false);
      toast({ title: "Pricing updated successfully", variant: "success" });
    },
  });

  const updateBidPricingMutation = useMutation({
    mutationFn: async (data: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number }) => {
      const res = await apiRequest("PUT", "/api/bid-pricing", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bid-pricing"] });
      setBidPricingSheetOpen(false);
      toast({ title: "Bid pricing updated successfully", variant: "success" });
    },
  });

  const updateBrandingMutation = useMutation({
    mutationFn: async (data: Partial<InvoiceBranding>) => {
      const res = await apiRequest("PUT", "/api/invoice-branding", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoice-branding"] });
      setBrandingSheetOpen(false);
      toast({ title: "Invoice branding updated successfully", variant: "success" });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: InsertUserProfile) => {
      const res = await apiRequest("PUT", "/api/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      setProfileSheetOpen(false);
      setIsCardFlipped(false);
      toast({ title: "Profile updated", variant: "success" });
    },
  });

  const resetAllMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/reset-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pricing"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setWeeklyRate("0");
      setHourlyDrivingRate("0");
      setHourlyWaitingRate("0");
      setPricePerStop("0");
      setRoundTripPercent("50");
      toast({ title: "All data has been reset", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to reset data", variant: "destructive" });
    },
  });

  

  const resetAddressForm = () => {
    setAddressName("");
    setAddressValue("");
    setAddressIcon("other");
    setEditingAddress(null);
  };

  const openAddClient = () => {
    setEditingClient(null);
    setCreateClientSheetOpen(true);
  };

  const openEditClient = (client: Client) => {
    setEditingClient(client);
    setCreateClientSheetOpen(true);
  };

  const openAddDriver = () => {
    setEditingDriver(null);
    setDriverPrefillUser(null);
    setCreateDriverSheetOpen(true);
  };

  const openEditDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setCreateDriverSheetOpen(true);
  };

  const openAddAddress = () => {
    resetAddressForm();
    setAddressesView("form");
  };

  const openEditAddress = (address: Address) => {
    setEditingAddress(address);
    setAddressName(address.name);
    setAddressValue(address.address);
    setAddressIcon(address.icon);
    setAddressesView("form");
  };

  

  const handleSaveAddress = () => {
    if (!addressName.trim() || !addressValue.trim()) return;
    const addressData = { name: addressName.trim(), address: addressValue.trim(), icon: addressIcon };
    if (editingAddress) {
      updateAddressMutation.mutate({ id: editingAddress.id, address: addressData });
    } else {
      createAddressMutation.mutate(addressData);
    }
  };

  const getAddressIcon = (iconId: string) => {
    switch (iconId) {
      case "home": return <FaHome className="h-5 w-5" />;
      case "school": return <FaSchool className="h-5 w-5" />;
      case "synagogue": return <FaChurch className="h-5 w-5" />;
      case "restaurant": return <FaUtensils className="h-5 w-5" />;
      case "store": return <FaStore className="h-5 w-5" />;
      case "office": return <FaBuilding className="h-5 w-5" />;
      case "park": return <FaTree className="h-5 w-5" />;
      case "hospital": return <FaHospital className="h-5 w-5" />;
      default: return <FaMapMarkerAlt className="h-5 w-5" />;
    }
  };

  const handleSavePricing = () => {
    updatePricingMutation.mutate({
      weeklyRate: parseFloat(weeklyRate) || 0,
      hourlyDrivingRate: parseFloat(hourlyDrivingRate) || 0,
      hourlyWaitingRate: parseFloat(hourlyWaitingRate) || 0,
      pricePerStop: parseFloat(pricePerStop) || 0,
      roundTripPercent: parseFloat(roundTripPercent) || 50,
      tollHandling,
      reimburseTolls,
    });
  };

  const handleSaveBidPricing = () => {
    updateBidPricingMutation.mutate({
      hourlyDrivingRate: parseFloat(bidHourlyDrivingRate) || 0,
      hourlyWaitingRate: parseFloat(bidHourlyWaitingRate) || 0,
      pricePerStop: parseFloat(bidPricePerStop) || 0,
      roundTripPercent: parseFloat(bidRoundTripPercent) || 50,
      reimburseTolls: bidReimburseTolls,
    });
  };

  const handleSaveBranding = () => {
    updateBrandingMutation.mutate({
      companyName: companyName || null,
      companyAddress: companyAddress || null,
      companyLogoUrl: companyLogoUrl || null,
      primaryColor: primaryColor || null,
      contactEmail: contactEmail || null,
      phoneNumber: phoneNumber || null,
      taxId: taxId || null,
      paymentDetails: paymentDetails || null,
      invoiceNote: invoiceNote || null,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({ title: "Image too large", description: "Please select an image under 2MB", variant: "destructive" });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCompanyLogoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearLogo = () => {
    setCompanyLogoUrl("");
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }
  };

  const getThemeLabel = () => {
    if (theme === "auto") return `Auto (${resolvedTheme})`;
    return theme === "dark" ? "Dark" : "Light";
  };

  

  const handleAddressesBack = () => {
    resetAddressForm();
    setAddressesView("list");
  };

  const profileName = profile?.firstName && profile?.lastName 
    ? `${profile.firstName} ${profile.lastName}` 
    : user?.fullName || "";
  const profileInitials = profileName
    ? profileName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <div className="min-h-screen bg-background pb-24">
      <input
        ref={profilePhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleProfilePhotoUpload}
        data-testid="input-settings-photo"
      />

      <div className={cn(
        "sticky top-0 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-5 pt-14 pb-2 border-b transition-[border-color] duration-200",
        isHeaderStuck ? "border-border" : "border-transparent"
      )}>
        <h1 className="text-[28px] font-bold tracking-tight" data-testid="text-settings-title">Settings</h1>
      </div>

      {/* ── Flip Profile Card ─────────────────────────── */}
      <div className="px-5 pt-4 pb-3">
        <div style={{ perspective: "1200px" }}>
          <div
            className="relative w-full"
            style={{
              transformStyle: "preserve-3d",
              transform: isCardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              minHeight: isCardFlipped ? "360px" : "118px",
              transition: "transform 0.55s cubic-bezier(0.4,0,0.2,1), min-height 0.28s ease",
            }}
          >
            {/* FRONT face */}
            <Card
              className="rounded-[20px] p-5 w-full cursor-pointer absolute inset-0"
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
              onClick={() => setIsCardFlipped(true)}
              data-testid="button-flip-profile-card"
            >
              <div className="flex items-center gap-5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isOnline) {
                      toast({ title: "Photo upload requires a connection", variant: "destructive" });
                      return;
                    }
                    if (profile?.profilePhotoUrl) setPhotoActionSheetOpen(true);
                    else profilePhotoInputRef.current?.click();
                  }}
                  className="relative shrink-0"
                  disabled={isUploadingProfilePhoto}
                  data-testid="button-change-profile-photo"
                >
                  <div className="w-[72px] h-[72px] rounded-full bg-foreground flex items-center justify-center overflow-hidden">
                    {profile?.profilePhotoUrl ? (
                      <img src={profile.profilePhotoUrl} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-background">{profileInitials}</span>
                    )}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                    <Camera className="w-3 h-3 text-primary-foreground" />
                  </div>
                  {isUploadingProfilePhoto && (
                    <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-lg font-bold truncate" data-testid="text-profile-name">
                      {profileName || "Tap to set up profile"}
                    </p>
                    <Pencil className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {profile?.email || user?.email || ""}
                  </p>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <div className="border-b border-border pb-1">
                    <p className="text-base font-bold" data-testid="text-stat-routes">{allRoutes.length}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Routes</p>
                  </div>
                  <div>
                    <p className="text-base font-bold" data-testid="text-stat-trips">{rideHistoryData.length}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Trips</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* BACK face — edit profile form */}
            <Card
              className="rounded-[20px] p-5 w-full absolute inset-0"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-base font-semibold">Edit Profile</p>
                <button
                  onClick={() => setIsCardFlipped(false)}
                  className="w-7 h-7 rounded-full bg-muted flex items-center justify-center"
                  data-testid="button-close-profile-flip"
                >
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <ActionInput
                  placeholder="First name"
                  value={profileFirstName}
                  onChange={(e) => setProfileFirstName(e.target.value)}
                  data-testid="input-profile-first-name-flip"
                />
                <ActionInput
                  placeholder="Last name"
                  value={profileLastName}
                  onChange={(e) => setProfileLastName(e.target.value)}
                  data-testid="input-profile-last-name-flip"
                />
              </div>
              <div className="mb-2">
                <ActionInput
                  type="email"
                  placeholder="Email address"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  data-testid="input-profile-email-flip"
                />
              </div>
              <div className="mb-3">
                <ActionInput
                  type="tel"
                  placeholder="Phone number"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  data-testid="input-profile-phone-flip"
                />
              </div>
              <ActionButton
                variant="dark"
                onClick={() => {
                  updateProfileMutation.mutate({
                    firstName: profileFirstName,
                    lastName: profileLastName,
                    email: profileEmail,
                    phone: profilePhone,
                    profilePhotoUrl: profile?.profilePhotoUrl || null,
                  });
                }}
                loading={updateProfileMutation.isPending}
                disabled={!profileFirstName || !profileLastName || !profileEmail}
                data-testid="button-save-profile-flip"
              >
                Save Profile
              </ActionButton>
            </Card>
          </div>
        </div>
      </div>

      {/* ── Content below card (fades out when card is flipped) ── */}
      <div
        className="transition-opacity duration-300"
        style={{ opacity: isCardFlipped ? 0 : 1, pointerEvents: isCardFlipped ? "none" : "auto" }}
      >

      {/* ── People Tiles ───────────────────────────────── */}
      <div className="px-5 pb-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setClientsSheetOpen(true)}
            className="flex flex-col items-start gap-3 p-4 rounded-[20px] bg-card border border-border hover-elevate transition-all"
            data-testid="setting-clients"
          >
            <div className="w-10 h-10 rounded-[12px] bg-blue-500/10 flex items-center justify-center">
              <FaUsers className="w-5 h-5 text-blue-500" />
            </div>
            <div className="text-left">
              <p className="text-[15px] font-semibold leading-tight">Clients</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {clients.length === 0 ? "None added" : `${clients.length} total`}
              </p>
            </div>
          </button>

          <button
            onClick={() => setDriversSheetOpen(true)}
            className="flex flex-col items-start gap-3 p-4 rounded-[20px] bg-card border border-border hover-elevate transition-all"
            data-testid="setting-drivers"
          >
            <div className="w-10 h-10 rounded-[12px] bg-blue-500/10 flex items-center justify-center">
              <FaIdCard className="w-5 h-5 text-blue-500" />
            </div>
            <div className="text-left">
              <p className="text-[15px] font-semibold leading-tight">Drivers</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {drivers.length === 0 ? "None added" : `${drivers.length} total`}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* ── Settings Menu ──────────────────────────────── */}
      <div className="px-5 space-y-1">
        <button
          onClick={() => setPricingHubSheetOpen(true)}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="setting-pricing"
        >
          <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
            <FaDollarSign className="w-4 h-4 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium">Pricing</span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>

        <button
          onClick={() => setBrandingSheetOpen(true)}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="setting-branding"
        >
          <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
            <FaFileInvoiceDollar className="w-4 h-4 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium">Invoice Settings</span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>

        <button
          onClick={() => setRouteSettingsSheetOpen(true)}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="setting-route-settings"
        >
          <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium">Route Settings</span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>

        <button
          onClick={() => setSystemSheetOpen(true)}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="setting-system"
        >
          <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
            <Settings2 className="w-4 h-4 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium">System Settings</span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>
      </div>

      {/* ── Danger Zone ────────────────────────────────── */}
      <div className="px-5 pt-6 space-y-1">
        <div className="border-t border-border mb-3" />
        <button
          onClick={logout}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="button-logout"
        >
          <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
            <FaSignOutAlt className="w-4 h-4 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium">Log out</span>
        </button>

        <button
          onClick={() => setShowResetConfirm(true)}
          className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
          data-testid="button-reset-all"
        >
          <div className="w-9 h-9 rounded-[12px] bg-destructive/10 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-destructive" strokeWidth={2} />
          </div>
          <span className="flex-1 text-left text-[15px] font-medium text-destructive">Reset All Data</span>
        </button>
      </div>

      </div>{/* end fade wrapper */}

      {/* ── System Settings Sheet ───────────────────────── */}
      <Sheet open={systemSheetOpen} onOpenChange={setSystemSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="pb-2">
            <SheetTitle className="pr-8 text-left">System Settings</SheetTitle>
          </SheetHeader>
          <div className="space-y-1 pb-[env(safe-area-inset-bottom,16px)]">
            {/* Appearance */}
            <div className="py-2">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
                  <FaPalette className="w-4 h-4 text-muted-foreground" />
                </div>
                <span className="flex-1 text-[15px] font-medium">Appearance</span>
                <span className="text-sm text-muted-foreground">{getThemeLabel()}</span>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-1">
                <button
                  type="button"
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-[14px] border-2 transition-all ${
                    theme === "light" ? "border-foreground bg-foreground/5" : "border-border"
                  }`}
                  onClick={() => setTheme("light")}
                  data-testid="theme-light"
                >
                  <Sun className="h-5 w-5" />
                  <span className="text-xs font-medium">Light</span>
                </button>
                <button
                  type="button"
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-[14px] border-2 transition-all ${
                    theme === "dark" ? "border-foreground bg-foreground/5" : "border-border"
                  }`}
                  onClick={() => setTheme("dark")}
                  data-testid="theme-dark"
                >
                  <Moon className="h-5 w-5" />
                  <span className="text-xs font-medium">Dark</span>
                </button>
                <button
                  type="button"
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-[14px] border-2 transition-all ${
                    theme === "auto" ? "border-foreground bg-foreground/5" : "border-border"
                  }`}
                  onClick={() => setTheme("auto")}
                  data-testid="theme-auto"
                >
                  <Monitor className="h-5 w-5" />
                  <span className="text-xs font-medium">Auto</span>
                </button>
              </div>
            </div>

          </div>
        </SheetContent>
      </Sheet>

      {/* ── Pricing Hub Sheet ───────────────────────────── */}
      <Sheet open={pricingHubSheetOpen} onOpenChange={setPricingHubSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="pb-2">
            <SheetTitle className="pr-8 text-left">Pricing</SheetTitle>
          </SheetHeader>
          <div className="space-y-1 pb-[env(safe-area-inset-bottom,16px)]">
            <button
              onClick={() => { setPricingHubSheetOpen(false); setTimeout(() => setPricingSheetOpen(true), 200); }}
              className="w-full flex items-start gap-4 py-3 hover-elevate transition-colors"
              data-testid="setting-general-pricing"
            >
              <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0 mt-0.5">
                <FaDollarSign className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-[15px] font-medium leading-tight">General Pricing</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-snug">Controls what you charge your clients — hourly rates, stops, and round-trip pricing</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-1" />
            </button>

            <div className="border-t border-border ml-[52px]" />

            <button
              onClick={() => { setPricingHubSheetOpen(false); setTimeout(() => setBidPricingSheetOpen(true), 200); }}
              className="w-full flex items-start gap-4 py-3 hover-elevate transition-colors"
              data-testid="setting-bid-pricing"
            >
              <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0 mt-0.5">
                <FaDollarSign className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-[15px] font-medium leading-tight">Bid Pricing</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-snug">Sets the baseline rates used when calculating driver bids on open routes</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-1" />
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Route Settings Sheet ────────────────────────── */}
      <Sheet open={routeSettingsSheetOpen} onOpenChange={setRouteSettingsSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="pb-2">
            <SheetTitle className="pr-8 text-left">Route Settings</SheetTitle>
          </SheetHeader>
          <div className="space-y-1 pb-[env(safe-area-inset-bottom,16px)]">
            <button
              onClick={() => { setRouteSettingsSheetOpen(false); setTimeout(() => setAddressesSheetOpen(true), 200); }}
              className="w-full flex items-center gap-4 py-3 hover-elevate transition-colors"
              data-testid="setting-addresses"
            >
              <div className="w-9 h-9 rounded-[12px] bg-muted flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-[15px] font-medium leading-tight">Saved Addresses</p>
                <p className="text-xs text-muted-foreground mt-0.5">Quick-fill locations for route creation</p>
              </div>
              {savedAddresses.length > 0 && (
                <span className="text-sm text-muted-foreground mr-1">{savedAddresses.length}</span>
              )}
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={clientsSheetOpen} onOpenChange={setClientsSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="flex-1 flex flex-col overflow-hidden">
              <SheetHeader className="pb-2 shrink-0">
                <SheetTitle className="pr-8 text-left">Manage Clients</SheetTitle>
                <SheetDescription className="text-left">Add and manage clients for your routes</SheetDescription>
              </SheetHeader>
              <div className="pb-3 shrink-0">
                <div className="relative">
                  <ActionInput
                    icon={<Search className="h-5 w-5" />}
                    value={clientSearchQuery}
                    onChange={(e) => setClientSearchQuery(e.target.value)}
                    placeholder="Search your clients..."
                    data-testid="input-search-clients"
                  />
                  {clientSearchQuery && (
                    <button
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-muted flex items-center justify-center"
                      onClick={() => setClientSearchQuery("")}
                      data-testid="button-clear-client-search"
                    >
                      <X className="h-3 w-3 text-muted-foreground" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-3 pb-8 px-1 -mx-1">
                {clients.length === 0 ? (
                  <div className="text-center py-12">
                    <FaUsers className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No clients added yet</p>
                    <p className="text-sm text-muted-foreground/70">Tap the button below to get started</p>
                  </div>
                ) : (
                  (() => {
                    const filtered = clientSearchQuery.trim()
                      ? clients.filter((c) => c.name.toLowerCase().includes(clientSearchQuery.toLowerCase()) || (c.phone && c.phone.includes(clientSearchQuery)))
                      : clients;
                    return filtered.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No clients match your search</p>
                      </div>
                    ) : (
                      filtered.map((client) => {
                        const offset = swipeOffsets[client.id] || 0;
                        const progress = Math.min(Math.abs(offset) / 100, 1);
                        const isSwiping = swipingItemId === client.id;
                        return (
                          <div
                            key={client.id}
                            className="relative overflow-hidden rounded-[20px]"
                            style={{ touchAction: "pan-y" }}
                            onTouchStart={(e) => handleSwipeStart(e, client.id)}
                            onTouchMove={(e) => handleSwipeMove(e, client.id)}
                            onTouchEnd={() => handleClientSwipeEnd(client)}
                            data-testid={`swipeable-client-${client.id}`}
                          >
                            {offset < 0 && (
                              <div
                                className="absolute inset-0 flex items-center justify-end pr-6 rounded-[20px]"
                                style={{ backgroundColor: `rgba(239, 68, 68, ${0.15 + progress * 0.25})` }}
                              >
                                <div className="flex items-center gap-2" style={{ opacity: 0.4 + progress * 0.6 }}>
                                  <span className="font-bold text-red-700 dark:text-red-400 text-sm">Delete</span>
                                  <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                                    <Trash2 className="h-5 w-5 text-white" />
                                  </div>
                                </div>
                              </div>
                            )}
                            <div
                              style={{
                                transform: `translateX(${offset}px)`,
                                transition: isSwiping ? "none" : "transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
                                willChange: isSwiping ? "transform" : "auto",
                              }}
                            >
                              <Card
                                className="p-4 flex items-center gap-3 cursor-pointer rounded-[20px]"
                                onClick={() => {
                                  if (!swipeStartRef.current.didSwipe) openEditClient(client);
                                }}
                                data-testid={`card-client-${client.id}`}
                              >
                                <div 
                                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0"
                                  style={{ backgroundColor: client.color }}
                                >
                                  {client.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium truncate">{client.name}</p>
                                  {client.phone && (
                                    <p className="text-sm text-muted-foreground truncate">{client.phone}</p>
                                  )}
                                </div>
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                              </Card>
                            </div>
                          </div>
                        );
                      })
                    );
                  })()
                )}
              </div>
              <div className="shrink-0 pt-3 pb-[env(safe-area-inset-bottom,8px)]">
                <ActionButton variant="dark" onClick={openAddClient} data-testid="button-add-client">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Client
                </ActionButton>
              </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={driversSheetOpen} onOpenChange={(open) => { setDriversSheetOpen(open); if (!open) { setDriverSearchQuery(""); setDriverSearchResults([]); } }}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="flex-1 flex flex-col overflow-hidden">
              <SheetHeader className="pb-2 shrink-0">
                <SheetTitle className="pr-8 text-left">Manage Drivers</SheetTitle>
                <SheetDescription className="text-left">Add and manage drivers for your routes</SheetDescription>
              </SheetHeader>
              <div className="shrink-0 pb-3">
                <ActionInput
                  icon={<Search className="h-5 w-5" />}
                  value={driverSearchQuery}
                  onChange={(e) => setDriverSearchQuery(e.target.value)}
                  placeholder="Search by name or phone..."
                  data-testid="input-search-drivers"
                />
                {isSearchingDrivers && (
                  <p className="text-sm text-muted-foreground mt-2">Searching...</p>
                )}
                {driverSearchResults.length > 0 && (
                  <div className="space-y-1 mt-2">
                    {driverSearchResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        className="w-full text-left p-3 border border-border rounded-[16px] hover-elevate flex items-center gap-3"
                        onClick={() => handleDriverSearchSelect(user)}
                        data-testid={`search-result-driver-${user.id}`}
                      >
                        <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                          style={{ backgroundColor: generatePastelColor(user.fullName) }}>
                          {user.profilePhotoUrl ? (
                            <img src={user.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-gray-700 text-xs font-bold">
                              {user.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{user.fullName}</p>
                          <p className="text-xs text-muted-foreground">{user.phone}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-3 pb-8 px-1 -mx-1">
                {drivers.length === 0 ? (
                  <div className="text-center py-12">
                    <FaIdCard className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No drivers added yet</p>
                    <p className="text-sm text-muted-foreground/70">Tap Add to get started</p>
                  </div>
                ) : (
                  drivers.map((driver) => {
                    const offset = swipeOffsets[driver.id] || 0;
                    const progress = Math.min(Math.abs(offset) / 100, 1);
                    const isSwiping = swipingItemId === driver.id;
                    return (
                      <div
                        key={driver.id}
                        className="relative overflow-hidden rounded-[20px]"
                        style={{ touchAction: "pan-y" }}
                        onTouchStart={(e) => handleSwipeStart(e, driver.id)}
                        onTouchMove={(e) => handleSwipeMove(e, driver.id)}
                        onTouchEnd={() => handleDriverSwipeEnd(driver)}
                        data-testid={`swipeable-driver-${driver.id}`}
                      >
                        {offset < 0 && (
                          <div
                            className="absolute inset-0 flex items-center justify-end pr-6 rounded-[20px]"
                            style={{ backgroundColor: `rgba(239, 68, 68, ${0.15 + progress * 0.25})` }}
                          >
                            <div className="flex items-center gap-2" style={{ opacity: 0.4 + progress * 0.6 }}>
                              <span className="font-bold text-red-700 dark:text-red-400 text-sm">Delete</span>
                              <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-white" />
                              </div>
                            </div>
                          </div>
                        )}
                        <div
                          style={{
                            transform: `translateX(${offset}px)`,
                            transition: isSwiping ? "none" : "transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
                            willChange: isSwiping ? "transform" : "auto",
                          }}
                        >
                          <Card
                            className="p-4 flex items-center gap-3 cursor-pointer rounded-[20px]"
                            onClick={() => {
                              if (!swipeStartRef.current.didSwipe) openEditDriver(driver);
                            }}
                            data-testid={`card-driver-${driver.id}`}
                          >
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                              style={{ backgroundColor: (driver as any).profilePhotoUrl ? undefined : generatePastelColor(driver.name) }}
                            >
                              {(driver as any).profilePhotoUrl ? (
                                <img src={(driver as any).profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-gray-700 text-sm font-bold">
                                  {driver.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-medium block">{driver.name}</span>
                              {driver.phone && (
                                <span className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {driver.phone}
                                </span>
                              )}
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                          </Card>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="shrink-0 pt-3 pb-[env(safe-area-inset-bottom,8px)]">
                <ActionButton variant="dark" onClick={openAddDriver} data-testid="button-add-driver">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Driver
                </ActionButton>
              </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={!!driverMatchConfirmUser}
        onOpenChange={(open) => { if (!open) setDriverMatchConfirmUser(null); }}
        title="Is this the driver?"
        description={driverMatchConfirmUser ? `We found "${driverMatchConfirmUser.fullName}" (${driverMatchConfirmUser.phone}). Would you like to add them as a driver?` : ""}
        confirmLabel="Yes, add this driver"
        cancelLabel="No, cancel"
        onConfirm={handleConfirmDriverMatch}
        onCancel={() => setDriverMatchConfirmUser(null)}
        data-testid-confirm="button-confirm-driver-match"
        data-testid-cancel="button-cancel-driver-match"
      />

      <Sheet open={addressesSheetOpen} onOpenChange={setAddressesSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="relative flex-1 overflow-hidden">
            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                addressesView === "list" 
                  ? "translate-x-0 opacity-100" 
                  : "-translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={addressesView !== "list"}
              {...(addressesView !== "list" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-4 shrink-0">
                <SheetTitle className="pr-8 text-left">Saved Addresses</SheetTitle>
                <SheetDescription className="text-left">Save addresses for quick selection</SheetDescription>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-3 pb-8 px-1 -mx-1">
                {savedAddresses.length === 0 ? (
                  <div className="text-center py-12">
                    <FaMapMarkerAlt className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No addresses saved yet</p>
                    <p className="text-sm text-muted-foreground/70">Tap the button below to get started</p>
                  </div>
                ) : (
                  savedAddresses.map((addr) => (
                    <Card key={addr.id} className="p-4 flex items-center gap-3 cursor-pointer rounded-[20px]" onClick={() => openEditAddress(addr)} data-testid={`card-address-${addr.id}`}>
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        {getAddressIcon(addr.icon)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-medium block">{addr.name}</span>
                        <span className="text-sm text-muted-foreground line-clamp-1">{addr.address}</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </Card>
                  ))
                )}
              </div>
              <div className="shrink-0 pt-3 pb-[env(safe-area-inset-bottom,8px)]">
                <ActionButton variant="dark" onClick={openAddAddress} data-testid="button-add-address">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Address
                </ActionButton>
              </div>
            </div>

            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                addressesView === "form" 
                  ? "translate-x-0 opacity-100" 
                  : "translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={addressesView !== "form"}
              {...(addressesView !== "form" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={handleAddressesBack} data-testid="button-back-addresses">
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <SheetTitle className="text-left">{editingAddress ? "Edit Address" : "Add Address"}</SheetTitle>
                </div>
                <SheetDescription className="text-left">
                  {editingAddress ? "Update the address details" : "Save an address to quickly select when creating routes"}
                </SheetDescription>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="addressName">Name</Label>
                    <ActionInput
                      id="addressName"
                      value={addressName}
                      onChange={(e) => setAddressName(e.target.value)}
                      placeholder="e.g. Home, School, Synagogue"
                      data-testid="input-address-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressValue">Address</Label>
                    <ActionInput
                      id="addressValue"
                      value={addressValue}
                      onChange={(e) => setAddressValue(e.target.value)}
                      placeholder="Enter full address"
                      data-testid="input-address-value"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Icon</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {ADDRESS_ICONS.map((iconOption) => (
                        <button
                          key={iconOption.id}
                          type="button"
                          className={`flex items-center gap-2 p-3 rounded-lg border transition-all ${
                            addressIcon === iconOption.id 
                              ? "border-primary bg-primary/10 text-primary" 
                              : "border-border hover:border-primary/50"
                          }`}
                          onClick={() => setAddressIcon(iconOption.id)}
                          data-testid={`icon-${iconOption.id}`}
                        >
                          {getAddressIcon(iconOption.id)}
                          <span className="text-sm">{iconOption.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={handleAddressesBack} data-testid="button-cancel-address">
                      Cancel
                    </ActionButton>
                    <ActionButton 
                      variant="dark"
                      fullWidth={false}
                      className="flex-1"
                      onClick={handleSaveAddress}
                      loading={createAddressMutation.isPending || updateAddressMutation.isPending}
                      disabled={!addressName.trim() || !addressValue.trim()}
                      data-testid="button-save-address"
                    >
                      Save
                    </ActionButton>
                  </div>
                  {editingAddress && (
                    <div className="pt-6 border-t border-border mt-6">
                      <ActionButton
                        variant="outline"
                        className="border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                        onClick={() => setAddressToDelete(editingAddress)}
                        data-testid="button-delete-address-form"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Address
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={pricingSheetOpen} onOpenChange={setPricingSheetOpen}>
        <SheetContent 
          side="bottom" 
          className="rounded-t-3xl flex flex-col max-h-[85vh]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader className="pb-4 shrink-0">
            <SheetTitle className="pr-8 text-left">Pricing Settings</SheetTitle>
            <SheetDescription className="text-left">Configure rates for recurring and one-time routes</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="weeklyRate">Weekly Rate (Recurring Routes)</Label>
                <ActionInput
                  id="weeklyRate"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={weeklyRate}
                  onChange={(e) => setWeeklyRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-weekly-rate"
                />
                <p className="text-sm text-muted-foreground">Amount charged per week for recurring routes</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hourlyDrivingRate">Hourly Driving Rate</Label>
                <ActionInput
                  id="hourlyDrivingRate"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={hourlyDrivingRate}
                  onChange={(e) => setHourlyDrivingRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-hourly-driving-rate"
                />
                <p className="text-sm text-muted-foreground">Amount charged per hour while driving</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hourlyWaitingRate">Hourly Waiting Rate</Label>
                <ActionInput
                  id="hourlyWaitingRate"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={hourlyWaitingRate}
                  onChange={(e) => setHourlyWaitingRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-hourly-waiting-rate"
                />
                <p className="text-sm text-muted-foreground">Amount charged per hour while waiting at stops</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pricePerStop">Price Per Stop</Label>
                <ActionInput
                  id="pricePerStop"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={pricePerStop}
                  onChange={(e) => setPricePerStop(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-price-per-stop"
                />
                <p className="text-sm text-muted-foreground">Fixed amount charged for each stop on a route</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="roundTripPercent">Round-Trip Add-on (%)</Label>
                <ActionInput
                  id="roundTripPercent"
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={roundTripPercent}
                  onChange={(e) => setRoundTripPercent(e.target.value)}
                  placeholder="50"
                  data-testid="input-round-trip-percent"
                />
                <p className="text-sm text-muted-foreground">Percentage of driving cost added for round-trip return</p>
              </div>

              <div className="space-y-2">
                <Label>Toll Handling</Label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-muted rounded-xl">
                  {([
                    { value: "driver_absorbs", label: "Driver Pays" },
                    { value: "include", label: "Add to Price" },
                    { value: "passthrough", label: "Separate Line" },
                  ] as const).map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTollHandling(value)}
                      data-testid={`button-toll-${value}`}
                      className={cn(
                        "rounded-lg py-2 px-1 text-xs font-medium transition-all",
                        tollHandling === value
                          ? "bg-background shadow-sm text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {tollHandling === "include"
                    ? "Estimated toll cost is added to the route price automatically"
                    : tollHandling === "driver_absorbs"
                    ? "Driver covers tolls from their own earnings (not charged to client)"
                    : "Tolls shown as a separate line item on the invoice"}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Toll Reimbursement</Label>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                  <div className="flex-1 pr-3">
                    <p className="text-sm font-medium">Reimburse tolls to drivers</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      When enabled, toll costs are added to driver pay on route completion
                    </p>
                  </div>
                  <Switch
                    checked={reimburseTolls}
                    onCheckedChange={setReimburseTolls}
                    data-testid="switch-reimburse-tolls"
                  />
                </div>
              </div>

              <ActionButton 
                variant="dark"
                onClick={handleSavePricing} 
                loading={updatePricingMutation.isPending}
                data-testid="button-save-pricing"
              >
                Save Pricing
              </ActionButton>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={bidPricingSheetOpen} onOpenChange={setBidPricingSheetOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl flex flex-col max-h-[85vh]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader className="pb-4 shrink-0">
            <SheetTitle className="pr-8 text-left">Bid Pricing</SheetTitle>
            <SheetDescription className="text-left">Rates used to project bid prices shown to drivers</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="bidHourlyDrivingRate">Hourly Driving Rate</Label>
                <ActionInput
                  id="bidHourlyDrivingRate"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={bidHourlyDrivingRate}
                  onChange={(e) => setBidHourlyDrivingRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-bid-hourly-driving-rate"
                />
                <p className="text-sm text-muted-foreground">Used to project the bid price based on drive time</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bidHourlyWaitingRate">Hourly Waiting Rate</Label>
                <ActionInput
                  id="bidHourlyWaitingRate"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={bidHourlyWaitingRate}
                  onChange={(e) => setBidHourlyWaitingRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-bid-hourly-waiting-rate"
                />
                <p className="text-sm text-muted-foreground">Rate used to estimate waiting costs in the projection</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bidPricePerStop">Price Per Stop</Label>
                <ActionInput
                  id="bidPricePerStop"
                  type="number"
                  step="0.01"
                  min="0"
                  icon={<FaDollarSign className="h-4 w-4" />}
                  value={bidPricePerStop}
                  onChange={(e) => setBidPricePerStop(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-bid-price-per-stop"
                />
                <p className="text-sm text-muted-foreground">Fixed amount added per stop in the projection</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bidRoundTripPercent">Round-Trip Add-on (%)</Label>
                <ActionInput
                  id="bidRoundTripPercent"
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={bidRoundTripPercent}
                  onChange={(e) => setBidRoundTripPercent(e.target.value)}
                  placeholder="50"
                  data-testid="input-bid-round-trip-percent"
                />
                <p className="text-sm text-muted-foreground">Percentage of driving cost added for round-trip return leg</p>
              </div>
              <div className="space-y-2">
                <Label>Toll Reimbursement</Label>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                  <div className="flex-1 pr-3">
                    <p className="text-sm font-medium">Reimburse tolls to drivers</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Add toll costs to driver pay for bid routes
                    </p>
                  </div>
                  <Switch
                    checked={bidReimburseTolls}
                    onCheckedChange={setBidReimburseTolls}
                    data-testid="switch-bid-reimburse-tolls"
                  />
                </div>
              </div>
              <ActionButton
                variant="dark"
                onClick={handleSaveBidPricing}
                loading={updateBidPricingMutation.isPending}
                data-testid="button-save-bid-pricing"
              >
                Save Bid Pricing
              </ActionButton>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={brandingSheetOpen} onOpenChange={setBrandingSheetOpen}>
        <SheetContent 
          side="bottom" 
          className="h-[85vh] rounded-t-3xl flex flex-col"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader className="pb-4 shrink-0">
            <SheetTitle className="pr-8 text-left">Invoice Branding</SheetTitle>
            <SheetDescription className="text-left">Customize your invoice appearance. All fields are optional.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Company Logo</Label>
                <div className="flex items-start gap-4">
                  {companyLogoUrl ? (
                    <div className="relative">
                      <img 
                        src={companyLogoUrl} 
                        alt="Company logo" 
                        className="w-20 h-20 rounded-lg object-contain bg-muted border"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute -top-4 -right-4 h-11 w-11"
                        onClick={clearLogo}
                        data-testid="button-clear-logo"
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="w-20 h-20 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-1 hover:border-primary/50 transition-colors"
                      data-testid="button-upload-logo"
                    >
                      <Upload className="h-5 w-5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Upload</span>
                    </button>
                  )}
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    data-testid="input-logo-file"
                  />
                  <div className="flex-1 text-sm text-muted-foreground">
                    <p>Max 2MB. PNG or JPG recommended.</p>
                    <p>Will appear at the top of invoices.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <ActionInput
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your company or business name"
                  data-testid="input-company-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyAddress">Company Address</Label>
                <Textarea
                  id="companyAddress"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  placeholder="Street address, city, state, ZIP"
                  className="min-h-[80px] resize-none"
                  data-testid="input-company-address"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="color"
                      id="primaryColor"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="absolute inset-0 w-12 h-12 opacity-0 cursor-pointer"
                      data-testid="input-primary-color"
                    />
                    <div 
                      className="w-12 h-12 rounded-lg border-2 border-border"
                      style={{ backgroundColor: primaryColor }}
                    />
                  </div>
                  <ActionInput
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#3B82F6"
                    className="font-mono"
                  />
                </div>
                <p className="text-sm text-muted-foreground">Used for headers and accents on invoices</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactEmail">Contact Email</Label>
                <ActionInput
                  id="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="billing@example.com"
                  data-testid="input-contact-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <ActionInput
                  id="phoneNumber"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="(555) 123-4567"
                  data-testid="input-phone-number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="taxId">Tax ID / VAT Number</Label>
                <ActionInput
                  id="taxId"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="XX-XXXXXXX"
                  data-testid="input-tax-id"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentDetails">Zelle / Payment Details</Label>
                <Textarea
                  id="paymentDetails"
                  value={paymentDetails}
                  onChange={(e) => setPaymentDetails(e.target.value)}
                  placeholder="Zelle: email@example.com&#10;Bank: Account details&#10;Venmo: @username"
                  className="min-h-[80px] resize-none"
                  data-testid="input-payment-details"
                />
                <p className="text-sm text-muted-foreground">Payment instructions shown on invoice</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="invoiceNote">Default Invoice Note</Label>
                <Textarea
                  id="invoiceNote"
                  value={invoiceNote}
                  onChange={(e) => setInvoiceNote(e.target.value)}
                  placeholder="Thank you for your business! Payment is due within 30 days."
                  className="min-h-[80px] resize-none"
                  data-testid="input-invoice-note"
                />
                <p className="text-sm text-muted-foreground">Thank you message or terms at the bottom of invoices</p>
              </div>

              <ActionButton 
                variant="dark"
                onClick={handleSaveBranding} 
                loading={updateBrandingMutation.isPending}
                data-testid="button-save-branding"
              >
                Save Branding
              </ActionButton>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={profileSheetOpen} onOpenChange={setProfileSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-[20px] overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="text-left pb-4 border-b mb-4">
            <SheetTitle className="text-xl font-bold">My Profile</SheetTitle>
            <SheetDescription>
              Your contact information for route assignments
            </SheetDescription>
          </SheetHeader>
          <div className="pb-safe">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="profileFirstName">First Name</Label>
                  <ActionInput
                    id="profileFirstName"
                    value={profileFirstName}
                    onChange={(e) => setProfileFirstName(e.target.value)}
                    placeholder="John"
                    data-testid="input-profile-first-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profileLastName">Last Name</Label>
                  <ActionInput
                    id="profileLastName"
                    value={profileLastName}
                    onChange={(e) => setProfileLastName(e.target.value)}
                    placeholder="Doe"
                    data-testid="input-profile-last-name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profileEmail">Email Address</Label>
                <ActionInput
                  id="profileEmail"
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  placeholder="john@example.com"
                  data-testid="input-profile-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profilePhone">Phone Number</Label>
                <ActionInput
                  id="profilePhone"
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  data-testid="input-profile-phone"
                />
              </div>

              <ActionButton 
                variant="dark"
                onClick={() => {
                  updateProfileMutation.mutate({
                    firstName: profileFirstName,
                    lastName: profileLastName,
                    email: profileEmail,
                    phone: profilePhone,
                    profilePhotoUrl: profile?.profilePhotoUrl || null,
                  });
                }} 
                loading={updateProfileMutation.isPending}
                disabled={!profileFirstName || !profileLastName || !profileEmail}
                data-testid="button-save-profile"
              >
                Save Profile
              </ActionButton>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={showResetConfirm}
        onOpenChange={setShowResetConfirm}
        title="Are you absolutely sure?"
        description="This will permanently delete all your data including clients, drivers, routes, pricing settings, and ride history. This action cannot be undone."
        confirmLabel={resetAllMutation.isPending ? "Resetting..." : "Yes, Delete Everything"}
        onConfirm={() => resetAllMutation.mutate()}
        variant="destructive"
        loading={resetAllMutation.isPending}
        data-testid-confirm="button-confirm-reset"
        data-testid-cancel="button-cancel-reset"
      />

      <ConfirmSheet
        open={!!driverToDelete}
        onOpenChange={(open) => { if (!open) setDriverToDelete(null); }}
        title="Delete this driver?"
        description={driverToDelete ? `"${driverToDelete.name}" will be permanently removed from your drivers list.` : ""}
        confirmLabel="Delete"
        onConfirm={() => {
          if (driverToDelete) {
            deleteDriverMutation.mutate(driverToDelete.id);
            setDriverToDelete(null);
          }
        }}
        variant="destructive"
        loading={deleteDriverMutation.isPending}
        data-testid-confirm="button-confirm-delete-driver"
        data-testid-cancel="button-cancel-delete-driver"
      />

      <ConfirmSheet
        open={!!clientToDelete}
        onOpenChange={(open) => { if (!open) setClientToDelete(null); }}
        title="Delete this client?"
        description={clientToDelete ? `"${clientToDelete.name}" will be permanently removed from your clients list.` : ""}
        confirmLabel="Delete"
        onConfirm={() => {
          if (clientToDelete) {
            deleteClientMutation.mutate(clientToDelete.id);
            setClientToDelete(null);
          }
        }}
        variant="destructive"
        loading={deleteClientMutation.isPending}
        data-testid-confirm="button-confirm-delete-client"
        data-testid-cancel="button-cancel-delete-client"
      />

      <ConfirmSheet
        open={!!addressToDelete}
        onOpenChange={(open) => { if (!open) setAddressToDelete(null); }}
        title="Delete this address?"
        description={addressToDelete ? `"${addressToDelete.name}" will be permanently removed from your saved addresses.` : ""}
        confirmLabel="Delete"
        onConfirm={() => {
          if (addressToDelete) {
            deleteAddressMutation.mutate(addressToDelete.id);
            setAddressToDelete(null);
            if (addressesView === "form") {
              resetAddressForm();
              setAddressesView("list");
            }
          }
        }}
        variant="destructive"
        loading={deleteAddressMutation.isPending}
        data-testid-confirm="button-confirm-delete-address"
        data-testid-cancel="button-cancel-delete-address"
      />

      <CreateClientSheet
        open={createClientSheetOpen}
        onOpenChange={setCreateClientSheetOpen}
        editingClient={editingClient}
        clientCount={clients.length}
      />

      <CreateDriverSheet
        open={createDriverSheetOpen}
        onOpenChange={setCreateDriverSheetOpen}
        editingDriver={editingDriver}
        prefillUser={driverPrefillUser}
      />

      <ConfirmSheet
        open={photoActionSheetOpen}
        onOpenChange={setPhotoActionSheetOpen}
        title="Profile Photo"
        description="Change or remove your profile photo"
        confirmLabel="Remove Photo"
        cancelLabel="Change Photo"
        onConfirm={handleRemoveProfilePhoto}
        onCancel={() => {
          setPhotoActionSheetOpen(false);
          if (isOnline) {
            setTimeout(() => profilePhotoInputRef.current?.click(), 300);
          } else {
            setTimeout(() => toast({ title: "Photo upload requires a connection", variant: "destructive" }), 300);
          }
        }}
        variant="destructive"
        loading={isRemovingPhoto}
        data-testid-confirm="button-remove-photo"
        data-testid-cancel="button-change-photo"
      />
    </div>
  );
}
