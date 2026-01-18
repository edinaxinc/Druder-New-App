import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/theme-provider";
import { Kid, Driver, Address, InsertKid, InsertDriver, InsertAddress, KID_COLORS, ADDRESS_ICONS } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Settings, Users, Car, DollarSign, Plus, Pencil, Trash2, ArrowLeft, Phone, AlertTriangle, MapPin, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Sun, Moon, Monitor } from "lucide-react";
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
import { Link } from "wouter";

export default function SettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [kidDialogOpen, setKidDialogOpen] = useState(false);
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const [editingKid, setEditingKid] = useState<Kid | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [kidName, setKidName] = useState("");
  const [kidColor, setKidColor] = useState(KID_COLORS[0]);
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [weeklyRate, setWeeklyRate] = useState("0");
  const [hourlyRate, setHourlyRate] = useState("0");
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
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

  // Sync pricing data from server to local state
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

  return (
    <div className="min-h-screen bg-background p-4 pb-24">
      <header className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-12 w-12" data-testid="button-back">
              <ArrowLeft className="h-6 w-6" />
            </Button>
          </Link>
          <Settings className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>
        </div>
      </header>

      <Tabs defaultValue="kids" className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="kids" className="flex items-center gap-2" data-testid="tab-kids">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Kids</span>
          </TabsTrigger>
          <TabsTrigger value="drivers" className="flex items-center gap-2" data-testid="tab-drivers">
            <Car className="h-4 w-4" />
            <span className="hidden sm:inline">Drivers</span>
          </TabsTrigger>
          <TabsTrigger value="addresses" className="flex items-center gap-2" data-testid="tab-addresses">
            <MapPin className="h-4 w-4" />
            <span className="hidden sm:inline">Addresses</span>
          </TabsTrigger>
          <TabsTrigger value="pricing" className="flex items-center gap-2" data-testid="tab-pricing">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Pricing</span>
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center gap-2" data-testid="tab-appearance">
            <Sun className="h-4 w-4" />
            <span className="hidden sm:inline">Theme</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="kids" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Manage Kids</h2>
            <Button onClick={openAddKid} size="sm" data-testid="button-add-kid">
              <Plus className="h-4 w-4 mr-2" />
              Add Kid
            </Button>
          </div>

          {kids.length === 0 ? (
            <Card className="p-8 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No kids added yet</p>
              <p className="text-sm text-muted-foreground/70">Add kids to quickly select them when creating routes</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {kids.map((kid) => (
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
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditKid(kid)} data-testid={`button-edit-kid-${kid.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteKidMutation.mutate(kid.id)} data-testid={`button-delete-kid-${kid.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="drivers" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Manage Drivers</h2>
            <Button onClick={openAddDriver} size="sm" data-testid="button-add-driver">
              <Plus className="h-4 w-4 mr-2" />
              Add Driver
            </Button>
          </div>

          {drivers.length === 0 ? (
            <Card className="p-8 text-center">
              <Car className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No drivers added yet</p>
              <p className="text-sm text-muted-foreground/70">Add drivers to assign them to routes</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {drivers.map((driver) => (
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
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditDriver(driver)} data-testid={`button-edit-driver-${driver.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteDriverMutation.mutate(driver.id)} data-testid={`button-delete-driver-${driver.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="addresses" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Saved Addresses</h2>
            <Button onClick={openAddAddress} size="sm" data-testid="button-add-address">
              <Plus className="h-4 w-4 mr-2" />
              Add Address
            </Button>
          </div>

          {savedAddresses.length === 0 ? (
            <Card className="p-8 text-center">
              <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No addresses saved yet</p>
              <p className="text-sm text-muted-foreground/70">Save addresses to quickly select when creating routes</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {savedAddresses.map((addr) => (
                <Card key={addr.id} className="p-4 flex items-center justify-between" data-testid={`card-address-${addr.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      {getAddressIcon(addr.icon)}
                    </div>
                    <div>
                      <span className="font-medium block">{addr.name}</span>
                      <span className="text-sm text-muted-foreground line-clamp-1">{addr.address}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditAddress(addr)} data-testid={`button-edit-address-${addr.id}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteAddressMutation.mutate(addr.id)} data-testid={`button-delete-address-${addr.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pricing" className="space-y-4">
          <h2 className="text-lg font-semibold">Pricing Settings</h2>
          
          <Card className="p-6 space-y-6">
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
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-4">
          <h2 className="text-lg font-semibold">Appearance</h2>
          <Card className="p-6 space-y-6">
            <div className="space-y-3">
              <Label className="text-base">Theme Mode</Label>
              <p className="text-sm text-muted-foreground">
                Choose how the app looks. Auto mode switches to dark at 6 PM and back to light at 6 AM.
              </p>
              {theme === "auto" && (
                <p className="text-sm text-primary">
                  Currently using {resolvedTheme} mode
                </p>
              )}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <button
                  type="button"
                  className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    theme === "light" 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setTheme("light")}
                  data-testid="theme-light"
                >
                  <Sun className="h-8 w-8" />
                  <span className="font-medium">Light</span>
                </button>
                <button
                  type="button"
                  className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    theme === "dark" 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setTheme("dark")}
                  data-testid="theme-dark"
                >
                  <Moon className="h-8 w-8" />
                  <span className="font-medium">Dark</span>
                </button>
                <button
                  type="button"
                  className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    theme === "auto" 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setTheme("auto")}
                  data-testid="theme-auto"
                >
                  <Monitor className="h-8 w-8" />
                  <span className="font-medium">Auto</span>
                </button>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <section className="mt-8 pt-6 border-t">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Danger Zone
        </h2>
        <Card className="p-4 border-destructive/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="font-medium">Reset All Data</h3>
              <p className="text-sm text-muted-foreground">
                Delete all kids, drivers, routes, and ride history. This cannot be undone.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" data-testid="button-reset-all">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Reset All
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
