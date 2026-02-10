import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Driver, InsertDriver } from "@shared/schema";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { CheckCircle2, Search } from "lucide-react";

interface CreateDriverSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingDriver?: Driver | null;
  onCreated?: (driver: Driver) => void;
  onUpdated?: (driver: Driver) => void;
}

export function CreateDriverSheet({
  open,
  onOpenChange,
  editingDriver = null,
  onCreated,
  onUpdated,
}: CreateDriverSheetProps) {
  const { toast } = useToast();

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [matchedUser, setMatchedUser] = useState<{ id: string; fullName: string; phone: string } | null>(null);
  const [isLookingUpPhone, setIsLookingUpPhone] = useState(false);
  const [driverSearchQuery, setDriverSearchQuery] = useState("");
  const [driverSearchResults, setDriverSearchResults] = useState<{ id: string; fullName: string; phone: string }[]>([]);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingDriver) {
        setDriverName(editingDriver.name);
        setDriverPhone(editingDriver.phone);
      } else {
        setDriverName("");
        setDriverPhone("");
      }
      setMatchedUser(null);
      setDriverSearchQuery("");
      setDriverSearchResults([]);
    }
  }, [open, editingDriver]);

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
      } catch {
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

  const createDriverMutation = useMutation({
    mutationFn: async (driver: InsertDriver) => {
      const res = await apiRequest("POST", "/api/drivers", driver);
      return res.json();
    },
    onSuccess: (newDriver: Driver) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver added successfully", variant: "success" });
      onOpenChange(false);
      onCreated?.(newDriver);
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: InsertDriver }) => {
      const res = await apiRequest("PUT", `/api/drivers/${id}`, driver);
      return res.json();
    },
    onSuccess: (updatedDriver: Driver) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver updated successfully", variant: "success" });
      onOpenChange(false);
      onUpdated?.(updatedDriver);
    },
  });

  const handleSave = () => {
    if (!driverName.trim()) return;
    const driverData: InsertDriver = {
      name: driverName.trim(),
      phone: driverPhone.trim(),
      userId: matchedUser?.id || null,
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

  const selectSearchResult = (user: { id: string; fullName: string; phone: string }) => {
    setDriverName(user.fullName);
    setDriverPhone(user.phone);
    setDriverSearchQuery("");
    setDriverSearchResults([]);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
        <SheetHeader className="pb-4 shrink-0">
          <SheetTitle className="text-left">{editingDriver ? "Edit Driver" : "Add Driver"}</SheetTitle>
          <SheetDescription className="text-left">
            {editingDriver ? "Update the driver's information" : "Add a new driver to assign to routes"}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
          <div className="space-y-6">
            {!editingDriver && (
              <div className="space-y-2">
                <Label>Search Existing Users</Label>
                <ActionInput
                  icon={<Search className="h-5 w-5" />}
                  value={driverSearchQuery}
                  onChange={(e) => setDriverSearchQuery(e.target.value)}
                  placeholder="Search by name..."
                  data-testid="input-search-users"
                />
                {isSearchingDrivers && (
                  <p className="text-sm text-muted-foreground">Searching...</p>
                )}
                {driverSearchResults.length > 0 && (
                  <div className="space-y-1 mt-1">
                    {driverSearchResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        className="w-full text-left p-3 border border-border rounded-[16px] hover-elevate"
                        onClick={() => selectSearchResult(user)}
                        data-testid={`search-result-${user.id}`}
                      >
                        <p className="font-medium text-sm">{user.fullName}</p>
                        <p className="text-xs text-muted-foreground">{user.phone}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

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
              <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={() => onOpenChange(false)} data-testid="button-cancel-driver">
                Cancel
              </ActionButton>
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="flex-1"
                onClick={handleSave}
                loading={createDriverMutation.isPending || updateDriverMutation.isPending}
                disabled={!driverName.trim()}
                data-testid="button-save-driver"
              >
                Save
              </ActionButton>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
