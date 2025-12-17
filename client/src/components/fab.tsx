import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface FabProps {
  onClick: () => void;
}

export function Fab({ onClick }: FabProps) {
  return (
    <Button
      size="icon"
      className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
      onClick={onClick}
      data-testid="button-add-route"
    >
      <Plus className="h-6 w-6" />
    </Button>
  );
}
