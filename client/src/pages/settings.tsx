import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/theme-provider";
import { Kid, Driver, Address, InsertKid, InsertDriver, InsertAddress, KID_COLORS, ADDRESS_ICONS } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Users, Car, DollarSign, Plus, Pencil, Trash2, Phone, AlertTriangle, MapPin, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Sun, Moon, Monitor, ChevronRight } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function SettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme, resolvedTheme } = useTheme();
  
  const [kidsSheetOpen, setKidsSheetOpen] = useState(false);
  const [driversSheetOpen, setDriversSheetOpen] = useState(false);
  const [addressesSheetOpen, setAddressesSheetOpen] = useState(false);
  const [pricingSheetOpen, setPricingSheetOpen] = useState(false);
  
  const [kidDialogOpen, setKidDialogOpen] = useState(false);
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  
  const [editingKid, setEditingKid] = useState<Kid | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  
  const [kidName, setKidName] = useState("");
  const [kidColor, setKidColor] = useState(KID_COLORS[0]);
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [weeklyRate, setWeeklyRate] = useState("0");
  const [hourlyRate, setHourlyRate] = useState("0");
  const [addressName, setAddressName] = useState("");
  const [addressValue, setAddressValue] = useState("");
  const [addressIcon, setAddressIcon] = useState("other");

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyRate: number }>({
    queryKey: ["/api/pricing"],
  });

  const { data: savedAddresses = [] } = useQuery<Address[]>({
    queryKey: ["/api/addresses"],
  });

  useEffect(() => {
    if (pricing) {
      setWeeklyRate(pricing.weeklyRate.toString());
      setHourlyRate(pricing.hourlyRate.toString());
    }
  }, [pricing]);

  const createKidMutation = useMutation({
    mutationFn: async (kid: InsertKid) => {
      const res = await apiRequest("POST", "/api/kids", kid);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
      setKidDialogOpen(false);
      resetKidForm();
      toast({ title: "Kid added successfully" });
    },
  });

  const updateKidMutation = useMutation({
    mutationFn: async ({ id, kid }: { id: string; kid: InsertKid }) => {
      const res = await apiRequest("PUT", `/api/kids/${id}`, kid);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
      setKidDialogOpen(false);
      resetKidForm();
      toast({ title: "Kid updated successfully" });
    },
  });

  const deleteKidMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/kids/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
      toast({ title: "Kid deleted" });
    },
  });

  const createDriverMutation = useMutation({
    mutationFn: async (driver: InsertDriver) => {
      const res = await apiRequest("POST", "/api/drivers", driver);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setDriverDialogOpen(false);
      resetDriverForm();
      toast({ title: "Driver added successfully" });
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: InsertDriver }) => {
      const res = await apiRequest("PUT", `/api/drivers/${id}`, driver);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setDriverDialogOpen(false);
      resetDriverForm();
      toast({ title: "Driver updated successfully" });
    },
  });

  const deleteDriverMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/drivers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver deleted" });
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: async (address: InsertAddress) => {
      const res = await apiRequest("POST", "/api/addresses", address);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setAddressDialogOpen(false);
      resetAddressForm();
      toast({ title: "Address added successfully" });
    },
  });

  const updateAddressMutation = useMutation({
    mutationFn: async ({ id, address }: { id: string; address: InsertAddress }) => {
      const res = await apiRequest("PUT", `/api/addresses/${id}`, address);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setAddressDialogOpen(false);
      resetAddressForm();
      toast({ title: "Address updated successfully" });
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/addresses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      toast({ title: "Address deleted" });
    },
  });

  const updatePricingMutation = useMutation({
    mutationFn: async (data: { weeklyRate: number; hourlyRate: number }) => {
      const res = await apiRequest("PUT", "/api/pricing", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing"] });
      setPricingSheetOpen(false);
      toast({ title: "Pricing updated successfully" });
    },
  });

  const resetAllMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/reset-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pricing"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/addresses"] });
      setWeeklyRate("0");
      setHourlyRate("0");
      toast({ title: "All data has been reset" });
    },
    onError: () => {
      toast({ title: "Failed to reset data", variant: "destructive" });
    },
  });

  const resetKidForm = () => {
    setKidName("");
    setKidColor(KID_COLORS[kids.length % KID_COLORS.length] || KID_COLORS[0]);
    setEditingKid(null);
  };

  const resetDriverForm = () => {
    setDriverName("");
    setDriverPhone("");
    setEditingDriver(null);
  };

  const resetAddressForm = () => {
    setAddressName("");
    setAddressValue("");
    setAddressIcon("other");
    setEditingAddress(null);
  };

  const openAddKid = () => {
    resetKidForm();
    setKidColor(KID_COLORS[kids.length % KID_COLORS.length] || KID_COLORS[0]);
    setKidDialogOpen(true);
  };

  const openEditKid = (kid: Kid) => {
    setEditingKid(kid);
    setKidName(kid.name);
    setKidColor(kid.color);
    setKidDialogOpen(true);
  };

  const openAddDriver = () => {
    resetDriverForm();
    setDriverDialogOpen(true);
  };

  const openEditDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setDriverName(driver.name);
    setDriverPhone(driver.phone);
    setDriverDialogOpen(true);
  };

  const openAddAddress = () => {
    resetAddressForm();
    setAddressDialogOpen(true);
  };

  const openEditAddress = (address: Address) => {
    setEditingAddress(address);
    setAddressName(address.name);
    setAddressValue(address.address);
    setAddressIcon(address.icon);
    setAddressDialogOpen(true);
  };

  const handleSaveKid = () => {
    if (!kidName.trim()) return;
    const kidData = { name: kidName.trim(), color: kidColor };
    if (editingKid) {
      updateKidMutation.mutate({ id: editingKid.id, kid: kidData });
    } else {
      createKidMutation.mutate(kidData);
    }
  };

  const handleSaveDriver = () => {
    if (!driverName.trim()) return;
    const driverData = { name: driverName.trim(), phone: driverPhone.trim() };
    if (editingDriver) {
      updateDriverMutation.mutate({ id: editingDriver.id, driver: driverData });
    } else {
      createDriverMutation.mutate(driverData);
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
      hourlyRate: parseFloat(hourlyRate) || 0,
    });
  };

  const getThemeLabel = () => {
    if (theme === "auto") return `Auto (${resolvedTheme})`;
    return theme === "dark" ? "Dark" : "Light";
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
            Manage
          </h2>
          <Card className="divide-y divide-border">
            <button
              onClick={() => setKidsSheetOpen(true)}
              className="w-full flex items-center justify-between p-4 hover-elevate transition-colors"
              data-testid="setting-kids"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-blue-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Kids</p>
                  <p className="text-sm text-muted-foreground">
                    {kids.length === 0 ? "No kids added" : `${kids.length} kid${kids.length !== 1 ? "s" : ""}`}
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
                    ${pricing?.weeklyRate || 0}/week, ${pricing?.hourlyRate || 0}/hr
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
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" data-testid="button-reset-all">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete all your data including kids, drivers, routes, pricing settings, and ride history. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-testid="button-cancel-reset">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => resetAllMutation.mutate()}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      disabled={resetAllMutation.isPending}
                      data-testid="button-confirm-reset"
                    >
                      {resetAllMutation.isPending ? "Resetting..." : "Yes, Delete Everything"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Card>
        </section>
      </div>

      <Sheet open={kidsSheetOpen} onOpenChange={setKidsSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle className="pr-8 text-left">Manage Kids</SheetTitle>
            <div className="flex items-center justify-between gap-4">
              <SheetDescription className="text-left flex-1">Add and manage kids for your routes</SheetDescription>
              <Button onClick={openAddKid} size="sm" className="shrink-0" data-testid="button-add-kid">
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
          </SheetHeader>
          <div className="overflow-y-auto flex-1 space-y-3 pb-8">
            {kids.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No kids added yet</p>
                <p className="text-sm text-muted-foreground/70">Tap Add to get started</p>
              </div>
            ) : (
              kids.map((kid) => (
                <Card key={kid.id} className="p-4 flex items-center justify-between" data-testid={`card-kid-${kid.id}`}>
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: kid.color }}
                    >
                      {kid.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium">{kid.name}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditKid(kid)} data-testid={`button-edit-kid-${kid.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteKidMutation.mutate(kid.id)} data-testid={`button-delete-kid-${kid.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={driversSheetOpen} onOpenChange={setDriversSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle className="pr-8 text-left">Manage Drivers</SheetTitle>
            <div className="flex items-center justify-between gap-4">
              <SheetDescription className="text-left flex-1">Add and manage drivers for your routes</SheetDescription>
              <Button onClick={openAddDriver} size="sm" className="shrink-0" data-testid="button-add-driver">
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
          </SheetHeader>
          <div className="overflow-y-auto flex-1 space-y-3 pb-8">
            {drivers.length === 0 ? (
              <div className="text-center py-12">
                <Car className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No drivers added yet</p>
                <p className="text-sm text-muted-foreground/70">Tap Add to get started</p>
              </div>
            ) : (
              drivers.map((driver) => (
                <Card key={driver.id} className="p-4 flex items-center justify-between" data-testid={`card-driver-${driver.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Car className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <span className="font-medium block">{driver.name}</span>
                      {driver.phone && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {driver.phone}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditDriver(driver)} data-testid={`button-edit-driver-${driver.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteDriverMutation.mutate(driver.id)} data-testid={`button-delete-driver-${driver.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={addressesSheetOpen} onOpenChange={setAddressesSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle className="pr-8 text-left">Saved Addresses</SheetTitle>
            <div className="flex items-center justify-between gap-4">
              <SheetDescription className="text-left flex-1">Save addresses for quick selection</SheetDescription>
              <Button onClick={openAddAddress} size="sm" className="shrink-0" data-testid="button-add-address">
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
          </SheetHeader>
          <div className="overflow-y-auto flex-1 space-y-3 pb-8">
            {savedAddresses.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No addresses saved yet</p>
                <p className="text-sm text-muted-foreground/70">Tap Add to get started</p>
              </div>
            ) : (
              savedAddresses.map((addr) => (
                <Card key={addr.id} className="p-4 flex items-center justify-between" data-testid={`card-address-${addr.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      {getAddressIcon(addr.icon)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-medium block">{addr.name}</span>
                      <span className="text-sm text-muted-foreground line-clamp-1">{addr.address}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEditAddress(addr)} data-testid={`button-edit-address-${addr.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteAddressMutation.mutate(addr.id)} data-testid={`button-delete-address-${addr.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={pricingSheetOpen} onOpenChange={setPricingSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle className="pr-8 text-left">Pricing Settings</SheetTitle>
            <SheetDescription className="text-left">Configure rates for recurring and one-time routes</SheetDescription>
          </SheetHeader>
          <div className="space-y-6 pb-8">
            <div className="space-y-2">
              <Label htmlFor="weeklyRate">Weekly Rate (Recurring Routes)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="weeklyRate"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-9 h-12"
                  value={weeklyRate}
                  onChange={(e) => setWeeklyRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-weekly-rate"
                />
              </div>
              <p className="text-sm text-muted-foreground">Amount charged per week for recurring routes</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hourlyRate">Hourly Rate (One-Time Routes)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="hourlyRate"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-9 h-12"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-hourly-rate"
                />
              </div>
              <p className="text-sm text-muted-foreground">Amount charged per hour for one-time routes with timer</p>
            </div>

            <Button 
              onClick={handleSavePricing} 
              className="w-full h-12"
              disabled={updatePricingMutation.isPending}
              data-testid="button-save-pricing"
            >
              {updatePricingMutation.isPending ? "Saving..." : "Save Pricing"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={kidDialogOpen} onOpenChange={setKidDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingKid ? "Edit Kid" : "Add Kid"}</DialogTitle>
            <DialogDescription>
              {editingKid ? "Update the kid's information" : "Add a new kid to quickly select when creating routes"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="kidName">Name</Label>
              <Input
                id="kidName"
                value={kidName}
                onChange={(e) => setKidName(e.target.value)}
                placeholder="Enter kid's name"
                className="h-12"
                data-testid="input-kid-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex gap-2 flex-wrap items-center">
                {KID_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-10 h-10 rounded-full transition-all ${
                      kidColor === color ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setKidColor(color)}
                    data-testid={`color-${color}`}
                  />
                ))}
                <div className="relative">
                  <input
                    type="color"
                    value={kidColor}
                    onChange={(e) => setKidColor(e.target.value)}
                    className="absolute inset-0 w-10 h-10 opacity-0 cursor-pointer"
                    data-testid="color-picker"
                  />
                  <div 
                    className={`w-10 h-10 rounded-full border-2 border-dashed border-muted-foreground flex items-center justify-center transition-all ${
                      !KID_COLORS.includes(kidColor) ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                    }`}
                    style={{ backgroundColor: !KID_COLORS.includes(kidColor) ? kidColor : 'transparent' }}
                  >
                    {KID_COLORS.includes(kidColor) && <span className="text-xs text-muted-foreground">+</span>}
                  </div>
                </div>
              </div>
              {!KID_COLORS.includes(kidColor) && (
                <p className="text-xs text-muted-foreground">Custom color: {kidColor}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKidDialogOpen(false)} data-testid="button-cancel-kid">
              Cancel
            </Button>
            <Button 
              onClick={handleSaveKid} 
              disabled={!kidName.trim() || createKidMutation.isPending || updateKidMutation.isPending}
              data-testid="button-save-kid"
            >
              {createKidMutation.isPending || updateKidMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={driverDialogOpen} onOpenChange={setDriverDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDriver ? "Edit Driver" : "Add Driver"}</DialogTitle>
            <DialogDescription>
              {editingDriver ? "Update the driver's information" : "Add a new driver to assign to routes"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="driverName">Name</Label>
              <Input
                id="driverName"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Enter driver's name"
                className="h-12"
                data-testid="input-driver-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="driverPhone">Phone (optional)</Label>
              <Input
                id="driverPhone"
                type="tel"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="Enter phone number"
                className="h-12"
                data-testid="input-driver-phone"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDriverDialogOpen(false)} data-testid="button-cancel-driver">
              Cancel
            </Button>
            <Button 
              onClick={handleSaveDriver}
              disabled={!driverName.trim() || createDriverMutation.isPending || updateDriverMutation.isPending}
              data-testid="button-save-driver"
            >
              {createDriverMutation.isPending || updateDriverMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingAddress ? "Edit Address" : "Add Address"}</DialogTitle>
            <DialogDescription>
              {editingAddress ? "Update the address details" : "Save an address to quickly select when creating routes"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="addressName">Name</Label>
              <Input
                id="addressName"
                value={addressName}
                onChange={(e) => setAddressName(e.target.value)}
                placeholder="e.g. Home, School, Synagogue"
                className="h-12"
                data-testid="input-address-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressValue">Address</Label>
              <Input
                id="addressValue"
                value={addressValue}
                onChange={(e) => setAddressValue(e.target.value)}
                placeholder="Enter full address"
                className="h-12"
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddressDialogOpen(false)} data-testid="button-cancel-address">
              Cancel
            </Button>
            <Button 
              onClick={handleSaveAddress}
              disabled={!addressName.trim() || !addressValue.trim() || createAddressMutation.isPending || updateAddressMutation.isPending}
              data-testid="button-save-address"
            >
              {createAddressMutation.isPending || updateAddressMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
