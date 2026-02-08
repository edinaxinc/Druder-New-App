import { useEffect } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

interface SuccessModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  buttonText?: string;
  autoCloseMs?: number;
}

export function SuccessModal({
  open,
  onClose,
  title,
  message,
  buttonText = "Done",
  autoCloseMs,
}: SuccessModalProps) {
  useEffect(() => {
    if (open && autoCloseMs) {
      const timer = setTimeout(onClose, autoCloseMs);
      return () => clearTimeout(timer);
    }
  }, [open, autoCloseMs, onClose]);

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-md">
        <div className="flex flex-col items-center text-center px-6 pt-8 pb-4">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6" data-testid="icon-success">
            <CheckCircle2 className="h-10 w-10 text-primary" />
          </div>
          <h2
            className="text-2xl font-bold tracking-tight"
            data-testid="text-success-title"
          >
            {title}
          </h2>
          {message && (
            <p
              className="text-sm text-muted-foreground mt-2 max-w-[280px]"
              data-testid="text-success-message"
            >
              {message}
            </p>
          )}
        </div>
        <DrawerFooter className="px-6 pb-8">
          <Button
            onClick={onClose}
            size="lg"
            className="w-full text-base font-medium"
            data-testid="button-success-done"
          >
            {buttonText}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
