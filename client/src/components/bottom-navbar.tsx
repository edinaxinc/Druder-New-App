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

  if (ios) {
    return (
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex justify-center"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)" }}
      >
        <nav
          className="bg-background/80 backdrop-blur-2xl rounded-full border border-border/30 shadow-lg mx-4"
          data-testid="bottom-navbar"
        >
          <div className="flex items-center justify-around h-14 px-2">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location === path;
              return (
                <Link key={path} href={path}>
                  <button
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-0.5 min-w-[72px] h-12 px-4 transition-all duration-200",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    data-testid={`nav-${label.toLowerCase()}`}
                  >
                    {isActive && (
                      <div 
                        className="absolute inset-0 bg-primary/15 rounded-full"
                        style={{
                          boxShadow: "0 0 20px 2px hsl(var(--primary) / 0.3)"
                        }}
                      />
                    )}
                    <Icon 
                      className={cn(
                        "h-5 w-5 relative z-10 transition-all duration-200",
                        isActive ? "stroke-[2.5px]" : "stroke-[1.5px]"
                      )} 
                    />
                    <span className={cn(
                      "text-[10px] font-medium relative z-10",
                      isActive && "font-semibold"
                    )}>
                      {label}
                    </span>
                  </button>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background border-border"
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
