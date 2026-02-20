import { cn } from "@/lib/utils";
import { Phone as PhoneIcon, Copy, Check } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface ClientContactCardProps {
  name: string;
  phone: string;
  color?: string;
  label?: string;
  sharedFrom?: string | null;
  isCompleted?: boolean;
  "data-testid"?: string;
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

export function ClientContactCard({
  name,
  phone,
  color,
  label,
  sharedFrom,
  isCompleted = false,
  "data-testid": testId,
}: ClientContactCardProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const initials = getInitials(name);
  const isSharedClient = !!sharedFrom;
  const bgColor = isSharedClient ? undefined : (color || "#3B82F6");

  const sectionLabel = sharedFrom
    ? `CLIENT CONTACT (SHARED FROM ${sharedFrom.toUpperCase()})`
    : label
    ? label.toUpperCase()
    : "CLIENT CONTACT";

  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`tel:${phone}`, '_self');
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(phone);
    setCopied(true);
    toast({ title: "Phone number copied", variant: "success" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div data-testid={testId}>
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
        {sectionLabel}
      </h3>
      <div
        className="flex items-center gap-3 p-3 bg-muted/50 rounded-[20px] cursor-pointer"
        onClick={handleCopy}
      >
        <div
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
            isSharedClient && "bg-black dark:bg-white"
          )}
          style={bgColor ? { backgroundColor: bgColor } : undefined}
        >
          <span className={cn(
            "text-sm font-bold",
            isSharedClient ? "text-white dark:text-black" : "text-white"
          )}>{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
            {name}
          </p>
          <p className="text-sm text-muted-foreground">{formatPhoneDisplay(phone)}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4 text-muted-foreground" />
          )}
          <button
            onClick={handleCall}
            className="w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
            data-testid={testId ? `${testId}-call` : undefined}
          >
            <PhoneIcon className="h-4 w-4 text-primary" />
          </button>
        </div>
      </div>
    </div>
  );
}
