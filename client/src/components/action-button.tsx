import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface ActionButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "dark" | "light" | "outline";
  fullWidth?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
  "data-testid"?: string;
}

export function ActionButton({
  children,
  onClick,
  disabled,
  loading,
  variant = "dark",
  fullWidth = true,
  className,
  type = "button",
  "data-testid": testId,
}: ActionButtonProps) {
  const variantClasses = {
    dark: "bg-black text-white border-[#333] shadow-sm dark:bg-black dark:text-white dark:border-[#444]",
    light: "bg-white text-black border-[#d1d5db] shadow-sm dark:bg-white dark:text-black dark:border-[#e5e7eb]",
    outline: "bg-transparent text-foreground border-border",
  };

  return (
    <Button
      variant="outline"
      size="lg"
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "rounded-[20px] min-h-[55px] text-base font-medium",
        fullWidth && "w-full",
        variantClasses[variant],
        className
      )}
      data-testid={testId}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : children}
    </Button>
  );
}
