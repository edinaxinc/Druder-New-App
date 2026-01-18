import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, User } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    if (selectedKids.length <= 3) {
      return selectedKids.map(k => k.name).join(", ");
    }
    return `${selectedKids.length} kids selected`;
  };

  const getColorStripes = () => {
    if (selectedKids.length === 0) return null;
    if (selectedKids.length === 1) {
      return (
        <div 
          className="w-5 h-5 rounded-full shrink-0"
          style={{ backgroundColor: selectedKids[0].color }}
        />
      );
    }
    return (
      <div className="flex h-5 rounded overflow-hidden shrink-0">
        {selectedKids.slice(0, 4).map((kid) => (
          <div
            key={kid.id}
            className="w-2.5 h-5"
            style={{ backgroundColor: kid.color }}
          />
        ))}
        {selectedKids.length > 4 && (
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
                        className="flex items-center gap-3 p-3 rounded-md hover-elevate active-elevate-2 cursor-pointer min-h-[48px]"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleKid(kid.id);
                        }}
                        data-testid={`checkbox-kid-${kid.id}`}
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
                          style={{ backgroundColor: kid.color }}
                        />
                        <span className="font-medium text-base">{kid.name}</span>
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
                  className="h-12"
                  data-testid="input-kid-name-manual"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
          </div>
        )}
      </div>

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
