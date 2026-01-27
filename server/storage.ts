import { 
  type User, type InsertUser, type Route, type InsertRoute, 
  type Client, type InsertClient, type Driver, type InsertDriver,
  type PricingSettings, type InsertPricingSettings, type RideHistory, type InsertRideHistory,
  type Address, type InsertAddress, type InvoiceBranding, type InsertInvoiceBranding,
  type UserProfile, type InsertUserProfile,
  type AppUser, type InsertAppUser,
  users, routes, clients, drivers, pricingSettings, rideHistory, addresses, invoiceBranding, userProfile, appUsers
} from "@shared/schema";
import { db } from "./db";
import { eq, asc, desc } from "drizzle-orm";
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
  
  getAllClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: InsertClient): Promise<Client | undefined>;
  deleteClient(id: string): Promise<boolean>;
  
  getAllDrivers(): Promise<Driver[]>;
  getDriver(id: string): Promise<Driver | undefined>;
  getDriverByUserId(userId: string): Promise<Driver | undefined>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriver(id: string, driver: InsertDriver): Promise<Driver | undefined>;
  deleteDriver(id: string): Promise<boolean>;
  
  getPricingSettings(): Promise<PricingSettings | undefined>;
  updatePricingSettings(settings: InsertPricingSettings): Promise<PricingSettings>;
  
  getAllRoutes(): Promise<Route[]>;
  getRoute(id: string): Promise<Route | undefined>;
  createRoute(route: InsertRoute): Promise<Route>;
  updateRoute(id: string, route: InsertRoute): Promise<Route | undefined>;
  toggleRouteComplete(id: string, durationMinutes?: number): Promise<Route | undefined>;
  toggleRouteDisable(id: string): Promise<Route | undefined>;
  deleteRoute(id: string): Promise<boolean>;
  startRouteTimer(id: string): Promise<Route | undefined>;
  stopRouteTimer(id: string): Promise<Route | undefined>;
  updateRouteAssignmentStatus(id: string, status: "accepted" | "rejected"): Promise<Route | undefined>;
  
  // Multi-state timer methods
  startDriving(id: string): Promise<Route | undefined>;
  arrivedAtLocation(id: string): Promise<Route | undefined>;
  resumeDriving(id: string): Promise<Route | undefined>;
  completeRoute(id: string): Promise<Route | undefined>;
  
  getRideHistory(): Promise<RideHistory[]>;
  getRideHistoryById(id: string): Promise<RideHistory | undefined>;
  createRideHistory(ride: InsertRideHistory): Promise<RideHistory>;
  updateRideHistory(id: string, ride: InsertRideHistory): Promise<RideHistory | undefined>;
  deleteRideHistory(id: string): Promise<boolean>;
  resetAllData(): Promise<void>;
  
  getAllAddresses(): Promise<Address[]>;
  getAddress(id: string): Promise<Address | undefined>;
  createAddress(address: InsertAddress): Promise<Address>;
  updateAddress(id: string, address: InsertAddress): Promise<Address | undefined>;
  deleteAddress(id: string): Promise<boolean>;
  
  getInvoiceBranding(): Promise<InvoiceBranding | undefined>;
  updateInvoiceBranding(branding: InsertInvoiceBranding): Promise<InvoiceBranding>;
  
  getUserProfile(): Promise<UserProfile | undefined>;
  updateUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  
  // App Users (temporary auth system)
  getAllAppUsers(): Promise<AppUser[]>;
  getAppUser(id: string): Promise<AppUser | undefined>;
  getAppUserByPhone(phone: string): Promise<AppUser | undefined>;
  getAppUserByEmail(email: string): Promise<AppUser | undefined>;
  createAppUser(user: InsertAppUser): Promise<AppUser>;
  updateAppUser(id: string, user: Partial<InsertAppUser>): Promise<AppUser | undefined>;
  deleteAppUser(id: string): Promise<boolean>;
  seedTestUsers(): Promise<void>;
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
            .set({ isCompleted: false, isDisabled: false, weekNumber: week, timerStarted: null, timerEnded: null })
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

  async getAllClients(): Promise<Client[]> {
    return db.select().from(clients).orderBy(asc(clients.name));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = randomUUID();
    const [client] = await db
      .insert(clients)
      .values({ ...insertClient, id })
      .returning();
    return client;
  }

  async updateClient(id: string, insertClient: InsertClient): Promise<Client | undefined> {
    const [existingClient] = await db.select().from(clients).where(eq(clients.id, id));
    if (!existingClient) return undefined;
    
    const [updatedClient] = await db
      .update(clients)
      .set(insertClient)
      .where(eq(clients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteClient(id: string): Promise<boolean> {
    const result = await db.delete(clients).where(eq(clients.id, id)).returning();
    return result.length > 0;
  }

  async getAllDrivers(): Promise<Driver[]> {
    return db.select().from(drivers).orderBy(asc(drivers.name));
  }

  async getDriver(id: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver || undefined;
  }

  async getDriverByUserId(userId: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.userId, userId));
    return driver || undefined;
  }

  async createDriver(insertDriver: InsertDriver): Promise<Driver> {
    const id = randomUUID();
    const [driver] = await db
      .insert(drivers)
      .values({ ...insertDriver, id })
      .returning();
    return driver;
  }

  async updateDriver(id: string, insertDriver: InsertDriver): Promise<Driver | undefined> {
    const [existingDriver] = await db.select().from(drivers).where(eq(drivers.id, id));
    if (!existingDriver) return undefined;
    
    const [updatedDriver] = await db
      .update(drivers)
      .set(insertDriver)
      .where(eq(drivers.id, id))
      .returning();
    return updatedDriver;
  }

  async deleteDriver(id: string): Promise<boolean> {
    const result = await db.delete(drivers).where(eq(drivers.id, id)).returning();
    return result.length > 0;
  }

  async getPricingSettings(): Promise<PricingSettings | undefined> {
    const [settings] = await db.select().from(pricingSettings);
    return settings || undefined;
  }

  async updatePricingSettings(settings: InsertPricingSettings): Promise<PricingSettings> {
    const existing = await this.getPricingSettings();
    
    if (existing) {
      const [updated] = await db
        .update(pricingSettings)
        .set(settings)
        .where(eq(pricingSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(pricingSettings)
        .values({ ...settings, id })
        .returning();
      return created;
    }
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
    
    // Check if client explicitly requested to add to history (past date confirmed by user)
    const addToHistoryDirectly = insertRoute.addToHistoryDirectly || false;
    
    // If client explicitly requested to add to history, do so
    if (addToHistoryDirectly) {
      const pricing = await this.getPricingSettings();
      const weeklyRate = pricing?.weeklyRate || 0;
      
      // Create the ride history entry with the scheduled date as completion time
      const completedAt = new Date(insertRoute.scheduledDate!);
      // Set time from pickupTime
      if (insertRoute.pickupTime) {
        const [hours, minutes] = insertRoute.pickupTime.split(':').map(Number);
        completedAt.setHours(hours, minutes, 0, 0);
      }
      
      await db.insert(rideHistory).values({
        id: randomUUID(),
        routeId: null,
        clientIds: insertRoute.clientIds || null,
        clientNames: insertRoute.clientNames || null,
        driverId: insertRoute.driverId || null,
        driverName: insertRoute.driverName || null,
        fromAddress: insertRoute.fromAddress,
        toAddress: insertRoute.toAddress,
        completedAt: completedAt,
        isRecurring: false,
        price: insertRoute.price || null,
        duration: null,
      });
      
      // Return a "virtual" route object to indicate success
      // but don't actually create the route since it's already in history
      return {
        id,
        day: insertRoute.day || null,
        scheduledDate: insertRoute.scheduledDate || null,
        pickupTime: insertRoute.pickupTime,
        clientIds: insertRoute.clientIds || null,
        clientNames: insertRoute.clientNames || null,
        driverId: insertRoute.driverId || null,
        driverName: insertRoute.driverName || null,
        fromAddress: insertRoute.fromAddress,
        fromAddressName: insertRoute.fromAddressName || null,
        fromAddressIcon: insertRoute.fromAddressIcon || "other",
        toAddress: insertRoute.toAddress,
        toAddressName: insertRoute.toAddressName || null,
        toAddressIcon: insertRoute.toAddressIcon || "other",
        stops: insertRoute.stops || null,
        note: insertRoute.note || "",
        isOneTime: true,
        isRoundTrip: insertRoute.isRoundTrip || false,
        isCompleted: true,
        isDisabled: false,
        weekNumber: getWeekNumber(),
        price: insertRoute.price || null,
        timerStarted: null,
        timerEnded: null,
        timerState: "idle",
        drivingStartTime: null,
        waitingStartTime: null,
        totalDrivingSeconds: 0,
        totalWaitingSeconds: 0,
        currentStopIndex: 0,
        assignmentStatus: null,
        shareClientInfo: false,
        assignerName: null,
        assignerPhone: null,
        assignerClientId: null,
      };
    }
    
    const [route] = await db
      .insert(routes)
      .values({
        id,
        day: insertRoute.day || null,
        scheduledDate: insertRoute.scheduledDate || null,
        pickupTime: insertRoute.pickupTime,
        clientIds: insertRoute.clientIds || null,
        clientNames: insertRoute.clientNames || null,
        driverId: insertRoute.driverId || null,
        driverName: insertRoute.driverName || null,
        fromAddress: insertRoute.fromAddress,
        fromAddressName: insertRoute.fromAddressName || null,
        fromAddressIcon: insertRoute.fromAddressIcon || "other",
        toAddress: insertRoute.toAddress,
        toAddressName: insertRoute.toAddressName || null,
        toAddressIcon: insertRoute.toAddressIcon || "other",
        stops: insertRoute.stops || null,
        note: insertRoute.note || "",
        isOneTime: insertRoute.isOneTime || false,
        isRoundTrip: insertRoute.isRoundTrip || false,
        isCompleted: false,
        isDisabled: false,
        weekNumber: getWeekNumber(),
        price: insertRoute.price || null,
        assignmentStatus: insertRoute.assignmentStatus || null,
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
        day: insertRoute.day || null,
        scheduledDate: insertRoute.scheduledDate || null,
        pickupTime: insertRoute.pickupTime,
        clientIds: insertRoute.clientIds || null,
        clientNames: insertRoute.clientNames || null,
        driverId: insertRoute.driverId || null,
        driverName: insertRoute.driverName || null,
        fromAddress: insertRoute.fromAddress,
        fromAddressName: insertRoute.fromAddressName || null,
        fromAddressIcon: insertRoute.fromAddressIcon || "other",
        toAddress: insertRoute.toAddress,
        toAddressName: insertRoute.toAddressName || null,
        toAddressIcon: insertRoute.toAddressIcon || "other",
        stops: insertRoute.stops || null,
        note: insertRoute.note || "",
        isOneTime: insertRoute.isOneTime || false,
        isRoundTrip: insertRoute.isRoundTrip || false,
        price: insertRoute.price || null,
        assignmentStatus: insertRoute.assignmentStatus || null,
      })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }
  
  async updateRouteAssignmentStatus(id: string, status: "accepted" | "rejected"): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ assignmentStatus: status })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async toggleRouteComplete(id: string, durationMinutes?: number): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route || route.isDisabled) return undefined;
    
    const newCompleted = !route.isCompleted;
    
    let price = route.price;
    let duration: number | null = null;
    
    if (route.timerStarted && route.timerEnded) {
      const timerStartedDate = new Date(route.timerStarted);
      const timerEndedDate = new Date(route.timerEnded);
      duration = Math.floor((timerEndedDate.getTime() - timerStartedDate.getTime()) / 1000 / 60);
    } else if (durationMinutes !== undefined && route.isOneTime) {
      duration = durationMinutes;
      const pricing = await this.getPricingSettings();
      const hourlyDrivingRate = pricing?.hourlyDrivingRate || 0;
      price = Math.round((durationMinutes / 60) * hourlyDrivingRate * 100) / 100;
    }
    
    if (newCompleted) {
      await db.insert(rideHistory).values({
        id: randomUUID(),
        routeId: route.id,
        clientIds: route.clientIds,
        clientNames: route.clientNames,
        driverId: route.driverId,
        driverName: route.driverName,
        fromAddress: route.fromAddress,
        toAddress: route.toAddress,
        completedAt: new Date(),
        isRecurring: !route.isOneTime,
        price: price,
        duration: duration,
      });
    }
    
    if (route.isOneTime && newCompleted) {
      await db.delete(routes).where(eq(routes.id, id));
      return { ...route, isCompleted: true };
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ isCompleted: newCompleted, timerStarted: null, timerEnded: null })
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

  async startRouteTimer(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ timerStarted: new Date(), timerEnded: null })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async stopRouteTimer(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route || !route.timerStarted) return undefined;
    
    const timerEnded = new Date();
    const pricing = await this.getPricingSettings();
    const hourlyDrivingRate = pricing?.hourlyDrivingRate || 0;
    
    const timerStartedDate = new Date(route.timerStarted);
    const durationMs = timerEnded.getTime() - timerStartedDate.getTime();
    const durationHours = durationMs / 1000 / 60 / 60;
    const price = Math.round(durationHours * hourlyDrivingRate * 100) / 100;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ timerEnded, price })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  // Multi-state timer methods
  async startDriving(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    const now = new Date();
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: "driving",
        drivingStartTime: now,
        timerStarted: now,
        timerEnded: null,
        price: null,
        totalDrivingSeconds: 0,
        totalWaitingSeconds: 0,
        currentStopIndex: 0,
      })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async arrivedAtLocation(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route || route.timerState !== "driving" || !route.drivingStartTime) return undefined;
    
    const now = new Date();
    const drivingStartDate = new Date(route.drivingStartTime);
    const additionalDrivingSeconds = Math.floor((now.getTime() - drivingStartDate.getTime()) / 1000);
    const newTotalDrivingSeconds = (route.totalDrivingSeconds || 0) + additionalDrivingSeconds;
    const newStopIndex = (route.currentStopIndex || 0) + 1;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: "waiting",
        waitingStartTime: now,
        drivingStartTime: null,
        totalDrivingSeconds: newTotalDrivingSeconds,
        currentStopIndex: newStopIndex,
      })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async resumeDriving(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route || route.timerState !== "waiting" || !route.waitingStartTime) return undefined;
    
    const now = new Date();
    const waitingStartDate = new Date(route.waitingStartTime);
    const additionalWaitingSeconds = Math.floor((now.getTime() - waitingStartDate.getTime()) / 1000);
    const newTotalWaitingSeconds = (route.totalWaitingSeconds || 0) + additionalWaitingSeconds;
    
    // Set to "driving_return" for round-trip routes (return leg), "driving" for others
    const newTimerState = route.isRoundTrip ? "driving_return" : "driving";
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: newTimerState,
        drivingStartTime: now,
        waitingStartTime: null,
        totalWaitingSeconds: newTotalWaitingSeconds,
      })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async completeRoute(id: string): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    const now = new Date();
    const pricing = await this.getPricingSettings();
    const hourlyDrivingRate = pricing?.hourlyDrivingRate || 0;
    const hourlyWaitingRate = pricing?.hourlyWaitingRate || 0;
    const pricePerStop = pricing?.pricePerStop || 0;
    const roundTripPercent = pricing?.roundTripPercent || 50;
    
    let finalDrivingSeconds = route.totalDrivingSeconds || 0;
    let finalWaitingSeconds = route.totalWaitingSeconds || 0;
    
    // If currently driving (first leg or return leg), accumulate remaining driving time
    if ((route.timerState === "driving" || route.timerState === "driving_return") && route.drivingStartTime) {
      const drivingStartDate = new Date(route.drivingStartTime);
      finalDrivingSeconds += Math.floor((now.getTime() - drivingStartDate.getTime()) / 1000);
    }
    
    // If currently waiting, accumulate remaining waiting time
    if (route.timerState === "waiting" && route.waitingStartTime) {
      const waitingStartDate = new Date(route.waitingStartTime);
      finalWaitingSeconds += Math.floor((now.getTime() - waitingStartDate.getTime()) / 1000);
    }
    
    const drivingHours = finalDrivingSeconds / 3600;
    const waitingHours = finalWaitingSeconds / 3600;
    const stopCount = route.stops?.filter(s => s)?.length || 0;
    
    let price: number;
    
    if (route.isRoundTrip) {
      // Round-trip: driving × (1 + bonus%) + waiting × rate + stops × price
      price = (drivingHours * hourlyDrivingRate * (1 + roundTripPercent / 100)) +
              (waitingHours * hourlyWaitingRate) +
              (stopCount * pricePerStop);
    } else {
      // One-way: driving × 2 × rate + stops × price (driver needs to return)
      price = (drivingHours * 2 * hourlyDrivingRate) +
              (stopCount * pricePerStop);
    }
    
    price = Math.round(price * 100) / 100;
    
    // Calculate duration in minutes for history
    const durationMinutes = Math.round((finalDrivingSeconds + finalWaitingSeconds) / 60);
    
    // Add to ride history with full pricing breakdown
    await db.insert(rideHistory).values({
      id: randomUUID(),
      routeId: route.id,
      clientIds: route.clientIds,
      clientNames: route.clientNames,
      driverId: route.driverId,
      driverName: route.driverName,
      fromAddress: route.fromAddress,
      fromAddressName: route.fromAddressName,
      fromAddressIcon: route.fromAddressIcon,
      toAddress: route.toAddress,
      toAddressName: route.toAddressName,
      toAddressIcon: route.toAddressIcon,
      stops: route.stops,
      completedAt: now,
      isRecurring: !route.isOneTime,
      isRoundTrip: route.isRoundTrip,
      price: price,
      duration: durationMinutes,
      drivingSeconds: finalDrivingSeconds,
      waitingSeconds: finalWaitingSeconds,
      stopsCount: stopCount,
    });
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: "completed",
        timerEnded: now,
        drivingStartTime: null,
        waitingStartTime: null,
        totalDrivingSeconds: finalDrivingSeconds,
        totalWaitingSeconds: finalWaitingSeconds,
        price,
        isCompleted: true,
      })
      .where(eq(routes.id, id))
      .returning();
    
    // Delete one-time routes after completion (they're now in history)
    if (route.isOneTime) {
      await db.delete(routes).where(eq(routes.id, id));
    }
    
    return updatedRoute;
  }

  async getRideHistory(): Promise<RideHistory[]> {
    return db.select().from(rideHistory).orderBy(desc(rideHistory.completedAt));
  }

  async getRideHistoryById(id: string): Promise<RideHistory | undefined> {
    const [ride] = await db.select().from(rideHistory).where(eq(rideHistory.id, id));
    return ride || undefined;
  }

  async createRideHistory(insertRide: InsertRideHistory): Promise<RideHistory> {
    const id = randomUUID();
    
    // Client sends ISO string with proper timezone info
    const completedAtDate = new Date(insertRide.completedAt);
    
    const [ride] = await db
      .insert(rideHistory)
      .values({
        id,
        routeId: null,
        clientIds: insertRide.clientIds || null,
        clientNames: insertRide.clientNames || null,
        driverId: insertRide.driverId || null,
        driverName: insertRide.driverName || null,
        fromAddress: insertRide.fromAddress,
        fromAddressName: insertRide.fromAddressName || null,
        fromAddressIcon: insertRide.fromAddressIcon || "other",
        toAddress: insertRide.toAddress,
        toAddressName: insertRide.toAddressName || null,
        toAddressIcon: insertRide.toAddressIcon || "other",
        stops: insertRide.stops || null,
        completedAt: completedAtDate,
        isRecurring: insertRide.isRecurring || false,
        isRoundTrip: insertRide.isRoundTrip || false,
        price: insertRide.price || null,
        duration: insertRide.duration || null,
        drivingSeconds: insertRide.drivingSeconds || 0,
        waitingSeconds: insertRide.waitingSeconds || 0,
        stopsCount: insertRide.stopsCount || 0,
      })
      .returning();
    return ride;
  }

  async updateRideHistory(id: string, insertRide: InsertRideHistory): Promise<RideHistory | undefined> {
    const [existing] = await db.select().from(rideHistory).where(eq(rideHistory.id, id));
    if (!existing) return undefined;

    // Client sends ISO string with proper timezone info
    const completedAtDate = new Date(insertRide.completedAt);

    const [updated] = await db
      .update(rideHistory)
      .set({
        clientIds: insertRide.clientIds || null,
        clientNames: insertRide.clientNames || null,
        driverId: insertRide.driverId || null,
        driverName: insertRide.driverName || null,
        fromAddress: insertRide.fromAddress,
        fromAddressName: insertRide.fromAddressName || null,
        fromAddressIcon: insertRide.fromAddressIcon || "other",
        toAddress: insertRide.toAddress,
        toAddressName: insertRide.toAddressName || null,
        toAddressIcon: insertRide.toAddressIcon || "other",
        stops: insertRide.stops || null,
        completedAt: completedAtDate,
        isRecurring: insertRide.isRecurring || false,
        isRoundTrip: insertRide.isRoundTrip || false,
        price: insertRide.price || null,
        duration: insertRide.duration || null,
        drivingSeconds: insertRide.drivingSeconds || 0,
        waitingSeconds: insertRide.waitingSeconds || 0,
        stopsCount: insertRide.stopsCount || 0,
      })
      .where(eq(rideHistory.id, id))
      .returning();
    return updated;
  }

  async deleteRideHistory(id: string): Promise<boolean> {
    const result = await db.delete(rideHistory).where(eq(rideHistory.id, id)).returning();
    return result.length > 0;
  }

  async resetAllData(): Promise<void> {
    await db.delete(rideHistory);
    await db.delete(routes);
    await db.delete(clients);
    await db.delete(drivers);
    await db.delete(pricingSettings);
    await db.delete(addresses);
    this.currentWeek = getWeekNumber();
  }

  async getAllAddresses(): Promise<Address[]> {
    return db.select().from(addresses).orderBy(asc(addresses.name));
  }

  async getAddress(id: string): Promise<Address | undefined> {
    const [address] = await db.select().from(addresses).where(eq(addresses.id, id));
    return address || undefined;
  }

  async createAddress(insertAddress: InsertAddress): Promise<Address> {
    const id = randomUUID();
    const [address] = await db
      .insert(addresses)
      .values({ ...insertAddress, id })
      .returning();
    return address;
  }

  async updateAddress(id: string, insertAddress: InsertAddress): Promise<Address | undefined> {
    const [existing] = await db.select().from(addresses).where(eq(addresses.id, id));
    if (!existing) return undefined;
    
    const [updated] = await db
      .update(addresses)
      .set(insertAddress)
      .where(eq(addresses.id, id))
      .returning();
    return updated;
  }

  async deleteAddress(id: string): Promise<boolean> {
    const result = await db.delete(addresses).where(eq(addresses.id, id)).returning();
    return result.length > 0;
  }

  async getInvoiceBranding(): Promise<InvoiceBranding | undefined> {
    const [branding] = await db.select().from(invoiceBranding);
    return branding || undefined;
  }

  async updateInvoiceBranding(insertBranding: InsertInvoiceBranding): Promise<InvoiceBranding> {
    const existing = await this.getInvoiceBranding();
    
    if (existing) {
      const [updated] = await db
        .update(invoiceBranding)
        .set(insertBranding)
        .where(eq(invoiceBranding.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(invoiceBranding)
        .values({ ...insertBranding, id })
        .returning();
      return created;
    }
  }

  async getUserProfile(): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfile);
    return profile || undefined;
  }

  async updateUserProfile(insertProfile: InsertUserProfile): Promise<UserProfile> {
    const existing = await this.getUserProfile();
    
    if (existing) {
      const [updated] = await db
        .update(userProfile)
        .set(insertProfile)
        .where(eq(userProfile.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(userProfile)
        .values({ ...insertProfile, id })
        .returning();
      return created;
    }
  }

  // App Users (temporary auth system)
  async getAllAppUsers(): Promise<AppUser[]> {
    return db.select().from(appUsers).orderBy(asc(appUsers.fullName));
  }

  async getAppUser(id: string): Promise<AppUser | undefined> {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.id, id));
    return user || undefined;
  }

  async getAppUserByPhone(phone: string): Promise<AppUser | undefined> {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.phone, phone));
    return user || undefined;
  }

  async getAppUserByEmail(email: string): Promise<AppUser | undefined> {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.email, email));
    return user || undefined;
  }

  async createAppUser(insertUser: InsertAppUser): Promise<AppUser> {
    const id = randomUUID();
    const [user] = await db
      .insert(appUsers)
      .values({
        id,
        phone: insertUser.phone || null,
        email: insertUser.email || null,
        fullName: insertUser.fullName,
        phoneVerified: insertUser.phoneVerified || false,
        emailVerified: insertUser.emailVerified || false,
      })
      .returning();
    return user;
  }

  async updateAppUser(id: string, updates: Partial<InsertAppUser>): Promise<AppUser | undefined> {
    const [existing] = await db.select().from(appUsers).where(eq(appUsers.id, id));
    if (!existing) return undefined;
    
    const [updated] = await db
      .update(appUsers)
      .set(updates)
      .where(eq(appUsers.id, id))
      .returning();
    return updated;
  }

  async deleteAppUser(id: string): Promise<boolean> {
    const result = await db.delete(appUsers).where(eq(appUsers.id, id)).returning();
    return result.length > 0;
  }

  async seedTestUsers(): Promise<void> {
    let user1 = await this.getAppUserByPhone("555-1111");
    let user2 = await this.getAppUserByPhone("555-2222");
    
    if (!user1) {
      user1 = await this.createAppUser({
        phone: "555-1111",
        email: "testuser1@example.com",
        fullName: "Test User One",
        phoneVerified: true,
        emailVerified: true,
      });
    }
    
    if (!user2) {
      user2 = await this.createAppUser({
        phone: "555-2222",
        email: "testuser2@example.com",
        fullName: "Test User Two",
        phoneVerified: true,
        emailVerified: true,
      });
    }
    
    // Create corresponding drivers for test users
    const driver1 = await this.getDriverByUserId(user1.id);
    if (!driver1) {
      await this.createDriver({
        name: "Test User One",
        phone: "555-1111",
        userId: user1.id,
      });
    }
    
    const driver2 = await this.getDriverByUserId(user2.id);
    if (!driver2) {
      await this.createDriver({
        name: "Test User Two",
        phone: "555-2222",
        userId: user2.id,
      });
    }
  }
}

export const storage = new DatabaseStorage();
