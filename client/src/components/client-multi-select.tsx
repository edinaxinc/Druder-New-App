import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Client } from "@shared/schema";

interface ClientMultiSelectProps {
  clients: Client[];
  selectedClientIds: string[];
  onSelectionChange: (clientIds: string[]) => void;
  manualClientName?: string;
  onManualClientNameChange?: (name: string) => void;
  showManualInput?: boolean;
  "data-testid"?: string;
}

export function ClientMultiSelect({
  clients,
  selectedClientIds,
  onSelectionChange,
  manualClientName = "",
  onManualClientNameChange,
  showManualInput = true,
  "data-testid": testId,
}: ClientMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const toggleClient = (clientId: string) => {
    if (selectedClientIds.includes(clientId)) {
      onSelectionChange(selectedClientIds.filter(id => id !== clientId));
    } else {
      onSelectionChange([...selectedClientIds, clientId]);
    }
  };

  const selectedClients = clients.filter(c => selectedClientIds.includes(c.id));
  
  const getDisplayText = () => {
    if (selectedClients.length === 0) {
      return "Select clients";
    }
    if (selectedClients.length === 1) {
      return selectedClients[0].name;
    }
    if (selectedClients.length <= 3) {
      return selectedClients.map(c => c.name).join(", ");
    }
    return `${selectedClients.length} clients selected`;
  };

  const getColorStripes = () => {
    if (selectedClients.length === 0) return null;
    if (selectedClients.length === 1) {
      return (
        <div 
          className="w-5 h-5 rounded-full shrink-0"
          style={{ backgroundColor: selectedClients[0].color }}
        />
      );
    }
    return (
      <div className="flex h-5 rounded overflow-hidden shrink-0">
        {selectedClients.slice(0, 4).map((client) => (
          <div
            key={client.id}
            className="w-2.5 h-5"
            style={{ backgroundColor: client.color }}
          />
        ))}
        {selectedClients.length > 4 && (
          <div className="w-2.5 h-5 bg-muted-foreground/30" />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2 w-full" ref={containerRef}>
      <div className="relative w-full">
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full h-12 justify-between font-normal px-3"
          data-testid={testId}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {getColorStripes() || <User className="h-4 w-4 text-muted-foreground shrink-0" />}
            <span className="truncate text-left">{getDisplayText()}</span>
          </div>
          <ChevronDown className={`ml-2 h-4 w-4 shrink-0 opacity-50 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-lg shadow-lg">
            <div className="max-h-[250px] overflow-y-auto overscroll-contain">
              {clients.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  No clients added yet. Add clients in Settings.
                </div>
              ) : (
                <div className="p-1">
                  {clients.map((client) => {
                    const isSelected = selectedClientIds.includes(client.id);
                    return (
                      <div
                        key={client.id}
                        className="flex items-center gap-3 p-3 rounded-md hover-elevate active-elevate-2 cursor-pointer min-h-[48px]"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleClient(client.id);
                        }}
                        data-testid={`checkbox-client-${client.id}`}
                      >
                        <div 
                          className={`h-6 w-6 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                            isSelected 
                              ? 'bg-primary border-primary text-primary-foreground' 
                              : 'border-muted-foreground'
                          }`}
                        >
                          {isSelected && <Check className="h-4 w-4" />}
                        </div>
                        <div 
                          className="w-6 h-6 rounded-full shrink-0" 
                          style={{ backgroundColor: client.color }}
                        />
                        <span className="font-medium text-base">{client.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            {showManualInput && clients.length > 0 && selectedClientIds.length === 0 && (
              <div className="border-t p-2">
                <Input
                  value={manualClientName}
                  onChange={(e) => onManualClientNameChange?.(e.target.value)}
                  placeholder="Or enter a new name"
                  className="h-12"
                  data-testid="input-client-name-manual"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {showManualInput && clients.length === 0 && (
        <Input
          value={manualClientName}
          onChange={(e) => onManualClientNameChange?.(e.target.value)}
          placeholder="Enter client's name"
          className="h-12"
          data-testid="input-client-name"
        />
      )}
    </div>
  );
}
