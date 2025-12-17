import { type User, type InsertUser, type Route, type InsertRoute, users, routes } from "@shared/schema";
import { db } from "./db";
import { eq, asc } from "drizzle-orm";
import { randomUUID } from "crypto";

function getWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.floor(diff / oneWeek);
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getAllRoutes(): Promise<Route[]>;
  getRoute(id: string): Promise<Route | undefined>;
  createRoute(route: InsertRoute): Promise<Route>;
  updateRoute(id: string, route: InsertRoute): Promise<Route | undefined>;
  toggleRouteComplete(id: string): Promise<Route | undefined>;
  toggleRouteDisable(id: string): Promise<Route | undefined>;
  deleteRoute(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  private currentWeek: number;

  constructor() {
    this.currentWeek = getWeekNumber();
  }

  private async resetWeeklyCompletions(): Promise<void> {
    const week = getWeekNumber();
    if (week !== this.currentWeek) {
      this.currentWeek = week;
      
      const allRoutes = await db.select().from(routes);
      
      for (const route of allRoutes) {
        if (route.isOneTime && route.isCompleted) {
          await db.delete(routes).where(eq(routes.id, route.id));
        } else {
          await db.update(routes)
            .set({ isCompleted: false, weekNumber: week })
            .where(eq(routes.id, route.id));
        }
      }
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const [user] = await db
      .insert(users)
      .values({ ...insertUser, id })
      .returning();
    return user;
  }

  async getAllRoutes(): Promise<Route[]> {
    await this.resetWeeklyCompletions();
    return db.select().from(routes).orderBy(asc(routes.pickupTime));
  }

  async getRoute(id: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    return route || undefined;
  }

  async createRoute(insertRoute: InsertRoute): Promise<Route> {
    const id = randomUUID();
    const [route] = await db
      .insert(routes)
      .values({
        id,
        day: insertRoute.day,
        pickupTime: insertRoute.pickupTime,
        kidName: insertRoute.kidName,
        fromAddress: insertRoute.fromAddress,
        toAddress: insertRoute.toAddress,
        note: insertRoute.note || "",
        isOneTime: insertRoute.isOneTime || false,
        isCompleted: false,
        isDisabled: false,
        weekNumber: getWeekNumber(),
      })
      .returning();
    return route;
  }

  async updateRoute(id: string, insertRoute: InsertRoute): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [existingRoute] = await db.select().from(routes).where(eq(routes.id, id));
    if (!existingRoute) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({
        day: insertRoute.day,
        pickupTime: insertRoute.pickupTime,
        kidName: insertRoute.kidName,
        fromAddress: insertRoute.fromAddress,
        toAddress: insertRoute.toAddress,
        note: insertRoute.note || "",
        isOneTime: insertRoute.isOneTime || false,
      })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async toggleRouteComplete(id: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route || route.isDisabled) return undefined;
    
    const newCompleted = !route.isCompleted;
    
    if (route.isOneTime && newCompleted) {
      await db.delete(routes).where(eq(routes.id, id));
      return { ...route, isCompleted: true };
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ isCompleted: newCompleted })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async toggleRouteDisable(id: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ isDisabled: !route.isDisabled })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async deleteRoute(id: string): Promise<boolean> {
    const result = await db.delete(routes).where(eq(routes.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
