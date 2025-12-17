import { type User, type InsertUser, type Route, type InsertRoute } from "@shared/schema";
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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private routes: Map<string, Route>;
  private currentWeek: number;

  constructor() {
    this.users = new Map();
    this.routes = new Map();
    this.currentWeek = getWeekNumber();
  }

  private resetWeeklyCompletions(): void {
    const week = getWeekNumber();
    if (week !== this.currentWeek) {
      this.currentWeek = week;
      const routesToDelete: string[] = [];
      
      this.routes.forEach((route, id) => {
        if (route.isOneTime && route.isCompleted) {
          routesToDelete.push(id);
        } else {
          route.isCompleted = false;
          route.weekNumber = week;
        }
      });
      
      routesToDelete.forEach(id => this.routes.delete(id));
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getAllRoutes(): Promise<Route[]> {
    this.resetWeeklyCompletions();
    return Array.from(this.routes.values()).sort((a, b) => {
      if (a.pickupTime < b.pickupTime) return -1;
      if (a.pickupTime > b.pickupTime) return 1;
      return 0;
    });
  }

  async getRoute(id: string): Promise<Route | undefined> {
    this.resetWeeklyCompletions();
    return this.routes.get(id);
  }

  async createRoute(insertRoute: InsertRoute): Promise<Route> {
    const id = randomUUID();
    const route: Route = {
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
    };
    this.routes.set(id, route);
    return route;
  }

  async updateRoute(id: string, insertRoute: InsertRoute): Promise<Route | undefined> {
    this.resetWeeklyCompletions();
    const existingRoute = this.routes.get(id);
    if (!existingRoute) return undefined;
    
    const updatedRoute: Route = {
      ...existingRoute,
      day: insertRoute.day,
      pickupTime: insertRoute.pickupTime,
      kidName: insertRoute.kidName,
      fromAddress: insertRoute.fromAddress,
      toAddress: insertRoute.toAddress,
      note: insertRoute.note || "",
      isOneTime: insertRoute.isOneTime || false,
    };
    this.routes.set(id, updatedRoute);
    return updatedRoute;
  }

  async toggleRouteComplete(id: string): Promise<Route | undefined> {
    this.resetWeeklyCompletions();
    const route = this.routes.get(id);
    if (!route || route.isDisabled) return undefined;
    
    route.isCompleted = !route.isCompleted;
    
    if (route.isOneTime && route.isCompleted) {
      this.routes.delete(id);
      return { ...route };
    }
    
    return route;
  }

  async toggleRouteDisable(id: string): Promise<Route | undefined> {
    this.resetWeeklyCompletions();
    const route = this.routes.get(id);
    if (!route) return undefined;
    
    route.isDisabled = !route.isDisabled;
    return route;
  }

  async deleteRoute(id: string): Promise<boolean> {
    return this.routes.delete(id);
  }
}

export const storage = new MemStorage();
