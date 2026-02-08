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
      className="fixed right-4 h-14 w-14 rounded-[15px] bg-primary text-primary-foreground shadow-sm z-40 flex items-center justify-center active:scale-95 transition-transform"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 72px)" }}
      onClick={onClick}
      data-testid="button-add-route"
      aria-label="Add new route"
    >
      <Plus className="h-6 w-6" />
    </button>
  );
}
