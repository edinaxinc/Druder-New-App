import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings, Shield, Database, Globe } from "lucide-react";

export default function AdminSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold" data-testid="text-settings-title">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">System configuration and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Authentication</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Login Method</span>
              <Badge variant="secondary">Phone / Email OTP</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">OTP Code (Development)</span>
              <Badge variant="outline" className="font-mono">1234</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Admin Access</span>
              <Badge variant="secondary">All Authenticated Users</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Database className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Database</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Provider</span>
              <Badge variant="secondary">PostgreSQL (Neon)</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">ORM</span>
              <Badge variant="secondary">Drizzle</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Status</span>
              <Badge variant="default">Connected</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Globe className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Application</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Environment</span>
              <Badge variant="secondary">Development</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Frontend</span>
              <Badge variant="secondary">React + Vite</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Backend</span>
              <Badge variant="secondary">Express + TypeScript</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Settings className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Features</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Route Assignment</span>
              <Badge variant="default">Enabled</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Trip Timer</span>
              <Badge variant="default">Enabled</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Ride History</span>
              <Badge variant="default">Enabled</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
