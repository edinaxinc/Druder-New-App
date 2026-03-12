import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Settings, Shield, Database, Globe, Gavel } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminSettings() {
  const { toast } = useToast();
  const [bidMinPercent, setBidMinPercent] = useState("-30");
  const [bidMaxPercent, setBidMaxPercent] = useState("20");

  const { data: platformSettings } = useQuery<{ bidMinPercent: number; bidMaxPercent: number }>({
    queryKey: ["/api/admin/platform-settings/bid-range"],
    queryFn: async () => {
      const res = await fetch("/api/admin/platform-settings/bid-range", { credentials: "include" });
      return res.json();
    },
  });

  useEffect(() => {
    if (platformSettings) {
      setBidMinPercent(platformSettings.bidMinPercent.toString());
      setBidMaxPercent(platformSettings.bidMaxPercent.toString());
    }
  }, [platformSettings]);

  const updateBidRangeMutation = useMutation({
    mutationFn: async (data: { bidMinPercent: number; bidMaxPercent: number }) => {
      const res = await apiRequest("PUT", "/api/admin/platform-settings/bid-range", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-settings/bid-range"] });
      toast({ title: "Bid range limits updated", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update bid range", variant: "destructive" });
    },
  });

  const handleSaveBidRange = () => {
    const min = parseFloat(bidMinPercent);
    const max = parseFloat(bidMaxPercent);
    if (isNaN(min) || isNaN(max)) return;
    if (min >= 0) { toast({ title: "Min must be negative (e.g. -30)", variant: "destructive" }); return; }
    if (max <= 0) { toast({ title: "Max must be positive (e.g. 20)", variant: "destructive" }); return; }
    updateBidRangeMutation.mutate({ bidMinPercent: min, bidMaxPercent: max });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold" data-testid="text-settings-title">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">System configuration and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Gavel className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Bid Range Limits</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Platform-wide limits on how far drivers can adjust bid prices up or down from the projected rate.</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bidMinPercent">Min Adjustment (%)</Label>
                <Input
                  id="bidMinPercent"
                  type="number"
                  max="0"
                  value={bidMinPercent}
                  onChange={(e) => setBidMinPercent(e.target.value)}
                  placeholder="-30"
                  data-testid="input-bid-min-percent"
                />
                <p className="text-xs text-muted-foreground">e.g. -30 means drivers can bid 30% below projected</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bidMaxPercent">Max Adjustment (%)</Label>
                <Input
                  id="bidMaxPercent"
                  type="number"
                  min="0"
                  value={bidMaxPercent}
                  onChange={(e) => setBidMaxPercent(e.target.value)}
                  placeholder="20"
                  data-testid="input-bid-max-percent"
                />
                <p className="text-xs text-muted-foreground">e.g. 20 means drivers can bid 20% above projected</p>
              </div>
            </div>
            <Button
              onClick={handleSaveBidRange}
              disabled={updateBidRangeMutation.isPending}
              data-testid="button-save-bid-range"
              className="w-full"
            >
              {updateBidRangeMutation.isPending ? "Saving..." : "Save Bid Range"}
            </Button>
          </CardContent>
        </Card>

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
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm">Driver Bidding</span>
              <Badge variant="default">Enabled</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
