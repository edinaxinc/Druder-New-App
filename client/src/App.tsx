import { Switch, Route, useLocation, Redirect } from "wouter";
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
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import History from "@/pages/history";
import Login from "@/pages/login";
import { Loader2 } from "lucide-react";

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/settings" component={Settings} />
      <Route path="/history" component={History} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { currentUser, isLoading } = useAuth();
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

  // Seed test users on mount
  useEffect(() => {
    fetch("/api/auth/seed-test-users", { method: "POST" }).catch(() => {});
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route>
          <Redirect to="/login" />
        </Route>
      </Switch>
    );
  }

  return (
    <>
      <div 
        ref={containerRef}
        className="min-h-screen bg-background" 
        style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "calc(env(safe-area-inset-bottom) + 80px)" }}
      >
        <AuthenticatedRouter />
      </div>
      <Fab onClick={openCreateSheet} />
      <BottomNavbar onAddRoute={openCreateSheet} />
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
          <AuthProvider>
            <CreateRouteProvider>
              <AppContent />
            </CreateRouteProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
