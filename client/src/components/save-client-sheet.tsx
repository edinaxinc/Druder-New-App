import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { ActionButton } from "@/components/action-button";
import { X } from "lucide-react";

interface SaveClientSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  senderName: string;
  senderPhone: string;
  onSaveAndAccept: () => void;
  onAcceptWithoutSaving: () => void;
  loading?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits[0] === "1") {
    return `${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

const AVATAR_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"];

function getColorForName(name: string): string {
  const hash = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function SaveClientSheet({
  open,
  onOpenChange,
  senderName,
  senderPhone,
  onSaveAndAccept,
  onAcceptWithoutSaving,
  loading = false,
}: SaveClientSheetProps) {
  const initials = getInitials(senderName);
  const bgColor = getColorForName(senderName);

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
            onClick={() => onOpenChange(false)}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-muted flex items-center justify-center"
            data-testid="button-close-save-client"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>

          <div className="px-6 pt-4 pb-2">
            <AlertDialogPrimitive.Title className="text-xl font-bold text-foreground text-center">
              New Contact
            </AlertDialogPrimitive.Title>
            <AlertDialogPrimitive.Description className="text-sm text-muted-foreground text-center mt-2 leading-relaxed">
              This is your first time accepting a route from this person. Would you like to save them as a client?
            </AlertDialogPrimitive.Description>
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-[20px]">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: bgColor }}
              >
                <span className="text-white text-sm font-bold">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-base truncate">{senderName}</p>
                {senderPhone && (
                  <p className="text-sm text-muted-foreground">{formatPhoneDisplay(senderPhone)}</p>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 pt-2 pb-8 space-y-3">
            <ActionButton
              variant="dark"
              onClick={() => {
                onSaveAndAccept();
                onOpenChange(false);
              }}
              loading={loading}
              data-testid="button-save-and-accept"
            >
              Save & Accept
            </ActionButton>
            <ActionButton
              variant="outline"
              onClick={() => {
                onAcceptWithoutSaving();
                onOpenChange(false);
              }}
              loading={loading}
              data-testid="button-accept-without-saving"
            >
              Just Accept
            </ActionButton>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
