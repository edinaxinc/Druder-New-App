import { useLocation, Link } from "wouter";
import { useState, useRef, useEffect, useCallback } from "react";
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
  const [pressedIndex, setPressedIndex] = useState<number | null>(null);
  const [glassStyle, setGlassStyle] = useState({ left: 0, width: 0 });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeIndex = navItems.findIndex(item => item.path === location);

  const updateGlassPosition = useCallback(() => {
    const activeTab = tabRefs.current[activeIndex];
    const container = containerRef.current;
    if (activeTab && container) {
      const containerRect = container.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      setGlassStyle({
        left: tabRect.left - containerRect.left,
        width: tabRect.width,
      });
    }
  }, [activeIndex]);

  useEffect(() => {
    updateGlassPosition();
    window.addEventListener('resize', updateGlassPosition);
    return () => window.removeEventListener('resize', updateGlassPosition);
  }, [updateGlassPosition]);

  useEffect(() => {
    const timer = setTimeout(updateGlassPosition, 50);
    return () => clearTimeout(timer);
  }, [location, updateGlassPosition]);

  if (ios) {
    return (
      <div
        className="fixed bottom-0 left-0 right-0 z-50"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 4px)" }}
      >
        <div className="flex justify-center px-4">
          <nav
            className="w-full max-w-md bg-background/80 backdrop-blur-2xl rounded-[28px] border border-border/30 shadow-xl"
            style={{
              boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)"
            }}
            data-testid="bottom-navbar"
          >
            <div 
              ref={containerRef}
              className="relative flex items-center justify-between h-[68px] pl-[1px]"
            >
              <div className="relative flex items-center h-full">
                <div 
                  className="absolute pointer-events-none"
                  style={{
                    left: glassStyle.left,
                    width: glassStyle.width,
                    top: '2px',
                    bottom: '2px',
                    borderRadius: activeIndex === 0 ? '26px' : '26px',
                    background: "linear-gradient(180deg, hsl(var(--primary) / 0.20) 0%, hsl(var(--primary) / 0.10) 100%)",
                    boxShadow: `
                      inset 0 1px 2px rgba(255,255,255,0.5),
                      inset 0 -1px 2px rgba(0,0,0,0.05),
                      0 0 20px 4px hsl(var(--primary) / 0.20),
                      0 4px 16px -2px hsl(var(--primary) / 0.15)
                    `,
                    border: "1px solid hsl(var(--primary) / 0.20)",
                    transition: pressedIndex !== null 
                      ? "left 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.15s ease-out"
                      : "left 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.15s ease-out",
                    transform: pressedIndex === activeIndex ? "scaleX(1.05) scaleY(1.08)" : "scaleX(1) scaleY(1)",
                  }}
                />

                {navItems.map(({ path, label, icon: Icon }, index) => {
                  const isActive = location === path;
                  return (
                    <Link key={path} href={path}>
                      <button
                        ref={el => tabRefs.current[index] = el}
                        onPointerDown={() => setPressedIndex(index)}
                        onPointerUp={() => setPressedIndex(null)}
                        onPointerLeave={() => setPressedIndex(null)}
                        className={cn(
                          "relative flex flex-col items-center justify-center gap-1 w-[76px] h-[64px] transition-all duration-300 ease-out z-10",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                        data-testid={`nav-${label.toLowerCase()}`}
                      >
                        <Icon 
                          className={cn(
                            "h-[22px] w-[22px] transition-all duration-300",
                            isActive ? "stroke-[2.5px]" : "stroke-[1.75px]"
                          )} 
                        />
                        <span className={cn(
                          "text-[10px] transition-all duration-300",
                          isActive ? "font-semibold" : "font-medium"
                        )}>
                          {label}
                        </span>
                      </button>
                    </Link>
                  );
                })}
              </div>
              
              {onAddRoute && (
                <div className="flex items-center h-full pr-[1px]">
                  <div className="w-px h-10 bg-border/40 mx-2" />
                  <button
                    onClick={onAddRoute}
                    onPointerDown={() => setPressedIndex(99)}
                    onPointerUp={() => setPressedIndex(null)}
                    onPointerLeave={() => setPressedIndex(null)}
                    className={cn(
                      "relative flex items-center justify-center w-[64px] h-[64px] rounded-full bg-primary text-primary-foreground shadow-lg transition-all duration-200",
                      pressedIndex === 99 ? "scale-95" : "scale-100"
                    )}
                    style={{
                      boxShadow: `
                        0 4px 14px -2px hsl(var(--primary) / 0.5),
                        0 2px 6px -1px hsl(var(--primary) / 0.3)
                      `
                    }}
                    data-testid="button-add-route"
                    aria-label="Add new route"
                  >
                    <Plus className="h-6 w-6 stroke-[2.5px]" />
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>
    );
  }

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background border-border"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 2px)" }}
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
