import { useState, useCallback } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Route, Driver } from "@shared/schema";
import { cn } from "@/lib/utils";
import { UserMinus, Users, Pencil } from "lucide-react";
import { RouteCard } from "./route-card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";

interface AssignedRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnassign: (routeId: string) => void;
  onReassign: (routeId: string, newDriverId: string, newDriverName: string) => void;
  onEdit: (route: Route) => void;
  drivers: Driver[];
  clientColors?: string[];
  onSnapChange?: (snap: number | string | null) => void;
}

export function AssignedRouteSheet({
  route,
  open,
  onOpenChange,
  onUnassign,
  onReassign,
  onEdit,
  drivers,
  clientColors = [],
  onSnapChange,
}: AssignedRouteSheetProps) {
  const [showReassign, setShowReassign] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");
  const [snap, setSnapState] = useState<number | string | null>(0.55);
  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

  const handleUnassign = () => {
    if (!route) return;
    onUnassign(route.id);
    onOpenChange(false);
  };

  const handleReassign = () => {
    if (!route || !selectedDriverId) return;
    const driver = drivers.find(d => d.id === selectedDriverId);
    if (!driver) return;
    onReassign(route.id, driver.id, driver.name);
    setShowReassign(false);
    setSelectedDriverId("");
    onOpenChange(false);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setShowReassign(false);
      setSelectedDriverId("");
    } else {
      setSnap(0.55);
    }
    onOpenChange(isOpen);
  };

  if (!route) return null;

  const availableDrivers = drivers.filter(d => d.id !== route.driverId);

  return (
    <Drawer open={open} onOpenChange={handleClose} snapPoints={[0.4, 0.55, 1]} fadeFromIndex={2} activeSnapPoint={snap} setActiveSnapPoint={setSnap} shouldScaleBackground={false} dismissible={false} modal={false}>
      <DrawerContent overlayClassName="bg-transparent pointer-events-none" noCloseOnOverlayClick>
        <DrawerHeader className="text-left">
          <DrawerTitle>Route Details</DrawerTitle>
        </DrawerHeader>
        
        <div className={cn("flex-1 scrollbar-hide pb-4 px-4", snap === 1 ? "overflow-y-auto" : "overflow-hidden")}>
          <RouteCard
            route={route}
            onToggleComplete={() => {}}
            onOpenActions={() => {}}
            clientColors={clientColors}
            showDetails={true}
          />
          
          <Separator className="my-4" />
          
          {showReassign ? (
            <div className="space-y-4">
              <Label>Select New Driver</Label>
              <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                <SelectTrigger data-testid="select-reassign-driver">
                  <SelectValue placeholder="Choose a driver" />
                </SelectTrigger>
                <SelectContent>
                  {availableDrivers.map((driver) => (
                    <SelectItem key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                      {driver.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-3">
                <ActionButton
                  variant="outline"
                  size="compact"
                  fullWidth={false}
                  className="flex-1"
                  onClick={() => {
                    setShowReassign(false);
                    setSelectedDriverId("");
                  }}
                  data-testid="button-cancel-reassign"
                >
                  Cancel
                </ActionButton>
                <ActionButton
                  variant="dark"
                  size="compact"
                  fullWidth={false}
                  className="flex-1"
                  disabled={!selectedDriverId}
                  onClick={handleReassign}
                  data-testid="button-confirm-reassign"
                >
                  Confirm Reassign
                </ActionButton>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <ActionButton
                variant="outline"
                size="compact"
                className="justify-start gap-3"
                onClick={() => {
                  onEdit(route);
                  onOpenChange(false);
                }}
                data-testid="button-edit-route"
              >
                <Pencil className="h-5 w-5" />
                Edit Route
              </ActionButton>
              
              <ActionButton
                variant="outline"
                size="compact"
                className="justify-start gap-3"
                onClick={() => setShowReassign(true)}
                data-testid="button-reassign-route"
              >
                <Users className="h-5 w-5" />
                Reassign to Different Driver
              </ActionButton>
              
              <ActionButton
                variant="outline"
                size="compact"
                className="justify-start gap-3 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                onClick={handleUnassign}
                data-testid="button-unassign-route"
              >
                <UserMinus className="h-5 w-5" />
                Unassign Driver
              </ActionButton>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
