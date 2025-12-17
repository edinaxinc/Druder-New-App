import { useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Route, DayOfWeek, DAYS_OF_WEEK, DAY_LABELS, InsertRoute, insertRouteSchema } from "@shared/schema";
import { MapPin, Clock, User, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

interface EditRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, route: InsertRoute) => void;
  isPending: boolean;
}

export function EditRouteSheet({ route, open, onOpenChange, onSubmit, isPending }: EditRouteSheetProps) {
  const form = useForm<InsertRoute>({
    resolver: zodResolver(insertRouteSchema),
    defaultValues: {
      day: "sunday",
      pickupTime: "",
      kidName: "",
      fromAddress: "",
      toAddress: "",
      note: "",
      isOneTime: false,
    },
  });

  useEffect(() => {
    if (route && open) {
      form.reset({
        day: route.day,
        pickupTime: route.pickupTime,
        kidName: route.kidName,
        fromAddress: route.fromAddress,
        toAddress: route.toAddress,
        note: route.note || "",
        isOneTime: route.isOneTime,
      });
    }
  }, [route, open, form]);

  const handleSubmit = (data: InsertRoute) => {
    if (route) {
      onSubmit(route.id, data);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
    }
    onOpenChange(newOpen);
  };

  if (!route) return null;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] rounded-t-xl overflow-y-auto">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-xl">Edit Route</SheetTitle>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="day"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Day</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="edit-select-day">
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((d) => (
                        <SelectItem key={d} value={d} data-testid={`edit-option-day-${d}`}>
                          {DAY_LABELS[d]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="pickupTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Pickup Time
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="time"
                      className="h-12"
                      data-testid="edit-input-pickup-time"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="kidName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    Kid's Name
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Emma"
                      className="h-12"
                      data-testid="edit-input-kid-name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="fromAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    Pickup Address
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Lincoln Elementary School"
                      className="h-12"
                      data-testid="edit-input-from-address"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="toAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    Drop-off Address
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., 123 Main Street"
                      className="h-12"
                      data-testid="edit-input-to-address"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Notes (optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any special instructions..."
                      rows={3}
                      className="resize-none"
                      data-testid="edit-input-note"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isOneTime"
              render={({ field }) => (
                <FormItem className="flex items-center space-x-3 py-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="edit-checkbox-one-time"
                    />
                  </FormControl>
                  <FormLabel className="text-sm cursor-pointer !mt-0">
                    This is a one-time route (will be deleted after completion)
                  </FormLabel>
                </FormItem>
              )}
            />

            <SheetFooter className="flex flex-row gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-12"
                onClick={() => handleOpenChange(false)}
                data-testid="edit-button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 h-12"
                disabled={isPending}
                data-testid="edit-button-save-route"
              >
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
