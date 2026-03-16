import { pgTable, text, varchar, boolean, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const appUsers = pgTable("app_users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  phone: text("phone").unique(),
  email: text("email").unique(),
  fullName: text("full_name").notNull().default(""),
  phoneVerified: boolean("phone_verified").notNull().default(false),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type AppUser = typeof appUsers.$inferSelect;

export const insertAppUserSchema = z.object({
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  fullName: z.string().min(1, "Full name is required"),
  phoneVerified: z.boolean().optional().default(false),
  emailVerified: z.boolean().optional().default(false),
});

export type InsertAppUser = z.infer<typeof insertAppUserSchema>;

export const clients = pgTable("clients", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type Client = typeof clients.$inferSelect;

export const insertClientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().min(1, "Color is required"),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
});

export type InsertClient = z.infer<typeof insertClientSchema>;

export const drivers = pgTable("drivers", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  color: text("color").notNull().default("#6B7280"),
  userId: varchar("user_id", { length: 36 }),
  ownerId: varchar("owner_id", { length: 36 }),
  hourlyDrivingRate: real("hourly_driving_rate"),
  hourlyWaitingRate: real("hourly_waiting_rate"),
  pricePerStop: real("price_per_stop"),
  roundTripPercent: real("round_trip_percent"),
  pricingUpdatedAt: timestamp("pricing_updated_at"),
  pricingAgreedAt: timestamp("pricing_agreed_at"),
  agreedHourlyDrivingRate: real("agreed_hourly_driving_rate"),
  agreedHourlyWaitingRate: real("agreed_hourly_waiting_rate"),
  agreedPricePerStop: real("agreed_price_per_stop"),
  agreedRoundTripPercent: real("agreed_round_trip_percent"),
  includeInBroadcast: boolean("include_in_broadcast").notNull().default(true),
  reimburseTolls: boolean("reimburse_tolls"),
});

export type Driver = typeof drivers.$inferSelect;

export const insertDriverSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().optional().default(""),
  color: z.string().optional(),
  userId: z.string().optional().nullable(),
  hourlyDrivingRate: z.number().min(0).optional().nullable(),
  hourlyWaitingRate: z.number().min(0).optional().nullable(),
  pricePerStop: z.number().min(0).optional().nullable(),
  roundTripPercent: z.number().min(0).max(100).optional().nullable(),
  includeInBroadcast: z.boolean().optional().default(true),
  reimburseTolls: z.boolean().optional().nullable(),
});

export type InsertDriver = z.infer<typeof insertDriverSchema>;

export const TOLL_HANDLING_OPTIONS = ["include", "driver_absorbs", "passthrough"] as const;
export type TollHandling = typeof TOLL_HANDLING_OPTIONS[number];

export const pricingSettings = pgTable("pricing_settings", {
  id: varchar("id", { length: 36 }).primaryKey(),
  weeklyRate: real("weekly_rate").notNull().default(0),
  hourlyDrivingRate: real("hourly_driving_rate").notNull().default(0),
  hourlyWaitingRate: real("hourly_waiting_rate").notNull().default(0),
  pricePerStop: real("price_per_stop").notNull().default(0),
  roundTripPercent: real("round_trip_percent").notNull().default(50),
  tollHandling: text("toll_handling").notNull().default("driver_absorbs"),
  reimburseTolls: boolean("reimburse_tolls").notNull().default(false),
  ownerId: varchar("owner_id", { length: 36 }),
  updatedAt: timestamp("updated_at"),
});

export type PricingSettings = typeof pricingSettings.$inferSelect;

export const insertPricingSettingsSchema = z.object({
  weeklyRate: z.number().min(0, "Weekly rate must be positive"),
  hourlyDrivingRate: z.number().min(0, "Hourly driving rate must be positive"),
  hourlyWaitingRate: z.number().min(0, "Hourly waiting rate must be positive"),
  pricePerStop: z.number().min(0, "Price per stop must be positive"),
  roundTripPercent: z.number().min(0).max(100, "Round-trip percent must be 0-100"),
  tollHandling: z.enum(["include", "driver_absorbs", "passthrough"]).default("driver_absorbs"),
  reimburseTolls: z.boolean().default(false),
});

export type InsertPricingSettings = z.infer<typeof insertPricingSettingsSchema>;

export const userProfile = pgTable("user_profile", {
  id: varchar("id", { length: 36 }).primaryKey(),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  profilePhotoUrl: text("profile_photo_url"),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type UserProfile = typeof userProfile.$inferSelect;

export const insertUserProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional().default(""),
  profilePhotoUrl: z.string().optional().nullable(),
});

export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;

export type DayOfWeek = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export const DAYS_OF_WEEK: DayOfWeek[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  sunday: "Sunday",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
};

