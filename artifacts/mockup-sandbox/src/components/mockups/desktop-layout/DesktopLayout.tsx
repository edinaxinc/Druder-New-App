import { useState } from "react";
import {
  Plus, Clock, ChevronRight, ArrowRight,
  MessageSquare, Settings, DollarSign, Users,
  Check, MoreHorizontal, Search, Bell,
  Navigation, Inbox, UserCircle2, Route,
  TrendingUp, MessagesSquare
} from "lucide-react";

const SIDEBAR_W = 220;

const NAV_ITEMS = [
  { label: "Routes", icon: Route, path: "/" },
  { label: "Chat", icon: MessagesSquare, path: "/chat" },
  { label: "Finance", icon: DollarSign, path: "/finance" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

const TAB_COLORS = {
  "my-routes": "#4285F4",
  "assigned": "#8B5CF6",
  "incoming": "#22C55E",
};

const ROUTES = [
  {
    id: 1, day: "Today", time: "8:00 AM",
    from: "123 Oak Ave, Pasadena", to: "LAX International Airport",
    client: "Johnson Family", color: "#4285F4", completed: false,
  },
  {
    id: 2, day: "Today", time: "9:30 AM",
    from: "456 Elm St, Glendale", to: "460 Maple Dr, Burbank",
    client: "Smith Kids", color: "#22C55E", completed: true,
  },
  {
    id: 3, day: "Tomorrow", time: "7:45 AM",
    from: "789 Pine Rd, Burbank", to: "North Hills High School",
    client: "Martinez Family", color: "#F97316", completed: false,
  },
  {
    id: 4, day: "Tomorrow", time: "8:15 AM",
    from: "321 Cedar Ln, Alhambra", to: "Arcadia High School",
    client: "Chen Family", color: "#8B5CF6", completed: false,
  },
  {
    id: 5, day: "Wednesday", time: "8:00 AM",
    from: "55 Hillside Dr, Monrovia", to: "Polytechnic School",
    client: "Williams Kids", color: "#EC4899", completed: false,
  },
];

function shortenCity(addr: string) {
  return addr.split(",")[0].replace(/^\d+ /, "").trim();
}

function RouteCard({ route }: { route: typeof ROUTES[0] }) {
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-[16px] bg-card border border-border/60 hover:border-border transition-all cursor-pointer hover:shadow-sm group">
      <div className="w-1 self-stretch rounded-full shrink-0 mt-0.5" style={{ backgroundColor: route.color }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-1">
          <Clock className="h-3 w-3 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground font-medium">{route.time}</span>
          {route.completed && (
            <span className="ml-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">
              <Check className="h-2.5 w-2.5" />Done
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 mb-1">
          <span className="text-[13px] font-bold text-foreground">{shortenCity(route.from)}</span>
          <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
          <span className="text-[13px] font-bold text-foreground">{shortenCity(route.to)}</span>
        </div>
        <span className="text-[11px] text-muted-foreground">{route.client}</span>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground shrink-0 mt-1 transition-colors" />
    </div>
  );
}

function DaySection({ day, routes }: { day: string; routes: typeof ROUTES }) {
  return (
    <div className="mb-5">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2 px-1">{day}</p>
      <div className="space-y-2">
        {routes.map(r => <RouteCard key={r.id} route={r} />)}
      </div>
    </div>
  );
}

export function DesktopLayout() {
  const [activeNav, setActiveNav] = useState("/");
  const [activeTab, setActiveTab] = useState<"my-routes" | "assigned" | "incoming">("my-routes");

  const days = ["Today", "Tomorrow", "Wednesday"];
  const groupedRoutes = days.map(day => ({
    day,
    routes: ROUTES.filter(r => r.day === day),
  })).filter(g => g.routes.length > 0);

  return (
    <div className="flex h-screen bg-muted/30 overflow-hidden select-none" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>

      {/* ── Sidebar ── */}
      <aside className="flex flex-col shrink-0 bg-background border-r border-border/60 z-10" style={{ width: SIDEBAR_W }}>

        {/* Brand */}
        <div className="px-4 pt-5 pb-3">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-[10px] bg-primary flex items-center justify-center shadow-sm">
              <Route className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="text-[17px] font-bold text-foreground tracking-tight">Druder</span>
          </div>

          {/* New Route button */}
          <button className="w-full h-9 rounded-[10px] bg-primary text-primary-foreground text-[13px] font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-sm">
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            New Route
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 bg-muted rounded-[10px] px-3 h-8">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="text-[12px] text-muted-foreground/70">Search…</span>
          </div>
        </div>

        <div className="h-px bg-border/40 mx-4 mb-2" />

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto py-1">
          {NAV_ITEMS.map(({ label, icon: Icon, path }) => {
            const isActive = activeNav === path;
            return (
              <button
                key={path}
                onClick={() => setActiveNav(path)}
                className={`w-full flex items-center gap-3 px-3 h-9 rounded-[10px] text-[13px] transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
                {label === "Chat" && (
                  <span className="ml-auto text-[10px] font-bold h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground flex items-center justify-center">3</span>
                )}
                {label === "Routes" && (
                  <span className="ml-auto text-[10px] font-bold h-4 min-w-4 px-1 rounded-full bg-muted-foreground/20 text-muted-foreground flex items-center justify-center">5</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User profile */}
        <div className="p-3">
          <div className="h-px bg-border/40 mb-3" />
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-[10px] hover:bg-muted cursor-pointer transition-colors">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#4285F4] to-[#8B5CF6] flex items-center justify-center shrink-0">
              <span className="text-[12px] font-bold text-white">JD</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-foreground truncate leading-tight">John Driver</p>
              <p className="text-[10px] text-muted-foreground truncate leading-tight">john@druder.app</p>
            </div>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
          </div>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <div className="h-11 border-b border-border/50 bg-background/70 backdrop-blur-sm flex items-center px-5 justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-foreground">My Routes</span>
            <span className="text-[12px] text-muted-foreground">· 5 this week</span>
          </div>
          <button className="w-7 h-7 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors relative">
            <Bell className="h-4 w-4" />
            <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-primary border-2 border-background" />
          </button>
        </div>

        {/* Content with centering */}
        <div className="flex-1 overflow-y-auto">
          <div className="flex justify-center min-h-full">
            <div className="w-full max-w-[480px] px-0">

              {/* Tab bar — sticky inside column */}
              <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-md border-b border-border/40 px-4 pt-3 pb-0">
                <div className="flex gap-0 relative pb-0">
                  {(["my-routes", "assigned", "incoming"] as const).map((tab, i) => {
                    const labels = { "my-routes": "My Routes", "assigned": "Assigned", "incoming": "Incoming" };
                    const counts = { "my-routes": 5, "assigned": 3, "incoming": 2 };
                    const isActive = activeTab === tab;
                    const color = TAB_COLORS[tab];
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] transition-colors`}
                        style={{ color: isActive ? color : "hsl(var(--muted-foreground))", fontWeight: isActive ? 700 : 500 }}
                      >
                        <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-[11px] font-bold text-white" style={{ backgroundColor: color }}>
                          {counts[tab]}
                        </span>
                        <span>{labels[tab]}</span>
                      </button>
                    );
                  })}
                  <div
                    className="absolute bottom-0 h-[2.5px] rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: TAB_COLORS[activeTab],
                      left: activeTab === "my-routes" ? "0%" : activeTab === "assigned" ? "33.33%" : "66.66%",
                      width: "33.33%",
                    }}
                  />
                </div>
              </div>

              {/* Route list */}
              <div className="px-4 pt-4 pb-8">
                {groupedRoutes.map(({ day, routes }) => (
                  <DaySection key={day} day={day} routes={routes} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Caption */}
      <div className="absolute bottom-3 right-4 text-[10px] text-muted-foreground/60 pointer-events-none">
        Option A — Sidebar + centered column · 1280 × 800
      </div>
    </div>
  );
}
