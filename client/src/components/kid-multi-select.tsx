import { useState } from "react";
import { Check, ChevronDown, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Kid } from "@shared/schema";

interface KidMultiSelectProps {
  kids: Kid[];
  selectedKidIds: string[];
  onSelectionChange: (kidIds: string[]) => void;
  manualKidName?: string;
  onManualKidNameChange?: (name: string) => void;
  showManualInput?: boolean;
  "data-testid"?: string;
}

export function KidMultiSelect({
  kids,
  selectedKidIds,
  onSelectionChange,
  manualKidName = "",
  onManualKidNameChange,
  showManualInput = true,
  "data-testid": testId,
}: KidMultiSelectProps) {
  const [open, setOpen] = useState(false);

  const toggleKid = (kidId: string) => {
    if (selectedKidIds.includes(kidId)) {
      onSelectionChange(selectedKidIds.filter(id => id !== kidId));
    } else {
      onSelectionChange([...selectedKidIds, kidId]);
    }
  };

  const selectedKids = kids.filter(k => selectedKidIds.includes(k.id));
  
  const getDisplayText = () => {
    if (selectedKids.length === 0) {
      return "Select kids";
    }
    if (selectedKids.length === 1) {
      return selectedKids[0].name;
    }
    return `${selectedKids.length} kids selected`;
  };

  const getColorStripes = () => {
    if (selectedKids.length === 0) return null;
    if (selectedKids.length === 1) {
      return (
        <div 
          className="w-4 h-4 rounded-full shrink-0"
          style={{ backgroundColor: selectedKids[0].color }}
        />
      );
    }
    return (
      <div className="flex h-4 rounded overflow-hidden shrink-0">
        {selectedKids.slice(0, 4).map((kid, index) => (
          <div
            key={kid.id}
            className="w-2 h-4"
            style={{ backgroundColor: kid.color }}
          />
        ))}
        {selectedKids.length > 4 && (
          <div className="w-2 h-4 bg-muted-foreground/30" />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full h-12 justify-between font-normal"
            data-testid={testId}
          >
            <div className="flex items-center gap-2 min-w-0">
              {getColorStripes()}
              <span className="truncate">{getDisplayText()}</span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0" align="start">
          <div className="max-h-[300px] overflow-y-auto">
            {kids.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-sm">
                No kids added yet. Add kids in Settings.
              </div>
            ) : (
              <div className="p-1">
                {kids.map((kid) => {
                  const isSelected = selectedKidIds.includes(kid.id);
                  return (
                    <div
                      key={kid.id}
                      className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                      onClick={() => toggleKid(kid.id)}
                      data-testid={`checkbox-kid-${kid.id}`}
                    >
                      <div 
                        className={`h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected 
                            ? 'bg-primary border-primary text-primary-foreground' 
                            : 'border-muted-foreground'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                      <div 
                        className="w-5 h-5 rounded-full shrink-0" 
                        style={{ backgroundColor: kid.color }}
                      />
                      <span className="font-medium">{kid.name}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          {showManualInput && kids.length > 0 && selectedKidIds.length === 0 && (
            <div className="border-t p-2">
              <Input
                value={manualKidName}
                onChange={(e) => onManualKidNameChange?.(e.target.value)}
                placeholder="Or enter a new name"
                className="h-10"
                data-testid="input-kid-name-manual"
              />
            </div>
          )}
        </PopoverContent>
      </Popover>

      {showManualInput && kids.length === 0 && (
        <Input
          value={manualKidName}
          onChange={(e) => onManualKidNameChange?.(e.target.value)}
          placeholder="Enter kid's name"
          className="h-12"
          data-testid="input-kid-name"
        />
      )}
    </div>
  );
}
