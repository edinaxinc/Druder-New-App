import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Driver, InsertDriver, generatePastelColor } from "@shared/schema";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { ConfirmSheet } from "@/components/confirm-sheet";

interface MatchedUser {
  id: string;
  fullName: string;
  phone: string;
  profilePhotoUrl?: string | null;
}

interface CreateDriverSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingDriver?: Driver | null;
  onCreated?: (driver: Driver) => void;
  onUpdated?: (driver: Driver) => void;
  prefillUser?: MatchedUser | null;
}

export function CreateDriverSheet({
  open,
  onOpenChange,
  editingDriver = null,
  onCreated,
  onUpdated,
  prefillUser = null,
}: CreateDriverSheetProps) {
  const { toast } = useToast();

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [matchedUser, setMatchedUser] = useState<MatchedUser | null>(null);
  const [isLookingUpPhone, setIsLookingUpPhone] = useState(false);
  const [showMatchConfirm, setShowMatchConfirm] = useState(false);
  const [pendingMatch, setPendingMatch] = useState<MatchedUser | null>(null);

  useEffect(() => {
    if (open) {
      if (editingDriver) {
        setDriverName(editingDriver.name);
        setDriverPhone(editingDriver.phone);
      } else if (prefillUser) {
        setDriverName(prefillUser.fullName);
        setDriverPhone(prefillUser.phone);
        setMatchedUser(prefillUser);
      } else {
        setDriverName("");
        setDriverPhone("");
      }
      setMatchedUser(editingDriver ? null : (prefillUser || null));
      setPendingMatch(null);
      setShowMatchConfirm(false);
    }
  }, [open, editingDriver, prefillUser]);

  useEffect(() => {
    if (editingDriver) return;
    if (prefillUser) return;
    if (!driverPhone.trim() || driverPhone.length < 3) {
      setMatchedUser(null);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsLookingUpPhone(true);
      try {
        const res = await fetch(`/api/users/lookup-by-phone?phone=${encodeURIComponent(driverPhone.trim())}`);
        const data = await res.json();
        if (data.user) {
          setPendingMatch(data.user);
          setShowMatchConfirm(true);
        } else {
          setMatchedUser(null);
        }
      } catch {
        setMatchedUser(null);
      }
      setIsLookingUpPhone(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, [driverPhone, editingDriver, prefillUser]);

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

  const handleConfirmMatch = () => {
    if (pendingMatch) {
      setDriverName(pendingMatch.fullName);
      setDriverPhone(pendingMatch.phone);
      setMatchedUser(pendingMatch);
      setPendingMatch(null);
      setShowMatchConfirm(false);
    }
  };

  const handleDeclineMatch = () => {
    setPendingMatch(null);
    setShowMatchConfirm(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
          <SheetHeader className="pb-4 shrink-0">
            <SheetTitle className="text-left">{editingDriver ? "Edit Driver" : "Add Driver"}</SheetTitle>
            <SheetDescription className="text-left">
              {editingDriver ? "Update the driver's information" : "Enter the driver's details"}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
            <div className="space-y-6">
              {matchedUser && !editingDriver && (
                <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/30 rounded-[16px]">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                    style={{ backgroundColor: generatePastelColor(matchedUser.fullName) }}>
                    {matchedUser.profilePhotoUrl ? (
                      <img src={matchedUser.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-700 text-sm font-bold">
                        {matchedUser.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Linked to registered user</p>
                    <p className="text-xs text-muted-foreground truncate">{matchedUser.fullName}</p>
                  </div>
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

      <ConfirmSheet
        open={showMatchConfirm}
        onOpenChange={(open) => { if (!open) handleDeclineMatch(); }}
        title="We found a match!"
        description={pendingMatch ? `"${pendingMatch.fullName}" is a registered user with this phone number. Use their info?` : ""}
        confirmLabel="Yes, use this info"
        cancelLabel="No, enter manually"
        onConfirm={handleConfirmMatch}
        onCancel={handleDeclineMatch}
        data-testid-confirm="button-confirm-match"
        data-testid-cancel="button-decline-match"
      />
    </>
  );
}
