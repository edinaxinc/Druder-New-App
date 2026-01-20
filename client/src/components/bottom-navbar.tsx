import { useLocation, Link } from "wouter";
import { Home, History, Settings, Plus } from "lucide-react";
import { cn, isIOS } from "@/lib/utils";

const navItems = [
  { path: "/", label: "Routes", icon: Home },
  { path: "/history", label: "History", icon: History },
  { path: "/settings", label: "Settings", icon: Settings },
];

interface BottomNavbarProps {
  onAddRoute?: () => void;
}

export function BottomNavbar({ onAddRoute }: BottomNavbarProps) {
  const [location] = useLocation();
  const ios = isIOS();

  if (ios) {
    return (
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex justify-center"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)" }}
      >
        <nav
          className="bg-background/85 backdrop-blur-2xl rounded-full border border-border/40 shadow-xl"
          style={{
            boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)"
          }}
          data-testid="bottom-navbar"
        >
          <div className="flex items-center h-[60px] px-1.5 gap-0.5">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location === path;
              return (
                <Link key={path} href={path}>
                  <button
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-0.5 min-w-[72px] h-[52px] px-3 transition-all duration-300 ease-out",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    data-testid={`nav-${label.toLowerCase()}`}
                  >
                    {isActive && (
                      <div 
                        className="absolute inset-1 rounded-[20px] transition-all duration-300 ease-out"
                        style={{
                          background: "linear-gradient(180deg, hsl(var(--primary) / 0.18) 0%, hsl(var(--primary) / 0.08) 100%)",
                          boxShadow: `
                            inset 0 1px 1px rgba(255,255,255,0.4),
                            inset 0 -1px 2px rgba(0,0,0,0.05),
                            0 0 16px 2px hsl(var(--primary) / 0.25),
                            0 4px 12px -2px hsl(var(--primary) / 0.15)
                          `,
                          border: "1px solid hsl(var(--primary) / 0.15)"
                        }}
                      />
                    )}
                    <Icon 
                      className={cn(
                        "h-[22px] w-[22px] relative z-10 transition-all duration-300",
                        isActive ? "stroke-[2.5px]" : "stroke-[1.75px]"
                      )} 
                    />
                    <span className={cn(
                      "text-[10px] relative z-10 transition-all duration-300",
                      isActive ? "font-semibold" : "font-medium"
                    )}>
                      {label}
                    </span>
                  </button>
                </Link>
              );
            })}
            
            {onAddRoute && (
              <>
                <div className="w-px h-8 bg-border/50 mx-1" />
                <button
                  onClick={onAddRoute}
                  className="relative flex items-center justify-center w-11 h-11 mr-1 rounded-full bg-primary text-primary-foreground shadow-lg transition-all duration-200 active:scale-95"
                  style={{
                    boxShadow: `
                      0 4px 14px -2px hsl(var(--primary) / 0.5),
                      0 2px 6px -1px hsl(var(--primary) / 0.3)
                    `
                  }}
                  data-testid="button-add-route"
                  aria-label="Add new route"
                >
                  <Plus className="h-5 w-5 stroke-[2.5px]" />
                </button>
              </>
            )}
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
