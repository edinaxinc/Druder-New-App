import { pgTable, text, varchar, boolean, integer } from "drizzle-orm/pg-core";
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

export type DayOfWeek = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday";

export const DAYS_OF_WEEK: DayOfWeek[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  sunday: "Sunday",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
};

export const routes = pgTable("routes", {
  id: varchar("id", { length: 36 }).primaryKey(),
  day: text("day").notNull(),
  pickupTime: text("pickup_time").notNull(),
  kidName: text("kid_name").notNull(),
  fromAddress: text("from_address").notNull(),
  toAddress: text("to_address").notNull(),
  note: text("note").notNull().default(""),
  isOneTime: boolean("is_one_time").notNull().default(false),
  isCompleted: boolean("is_completed").notNull().default(false),
  isDisabled: boolean("is_disabled").notNull().default(false),
  weekNumber: integer("week_number").notNull(),
});

export type Route = typeof routes.$inferSelect;

export const insertRouteSchema = z.object({
  day: z.enum(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday"]),
  pickupTime: z.string().min(1, "Pickup time is required"),
  kidName: z.string().min(1, "Kid's name is required"),
  fromAddress: z.string().min(1, "Pickup address is required"),
  toAddress: z.string().min(1, "Drop-off address is required"),
  note: z.string().optional().default(""),
  isOneTime: z.boolean().default(false),
});

export type InsertRoute = z.infer<typeof insertRouteSchema>;
