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
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { GlobalCreateRouteSheet } from "@/components/global-create-route-sheet";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import History from "@/pages/history";
import Login from "@/pages/login";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }
  
  return <Component />;
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();
  
  if (location === "/login" && isAuthenticated && !isLoading) {
    return <Redirect to="/" />;
  }
  
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <ProtectedRoute component={Home} />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>
      <Route path="/history">
        <ProtectedRoute component={History} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { openCreateSheet } = useCreateRoute();
  const { isAuthenticated, isLoading } = useAuth();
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

  const showNavigation = location !== "/login" && isAuthenticated && !isLoading;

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
          <GlobalCreateRouteSheet />
        </>
      )}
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