export function generatePastelColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 55%, 85%)`;
}

export const CLIENT_COLORS = [
  "#3B82F6", // blue
  "#10B981", // green
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // violet
  "#EC4899", // pink
  "#06B6D4", // cyan
  "#F97316", // orange
];

export type AssignmentStatus = "pending" | "accepted" | "rejected";

export type TimerState = "idle" | "driving" | "waiting" | "waiting_return" | "driving_return" | "completed";

export const routes = pgTable("routes", {
  id: varchar("id", { length: 36 }).primaryKey(),
  day: text("day"),
  scheduledDate: text("scheduled_date"),
  pickupTime: text("pickup_time").notNull(),
  clientIds: text("client_ids").array(),
  clientNames: text("client_names").array(),
  driverId: varchar("driver_id", { length: 36 }),
  driverName: text("driver_name"),
  fromAddress: text("from_address").notNull(),
  fromAddressName: text("from_address_name"),
  fromAddressIcon: text("from_address_icon").default("other"),
  toAddress: text("to_address").notNull(),
  toAddressName: text("to_address_name"),
  toAddressIcon: text("to_address_icon").default("other"),
  stops: text("stops").array(),
  note: text("note").notNull().default(""),
  isOneTime: boolean("is_one_time").notNull().default(false),
  isRoundTrip: boolean("is_round_trip").notNull().default(false),
  isCompleted: boolean("is_completed").notNull().default(false),
  isDisabled: boolean("is_disabled").notNull().default(false),
  weekNumber: integer("week_number").notNull(),
  price: real("price"),
  timerStarted: timestamp("timer_started"),
  timerEnded: timestamp("timer_ended"),
  timerState: text("timer_state").$type<TimerState>().default("idle"),
  drivingStartTime: timestamp("driving_start_time"),
  waitingStartTime: timestamp("waiting_start_time"),
  totalDrivingSeconds: integer("total_driving_seconds").default(0),
  totalWaitingSeconds: integer("total_waiting_seconds").default(0),
  currentStopIndex: integer("current_stop_index").default(0),
  arrivalTimes: jsonb("arrival_times").$type<{ step: string; time: string }[]>(),
  assignmentStatus: text("assignment_status").$type<AssignmentStatus>(),
  shareClientInfo: boolean("share_client_info").notNull().default(false),
  sharedClientName: text("shared_client_name"),
  sharedClientPhone: text("shared_client_phone"),
  assignerName: text("assigner_name"),
  assignerPhone: text("assigner_phone"),
  assignerClientId: varchar("assigner_client_id", { length: 36 }),
  ownerId: varchar("owner_id", { length: 36 }),
  assignmentType: text("assignment_type").$type<"specific" | "open" | "bid">().default("specific"),
  tollCostUsd: real("toll_cost_usd"),
});

export type Route = typeof routes.$inferSelect;

export const insertRouteSchema = z.object({
  day: z.enum(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]).optional().nullable(),
  scheduledDate: z.string().optional().nullable(),
  pickupTime: z.string().min(1, "Pickup time is required"),
  clientIds: z.array(z.string()).optional().nullable(),
  clientNames: z.array(z.string()).optional().nullable(),
  driverId: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  fromAddress: z.string().min(1, "Pickup address is required"),
  fromAddressName: z.string().optional().nullable(),
  fromAddressIcon: z.string().optional().default("other"),
  toAddress: z.string().min(1, "Drop-off address is required"),
  toAddressName: z.string().optional().nullable(),
  toAddressIcon: z.string().optional().default("other"),
  stops: z.array(z.string()).optional().nullable(),
  note: z.string().optional().default(""),
  isOneTime: z.boolean().default(false),
  isRoundTrip: z.boolean().default(false),
  price: z.number().optional().nullable(),
  duration: z.number().optional().nullable(),
  drivingSeconds: z.number().optional().nullable(),
  waitingSeconds: z.number().optional().nullable(),
  stopsCount: z.number().optional().nullable(),
  addToHistoryDirectly: z.boolean().optional().default(false),
  assignmentStatus: z.enum(["pending", "accepted", "rejected"]).optional().nullable(),
  shareClientInfo: z.boolean().optional().default(false),
  sharedClientName: z.string().optional().nullable(),
  sharedClientPhone: z.string().optional().nullable(),
  assignerName: z.string().optional().nullable(),
  assignerPhone: z.string().optional().nullable(),
  assignerClientId: z.string().optional().nullable(),
  assignmentType: z.enum(["specific", "open", "bid"]).default("specific"),
});

export type InsertRoute = z.infer<typeof insertRouteSchema>;

export const rideHistory = pgTable("ride_history", {
  id: varchar("id", { length: 36 }).primaryKey(),
  routeId: varchar("route_id", { length: 36 }),
  clientIds: text("client_ids").array(),
  clientNames: text("client_names").array(),
  driverId: varchar("driver_id", { length: 36 }),
  driverName: text("driver_name"),
  fromAddress: text("from_address").notNull(),
  fromAddressName: text("from_address_name"),
  fromAddressIcon: text("from_address_icon").default("other"),
  toAddress: text("to_address").notNull(),
  toAddressName: text("to_address_name"),
  toAddressIcon: text("to_address_icon").default("other"),
  stops: text("stops").array(),
  completedAt: timestamp("completed_at").notNull(),
  isRecurring: boolean("is_recurring").notNull().default(false),
  isRoundTrip: boolean("is_round_trip").notNull().default(false),
  price: real("price"),
  duration: integer("duration"),
  drivingSeconds: integer("driving_seconds").default(0),
  waitingSeconds: integer("waiting_seconds").default(0),
  stopsCount: integer("stops_count").default(0),
  driverPaid: boolean("driver_paid").notNull().default(false),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type RideHistory = typeof rideHistory.$inferSelect;

export const insertRideHistorySchema = z.object({
  clientIds: z.array(z.string()).optional().nullable(),
  clientNames: z.array(z.string()).optional().nullable(),
  driverId: z.string().optional().nullable(),
  driverName: z.string().optional().nullable(),
  fromAddress: z.string().min(1, "From address is required"),
  fromAddressName: z.string().optional().nullable(),
  fromAddressIcon: z.string().optional().nullable(),
  toAddress: z.string().min(1, "To address is required"),
  toAddressName: z.string().optional().nullable(),
  toAddressIcon: z.string().optional().nullable(),
  stops: z.array(z.string()).optional().nullable(),
  completedAt: z.string().min(1, "Completion date is required"),
  isRecurring: z.boolean().default(false),
  isRoundTrip: z.boolean().default(false),
  price: z.number().optional().nullable(),
  duration: z.number().optional().nullable(),
  drivingSeconds: z.number().optional().nullable(),
  waitingSeconds: z.number().optional().nullable(),
  stopsCount: z.number().optional().nullable(),
});

export type InsertRideHistory = z.infer<typeof insertRideHistorySchema>;

export const ADDRESS_ICONS = [
  { id: "home", label: "Home", icon: "Home" },
  { id: "school", label: "School", icon: "School" },
  { id: "synagogue", label: "Synagogue", icon: "Church" },
  { id: "restaurant", label: "Restaurant", icon: "UtensilsCrossed" },
  { id: "store", label: "Store", icon: "Store" },
  { id: "office", label: "Office", icon: "Building2" },
  { id: "park", label: "Park", icon: "Trees" },
  { id: "hospital", label: "Hospital", icon: "Hospital" },
  { id: "other", label: "Other", icon: "MapPin" },
] as const;

export type AddressIconId = typeof ADDRESS_ICONS[number]["id"];

export const addresses = pgTable("addresses", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  icon: text("icon").notNull().default("other"),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type Address = typeof addresses.$inferSelect;

export const insertAddressSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().min(1, "Address is required"),
  icon: z.string().default("other"),
});

export type InsertAddress = z.infer<typeof insertAddressSchema>;

export const invoiceBranding = pgTable("invoice_branding", {
  id: varchar("id", { length: 36 }).primaryKey(),
  companyName: text("company_name"),
  companyAddress: text("company_address"),
  companyLogoUrl: text("company_logo_url"),
  primaryColor: text("primary_color"),
  contactEmail: text("contact_email"),
  phoneNumber: text("phone_number"),
  taxId: text("tax_id"),
  paymentDetails: text("payment_details"),
  invoiceNote: text("invoice_note"),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type InvoiceBranding = typeof invoiceBranding.$inferSelect;

export const insertInvoiceBrandingSchema = z.object({
  companyName: z.string().optional().nullable(),
  companyAddress: z.string().optional().nullable(),
  companyLogoUrl: z.string().optional().nullable(),
  primaryColor: z.string().optional().nullable(),
  contactEmail: z.string().email().optional().nullable().or(z.literal("")),
  phoneNumber: z.string().optional().nullable(),
  taxId: z.string().optional().nullable(),
  paymentDetails: z.string().optional().nullable(),
  invoiceNote: z.string().optional().nullable(),
});

export type InsertInvoiceBranding = z.infer<typeof insertInvoiceBrandingSchema>;

export type InvoiceStatus = "draft" | "sent" | "paid";

export const invoices = pgTable("invoices", {
  id: varchar("id", { length: 36 }).primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  clientId: varchar("client_id", { length: 36 }),
  clientName: text("client_name").notNull(),
  clientColor: text("client_color").notNull().default("#6B7280"),
  status: text("status").$type<InvoiceStatus>().notNull().default("draft"),
  totalAmount: real("total_amount").notNull().default(0),
  amountPaid: real("amount_paid").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  sentAt: timestamp("sent_at"),
  paidAt: timestamp("paid_at"),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type Invoice = typeof invoices.$inferSelect;

export const insertInvoiceSchema = z.object({
  clientId: z.string().optional().nullable(),
  clientName: z.string().min(1, "Client name is required"),
  clientColor: z.string().optional().default("#6B7280"),
  rideHistoryIds: z.array(z.string()).min(1, "At least one ride is required"),
});

export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

export const invoiceItems = pgTable("invoice_items", {
  id: varchar("id", { length: 36 }).primaryKey(),
  invoiceId: varchar("invoice_id", { length: 36 }).notNull(),
  rideHistoryId: varchar("ride_history_id", { length: 36 }).notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull().default(0),
  completedAt: timestamp("completed_at"),
  fromAddress: text("from_address"),
  toAddress: text("to_address"),
});

export type InvoiceItem = typeof invoiceItems.$inferSelect;

export const bidPricingSettings = pgTable("bid_pricing_settings", {
  id: varchar("id", { length: 36 }).primaryKey(),
  hourlyDrivingRate: real("hourly_driving_rate").notNull().default(0),
  hourlyWaitingRate: real("hourly_waiting_rate").notNull().default(0),
  pricePerStop: real("price_per_stop").notNull().default(0),
  roundTripPercent: real("round_trip_percent").notNull().default(50),
  reimburseTolls: boolean("reimburse_tolls").notNull().default(false),
  ownerId: varchar("owner_id", { length: 36 }),
  updatedAt: timestamp("updated_at"),
});

export type BidPricingSettings = typeof bidPricingSettings.$inferSelect;

export const insertBidPricingSettingsSchema = z.object({
  hourlyDrivingRate: z.number().min(0, "Hourly driving rate must be positive"),
  hourlyWaitingRate: z.number().min(0, "Hourly waiting rate must be positive"),
  pricePerStop: z.number().min(0, "Price per stop must be positive"),
  roundTripPercent: z.number().min(0).max(100, "Round-trip percent must be 0-100"),
  reimburseTolls: z.boolean().default(false),
});

export type InsertBidPricingSettings = z.infer<typeof insertBidPricingSettingsSchema>;

export const platformSettings = pgTable("platform_settings", {
  id: varchar("id", { length: 36 }).primaryKey(),
  bidMinPercent: real("bid_min_percent").notNull().default(-30),
  bidMaxPercent: real("bid_max_percent").notNull().default(20),
  updatedAt: timestamp("updated_at"),
});

export type PlatformSettings = typeof platformSettings.$inferSelect;

export const insertPlatformSettingsSchema = z.object({
  bidMinPercent: z.number().min(-100).max(0),
  bidMaxPercent: z.number().min(0).max(200),
});

export type InsertPlatformSettings = z.infer<typeof insertPlatformSettingsSchema>;

export const routeBids = pgTable("route_bids", {
  id: varchar("id", { length: 36 }).primaryKey(),
  routeId: varchar("route_id", { length: 36 }).notNull(),
  driverId: varchar("driver_id", { length: 36 }).notNull(),
  driverName: text("driver_name").notNull(),
  driverUserId: varchar("driver_user_id", { length: 36 }),
  adjustmentPercent: real("adjustment_percent").notNull().default(0),
  adjustedDrivingRate: real("adjusted_driving_rate").notNull().default(0),
  adjustedWaitingRate: real("adjusted_waiting_rate").notNull().default(0),
  adjustedPricePerStop: real("adjusted_price_per_stop").notNull().default(0),
  adjustedRoundTripPercent: real("adjusted_round_trip_percent").notNull().default(50),
  bidAmount: real("bid_amount").notNull().default(0),
  status: text("status").$type<"pending" | "accepted" | "rejected">().notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  ownerId: varchar("owner_id", { length: 36 }),
});

export type RouteBid = typeof routeBids.$inferSelect;

export const insertRouteBidSchema = z.object({
  adjustmentPercent: z.number(),
  adjustedDrivingRate: z.number().min(0),
  adjustedWaitingRate: z.number().min(0),
  adjustedPricePerStop: z.number().min(0),
  adjustedRoundTripPercent: z.number().min(0).max(100),
  bidAmount: z.number().min(0),
});

export type InsertRouteBid = z.infer<typeof insertRouteBidSchema>;
