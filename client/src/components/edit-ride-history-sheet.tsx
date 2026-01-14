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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Kid, Driver, RideHistory, InsertRideHistory } from "@shared/schema";
import { MapPin, Clock, User, Car, Calendar, DollarSign, Timer } from "lucide-react";

interface EditRideHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ride?: RideHistory | null;
  onSubmit: (ride: InsertRideHistory) => void;
  onDelete?: (id: string) => void;
  isPending: boolean;
  isDeleting?: boolean;
}

export function EditRideHistorySheet({ 
  open, 
  onOpenChange, 
  ride, 
  onSubmit, 
  onDelete,
  isPending,
  isDeleting 
}: EditRideHistorySheetProps) {
  const isEditing = !!ride;
  
  const [completedAt, setCompletedAt] = useState("");
  const [completedTime, setCompletedTime] = useState("12:00");
  const [kidId, setKidId] = useState<string>("");
  const [kidName, setKidName] = useState("");
  const [driverId, setDriverId] = useState<string>("");
  const [fromAddress, setFromAddress] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [price, setPrice] = useState<string>("");
  const [duration, setDuration] = useState<string>("");

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
  });

  useEffect(() => {
    if (ride) {
      const dateObj = new Date(ride.completedAt);
      setCompletedAt(dateObj.toISOString().split('T')[0]);
      setCompletedTime(dateObj.toTimeString().slice(0, 5));
      setKidId(ride.kidId || "");
      setKidName(ride.kidName);
      setDriverId(ride.driverId || "");
      setFromAddress(ride.fromAddress);
      setToAddress(ride.toAddress);
      setIsRecurring(ride.isRecurring);
      setPrice(ride.price?.toString() || "");
      setDuration(ride.duration?.toString() || "");
    } else {
      resetForm();
    }
  }, [ride, open]);

  const resetForm = () => {
    const today = new Date();
    setCompletedAt(today.toISOString().split('T')[0]);
    setCompletedTime("12:00");
    setKidId("");
    setKidName("");
    setDriverId("");
    setFromAddress("");
    setToAddress("");
    setIsRecurring(false);
    setPrice("");
    setDuration("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedKid = kids.find(k => k.id === kidId);
    const actualDriverId = driverId === "none" ? undefined : driverId;
    const selectedDriver = actualDriverId ? drivers.find(d => d.id === actualDriverId) : undefined;
    
    const fullDateTime = `${completedAt}T${completedTime}:00`;
    
    const rideData: InsertRideHistory = {
      kidId: kidId || undefined,
      kidName: selectedKid?.name || kidName,
      driverId: actualDriverId || undefined,
      driverName: selectedDriver?.name || undefined,
      fromAddress,
      toAddress,
      completedAt: fullDateTime,
      isRecurring,
      price: price ? parseFloat(price) : undefined,
      duration: duration ? parseInt(duration) : undefined,
    };
    
    onSubmit(rideData);
  };

  const handleKidChange = (value: string) => {
    setKidId(value);
    const kid = kids.find(k => k.id === value);
    if (kid) {
      setKidName(kid.name);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const handleDelete = () => {
    if (ride && onDelete) {
      onDelete(ride.id);
    }
  };

  const isValid = completedAt && completedTime && (kidId || kidName) && fromAddress && toAddress;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-xl">
            {isEditing ? "Edit Past Ride" : "Add Past Ride"}
          </SheetTitle>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Date & Time
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={completedAt}
                onChange={(e) => setCompletedAt(e.target.value)}
                className="h-12"
                data-testid="input-ride-date"
              />
              <Input
                type="time"
                value={completedTime}
                onChange={(e) => setCompletedTime(e.target.value)}
                className="h-12"
                data-testid="input-ride-time"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Kid
            </Label>
            <Select value={kidId} onValueChange={handleKidChange}>
              <SelectTrigger className="h-12" data-testid="select-ride-kid">
                <SelectValue placeholder="Select kid" />
              </SelectTrigger>
              <SelectContent>
                {kids.map((kid) => (
                  <SelectItem key={kid.id} value={kid.id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: kid.color }}
                      />
                      {kid.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Car className="h-4 w-4" />
              Driver (optional)
            </Label>
            <Select value={driverId} onValueChange={setDriverId}>
              <SelectTrigger className="h-12" data-testid="select-ride-driver">
                <SelectValue placeholder="Select driver" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No driver</SelectItem>
                {drivers.map((driver) => (
                  <SelectItem key={driver.id} value={driver.id}>
                    {driver.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              From Address
            </Label>
            <Input
              value={fromAddress}
              onChange={(e) => setFromAddress(e.target.value)}
              placeholder="Pickup address"
              className="h-12"
              data-testid="input-ride-from-address"
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              To Address
            </Label>
            <Input
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              placeholder="Drop-off address"
              className="h-12"
              data-testid="input-ride-to-address"
            />
          </div>

          <div className="flex items-center justify-between py-2">
            <Label className="flex items-center gap-2">
              Is this a recurring route?
            </Label>
            <Switch
              checked={isRecurring}
              onCheckedChange={setIsRecurring}
              data-testid="switch-ride-recurring"
            />
          </div>

          {!isRecurring && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Timer className="h-4 w-4" />
                  Duration (min)
                </Label>
                <Input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Minutes"
                  className="h-12"
                  data-testid="input-ride-duration"
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Price
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="h-12"
                  data-testid="input-ride-price"
                />
              </div>
            </div>
          )}

          <SheetFooter className="flex flex-col gap-2 pt-4">
            {isEditing && onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
                className="w-full h-12"
                data-testid="button-delete-ride"
              >
                {isDeleting ? "Deleting..." : "Delete Ride"}
              </Button>
            )}
            <Button 
              type="submit" 
              disabled={!isValid || isPending}
              className="w-full h-12"
              data-testid="button-save-ride"
            >
              {isPending ? "Saving..." : (isEditing ? "Update Ride" : "Add Ride")}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
