import { Switch, Route, useLocation } from "wouter";
import { useRef, useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { BottomNavbar } from "@/components/bottom-navbar";
import { Fab } from "@/components/fab";
import { CreateRouteProvider, useCreateRoute } from "@/contexts/create-route-context";
import { GlobalCreateRouteSheet } from "@/components/global-create-route-sheet";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import History from "@/pages/history";
import Login from "@/pages/login";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/settings" component={Settings} />
      <Route path="/history" component={History} />
      <Route path="/login" component={Login} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { openCreateSheet } = useCreateRoute();
  const [location] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location]);

  // Hide FAB and navbar on login page
  const showNavigation = location !== "/login";

  return (
    <>
      <div 
        ref={containerRef}
        className="min-h-screen bg-background" 
        style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: showNavigation ? "calc(env(safe-area-inset-bottom) + 80px)" : "env(safe-area-inset-bottom)" }}
      >
        <Router />
      </div>
      {showNavigation && (
        <>
          <Fab onClick={openCreateSheet} />
          <BottomNavbar onAddRoute={openCreateSheet} />
        </>
      )}
      <GlobalCreateRouteSheet />
      <Toaster />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <CreateRouteProvider>
            <AppContent />
          </CreateRouteProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
