import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { ActionButton } from "@/components/action-button";
import { X } from "lucide-react";

interface ConfirmSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  variant?: "default" | "destructive";
  loading?: boolean;
  "data-testid-confirm"?: string;
  "data-testid-cancel"?: string;
}

export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  variant = "default",
  loading = false,
  "data-testid-confirm": confirmTestId,
  "data-testid-cancel": cancelTestId,
}: ConfirmSheetProps) {
  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />
        <AlertDialogPrimitive.Content
          className="fixed bottom-1 left-1 right-1 z-50 bg-background rounded-t-2xl rounded-b-lg shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom duration-300"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          <button
            onClick={handleCancel}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-muted flex items-center justify-center"
            data-testid="button-close-confirm"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>

          <div className="px-6 pt-4 pb-2">
            <AlertDialogPrimitive.Title className="text-xl font-bold text-foreground text-center">
              {title}
            </AlertDialogPrimitive.Title>
            <AlertDialogPrimitive.Description className="text-sm text-muted-foreground text-center mt-2 leading-relaxed">
              {description}
            </AlertDialogPrimitive.Description>
          </div>

          <div className="px-6 pt-4 pb-8 space-y-3">
            <ActionButton
              variant="dark"
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              loading={loading}
              className={variant === "destructive" ? "bg-red-600 border-red-700 text-white dark:bg-red-600 dark:border-red-700 dark:text-white" : ""}
              data-testid={confirmTestId}
            >
              {confirmLabel}
            </ActionButton>
            <ActionButton
              variant="outline"
              onClick={handleCancel}
              data-testid={cancelTestId}
            >
              {cancelLabel}
            </ActionButton>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
