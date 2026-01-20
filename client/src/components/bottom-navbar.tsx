import { useLocation, Link } from "wouter";
import { Home, History, Settings } from "lucide-react";
import { cn, isIOS } from "@/lib/utils";

const navItems = [
  { path: "/", label: "Routes", icon: Home },
  { path: "/history", label: "History", icon: History },
  { path: "/settings", label: "Settings", icon: Settings },
];

export function BottomNavbar() {
  const [location] = useLocation();
  const ios = isIOS();

  return (
    <nav
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 border-t",
        ios
          ? "bg-background/70 backdrop-blur-xl border-border/50"
          : "bg-background border-border"
      )}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      data-testid="bottom-navbar"
    >
      <div className="flex items-center justify-around h-14">
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = location === path;
          return (
            <Link key={path} href={path}>
              <button
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-full px-3 transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
                data-testid={`nav-${label.toLowerCase()}`}
              >
                <Icon className={cn("h-5 w-5", isActive && "stroke-[2.5px]")} />
                <span className="text-[10px] font-medium">{label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
