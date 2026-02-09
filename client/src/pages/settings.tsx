import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/auth-context";
import { Client, Driver, Address, InsertClient, InsertDriver, InsertAddress, CLIENT_COLORS, ADDRESS_ICONS, InvoiceBranding, UserProfile, InsertUserProfile, generatePastelColor } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Users, Car, DollarSign, Plus, Trash2, Phone, AlertTriangle, MapPin, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Sun, Moon, Monitor, ChevronRight, ChevronLeft, FileText, Upload, X, User, Mail, LogOut, CheckCircle2 } from "lucide-react";
import { ConfirmSheet } from "@/components/confirm-sheet";

type SheetView = "list" | "form";

export default function SettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { user, logout } = useAuth();
  
  const [clientsSheetOpen, setClientsSheetOpen] = useState(false);
  const [driversSheetOpen, setDriversSheetOpen] = useState(false);
  const [addressesSheetOpen, setAddressesSheetOpen] = useState(false);
  const [pricingSheetOpen, setPricingSheetOpen] = useState(false);
  const [brandingSheetOpen, setBrandingSheetOpen] = useState(false);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  const logoInputRef = useRef<HTMLInputElement>(null);
  
  const [clientsView, setClientsView] = useState<SheetView>("list");
  const [driversView, setDriversView] = useState<SheetView>("list");
  const [addressesView, setAddressesView] = useState<SheetView>("list");
  
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  
  const [clientName, setClientName] = useState("");
  const [clientColor, setClientColor] = useState(CLIENT_COLORS[0]);
  const [clientPhone, setClientPhone] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [weeklyRate, setWeeklyRate] = useState("0");
  const [hourlyDrivingRate, setHourlyDrivingRate] = useState("0");
  const [hourlyWaitingRate, setHourlyWaitingRate] = useState("0");
  const [pricePerStop, setPricePerStop] = useState("0");
  const [roundTripPercent, setRoundTripPercent] = useState("50");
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
  
  const [matchedUser, setMatchedUser] = useState<{ id: string; fullName: string; phone: string } | null>(null);
  const [isLookingUpPhone, setIsLookingUpPhone] = useState(false);

  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);

  const [driverSearchQuery, setDriverSearchQuery] = useState("");
  const [driverSearchResults, setDriverSearchResults] = useState<{ id: string; fullName: string; phone: string }[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);

  const [clientSearchQuery, setClientSearchQuery] = useState("");

  const [swipeOffsets, setSwipeOffsets] = useState<Record<string, number>>({});
  const [swipingItemId, setSwipingItemId] = useState<string | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; isHorizontal: boolean | null; didSwipe: boolean }>({ x: 0, y: 0, isHorizontal: null, didSwipe: false });

  // Debounced phone lookup for driver linking
  useEffect(() => {
    if (!driverPhone.trim() || driverPhone.length < 3) {
      setMatchedUser(null);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsLookingUpPhone(true);
      try {
        const res = await fetch(`/api/users/lookup-by-phone?phone=${encodeURIComponent(driverPhone.trim())}`);
        const data = await res.json();
        setMatchedUser(data.user || null);
      } catch (error) {
        setMatchedUser(null);
      }
      setIsLookingUpPhone(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, [driverPhone]);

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

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number }>({
    queryKey: ["/api/pricing"],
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

  useEffect(() => {
    if (pricing) {
      setWeeklyRate(pricing.weeklyRate.toString());
      setHourlyDrivingRate(pricing.hourlyDrivingRate.toString());
      setHourlyWaitingRate(pricing.hourlyWaitingRate.toString());
      setPricePerStop(pricing.pricePerStop.toString());
      setRoundTripPercent(pricing.roundTripPercent.toString());
    }
  }, [pricing]);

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
        setClientsView("list");
        setClientSearchQuery("");
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [clientsSheetOpen]);

  useEffect(() => {
    if (!driversSheetOpen) {
      const timer = setTimeout(() => {
        setDriversView("list");
        setDriverSearchQuery("");
        setDriverSearchResults([]);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [driversSheetOpen]);

  useEffect(() => {
    if (!addressesSheetOpen) {
      const timer = setTimeout(() => setAddressesView("list"), 300);
      return () => clearTimeout(timer);
    }
  }, [addressesSheetOpen]);

  const createClientMutation = useMutation({
    mutationFn: async (client: InsertClient) => {
      const res = await apiRequest("POST", "/api/clients", client);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setClientsView("list");
      resetClientForm();
      toast({ title: "Client added successfully", variant: "success" });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, client }: { id: string; client: InsertClient }) => {
      const res = await apiRequest("PUT", `/api/clients/${id}`, client);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setClientsView("list");
      resetClientForm();
      toast({ title: "Client updated successfully", variant: "success" });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client deleted", variant: "success" });
    },
  });

  const createDriverMutation = useMutation({
    mutationFn: async (driver: InsertDriver) => {
      const res = await apiRequest("POST", "/api/drivers", driver);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setDriversView("list");
      resetDriverForm();
      toast({ title: "Driver added successfully", variant: "success" });
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: InsertDriver }) => {
      const res = await apiRequest("PUT", `/api/drivers/${id}`, driver);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setDriversView("list");
      resetDriverForm();
      toast({ title: "Driver updated successfully", variant: "success" });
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
    mutationFn: async (data: { weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number }) => {
      const res = await apiRequest("PUT", "/api/pricing", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing"] });
      setPricingSheetOpen(false);
      toast({ title: "Pricing updated successfully", variant: "success" });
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
      toast({ title: "Profile updated successfully", variant: "success" });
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

  const resetClientForm = () => {
    setClientName("");
    setClientColor(CLIENT_COLORS[clients.length % CLIENT_COLORS.length] || CLIENT_COLORS[0]);
    setClientPhone("");
    setEditingClient(null);
  };

  const resetDriverForm = () => {
    setDriverName("");
    setDriverPhone("");
    setEditingDriver(null);
    setMatchedUser(null);
  };

  const resetAddressForm = () => {
    setAddressName("");
    setAddressValue("");
    setAddressIcon("other");
    setEditingAddress(null);
  };

  const openAddClient = () => {
    resetClientForm();
    setClientColor(CLIENT_COLORS[clients.length % CLIENT_COLORS.length] || CLIENT_COLORS[0]);
    setClientsView("form");
  };

  const openEditClient = (client: Client) => {
    setEditingClient(client);
    setClientName(client.name);
    setClientColor(client.color);
    setClientPhone(client.phone || "");
    setClientsView("form");
  };

  const openAddDriver = () => {
    resetDriverForm();
    setDriversView("form");
  };

  const openEditDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setDriverName(driver.name);
    setDriverPhone(driver.phone);
    setDriversView("form");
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

  const handleSaveClient = () => {
    if (!clientName.trim()) return;
    const clientData = { name: clientName.trim(), color: clientColor, phone: clientPhone.trim() };
    if (editingClient) {
      updateClientMutation.mutate({ id: editingClient.id, client: clientData });
    } else {
      createClientMutation.mutate(clientData);
    }
  };

  const handleSaveDriver = () => {
    if (!driverName.trim()) return;
    const driverData: InsertDriver = { 
      name: driverName.trim(), 
      phone: driverPhone.trim(),
      userId: matchedUser?.id || null
    };
    if (editingDriver) {
      updateDriverMutation.mutate({ id: editingDriver.id, driver: driverData });
    } else {
      createDriverMutation.mutate(driverData);
    }
  };
  
  const useMatchedUserName = () => {
    if (matchedUser) {
      setDriverName(matchedUser.fullName);
    }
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
      case "home": return <Home className="h-5 w-5" />;
      case "school": return <School className="h-5 w-5" />;
      case "synagogue": return <Church className="h-5 w-5" />;
      case "restaurant": return <UtensilsCrossed className="h-5 w-5" />;
      case "store": return <Store className="h-5 w-5" />;
      case "office": return <Building2 className="h-5 w-5" />;
      case "park": return <Trees className="h-5 w-5" />;
      case "hospital": return <Hospital className="h-5 w-5" />;
      default: return <MapPin className="h-5 w-5" />;
    }
  };

  const handleSavePricing = () => {
    updatePricingMutation.mutate({
      weeklyRate: parseFloat(weeklyRate) || 0,
      hourlyDrivingRate: parseFloat(hourlyDrivingRate) || 0,
      hourlyWaitingRate: parseFloat(hourlyWaitingRate) || 0,
      pricePerStop: parseFloat(pricePerStop) || 0,
      roundTripPercent: parseFloat(roundTripPercent) || 50,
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

  const handleClientsBack = () => {
    resetClientForm();
    setClientsView("list");
  };

  const handleDriversBack = () => {
    resetDriverForm();
    setDriversView("list");
  };

  const handleAddressesBack = () => {
    resetAddressForm();
    setAddressesView("list");
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="px-4 py-4">
          <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>
        </div>
      </header>

      <div className="p-4 space-y-6">
        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Profile
          </h2>
          <Card className="divide-y divide-border">
            <button
              onClick={() => setProfileSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-profile"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-purple-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">My Profile</p>
                  <p className="text-sm text-muted-foreground">
                    {profile?.firstName && profile?.lastName 
                      ? `${profile.firstName} ${profile.lastName}`
                      : "Set up your profile"}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </Card>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Manage
          </h2>
          <Card className="divide-y divide-border">
            <button
              onClick={() => setClientsSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-clients"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-blue-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Clients</p>
                  <p className="text-sm text-muted-foreground">
                    {clients.length === 0 ? "No clients added" : `${clients.length} client${clients.length !== 1 ? "s" : ""}`}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => setDriversSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-drivers"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Car className="h-5 w-5 text-green-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Drivers</p>
                  <p className="text-sm text-muted-foreground">
                    {drivers.length === 0 ? "No drivers added" : `${drivers.length} driver${drivers.length !== 1 ? "s" : ""}`}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => setAddressesSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-addresses"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-orange-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Saved Addresses</p>
                  <p className="text-sm text-muted-foreground">
                    {savedAddresses.length === 0 ? "No addresses saved" : `${savedAddresses.length} address${savedAddresses.length !== 1 ? "es" : ""}`}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => setPricingSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-pricing"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <DollarSign className="h-5 w-5 text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Pricing</p>
                  <p className="text-sm text-muted-foreground">
                    ${pricing?.weeklyRate || 0}/week, ${pricing?.hourlyDrivingRate || 0}/hr driving
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => setBrandingSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-branding"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-indigo-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Invoice Branding</p>
                  <p className="text-sm text-muted-foreground">
                    {branding?.companyName || "Not configured"}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </Card>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Appearance
          </h2>
          <Card className="p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center">
                {theme === "dark" ? <Moon className="h-5 w-5 text-purple-500" /> : <Sun className="h-5 w-5 text-purple-500" />}
              </div>
              <div>
                <p className="font-medium">Theme</p>
                <p className="text-sm text-muted-foreground">{getThemeLabel()}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                  theme === "light" 
                    ? "border-primary bg-primary/10" 
                    : "border-border hover:border-primary/50"
                }`}
                onClick={() => setTheme("light")}
                data-testid="theme-light"
              >
                <Sun className="h-5 w-5" />
                <span className="text-xs font-medium">Light</span>
              </button>
              <button
                type="button"
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                  theme === "dark" 
                    ? "border-primary bg-primary/10" 
                    : "border-border hover:border-primary/50"
                }`}
                onClick={() => setTheme("dark")}
                data-testid="theme-dark"
              >
                <Moon className="h-5 w-5" />
                <span className="text-xs font-medium">Dark</span>
              </button>
              <button
                type="button"
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                  theme === "auto" 
                    ? "border-primary bg-primary/10" 
                    : "border-border hover:border-primary/50"
                }`}
                onClick={() => setTheme("auto")}
                data-testid="theme-auto"
              >
                <Monitor className="h-5 w-5" />
                <span className="text-xs font-medium">Auto</span>
              </button>
            </div>
          </Card>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Account
          </h2>
          <Card className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gray-500/10 flex items-center justify-center">
                  <LogOut className="h-5 w-5 text-gray-500" />
                </div>
                <div>
                  <p className="font-medium">Log Out</p>
                  <p className="text-sm text-muted-foreground">
                    {user?.fullName || user?.email || user?.phone || "Signed in"}
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={logout}
                data-testid="button-logout"
              >
                Log Out
              </Button>
            </div>
          </Card>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            Danger Zone
          </h2>
          <Card className="p-4 border-destructive/30">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="font-medium">Reset All Data</p>
                  <p className="text-sm text-muted-foreground">Delete everything</p>
                </div>
              </div>
              <Button variant="destructive" size="sm" onClick={() => setShowResetConfirm(true)} data-testid="button-reset-all">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </section>
      </div>

      <Sheet open={clientsSheetOpen} onOpenChange={setClientsSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
          <div className="relative flex-1 overflow-hidden">
            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                clientsView === "list" 
                  ? "translate-x-0 opacity-100" 
                  : "-translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={clientsView !== "list"}
              {...(clientsView !== "list" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-2 shrink-0">
                <SheetTitle className="pr-8 text-left">Manage Clients</SheetTitle>
                <SheetDescription className="text-left">Add and manage clients for your routes</SheetDescription>
              </SheetHeader>
              <div className="pb-3 shrink-0">
                <div className="relative">
                  <ActionInput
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
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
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

            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                clientsView === "form" 
                  ? "translate-x-0 opacity-100" 
                  : "translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={clientsView !== "form"}
              {...(clientsView !== "form" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={handleClientsBack} data-testid="button-back-clients">
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <SheetTitle className="text-left">{editingClient ? "Edit Client" : "Add Client"}</SheetTitle>
                </div>
                <SheetDescription className="text-left">
                  {editingClient ? "Update the client's information" : "Add a new client to quickly select when creating routes"}
                </SheetDescription>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Name</Label>
                    <ActionInput
                      id="clientName"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Enter client's name"
                      data-testid="input-client-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientPhone">Phone (optional)</Label>
                    <ActionInput
                      id="clientPhone"
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="Enter phone number"
                      data-testid="input-client-phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <div className="flex gap-2 flex-wrap items-center">
                      {CLIENT_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          aria-label={`Select color ${color}`}
                          className={`w-10 h-10 rounded-full transition-all ${
                            clientColor === color ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => setClientColor(color)}
                          data-testid={`color-${color}`}
                        />
                      ))}
                      <div className="relative">
                        <input
                          type="color"
                          value={clientColor}
                          onChange={(e) => setClientColor(e.target.value)}
                          className="absolute inset-0 w-10 h-10 opacity-0 cursor-pointer"
                          data-testid="color-picker"
                        />
                        <div 
                          className={`w-10 h-10 rounded-full border-2 border-dashed border-muted-foreground flex items-center justify-center transition-all ${
                            !CLIENT_COLORS.includes(clientColor) ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                          }`}
                          style={{ backgroundColor: !CLIENT_COLORS.includes(clientColor) ? clientColor : 'transparent' }}
                        >
                          {CLIENT_COLORS.includes(clientColor) && <span className="text-xs text-muted-foreground">+</span>}
                        </div>
                      </div>
                    </div>
                    {!CLIENT_COLORS.includes(clientColor) && (
                      <p className="text-xs text-muted-foreground">Custom color: {clientColor}</p>
                    )}
                  </div>
                  <div className="flex gap-3 pt-4">
                    <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={handleClientsBack} data-testid="button-cancel-client">
                      Cancel
                    </ActionButton>
                    <ActionButton 
                      variant="dark"
                      fullWidth={false}
                      className="flex-1"
                      onClick={handleSaveClient} 
                      loading={createClientMutation.isPending || updateClientMutation.isPending}
                      disabled={!clientName.trim()}
                      data-testid="button-save-client"
                    >
                      Save
                    </ActionButton>
                  </div>
                  {editingClient && (
                    <div className="pt-6 border-t border-border mt-6">
                      <ActionButton
                        variant="outline"
                        className="border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                        onClick={() => setClientToDelete(editingClient)}
                        data-testid="button-delete-client-form"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Client
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={driversSheetOpen} onOpenChange={setDriversSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
          <div className="relative flex-1 overflow-hidden">
            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                driversView === "list" 
                  ? "translate-x-0 opacity-100" 
                  : "-translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={driversView !== "list"}
              {...(driversView !== "list" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-2 shrink-0">
                <SheetTitle className="pr-8 text-left">Manage Drivers</SheetTitle>
                <SheetDescription className="text-left">Add and manage drivers for your routes</SheetDescription>
              </SheetHeader>
              <div className="pb-3 shrink-0">
                <div className="relative">
                  <ActionInput
                    value={driverSearchQuery}
                    onChange={(e) => setDriverSearchQuery(e.target.value)}
                    placeholder="Search users by name or phone..."
                    data-testid="input-search-drivers"
                  />
                  {driverSearchQuery && (
                    <button
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-muted flex items-center justify-center"
                      onClick={() => { setDriverSearchQuery(""); setDriverSearchResults([]); }}
                      data-testid="button-clear-driver-search"
                    >
                      <X className="h-3 w-3 text-muted-foreground" />
                    </button>
                  )}
                </div>
                {driverSearchQuery.length >= 2 && (
                  <div className="mt-2 space-y-1">
                    {isSearchingDrivers ? (
                      <p className="text-sm text-muted-foreground px-1">Searching...</p>
                    ) : driverSearchResults.length > 0 ? (
                      driverSearchResults.map((u) => (
                        <button
                          key={u.id}
                          className="w-full flex items-center gap-3 p-3 rounded-lg border border-border text-left"
                          onClick={() => {
                            setDriverName(u.fullName);
                            setDriverPhone(u.phone || "");
                            setMatchedUser(u);
                            setDriverSearchQuery("");
                            setDriverSearchResults([]);
                            setDriversView("form");
                          }}
                          data-testid={`search-result-user-${u.id}`}
                        >
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                            style={{ backgroundColor: generatePastelColor(u.fullName) }}
                          >
                            <span className="text-gray-700 text-xs font-bold">
                              {u.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm truncate">{u.fullName}</p>
                            {u.phone && <p className="text-xs text-muted-foreground">{u.phone}</p>}
                          </div>
                          <Plus className="h-4 w-4 text-muted-foreground shrink-0" />
                        </button>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground px-1">No users found</p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-3 pb-8 px-1 -mx-1">
                {drivers.length === 0 ? (
                  <div className="text-center py-12">
                    <Car className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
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
                              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                              style={{ backgroundColor: generatePastelColor(driver.name) }}
                            >
                              <span className="text-gray-700 text-sm font-bold">
                                {driver.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                              </span>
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

            <div 
              className={`absolute inset-0 flex flex-col transition-all duration-300 ease-out ${
                driversView === "form" 
                  ? "translate-x-0 opacity-100" 
                  : "translate-x-full opacity-0 pointer-events-none"
              }`}
              aria-hidden={driversView !== "form"}
              {...(driversView !== "form" ? { inert: "" } : {})}
            >
              <SheetHeader className="pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={handleDriversBack} data-testid="button-back-drivers">
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <SheetTitle className="text-left">{editingDriver ? "Edit Driver" : "Add Driver"}</SheetTitle>
                </div>
                <SheetDescription className="text-left">
                  {editingDriver ? "Update the driver's information" : "Add a new driver to assign to routes"}
                </SheetDescription>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="driverName">Name</Label>
                    <ActionInput
                      id="driverName"
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="Enter driver's name"
                      data-testid="input-driver-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="driverPhone">Phone (optional)</Label>
                    <ActionInput
                      id="driverPhone"
                      type="tel"
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                      placeholder="Enter phone number"
                      data-testid="input-driver-phone"
                    />
                    {/* Driver match indicator */}
                    {isLookingUpPhone && driverPhone.length >= 3 && (
                      <p className="text-sm text-muted-foreground">Checking...</p>
                    )}
                    {matchedUser && !isLookingUpPhone && (
                      <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span className="text-sm font-medium">Driver found in system!</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Registered as: {matchedUser.fullName}
                        </p>
                        {matchedUser.fullName !== driverName.trim() && driverName.trim() && (
                          <button 
                            type="button"
                            className="text-sm underline mt-1 text-green-600 dark:text-green-400"
                            onClick={useMatchedUserName}
                            data-testid="button-use-matched-name"
                          >
                            Use "{matchedUser.fullName}" as name
                          </button>
                        )}
                      </div>
                    )}
                    {!matchedUser && !isLookingUpPhone && driverPhone.length >= 3 && (
                      <p className="text-sm text-muted-foreground">
                        No registered user found with this phone number
                      </p>
                    )}
                  </div>
                  <div className="flex gap-3 pt-4">
                    <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={handleDriversBack} data-testid="button-cancel-driver">
                      Cancel
                    </ActionButton>
                    <ActionButton 
                      variant="dark"
                      fullWidth={false}
                      className="flex-1"
                      onClick={handleSaveDriver}
                      loading={createDriverMutation.isPending || updateDriverMutation.isPending}
                      disabled={!driverName.trim()}
                      data-testid="button-save-driver"
                    >
                      Save
                    </ActionButton>
                  </div>
                  {editingDriver && (
                    <div className="pt-6 border-t border-border mt-6">
                      <ActionButton
                        variant="outline"
                        className="border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                        onClick={() => setDriverToDelete(editingDriver)}
                        data-testid="button-delete-driver-form"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Driver
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={addressesSheetOpen} onOpenChange={setAddressesSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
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
                    <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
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
                  icon={<DollarSign className="h-4 w-4" />}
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
                  icon={<DollarSign className="h-4 w-4" />}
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
                  icon={<DollarSign className="h-4 w-4" />}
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
                  icon={<DollarSign className="h-4 w-4" />}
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
        <SheetContent side="bottom" className="h-[85vh] rounded-t-[20px] overflow-y-auto">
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
            if (driversView === "form") {
              resetDriverForm();
              setDriversView("list");
            }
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
            if (clientsView === "form") {
              resetClientForm();
              setClientsView("list");
            }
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
    </div>
  );
}
