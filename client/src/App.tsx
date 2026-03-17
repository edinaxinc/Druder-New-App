import { Switch, Route, useLocation } from "wouter";
import { useRef, useEffect, useState } from "react";
import { SplashScreen } from "@/components/splash-screen";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { BottomNavbar } from "@/components/bottom-navbar";
import { Fab } from "@/components/fab";
import { CreateRouteProvider, useCreateRoute } from "@/contexts/create-route-context";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { GlobalCreateRouteSheet } from "@/components/global-create-route-sheet";
import { OfflineBanner } from "@/components/offline-banner";
import { useOfflineSync } from "@/hooks/use-offline-sync";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import Finance from "@/pages/finance";
import Chat from "@/pages/chat";
import Login from "@/pages/login";
import AdminLayout from "@/pages/admin/admin-layout";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminUserDetail from "@/pages/admin/user-detail";
import AdminRoutes from "@/pages/admin/routes";
import AdminClients from "@/pages/admin/clients";
import AdminDrivers from "@/pages/admin/drivers";
import AdminAddresses from "@/pages/admin/addresses";
import AdminHistory from "@/pages/admin/history";
import AdminSettings from "@/pages/admin/settings";
import AdminApiReference from "@/pages/admin/api-reference";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <Component />;
}

function AdminPage({ children }: { children: React.ReactNode }) {
  return (
    <AdminLayout>
      {children}
    </AdminLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <ProtectedRoute component={Home} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} />} />
      <Route path="/chat" component={() => <ProtectedRoute component={Chat} />} />
      <Route path="/history" component={() => { window.location.replace("/finance"); return null; }} />
      <Route path="/finance" component={() => <ProtectedRoute component={Finance} />} />
      <Route path="/login" component={Login} />
      <Route path="/admin" component={() => <ProtectedRoute component={() => <AdminPage><AdminDashboard /></AdminPage>} />} />
      <Route path="/admin/users/:id">
        {(params) => <ProtectedRoute component={() => <AdminPage><AdminUserDetail userId={params.id} /></AdminPage>} />}
      </Route>
      <Route path="/admin/users" component={() => <ProtectedRoute component={() => <AdminPage><AdminUsers /></AdminPage>} />} />
      <Route path="/admin/routes" component={() => <ProtectedRoute component={() => <AdminPage><AdminRoutes /></AdminPage>} />} />
      <Route path="/admin/clients" component={() => <ProtectedRoute component={() => <AdminPage><AdminClients /></AdminPage>} />} />
      <Route path="/admin/drivers" component={() => <ProtectedRoute component={() => <AdminPage><AdminDrivers /></AdminPage>} />} />
      <Route path="/admin/addresses" component={() => <ProtectedRoute component={() => <AdminPage><AdminAddresses /></AdminPage>} />} />
      <Route path="/admin/history" component={() => <ProtectedRoute component={() => <AdminPage><AdminHistory /></AdminPage>} />} />
      <Route path="/admin/settings" component={() => <ProtectedRoute component={() => <AdminPage><AdminSettings /></AdminPage>} />} />
      <Route path="/admin/api" component={() => <ProtectedRoute component={() => <AdminPage><AdminApiReference /></AdminPage>} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { openCreateSheet } = useCreateRoute();
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  useOfflineSync();

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location]);

  const showNavigation = location !== "/login" && !location.startsWith("/admin") && isAuthenticated;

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
      <OfflineBanner />
      <Toaster />
    </>
  );
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const hasGoogleAuth = !!GOOGLE_CLIENT_ID;

function GoogleWrapper({ children }: { children: React.ReactNode }) {
  if (hasGoogleAuth) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        {children}
      </GoogleOAuthProvider>
    );
  }
  return <>{children}</>;
}

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem("splashSeen");
  });

  const handleSplashComplete = () => {
    sessionStorage.setItem("splashSeen", "1");
    setShowSplash(false);
  };

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GoogleWrapper>
        <ThemeProvider>
          <TooltipProvider>
            <AuthProvider>
              <CreateRouteProvider>
                <AppContent />
              </CreateRouteProvider>
            </AuthProvider>
          </TooltipProvider>
        </ThemeProvider>
      </GoogleWrapper>
    </QueryClientProvider>
  );
}

export default App;
