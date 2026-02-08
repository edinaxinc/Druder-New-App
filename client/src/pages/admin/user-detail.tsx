import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Trash2,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  UserCircle,
  Car,
  MapPin,
  Clock,
  MapPinned,
  Activity,
} from "lucide-react";

interface UserDetail {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
  routesCount: number;
  clientsCount: number;
  driversCount: number;
  addressesCount: number;
  tripsCount: number;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function AdminUserDetail({ userId }: { userId: string }) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const { data: user, isLoading } = useQuery<UserDetail>({
    queryKey: [`/api/admin/users/${userId}`],
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/admin/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "User deleted successfully" });
      setLocation("/admin/users");
    },
    onError: (error: Error) => {
      toast({ title: "Failed to delete user", description: error.message, variant: "destructive" });
    },
  });

  const summaryItems = [
    { label: "Clients", count: user?.clientsCount ?? 0, icon: UserCircle, href: `/admin/clients?userId=${userId}` },
    { label: "Drivers", count: user?.driversCount ?? 0, icon: Car, href: `/admin/drivers?userId=${userId}` },
    { label: "Routes", count: user?.routesCount ?? 0, icon: MapPin, href: `/admin/routes?userId=${userId}` },
    { label: "Trips", count: user?.tripsCount ?? 0, icon: Clock, href: `/admin/history?userId=${userId}` },
    { label: "Addresses", count: user?.addressesCount ?? 0, icon: MapPinned, href: `/admin/addresses?userId=${userId}` },
  ];

  const quickActions = [
    { label: "View Clients", icon: UserCircle, href: `/admin/clients?userId=${userId}` },
    { label: "View Drivers", icon: Car, href: `/admin/drivers?userId=${userId}` },
    { label: "View Routes", icon: MapPin, href: `/admin/routes?userId=${userId}` },
    { label: "View History", icon: Clock, href: `/admin/history?userId=${userId}` },
    { label: "View Addresses", icon: MapPinned, href: `/admin/addresses?userId=${userId}` },
    { label: "View Activity", icon: Activity, href: `/admin/history?userId=${userId}` },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">User not found</p>
        <Button variant="ghost" onClick={() => setLocation("/admin/users")} className="mt-4">
          Back to Users
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/admin/users")}
          data-testid="button-back-users"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        {deleteConfirm ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Are you sure?</span>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-user"
            >
              {deleteMutation.isPending ? "Deleting..." : "Yes, Delete"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteConfirm(false)}
              data-testid="button-cancel-delete-user"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteConfirm(true)}
            data-testid="button-delete-user"
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Delete User
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-base">User Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14">
                <AvatarFallback className="text-lg bg-muted">
                  {getInitials(user.fullName || "?")}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-lg font-semibold" data-testid="text-user-detail-name">{user.fullName}</h3>
                {(user.phoneVerified || user.emailVerified) && (
                  <Badge variant="default" className="mt-1" data-testid="badge-user-detail-verified">
                    Verified
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {user.email && (
                <div className="flex items-center gap-2 text-sm" data-testid="text-user-detail-email">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Email</div>
                    <div className="text-muted-foreground">{user.email}</div>
                    {user.emailVerified && (
                      <span className="flex items-center gap-1 text-xs text-green-500 mt-0.5">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              )}
              {user.phone && (
                <div className="flex items-center gap-2 text-sm" data-testid="text-user-detail-phone">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Phone</div>
                    <div className="text-muted-foreground">{user.phone}</div>
                    {user.phoneVerified && (
                      <span className="flex items-center gap-1 text-xs text-green-500 mt-0.5">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              )}
              {user.createdAt && (
                <div className="flex items-center gap-2 text-sm" data-testid="text-user-detail-joined">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Joined</div>
                    <div className="text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data Summary</CardTitle>
              <p className="text-sm text-muted-foreground">Quick overview of this user's data. Click to view in Data Management.</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
                {summaryItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setLocation(item.href)}
                    className="flex flex-col items-center gap-1 p-3 rounded-md hover-elevate cursor-pointer"
                    data-testid={`summary-${item.label.toLowerCase()}`}
                  >
                    <item.icon className="h-6 w-6 text-muted-foreground" />
                    <span className="text-2xl font-bold">{item.count}</span>
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {quickActions.map((action) => (
                  <Button
                    key={action.label}
                    variant="outline"
                    className="justify-start gap-2"
                    onClick={() => setLocation(action.href)}
                    data-testid={`action-${action.label.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <action.icon className="h-4 w-4" />
                    {action.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
