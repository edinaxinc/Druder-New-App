import { useMutation, useQuery } from "@tanstack/react-query";
import { InsertRoute, UserProfile } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCreateRoute } from "@/contexts/create-route-context";
import { CreateRouteSheet } from "@/components/create-route-sheet";

export function GlobalCreateRouteSheet() {
  const { isOpen, closeCreateSheet } = useCreateRoute();
  const { toast } = useToast();
  
  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const createMutation = useMutation({
    mutationFn: async (route: InsertRoute) => {
      const res = await apiRequest("POST", "/api/routes", route);
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      closeCreateSheet();
      toast({ title: "Route created successfully", variant: "success" });
      if (variables.driverId && variables.driverId !== "none") {
        window.dispatchEvent(new CustomEvent("druder:route-assigned", { detail: { tab: "assigned" } }));
      }
    },
    onError: () => {
      toast({ title: "Failed to create route", variant: "destructive" });
    },
  });

  return (
    <CreateRouteSheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeCreateSheet();
      }}
      onSubmit={(route) => createMutation.mutate(route)}
      isPending={createMutation.isPending}
      userProfile={profile}
    />
  );
}
