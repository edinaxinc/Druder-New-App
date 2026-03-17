import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Client, InsertClient, CLIENT_COLORS } from "@shared/schema";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";

interface CreateClientSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClient?: Client | null;
  onCreated?: (client: Client) => void;
  onUpdated?: (client: Client) => void;
  clientCount?: number;
}

export function CreateClientSheet({
  open,
  onOpenChange,
  editingClient = null,
  onCreated,
  onUpdated,
  clientCount = 0,
}: CreateClientSheetProps) {
  const { toast } = useToast();

  const [clientName, setClientName] = useState("");
  const [clientColor, setClientColor] = useState(CLIENT_COLORS[0]);
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  useEffect(() => {
    if (open) {
      if (editingClient) {
        setClientName(editingClient.name);
        setClientColor(editingClient.color);
        setClientPhone(editingClient.phone || "");
        setClientEmail(editingClient.email || "");
      } else {
        setClientName("");
        setClientColor(CLIENT_COLORS[clientCount % CLIENT_COLORS.length] || CLIENT_COLORS[0]);
        setClientPhone("");
        setClientEmail("");
      }
    }
  }, [open, editingClient, clientCount]);

  const createClientMutation = useMutation({
    mutationFn: async (client: InsertClient) => {
      const res = await apiRequest("POST", "/api/clients", client);
      return res.json();
    },
    onSuccess: (newClient: Client & { queued?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client added successfully", variant: "success" });
      onOpenChange(false);
      if (!newClient?.queued) onCreated?.(newClient);
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, client }: { id: string; client: InsertClient }) => {
      const res = await apiRequest("PUT", `/api/clients/${id}`, client);
      return res.json();
    },
    onSuccess: (updatedClient: Client & { queued?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client updated successfully", variant: "success" });
      onOpenChange(false);
      if (!updatedClient?.queued) onUpdated?.(updatedClient);
    },
  });

  const handleSave = () => {
    if (!clientName.trim()) return;
    const clientData = { name: clientName.trim(), color: clientColor, phone: clientPhone.trim(), email: clientEmail.trim() };
    if (editingClient) {
      updateClientMutation.mutate({ id: editingClient.id, client: clientData });
    } else {
      createClientMutation.mutate(clientData);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
        <SheetHeader className="pb-4 shrink-0">
          <SheetTitle className="text-left">{editingClient ? "Edit Client" : "Add Client"}</SheetTitle>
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
              <Label htmlFor="clientEmail">Email (optional)</Label>
              <ActionInput
                id="clientEmail"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="Enter email address"
                data-testid="input-client-email"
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
              <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={() => onOpenChange(false)} data-testid="button-cancel-client">
                Cancel
              </ActionButton>
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="flex-1"
                onClick={handleSave}
                loading={createClientMutation.isPending || updateClientMutation.isPending}
                disabled={!clientName.trim()}
                data-testid="button-save-client"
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
