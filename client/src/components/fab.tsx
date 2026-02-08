import { Plus } from "lucide-react";
import { isIOS } from "@/lib/utils";

interface FabProps {
  onClick: () => void;
}

export function Fab({ onClick }: FabProps) {
  if (isIOS()) {
    return null;
  }

  return (
    <button
      className="fixed right-4 h-14 w-14 rounded-[15px] bg-primary text-primary-foreground z-40 flex items-center justify-center active:scale-95 transition-transform"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 72px)", boxShadow: "0px 2px 4px rgba(0,0,0,0.15), 0px 4px 8px rgba(0,0,0,0.1)" }}
      onClick={onClick}
      data-testid="button-add-route"
      aria-label="Add new route"
    >
      <Plus className="h-6 w-6" />
    </button>
  );
}
