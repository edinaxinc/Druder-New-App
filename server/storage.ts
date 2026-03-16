import { 
  type User, type InsertUser, type Route, type InsertRoute, 
  type Client, type InsertClient, type Driver, type InsertDriver,
  type PricingSettings, type InsertPricingSettings, type RideHistory, type InsertRideHistory,
  type Address, type InsertAddress, type InvoiceBranding, type InsertInvoiceBranding,
  type UserProfile, type InsertUserProfile,
  type AppUser, type InsertAppUser,
  type Invoice, type InsertInvoice, type InvoiceItem, type InvoiceStatus,
  type BidPricingSettings, type InsertBidPricingSettings,
  type PlatformSettings, type InsertPlatformSettings,
  type RouteBid, type InsertRouteBid,
  type TimerState,
  CLIENT_COLORS,
  users, routes, clients, drivers, pricingSettings, rideHistory, addresses, invoiceBranding, userProfile, appUsers,
  invoices, invoiceItems, bidPricingSettings, platformSettings, routeBids
} from "@shared/schema";
import { db } from "./db";
import { eq, asc, desc, and, or, inArray, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function findMyDriverIds(userId: string): Promise<string[]> {
  const directDrivers = await db.select().from(drivers).where(eq(drivers.userId, userId));
  const directIds = directDrivers.map(d => d.id);
  
  const user = await db.select().from(appUsers).where(eq(appUsers.id, userId));
  if (user.length > 0 && user[0].phone) {
    const normalizedPhone = normalizePhone(user[0].phone);
    if (normalizedPhone.length >= 4) {
      const allDrivers = await db.select().from(drivers);
      const phoneMatchIds = allDrivers
        .filter(d => d.phone && normalizePhone(d.phone) === normalizedPhone)
        .map(d => d.id);
      const combined = new Set([...directIds, ...phoneMatchIds]);
      return Array.from(combined);
    }
  }
  
  return directIds;
}

async function getOwnerOrDriverWhereClause(id: string, userId?: string) {
  if (!userId) return eq(routes.id, id);
  const myDriverIds = await findMyDriverIds(userId);
  if (myDriverIds.length > 0) {
    return and(
      eq(routes.id, id),
      or(eq(routes.ownerId, userId), inArray(routes.driverId, myDriverIds))
    );
  }
  return and(eq(routes.id, id), eq(routes.ownerId, userId));
}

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
  
  getAllClients(ownerId?: string): Promise<Client[]>;
  getClient(id: string, ownerId?: string): Promise<Client | undefined>;
  createClient(client: InsertClient, ownerId?: string): Promise<Client>;
  updateClient(id: string, client: InsertClient, ownerId?: string): Promise<Client | undefined>;
  deleteClient(id: string, ownerId?: string): Promise<boolean>;
  
  getAllDrivers(ownerId?: string): Promise<Driver[]>;
  getDriver(id: string, ownerId?: string): Promise<Driver | undefined>;
  getDriverByUserId(userId: string): Promise<Driver | undefined>;
  createDriver(driver: InsertDriver, ownerId?: string): Promise<Driver>;
  updateDriver(id: string, driver: InsertDriver, ownerId?: string): Promise<Driver | undefined>;
  deleteDriver(id: string, ownerId?: string): Promise<boolean>;
  
  getPricingSettings(ownerId?: string): Promise<PricingSettings | undefined>;
  updatePricingSettings(settings: InsertPricingSettings, ownerId?: string): Promise<PricingSettings>;
  getBidPricingSettings(ownerId?: string): Promise<BidPricingSettings | undefined>;
  updateBidPricingSettings(settings: InsertBidPricingSettings, ownerId?: string): Promise<BidPricingSettings>;
  getPlatformSettings(): Promise<PlatformSettings>;
  updatePlatformSettings(settings: InsertPlatformSettings): Promise<PlatformSettings>;
  
  getAllRoutes(ownerId?: string): Promise<Route[]>;
  getRoutesForUser(userId: string): Promise<{ routes: Route[]; myDriverIds: string[] }>;
  getRoute(id: string, ownerId?: string): Promise<Route | undefined>;
  createRoute(route: InsertRoute, ownerId?: string): Promise<Route>;
  updateRoute(id: string, route: InsertRoute, ownerId?: string): Promise<Route | undefined>;
  toggleRouteComplete(id: string, durationMinutes?: number, ownerId?: string): Promise<Route | undefined>;
  toggleRouteDisable(id: string, ownerId?: string): Promise<Route | undefined>;
  deleteRoute(id: string, ownerId?: string): Promise<boolean>;
  startRouteTimer(id: string, ownerId?: string): Promise<Route | undefined>;
  stopRouteTimer(id: string, ownerId?: string): Promise<Route | undefined>;
  updateRouteAssignmentStatus(id: string, status: "accepted" | "rejected", ownerId?: string): Promise<Route | undefined>;
  updateRouteTollCost(id: string, tollCostUsd: number): Promise<void>;
  claimOpenRoute(routeId: string, driverId: string, driverName: string): Promise<Route | null>;
  
  // Multi-state timer methods
  startDriving(id: string, ownerId?: string): Promise<Route | undefined>;
  arrivedAtLocation(id: string, ownerId?: string): Promise<Route | undefined>;
  resumeDriving(id: string, ownerId?: string): Promise<Route | undefined>;
  completeRoute(id: string, ownerId?: string): Promise<Route | undefined>;
  
  getRideHistory(ownerId?: string): Promise<RideHistory[]>;
  getRideHistoryById(id: string, ownerId?: string): Promise<RideHistory | undefined>;
  createRideHistory(ride: InsertRideHistory, ownerId?: string): Promise<RideHistory>;
  updateRideHistory(id: string, ride: InsertRideHistory, ownerId?: string): Promise<RideHistory | undefined>;
  updateRideHistoryDriverPaid(id: string, paid: boolean, ownerId?: string): Promise<RideHistory | undefined>;
  deleteRideHistory(id: string, ownerId?: string): Promise<boolean>;
  resetAllData(ownerId?: string): Promise<void>;
  
  getAllAddresses(ownerId?: string): Promise<Address[]>;
  getAddress(id: string, ownerId?: string): Promise<Address | undefined>;
  createAddress(address: InsertAddress, ownerId?: string): Promise<Address>;
  updateAddress(id: string, address: InsertAddress, ownerId?: string): Promise<Address | undefined>;
  deleteAddress(id: string, ownerId?: string): Promise<boolean>;
  
  getInvoiceBranding(ownerId?: string): Promise<InvoiceBranding | undefined>;
  updateInvoiceBranding(branding: InsertInvoiceBranding, ownerId?: string): Promise<InvoiceBranding>;
  
  getUserProfile(ownerId?: string): Promise<UserProfile | undefined>;
  updateUserProfile(profile: InsertUserProfile, ownerId?: string): Promise<UserProfile>;
  
  // App Users (temporary auth system)
  getAllAppUsers(): Promise<AppUser[]>;
  getAppUser(id: string): Promise<AppUser | undefined>;
  getAppUserByPhone(phone: string): Promise<AppUser | undefined>;
  getAppUserByEmail(email: string): Promise<AppUser | undefined>;
  createAppUser(user: InsertAppUser): Promise<AppUser>;
  updateAppUser(id: string, user: Partial<InsertAppUser>): Promise<AppUser | undefined>;
  deleteAppUser(id: string): Promise<boolean>;
  seedTestUsers(): Promise<void>;

  // Invoices
  getAllInvoices(ownerId?: string): Promise<Invoice[]>;
  getInvoice(id: string, ownerId?: string): Promise<Invoice | undefined>;
  getInvoiceItems(invoiceId: string): Promise<InvoiceItem[]>;
  createInvoice(invoice: InsertInvoice, ownerId?: string): Promise<Invoice>;
  updateInvoiceStatus(id: string, status: InvoiceStatus, ownerId?: string): Promise<Invoice | undefined>;
  recordPayment(id: string, amount: number, ownerId?: string): Promise<Invoice | undefined>;
  removeInvoiceItem(invoiceId: string, itemId: string, ownerId?: string): Promise<Invoice | undefined>;
  deleteInvoice(id: string, ownerId?: string): Promise<boolean>;
  regenerateInvoice(id: string, ownerId?: string): Promise<Invoice | undefined>;
  getRideInvoiceStatus(rideHistoryIds: string[], ownerId?: string): Promise<Record<string, { invoiceId: string; invoiceNumber: string; status: InvoiceStatus }>>;

  getRouteBids(routeId: string): Promise<RouteBid[]>;
  createRouteBid(routeId: string, bid: InsertRouteBid, driverId: string, driverName: string, driverUserId: string, ownerId: string): Promise<RouteBid>;
  acceptRouteBid(bidId: string, routeId: string, ownerId: string): Promise<RouteBid | undefined>;
  getDriverBidForRoute(routeId: string, driverUserId: string): Promise<RouteBid | undefined>;
  getRouteBidCount(routeId: string): Promise<number>;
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

  async getAllClients(ownerId?: string): Promise<Client[]> {
    if (ownerId) {
      return db.select().from(clients).where(eq(clients.ownerId, ownerId)).orderBy(asc(clients.name));
    }
    return db.select().from(clients).orderBy(asc(clients.name));
  }

  async getClient(id: string, ownerId?: string): Promise<Client | undefined> {
    if (ownerId) {
      const [client] = await db.select().from(clients).where(and(eq(clients.id, id), eq(clients.ownerId, ownerId)));
      return client || undefined;
    }
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async createClient(insertClient: InsertClient, ownerId?: string): Promise<Client> {
    const id = randomUUID();
    const [client] = await db
      .insert(clients)
      .values({ ...insertClient, id, ownerId: ownerId || null })
      .returning();
    return client;
  }

  async updateClient(id: string, insertClient: InsertClient, ownerId?: string): Promise<Client | undefined> {
    const whereClause = ownerId 
      ? and(eq(clients.id, id), eq(clients.ownerId, ownerId))
      : eq(clients.id, id);
    const [existingClient] = await db.select().from(clients).where(whereClause);
    if (!existingClient) return undefined;
    
    const [updatedClient] = await db
      .update(clients)
      .set(insertClient)
      .where(whereClause)
      .returning();
    return updatedClient;
  }

  async deleteClient(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId 
      ? and(eq(clients.id, id), eq(clients.ownerId, ownerId))
      : eq(clients.id, id);
    const result = await db.delete(clients).where(whereClause).returning();
    return result.length > 0;
  }

  async getAllDrivers(ownerId?: string): Promise<Driver[]> {
    if (ownerId) {
      return db.select().from(drivers).where(eq(drivers.ownerId, ownerId)).orderBy(asc(drivers.name));
    }
    return db.select().from(drivers).orderBy(asc(drivers.name));
  }

  async getDriver(id: string, ownerId?: string): Promise<Driver | undefined> {
    if (ownerId) {
      const [driver] = await db.select().from(drivers).where(and(eq(drivers.id, id), eq(drivers.ownerId, ownerId)));
      return driver || undefined;
    }
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver || undefined;
  }

  async getDriverByUserId(userId: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.userId, userId));
    return driver || undefined;
  }

  async createDriver(insertDriver: InsertDriver, ownerId?: string): Promise<Driver> {
    const id = randomUUID();
    const driverColors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"];
    const color = insertDriver.color || driverColors[Math.floor(Math.random() * driverColors.length)];
    const hasPricing = insertDriver.hourlyDrivingRate != null || insertDriver.hourlyWaitingRate != null || insertDriver.pricePerStop != null || insertDriver.roundTripPercent != null;
    const [driver] = await db
      .insert(drivers)
      .values({
        ...insertDriver,
        color,
        id,
        ownerId: ownerId || null,
        pricingUpdatedAt: hasPricing ? new Date() : null,
      })
      .returning();
    return driver;
  }

  async updateDriver(id: string, insertDriver: InsertDriver, ownerId?: string): Promise<Driver | undefined> {
    const whereClause = ownerId 
      ? and(eq(drivers.id, id), eq(drivers.ownerId, ownerId))
      : eq(drivers.id, id);
    const [existingDriver] = await db.select().from(drivers).where(whereClause);
    if (!existingDriver) return undefined;
    
    const toNum = (v: any) => v == null ? null : Number(v);
    const pricingFields: Array<keyof typeof insertDriver> = ['hourlyDrivingRate', 'hourlyWaitingRate', 'pricePerStop', 'roundTripPercent'];
    const pricingChanged = pricingFields.some(field => {
      if (!(field in insertDriver)) return false;
      return toNum(insertDriver[field]) !== toNum(existingDriver[field as keyof typeof existingDriver]);
    });
    
    const updateData: any = { ...insertDriver };
    if (pricingChanged) {
      updateData.pricingUpdatedAt = new Date();
    }
    
    const [updatedDriver] = await db
      .update(drivers)
      .set(updateData)
      .where(whereClause)
      .returning();
    return updatedDriver;
  }

  async deleteDriver(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId 
      ? and(eq(drivers.id, id), eq(drivers.ownerId, ownerId))
      : eq(drivers.id, id);
    const result = await db.delete(drivers).where(whereClause).returning();
    return result.length > 0;
  }

  async getPricingSettings(ownerId?: string): Promise<PricingSettings | undefined> {
    if (ownerId) {
      const [settings] = await db.select().from(pricingSettings).where(eq(pricingSettings.ownerId, ownerId));
      return settings || undefined;
    }
    const [settings] = await db.select().from(pricingSettings);
    return settings || undefined;
  }

  async updatePricingSettings(settings: InsertPricingSettings, ownerId?: string): Promise<PricingSettings> {
    const existing = await this.getPricingSettings(ownerId);
    
    if (existing) {
      const [updated] = await db
        .update(pricingSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(pricingSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(pricingSettings)
        .values({ ...settings, id, ownerId: ownerId || null, updatedAt: new Date() })
        .returning();
      return created;
    }
  }

  async getBidPricingSettings(ownerId?: string): Promise<BidPricingSettings | undefined> {
    if (ownerId) {
      const [settings] = await db.select().from(bidPricingSettings).where(eq(bidPricingSettings.ownerId, ownerId));
      return settings || undefined;
    }
    const [settings] = await db.select().from(bidPricingSettings);
    return settings || undefined;
  }

  async updateBidPricingSettings(settings: InsertBidPricingSettings, ownerId?: string): Promise<BidPricingSettings> {
    const existing = await this.getBidPricingSettings(ownerId);
    if (existing) {
      const [updated] = await db
        .update(bidPricingSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(bidPricingSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(bidPricingSettings)
        .values({ ...settings, id, ownerId: ownerId || null, updatedAt: new Date() })
        .returning();
      return created;
    }
  }

  async getPlatformSettings(): Promise<PlatformSettings> {
    const [settings] = await db.select().from(platformSettings);
    if (settings) return settings;
    const id = randomUUID();
    const [created] = await db
      .insert(platformSettings)
      .values({ id, bidMinPercent: -30, bidMaxPercent: 20, updatedAt: new Date() })
      .returning();
    return created;
  }

  async updatePlatformSettings(settings: InsertPlatformSettings): Promise<PlatformSettings> {
    const existing = await this.getPlatformSettings();
    const [updated] = await db
      .update(platformSettings)
      .set({ ...settings, updatedAt: new Date() })
      .where(eq(platformSettings.id, existing.id))
      .returning();
    return updated;
  }

  async getAllRoutes(ownerId?: string): Promise<Route[]> {
    await this.resetWeeklyCompletions();
    if (ownerId) {
      return db.select().from(routes).where(eq(routes.ownerId, ownerId)).orderBy(asc(routes.pickupTime));
    }
    return db.select().from(routes).orderBy(asc(routes.pickupTime));
  }

  async getRoutesForUser(userId: string): Promise<{ routes: Route[]; myDriverIds: string[] }> {
    await this.resetWeeklyCompletions();
    
    // Find all driver records linked to this user (by userId field OR by matching phone number)
    const myDriverIds = await findMyDriverIds(userId);
    
    // Find the ownerIds of senders who have this user as a driver AND include them in broadcasts
    let broadcastOwnerIds: string[] = [];
    if (myDriverIds.length > 0) {
      const myDriverRecords = await db.select().from(drivers).where(inArray(drivers.id, myDriverIds));
      broadcastOwnerIds = myDriverRecords
        .filter(d => d.includeInBroadcast)
        .map(d => d.ownerId)
        .filter((id): id is string => !!id && id !== userId);
    }
    
    // Get routes where user is owner, OR user is the assigned driver, OR route is broadcast (open/bid) from an owner who has this user as a driver
    let allRoutes: Route[];
    const ownerCondition = eq(routes.ownerId, userId);
    const driverCondition = myDriverIds.length > 0 ? inArray(routes.driverId, myDriverIds) : undefined;
    const broadcastCondition = broadcastOwnerIds.length > 0
      ? and(
          inArray(routes.assignmentType, ["open", "bid"] as const),
          inArray(routes.ownerId, broadcastOwnerIds),
          isNull(routes.driverId)
        )
      : undefined;
    
    const conditions = [ownerCondition, driverCondition, broadcastCondition].filter(Boolean);
    allRoutes = await db.select().from(routes).where(
      or(...conditions as any[])
    ).orderBy(asc(routes.pickupTime));
    
    return { routes: allRoutes, myDriverIds };
  }

  async getRoute(id: string, ownerId?: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    if (ownerId) {
      // Check if user is owner
      if (route.ownerId === ownerId) return route;
      // Check if user is the assigned driver (by userId or phone match)
      const myDriverIdList = await findMyDriverIds(ownerId);
      if (route.driverId && myDriverIdList.includes(route.driverId)) return route;
      if ((route.assignmentType === "open" || route.assignmentType === "bid") && route.ownerId && !route.driverId) {
        const myDriverRecords = await db.select().from(drivers).where(inArray(drivers.id, myDriverIdList));
        const isBroadcastDriver = myDriverRecords.some(d => d.ownerId === route.ownerId && d.includeInBroadcast);
        if (isBroadcastDriver) return route;
      }
      return undefined;
    }
    return route;
  }

  async createRoute(insertRoute: InsertRoute, ownerId?: string): Promise<Route> {
    const id = randomUUID();
    
    // Check if client explicitly requested to add to history (past date confirmed by user)
    const addToHistoryDirectly = insertRoute.addToHistoryDirectly || false;
    
    // If client explicitly requested to add to history, do so
    if (addToHistoryDirectly) {
      const pricing = await this.getPricingSettings(ownerId);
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
        price: insertRoute.price ?? null,
        duration: null,
        ownerId: ownerId || null,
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
        price: insertRoute.price ?? null,
        timerStarted: null,
        timerEnded: null,
        timerState: "idle",
        drivingStartTime: null,
        waitingStartTime: null,
        totalDrivingSeconds: 0,
        totalWaitingSeconds: 0,
        currentStopIndex: 0,
        arrivalTimes: null,
        assignmentStatus: null,
        shareClientInfo: false,
        sharedClientName: null,
        sharedClientPhone: null,
        assignerName: null,
        assignerPhone: null,
        assignerClientId: null,
        ownerId: ownerId || null,
        assignmentType: insertRoute.assignmentType || "specific",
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
        price: insertRoute.price ?? null,
        shareClientInfo: insertRoute.shareClientInfo || false,
        sharedClientName: insertRoute.sharedClientName || null,
        sharedClientPhone: insertRoute.sharedClientPhone || null,
        assignerName: insertRoute.assignerName || null,
        assignerPhone: insertRoute.assignerPhone || null,
        assignerClientId: insertRoute.assignerClientId || null,
        assignmentStatus: insertRoute.driverId && insertRoute.driverId !== "none" 
          ? (insertRoute.assignmentStatus || "pending") 
          : null,
        ownerId: ownerId || null,
        assignmentType: insertRoute.assignmentType || "specific",
      })
      .returning();
    return route;
  }

  async updateRoute(id: string, insertRoute: InsertRoute, ownerId?: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const whereClause = ownerId 
      ? and(eq(routes.id, id), eq(routes.ownerId, ownerId))
      : eq(routes.id, id);
    const [existingRoute] = await db.select().from(routes).where(whereClause);
    if (!existingRoute) return undefined;
    
    // Determine assignment status:
    // - If driver is being removed (explicit null or "none"), clear status
    // - If driver is being added/changed, set to pending
    // - If driverId unchanged or undefined (not part of update), keep existing status
    type AssignmentStatusType = "pending" | "accepted" | "rejected" | null;
    let newAssignmentStatus: AssignmentStatusType = existingRoute.assignmentStatus as AssignmentStatusType;
    
    // Check if driverId is explicitly being changed vs just not provided
    const driverIdProvided = 'driverId' in insertRoute;
    if (driverIdProvided) {
      const newDriverId = insertRoute.driverId === "none" ? null : insertRoute.driverId;
      const driverBeingRemoved = !newDriverId;
      const driverBeingAdded = newDriverId && !existingRoute.driverId;
      const driverBeingChanged = newDriverId && existingRoute.driverId && newDriverId !== existingRoute.driverId;
      
      if (driverBeingRemoved) {
        newAssignmentStatus = null;
      } else if (driverBeingAdded || driverBeingChanged) {
        // New driver or changed driver - reset to pending
        newAssignmentStatus = insertRoute.assignmentStatus as AssignmentStatusType || "pending";
      } else if (insertRoute.assignmentStatus) {
        // Driver same, but explicit status provided
        newAssignmentStatus = insertRoute.assignmentStatus as AssignmentStatusType;
      }
      // else: driver same and no explicit status - keep existing (already set above)
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({
        day: insertRoute.day || null,
        scheduledDate: insertRoute.scheduledDate || null,
        pickupTime: insertRoute.pickupTime,
        clientIds: insertRoute.clientIds || null,
        clientNames: insertRoute.clientNames || null,
        driverId: driverIdProvided ? (insertRoute.driverId === "none" ? null : insertRoute.driverId || null) : existingRoute.driverId,
        driverName: insertRoute.driverName !== undefined ? insertRoute.driverName || null : existingRoute.driverName,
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
        price: insertRoute.price ?? null,
        shareClientInfo: insertRoute.shareClientInfo || false,
        sharedClientName: insertRoute.sharedClientName !== undefined ? insertRoute.sharedClientName || null : existingRoute.sharedClientName,
        sharedClientPhone: insertRoute.sharedClientPhone !== undefined ? insertRoute.sharedClientPhone || null : existingRoute.sharedClientPhone,
        assignerName: insertRoute.assignerName !== undefined ? insertRoute.assignerName || null : existingRoute.assignerName,
        assignerPhone: insertRoute.assignerPhone !== undefined ? insertRoute.assignerPhone || null : existingRoute.assignerPhone,
        assignerClientId: insertRoute.assignerClientId !== undefined ? insertRoute.assignerClientId || null : existingRoute.assignerClientId,
        assignmentStatus: newAssignmentStatus,
        assignmentType: insertRoute.assignmentType || existingRoute.assignmentType || "specific",
      })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }
  
  async updateRouteAssignmentStatus(id: string, status: "accepted" | "rejected", userId?: string): Promise<Route | undefined> {
    // First, just get the route by ID
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    if (!route) return undefined;
    
    // If userId provided, verify user is either the owner or the assigned driver
    if (userId) {
      // Check if user is owner
      const isOwner = route.ownerId === userId;
      
      // Check if user is the driver (via userId or phone match)
      let isDriver = false;
      if (route.driverId) {
        const myDriverIdList = await findMyDriverIds(userId);
        isDriver = myDriverIdList.includes(route.driverId);
      }
      
      if (!isOwner && !isDriver) {
        return undefined; // User doesn't have access to this route
      }
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ assignmentStatus: status })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }
  
  async updateRouteAssignerClientId(id: string, assignerClientId: string): Promise<Route | undefined> {
    const [updatedRoute] = await db
      .update(routes)
      .set({ assignerClientId })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async updateRouteTollCost(id: string, tollCostUsd: number): Promise<void> {
    await db.update(routes).set({ tollCostUsd }).where(eq(routes.id, id));
  }

  async claimOpenRoute(routeId: string, driverId: string, driverName: string): Promise<Route | null> {
    const result = await db
      .update(routes)
      .set({
        driverId,
        driverName,
        assignmentStatus: "accepted",
      })
      .where(
        and(
          eq(routes.id, routeId),
          eq(routes.assignmentType, "open"),
          isNull(routes.driverId)
        )
      )
      .returning();
    return result.length > 0 ? result[0] : null;
  }

  async toggleRouteComplete(id: string, durationMinutes?: number, ownerId?: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route || route.isDisabled) return undefined;
    
    const newCompleted = !route.isCompleted;
    
    let price = route.price;
    let duration: number | null = null;
    
    const isDriverCompletingAssigned = ownerId && route.ownerId && route.ownerId !== ownerId;
    
    if (route.timerStarted && route.timerEnded) {
      const timerStartedDate = new Date(route.timerStarted);
      const timerEndedDate = new Date(route.timerEnded);
      duration = Math.floor((timerEndedDate.getTime() - timerStartedDate.getTime()) / 1000 / 60);
    } else if (durationMinutes !== undefined && route.isOneTime) {
      duration = durationMinutes;
      const bidRates = await this.getBidRatesForRoute(route, ownerId);
      if (bidRates) {
        const durationHours = durationMinutes / 60;
        const stopCount = (route.stops as string[] | null)?.filter(s => s)?.length || 0;
        price = Math.round(
          ((durationHours * bidRates.hourlyDrivingRate) +
          (stopCount * bidRates.pricePerStop)) * 100
        ) / 100;
      } else {
        let driverRate = 0;
        if (isDriverCompletingAssigned && route.ownerId && ownerId) {
          const assignerDrivers = await this.getAllDrivers(route.ownerId);
          const myDriverRecord = assignerDrivers.find(d => d.userId === ownerId);
          if (myDriverRecord && myDriverRecord.hourlyDrivingRate != null) {
            driverRate = myDriverRecord.hourlyDrivingRate;
          } else {
            const pricing = await this.getPricingSettings(ownerId);
            driverRate = pricing?.hourlyDrivingRate || 0;
          }
        } else {
          const pricing = await this.getPricingSettings(ownerId);
          driverRate = pricing?.hourlyDrivingRate || 0;
        }
        price = Math.round((durationMinutes / 60) * driverRate * 100) / 100;
      }
    }
    
    if (newCompleted) {
      let historyClientIds = route.clientIds;
      let historyClientNames = route.clientNames;

      if (isDriverCompletingAssigned && route.assignerClientId) {
        const assignerClient = await this.getClient(route.assignerClientId, ownerId);
        if (assignerClient) {
          historyClientIds = [assignerClient.id];
          historyClientNames = [assignerClient.name];
        }
      } else if (isDriverCompletingAssigned && !route.assignerClientId) {
        let senderName = route.assignerName || "";
        if (!senderName && route.ownerId) {
          const senderAppUser = await this.getAppUser(route.ownerId);
          const senderProfile = await this.getUserProfile(route.ownerId);
          const profileName = [senderProfile?.firstName, senderProfile?.lastName].filter(Boolean).join(" ");
          senderName = profileName || senderAppUser?.fullName || "";
        }
        const senderPhone = route.assignerPhone || "";
        if (senderName && ownerId) {
          const existingClients = await this.getAllClients(ownerId);
          const normalizedPhone = senderPhone.replace(/\D/g, "");
          let existingClient = null as Client | null;
          if (normalizedPhone) {
            existingClient = existingClients.find(c => c.phone && c.phone.replace(/\D/g, "") === normalizedPhone) || null;
          }
          if (!existingClient) {
            existingClient = existingClients.find(c => c.name.toLowerCase().trim() === senderName.toLowerCase().trim()) || null;
          }
          if (!existingClient) {
            const usedColors = new Set(existingClients.map(c => c.color));
            const availableColor = CLIENT_COLORS.find(c => !usedColors.has(c)) || CLIENT_COLORS[0];
            existingClient = await this.createClient({ name: senderName, color: availableColor, phone: senderPhone, email: "" }, ownerId);
          }
          historyClientIds = [existingClient.id];
          historyClientNames = [existingClient.name];
          await db.update(routes).set({ assignerClientId: existingClient.id }).where(eq(routes.id, route.id));
        } else {
          historyClientIds = [];
          historyClientNames = [senderName || "Unknown"];
        }
      }

      await db.insert(rideHistory).values({
        id: randomUUID(),
        routeId: route.id,
        clientIds: historyClientIds,
        clientNames: historyClientNames,
        driverId: route.driverId,
        driverName: route.driverName,
        fromAddress: route.fromAddress,
        toAddress: route.toAddress,
        completedAt: new Date(),
        isRecurring: !route.isOneTime,
        price: price,
        duration: duration,
        ownerId: ownerId || route.ownerId || null,
      });

      if (isDriverCompletingAssigned && route.ownerId) {
        let ownerPrice = price;
        if (durationMinutes !== undefined) {
          const ownerPricing = await this.getPricingSettings(route.ownerId);
          const ownerDrivingRate = ownerPricing?.hourlyDrivingRate || 0;
          ownerPrice = Math.round((durationMinutes / 60) * ownerDrivingRate * 100) / 100;
        } else {
          const ownerPricing = await this.getPricingSettings(route.ownerId);
          const ownerDrivingRate = ownerPricing?.hourlyDrivingRate || 0;
          if (duration) {
            ownerPrice = Math.round((duration / 60) * ownerDrivingRate * 100) / 100;
          }
        }

        let driverNameForOwner = route.driverName || "";
        if (!driverNameForOwner && ownerId) {
          const driverProfile = await this.getUserProfile(ownerId);
          const driverAppUser = await this.getAppUser(ownerId);
          driverNameForOwner = [driverProfile?.firstName, driverProfile?.lastName].filter(Boolean).join(" ")
            || driverAppUser?.fullName || "";
        }

        await db.insert(rideHistory).values({
          id: randomUUID(),
          routeId: route.id,
          clientIds: route.clientIds,
          clientNames: route.clientNames,
          driverId: route.driverId,
          driverName: driverNameForOwner || route.driverName,
          fromAddress: route.fromAddress,
          toAddress: route.toAddress,
          completedAt: new Date(),
          isRecurring: !route.isOneTime,
          price: ownerPrice,
          duration: duration,
          ownerId: route.ownerId,
        });
      }
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ isCompleted: newCompleted, timerStarted: null, timerEnded: null })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  async toggleRouteDisable(id: string, ownerId?: string): Promise<Route | undefined> {
    await this.resetWeeklyCompletions();
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ isDisabled: !route.isDisabled })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  async deleteRoute(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId 
      ? and(eq(routes.id, id), eq(routes.ownerId, ownerId))
      : eq(routes.id, id);
    const result = await db.delete(routes).where(whereClause).returning();
    return result.length > 0;
  }

  async startRouteTimer(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route) return undefined;
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ timerStarted: new Date(), timerEnded: null })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  private async getBidRatesForRoute(route: Route, ownerId?: string): Promise<{ hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number } | null> {
    if (route.assignmentType !== "bid") return null;
    if (route.driverId) {
      const acceptedBids = await db.select().from(routeBids).where(
        and(eq(routeBids.routeId, route.id), eq(routeBids.status, "accepted"))
      );
      if (acceptedBids.length > 0) {
        const bid = acceptedBids[0];
        return {
          hourlyDrivingRate: bid.adjustedDrivingRate,
          hourlyWaitingRate: bid.adjustedWaitingRate,
          pricePerStop: bid.adjustedPricePerStop,
          roundTripPercent: bid.adjustedRoundTripPercent,
        };
      }
    }
    const bidPricing = await this.getBidPricingSettings(route.ownerId || ownerId);
    return {
      hourlyDrivingRate: bidPricing?.hourlyDrivingRate || 0,
      hourlyWaitingRate: bidPricing?.hourlyWaitingRate || 0,
      pricePerStop: bidPricing?.pricePerStop || 0,
      roundTripPercent: bidPricing?.roundTripPercent || 50,
    };
  }

  async stopRouteTimer(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route || !route.timerStarted) return undefined;
    
    const timerEnded = new Date();
    const timerStartedDate = new Date(route.timerStarted);
    const durationMs = timerEnded.getTime() - timerStartedDate.getTime();
    const durationHours = durationMs / 1000 / 60 / 60;
    
    let price: number;
    const bidRates = await this.getBidRatesForRoute(route, ownerId);
    if (bidRates) {
      const stopCount = (route.stops as string[] | null)?.filter(s => s)?.length || 0;
      price = Math.round(
        ((durationHours * bidRates.hourlyDrivingRate) +
        (stopCount * bidRates.pricePerStop)) * 100
      ) / 100;
    } else {
      const pricing = await this.getPricingSettings(ownerId);
      const hourlyDrivingRate = pricing?.hourlyDrivingRate || 0;
      price = Math.round(durationHours * hourlyDrivingRate * 100) / 100;
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ timerEnded, price })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  // Multi-state timer methods
  async startDriving(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route) return undefined;
    
    const now = new Date();
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: "waiting",
        waitingStartTime: now,
        drivingStartTime: null,
        timerStarted: now,
        timerEnded: null,
        price: null,
        totalDrivingSeconds: 0,
        totalWaitingSeconds: 0,
        currentStopIndex: 0,
        arrivalTimes: [{ step: "pickup", time: now.toISOString() }],
      })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  async arrivedAtLocation(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route || (route.timerState !== "driving" && route.timerState !== "driving_return") || !route.drivingStartTime) return undefined;
    
    const now = new Date();
    const drivingStartDate = new Date(route.drivingStartTime);
    const additionalDrivingSeconds = Math.floor((now.getTime() - drivingStartDate.getTime()) / 1000);
    const newTotalDrivingSeconds = (route.totalDrivingSeconds || 0) + additionalDrivingSeconds;
    const newStopIndex = (route.currentStopIndex || 0) + 1;

    const existingTimes = (route.arrivalTimes as { step: string; time: string }[] | null) || [];
    const stopCount = (route.stops as string[] | null)?.filter(s => s)?.length || 0;
    const stepName = newStopIndex <= stopCount ? `stop_${newStopIndex}` : "destination";
    const newArrivalTimes = [...existingTimes, { step: stepName, time: now.toISOString() }];
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: "waiting",
        waitingStartTime: now,
        drivingStartTime: null,
        totalDrivingSeconds: newTotalDrivingSeconds,
        currentStopIndex: newStopIndex,
        arrivalTimes: newArrivalTimes,
      })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  async resumeDriving(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route || (route.timerState !== "waiting" && route.timerState !== "waiting_return") || !route.waitingStartTime) return undefined;
    
    const now = new Date();
    const waitingStartDate = new Date(route.waitingStartTime);
    const additionalWaitingSeconds = Math.floor((now.getTime() - waitingStartDate.getTime()) / 1000);
    const newTotalWaitingSeconds = (route.totalWaitingSeconds || 0) + additionalWaitingSeconds;
    
    let newTimerState: TimerState;
    if (route.timerState === "waiting_return") {
      newTimerState = "driving_return";
    } else {
      const stopCount = (route.stops as string[] | null)?.filter(s => s)?.length || 0;
      const currentStopIndex = route.currentStopIndex || 0;
      const allStopsVisited = currentStopIndex >= stopCount;
      newTimerState = (route.isRoundTrip && allStopsVisited) ? "driving_return" : "driving";
    }
    
    const [updatedRoute] = await db
      .update(routes)
      .set({ 
        timerState: newTimerState,
        drivingStartTime: now,
        waitingStartTime: null,
        totalWaitingSeconds: newTotalWaitingSeconds,
      })
      .where(whereClause)
      .returning();
    return updatedRoute;
  }

  async completeRoute(id: string, ownerId?: string): Promise<Route | undefined> {
    const whereClause = await getOwnerOrDriverWhereClause(id, ownerId);
    const [route] = await db.select().from(routes).where(whereClause);
    if (!route) return undefined;
    
    const now = new Date();

    if (route.isRoundTrip && route.timerState === "driving") {
      let additionalDriving = 0;
      if (route.drivingStartTime) {
        const drivingStartDate = new Date(route.drivingStartTime);
        additionalDriving = Math.floor((now.getTime() - drivingStartDate.getTime()) / 1000);
      }
      const existingTimes = (route.arrivalTimes as { step: string; time: string }[] | null) || [];
      const alreadyHasDest = existingTimes.some(t => t.step === "destination");
      const newArrivalTimes = alreadyHasDest ? existingTimes : [...existingTimes, { step: "destination", time: now.toISOString() }];
      const [updatedRoute] = await db
        .update(routes)
        .set({
          timerState: "waiting_return",
          waitingStartTime: now,
          drivingStartTime: null,
          totalDrivingSeconds: (route.totalDrivingSeconds || 0) + additionalDriving,
          arrivalTimes: newArrivalTimes,
        })
        .where(whereClause)
        .returning();
      return updatedRoute;
    }

    const isDriverCompletingAssignedRoute = ownerId && route.ownerId && route.ownerId !== ownerId;
    
    let hourlyDrivingRate = 0;
    let hourlyWaitingRate = 0;
    let pricePerStop = 0;
    let roundTripPercent = 50;

    if (route.assignmentType === "bid" && route.driverId) {
      const acceptedBids = await db.select().from(routeBids).where(
        and(eq(routeBids.routeId, id), eq(routeBids.status, "accepted"))
      );
      if (acceptedBids.length > 0) {
        const bid = acceptedBids[0];
        hourlyDrivingRate = bid.adjustedDrivingRate;
        hourlyWaitingRate = bid.adjustedWaitingRate;
        pricePerStop = bid.adjustedPricePerStop;
        roundTripPercent = bid.adjustedRoundTripPercent;
      } else {
        const bidPricing = await this.getBidPricingSettings(route.ownerId || ownerId);
        hourlyDrivingRate = bidPricing?.hourlyDrivingRate || 0;
        hourlyWaitingRate = bidPricing?.hourlyWaitingRate || 0;
        pricePerStop = bidPricing?.pricePerStop || 0;
        roundTripPercent = bidPricing?.roundTripPercent || 50;
      }
    } else if (isDriverCompletingAssignedRoute && route.ownerId && ownerId) {
      const assignerDrivers = await this.getAllDrivers(route.ownerId);
      const routeDriverRecord = route.driverId
        ? assignerDrivers.find(d => d.id === route.driverId)
        : null;
      const userLinkedRecord = assignerDrivers.find(d => d.userId === ownerId);
      const pricingRecord = routeDriverRecord || userLinkedRecord;
      
      const hasPerDriverPricing = pricingRecord && (pricingRecord.hourlyDrivingRate != null || pricingRecord.hourlyWaitingRate != null || pricingRecord.pricePerStop != null || pricingRecord.roundTripPercent != null);
      
      if (hasPerDriverPricing && pricingRecord) {
        hourlyDrivingRate = pricingRecord.hourlyDrivingRate ?? 0;
        hourlyWaitingRate = pricingRecord.hourlyWaitingRate ?? 0;
        pricePerStop = pricingRecord.pricePerStop ?? 0;
        roundTripPercent = pricingRecord.roundTripPercent ?? 50;
      } else {
        const driverRecord = pricingRecord || userLinkedRecord || routeDriverRecord;
        const driverUserId = driverRecord?.userId;
        if (driverUserId) {
          const driverOwnPricing = await this.getPricingSettings(driverUserId);
          hourlyDrivingRate = driverOwnPricing?.hourlyDrivingRate || 0;
          hourlyWaitingRate = driverOwnPricing?.hourlyWaitingRate || 0;
          pricePerStop = driverOwnPricing?.pricePerStop || 0;
          roundTripPercent = driverOwnPricing?.roundTripPercent || 50;
        } else {
          const assignerPricing = await this.getPricingSettings(route.ownerId);
          hourlyDrivingRate = assignerPricing?.hourlyDrivingRate || 0;
          hourlyWaitingRate = assignerPricing?.hourlyWaitingRate || 0;
          pricePerStop = assignerPricing?.pricePerStop || 0;
          roundTripPercent = assignerPricing?.roundTripPercent || 50;
        }
      }
    } else {
      const pricing = await this.getPricingSettings(ownerId);
      hourlyDrivingRate = pricing?.hourlyDrivingRate || 0;
      hourlyWaitingRate = pricing?.hourlyWaitingRate || 0;
      pricePerStop = pricing?.pricePerStop || 0;
      roundTripPercent = pricing?.roundTripPercent || 50;
    }
    
    let finalDrivingSeconds = route.totalDrivingSeconds || 0;
    let finalWaitingSeconds = route.totalWaitingSeconds || 0;
    
    // If currently driving (first leg or return leg), accumulate remaining driving time
    if ((route.timerState === "driving" || route.timerState === "driving_return") && route.drivingStartTime) {
      const drivingStartDate = new Date(route.drivingStartTime);
      finalDrivingSeconds += Math.floor((now.getTime() - drivingStartDate.getTime()) / 1000);
    }
    
    // If currently waiting (first leg or return leg), accumulate remaining waiting time
    if ((route.timerState === "waiting" || route.timerState === "waiting_return") && route.waitingStartTime) {
      const waitingStartDate = new Date(route.waitingStartTime);
      finalWaitingSeconds += Math.floor((now.getTime() - waitingStartDate.getTime()) / 1000);
    }
    
    const drivingHours = finalDrivingSeconds / 3600;
    const waitingHours = finalWaitingSeconds / 3600;
    const stopCount = route.stops?.filter(s => s)?.length || 0;
    
    let price: number;
    
    if (route.assignmentType === "bid") {
      price = (drivingHours * hourlyDrivingRate) +
              (waitingHours * hourlyWaitingRate) +
              (stopCount * pricePerStop);
    } else if (route.isRoundTrip) {
      price = (drivingHours * hourlyDrivingRate * (1 + roundTripPercent / 100)) +
              (waitingHours * hourlyWaitingRate) +
              (stopCount * pricePerStop);
    } else {
      price = (drivingHours * 2 * hourlyDrivingRate) +
              (stopCount * pricePerStop);
    }

    if (isDriverCompletingAssignedRoute && route.tollCostUsd && route.tollCostUsd > 0) {
      let effectiveReimburseTolls = false;
      if (route.ownerId && ownerId) {
        if (route.assignmentType === "bid") {
          const senderBidPricing = await this.getBidPricingSettings(route.ownerId);
          effectiveReimburseTolls = senderBidPricing?.reimburseTolls ?? false;
        } else {
          const assignerDrivers = await this.getAllDrivers(route.ownerId);
          const rtDriverRec = route.driverId ? assignerDrivers.find(d => d.id === route.driverId) : null;
          const rtUserRec = assignerDrivers.find(d => d.userId === ownerId);
          const tollPricingRec = rtDriverRec || rtUserRec;
          if (tollPricingRec && tollPricingRec.reimburseTolls !== null && tollPricingRec.reimburseTolls !== undefined) {
            effectiveReimburseTolls = tollPricingRec.reimburseTolls;
          } else {
            const driverOwnPricingForTolls = await this.getPricingSettings(ownerId);
            effectiveReimburseTolls = driverOwnPricingForTolls?.reimburseTolls ?? false;
          }
        }
      }
      if (effectiveReimburseTolls) {
        price += route.tollCostUsd;
      }
    }
    
    price = Math.round(price * 100) / 100;
    
    // Calculate duration in minutes for history
    const durationMinutes = Math.round((finalDrivingSeconds + finalWaitingSeconds) / 60);
    
    let historyClientIds = route.clientIds;
    let historyClientNames = route.clientNames;

    if (isDriverCompletingAssignedRoute && route.assignerClientId) {
      const assignerClient = await this.getClient(route.assignerClientId, ownerId);
      if (assignerClient) {
        historyClientIds = [assignerClient.id];
        historyClientNames = [assignerClient.name];
      }
    } else if (isDriverCompletingAssignedRoute && !route.assignerClientId) {
      // Try to auto-create the sender as a client even at completion time
      let senderName = route.assignerName || "";
      if (!senderName && route.ownerId) {
        const senderAppUser = await this.getAppUser(route.ownerId);
        const senderProfile = await this.getUserProfile(route.ownerId);
        const profileName = [senderProfile?.firstName, senderProfile?.lastName].filter(Boolean).join(" ");
        senderName = profileName || senderAppUser?.fullName || "";
      }
      const senderPhone = route.assignerPhone || "";
      if (senderName && ownerId) {
        const existingClients = await this.getAllClients(ownerId);
        const normalizedPhone = senderPhone.replace(/\D/g, "");
        let existingClient = null as Client | null;
        if (normalizedPhone) {
          existingClient = existingClients.find(c => c.phone && c.phone.replace(/\D/g, "") === normalizedPhone) || null;
        }
        if (!existingClient) {
          existingClient = existingClients.find(c => c.name.toLowerCase().trim() === senderName.toLowerCase().trim()) || null;
        }
        if (!existingClient) {
          const usedColors = new Set(existingClients.map(c => c.color));
          const availableColor = CLIENT_COLORS.find(c => !usedColors.has(c)) || CLIENT_COLORS[0];
          existingClient = await this.createClient({ name: senderName, color: availableColor, phone: senderPhone, email: "" }, ownerId);
        }
        historyClientIds = [existingClient.id];
        historyClientNames = [existingClient.name];
        await db.update(routes).set({ assignerClientId: existingClient.id }).where(eq(routes.id, route.id));
      } else {
        historyClientIds = [];
        historyClientNames = [senderName || "Unknown"];
      }
    }

    await db.insert(rideHistory).values({
      id: randomUUID(),
      routeId: route.id,
      clientIds: historyClientIds,
      clientNames: historyClientNames,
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
      ownerId: ownerId || route.ownerId || null,
    });

    if (isDriverCompletingAssignedRoute && route.ownerId) {
      const ownerPricing = await this.getPricingSettings(route.ownerId);
      const ownerDrivingRate = ownerPricing?.hourlyDrivingRate || 0;
      const ownerWaitingRate = ownerPricing?.hourlyWaitingRate || 0;
      const ownerStopPrice = ownerPricing?.pricePerStop || 0;
      const ownerRtPercent = ownerPricing?.roundTripPercent || 50;

      let ownerPrice: number;
      if (route.isRoundTrip) {
        ownerPrice = (drivingHours * ownerDrivingRate * (1 + ownerRtPercent / 100)) +
                     (waitingHours * ownerWaitingRate) +
                     (stopCount * ownerStopPrice);
      } else {
        ownerPrice = (drivingHours * 2 * ownerDrivingRate) +
                     (stopCount * ownerStopPrice);
      }
      const ownerTollHandling = ownerPricing?.tollHandling || "driver_absorbs";
      if (route.tollCostUsd && route.tollCostUsd > 0 && ownerTollHandling === "include") {
        ownerPrice += route.tollCostUsd;
      }
      ownerPrice = Math.round(ownerPrice * 100) / 100;

      let driverNameForOwner = route.driverName || "";
      if (!driverNameForOwner && ownerId) {
        const driverProfile = await this.getUserProfile(ownerId);
        const driverAppUser = await this.getAppUser(ownerId);
        driverNameForOwner = [driverProfile?.firstName, driverProfile?.lastName].filter(Boolean).join(" ")
          || driverAppUser?.fullName || "";
      }

      await db.insert(rideHistory).values({
        id: randomUUID(),
        routeId: route.id,
        clientIds: route.clientIds,
        clientNames: route.clientNames,
        driverId: route.driverId,
        driverName: driverNameForOwner || route.driverName,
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
        price: ownerPrice,
        duration: durationMinutes,
        drivingSeconds: finalDrivingSeconds,
        waitingSeconds: finalWaitingSeconds,
        stopsCount: stopCount,
        ownerId: route.ownerId,
      });
    }
    
    const existingTimesForComplete = (route.arrivalTimes as { step: string; time: string }[] | null) || [];
    const finalStep = route.isRoundTrip ? "return" : "destination";
    const alreadyHasStep = existingTimesForComplete.some(t => t.step === finalStep);
    const finalArrivalTimes = alreadyHasStep
      ? existingTimesForComplete
      : [...existingTimesForComplete, { step: finalStep, time: now.toISOString() }];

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
        arrivalTimes: finalArrivalTimes,
      })
      .where(whereClause)
      .returning();
    
    return updatedRoute;
  }

  async getRideHistory(ownerId?: string): Promise<RideHistory[]> {
    if (ownerId) {
      return db.select().from(rideHistory).where(eq(rideHistory.ownerId, ownerId)).orderBy(desc(rideHistory.completedAt));
    }
    return db.select().from(rideHistory).orderBy(desc(rideHistory.completedAt));
  }

  async getRideHistoryById(id: string, ownerId?: string): Promise<RideHistory | undefined> {
    if (ownerId) {
      const [ride] = await db.select().from(rideHistory).where(and(eq(rideHistory.id, id), eq(rideHistory.ownerId, ownerId)));
      return ride || undefined;
    }
    const [ride] = await db.select().from(rideHistory).where(eq(rideHistory.id, id));
    return ride || undefined;
  }

  async createRideHistory(insertRide: InsertRideHistory, ownerId?: string): Promise<RideHistory> {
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
        price: insertRide.price ?? null,
        duration: insertRide.duration ?? null,
        drivingSeconds: insertRide.drivingSeconds || 0,
        waitingSeconds: insertRide.waitingSeconds || 0,
        stopsCount: insertRide.stopsCount || 0,
        ownerId: ownerId || null,
      })
      .returning();
    return ride;
  }

  async updateRideHistory(id: string, insertRide: InsertRideHistory, ownerId?: string): Promise<RideHistory | undefined> {
    const whereClause = ownerId 
      ? and(eq(rideHistory.id, id), eq(rideHistory.ownerId, ownerId))
      : eq(rideHistory.id, id);
    const [existing] = await db.select().from(rideHistory).where(whereClause);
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
        price: insertRide.price ?? null,
        duration: insertRide.duration ?? null,
        drivingSeconds: insertRide.drivingSeconds || 0,
        waitingSeconds: insertRide.waitingSeconds || 0,
        stopsCount: insertRide.stopsCount || 0,
      })
      .where(whereClause)
      .returning();
    return updated;
  }

  async updateRideHistoryDriverPaid(id: string, paid: boolean, ownerId?: string): Promise<RideHistory | undefined> {
    const whereClause = ownerId 
      ? and(eq(rideHistory.id, id), eq(rideHistory.ownerId, ownerId))
      : eq(rideHistory.id, id);
    const [existing] = await db.select().from(rideHistory).where(whereClause);
    if (!existing) return undefined;
    const [updated] = await db
      .update(rideHistory)
      .set({ driverPaid: paid })
      .where(whereClause)
      .returning();
    return updated;
  }

  async deleteRideHistory(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId 
      ? and(eq(rideHistory.id, id), eq(rideHistory.ownerId, ownerId))
      : eq(rideHistory.id, id);
    const result = await db.delete(rideHistory).where(whereClause).returning();
    return result.length > 0;
  }

  async resetAllData(ownerId?: string): Promise<void> {
    if (ownerId) {
      await db.delete(rideHistory).where(eq(rideHistory.ownerId, ownerId));
      await db.delete(routes).where(eq(routes.ownerId, ownerId));
      await db.delete(clients).where(eq(clients.ownerId, ownerId));
      await db.delete(drivers).where(eq(drivers.ownerId, ownerId));
      await db.delete(pricingSettings).where(eq(pricingSettings.ownerId, ownerId));
      await db.delete(addresses).where(eq(addresses.ownerId, ownerId));
    } else {
      await db.delete(rideHistory);
      await db.delete(routes);
      await db.delete(clients);
      await db.delete(drivers);
      await db.delete(pricingSettings);
      await db.delete(addresses);
    }
    this.currentWeek = getWeekNumber();
  }

  async getAllAddresses(ownerId?: string): Promise<Address[]> {
    if (ownerId) {
      return db.select().from(addresses).where(eq(addresses.ownerId, ownerId)).orderBy(asc(addresses.name));
    }
    return db.select().from(addresses).orderBy(asc(addresses.name));
  }

  async getAddress(id: string, ownerId?: string): Promise<Address | undefined> {
    if (ownerId) {
      const [address] = await db.select().from(addresses).where(and(eq(addresses.id, id), eq(addresses.ownerId, ownerId)));
      return address || undefined;
    }
    const [address] = await db.select().from(addresses).where(eq(addresses.id, id));
    return address || undefined;
  }

  async createAddress(insertAddress: InsertAddress, ownerId?: string): Promise<Address> {
    const id = randomUUID();
    const [address] = await db
      .insert(addresses)
      .values({ ...insertAddress, id, ownerId: ownerId || null })
      .returning();
    return address;
  }

  async updateAddress(id: string, insertAddress: InsertAddress, ownerId?: string): Promise<Address | undefined> {
    const whereClause = ownerId 
      ? and(eq(addresses.id, id), eq(addresses.ownerId, ownerId))
      : eq(addresses.id, id);
    const [existing] = await db.select().from(addresses).where(whereClause);
    if (!existing) return undefined;
    
    const [updated] = await db
      .update(addresses)
      .set(insertAddress)
      .where(whereClause)
      .returning();
    return updated;
  }

  async deleteAddress(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId 
      ? and(eq(addresses.id, id), eq(addresses.ownerId, ownerId))
      : eq(addresses.id, id);
    const result = await db.delete(addresses).where(whereClause).returning();
    return result.length > 0;
  }

  async getInvoiceBranding(ownerId?: string): Promise<InvoiceBranding | undefined> {
    if (ownerId) {
      const [branding] = await db.select().from(invoiceBranding).where(eq(invoiceBranding.ownerId, ownerId));
      return branding || undefined;
    }
    const [branding] = await db.select().from(invoiceBranding);
    return branding || undefined;
  }

  async updateInvoiceBranding(insertBranding: InsertInvoiceBranding, ownerId?: string): Promise<InvoiceBranding> {
    const existing = await this.getInvoiceBranding(ownerId);
    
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
        .values({ ...insertBranding, id, ownerId: ownerId || null })
        .returning();
      return created;
    }
  }

  async getUserProfile(ownerId?: string): Promise<UserProfile | undefined> {
    if (ownerId) {
      const [profile] = await db.select().from(userProfile).where(eq(userProfile.ownerId, ownerId));
      return profile || undefined;
    }
    const [profile] = await db.select().from(userProfile);
    return profile || undefined;
  }

  async updateUserProfile(insertProfile: InsertUserProfile, ownerId?: string): Promise<UserProfile> {
    const existing = await this.getUserProfile(ownerId);
    
    if (existing) {
      const updateData = { ...insertProfile };
      if (updateData.profilePhotoUrl === undefined) {
        updateData.profilePhotoUrl = existing.profilePhotoUrl;
      }
      const [updated] = await db
        .update(userProfile)
        .set(updateData)
        .where(eq(userProfile.id, existing.id))
        .returning();
      return updated;
    } else {
      const id = randomUUID();
      const [created] = await db
        .insert(userProfile)
        .values({ ...insertProfile, id, ownerId: ownerId || null })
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
    const normalized = normalizePhone(phone);
    const [user] = await db.select().from(appUsers).where(eq(appUsers.phone, normalized));
    return user || undefined;
  }

  async getAppUserByEmail(email: string): Promise<AppUser | undefined> {
    const normalized = email.trim().toLowerCase();
    const [user] = await db.select().from(appUsers).where(eq(appUsers.email, normalized));
    return user || undefined;
  }

  async createAppUser(insertUser: InsertAppUser): Promise<AppUser> {
    const id = randomUUID();
    const [user] = await db
      .insert(appUsers)
      .values({
        id,
        phone: insertUser.phone ? normalizePhone(insertUser.phone) : null,
        email: insertUser.email ? insertUser.email.trim().toLowerCase() : null,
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
    
    const normalizedUpdates = { ...updates };
    if (normalizedUpdates.phone) {
      normalizedUpdates.phone = normalizePhone(normalizedUpdates.phone);
    }
    if (normalizedUpdates.email) {
      normalizedUpdates.email = normalizedUpdates.email.trim().toLowerCase();
    }
    
    const [updated] = await db
      .update(appUsers)
      .set(normalizedUpdates)
      .where(eq(appUsers.id, id))
      .returning();
    return updated;
  }

  async deleteAppUser(id: string): Promise<boolean> {
    const result = await db.delete(appUsers).where(eq(appUsers.id, id)).returning();
    return result.length > 0;
  }

  // Invoice methods

  async getAllInvoices(ownerId?: string): Promise<Invoice[]> {
    if (ownerId) {
      return db.select().from(invoices).where(eq(invoices.ownerId, ownerId)).orderBy(desc(invoices.createdAt));
    }
    return db.select().from(invoices).orderBy(desc(invoices.createdAt));
  }

  async getInvoice(id: string, ownerId?: string): Promise<Invoice | undefined> {
    if (ownerId) {
      const [invoice] = await db.select().from(invoices).where(and(eq(invoices.id, id), eq(invoices.ownerId, ownerId)));
      return invoice || undefined;
    }
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice || undefined;
  }

  async getInvoiceItems(invoiceId: string): Promise<InvoiceItem[]> {
    return db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId)).orderBy(asc(invoiceItems.completedAt));
  }

  async createInvoice(insertInvoice: InsertInvoice, ownerId?: string): Promise<Invoice> {
    const id = randomUUID();
    const invoiceNumber = `INV-${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`;

    const [invoice] = await db
      .insert(invoices)
      .values({
        id,
        invoiceNumber,
        clientId: insertInvoice.clientId || null,
        clientName: insertInvoice.clientName,
        clientColor: insertInvoice.clientColor || "#6B7280",
        status: "draft",
        totalAmount: 0,
        amountPaid: 0,
        ownerId: ownerId || null,
      })
      .returning();

    let totalAmount = 0;

    for (const rideHistoryId of insertInvoice.rideHistoryIds) {
      const [ride] = await db.select().from(rideHistory).where(eq(rideHistory.id, rideHistoryId));
      if (!ride) continue;

      const fromLabel = ride.fromAddressName || ride.fromAddress;
      const toLabel = ride.toAddressName || ride.toAddress;
      const description = `Trip: ${fromLabel} → ${toLabel}`;
      const amount = ride.price || 0;
      totalAmount += amount;

      await db.insert(invoiceItems).values({
        id: randomUUID(),
        invoiceId: id,
        rideHistoryId,
        description,
        amount,
        completedAt: ride.completedAt,
        fromAddress: ride.fromAddress,
        toAddress: ride.toAddress,
      });
    }

    const [updated] = await db
      .update(invoices)
      .set({ totalAmount })
      .where(eq(invoices.id, id))
      .returning();

    return updated;
  }

  async updateInvoiceStatus(id: string, status: InvoiceStatus, ownerId?: string): Promise<Invoice | undefined> {
    const whereClause = ownerId
      ? and(eq(invoices.id, id), eq(invoices.ownerId, ownerId))
      : eq(invoices.id, id);
    const [existing] = await db.select().from(invoices).where(whereClause);
    if (!existing) return undefined;

    const updateData: Record<string, any> = { status };
    if (status === "sent") {
      updateData.sentAt = new Date();
    } else if (status === "paid") {
      updateData.paidAt = new Date();
      updateData.amountPaid = existing.totalAmount;
    }

    const [updated] = await db
      .update(invoices)
      .set(updateData)
      .where(whereClause)
      .returning();
    return updated;
  }

  async recordPayment(id: string, amount: number, ownerId?: string): Promise<Invoice | undefined> {
    const whereClause = ownerId
      ? and(eq(invoices.id, id), eq(invoices.ownerId, ownerId))
      : eq(invoices.id, id);
    const [existing] = await db.select().from(invoices).where(whereClause);
    if (!existing) return undefined;

    const newAmountPaid = existing.amountPaid + amount;
    const updateData: Record<string, any> = { amountPaid: newAmountPaid };

    if (newAmountPaid >= existing.totalAmount) {
      updateData.status = "paid";
      updateData.paidAt = new Date();
    }

    const [updated] = await db
      .update(invoices)
      .set(updateData)
      .where(whereClause)
      .returning();
    return updated;
  }

  async removeInvoiceItem(invoiceId: string, itemId: string, ownerId?: string): Promise<Invoice | undefined> {
    const whereClause = ownerId
      ? and(eq(invoices.id, invoiceId), eq(invoices.ownerId, ownerId))
      : eq(invoices.id, invoiceId);
    const [existing] = await db.select().from(invoices).where(whereClause);
    if (!existing) return undefined;

    await db.delete(invoiceItems).where(eq(invoiceItems.id, itemId));

    const remainingItems = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));

    if (remainingItems.length === 0) {
      await db.delete(invoices).where(eq(invoices.id, invoiceId));
      return undefined;
    }

    const newTotal = remainingItems.reduce((sum, item) => sum + item.amount, 0);
    const cappedAmountPaid = Math.min(existing.amountPaid, newTotal);

    const [updated] = await db
      .update(invoices)
      .set({ totalAmount: newTotal, amountPaid: cappedAmountPaid })
      .where(eq(invoices.id, invoiceId))
      .returning();
    return updated;
  }

  async deleteInvoice(id: string, ownerId?: string): Promise<boolean> {
    const whereClause = ownerId
      ? and(eq(invoices.id, id), eq(invoices.ownerId, ownerId))
      : eq(invoices.id, id);

    await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    const result = await db.delete(invoices).where(whereClause).returning();
    return result.length > 0;
  }

  async regenerateInvoice(id: string, ownerId?: string): Promise<Invoice | undefined> {
    const whereClause = ownerId
      ? and(eq(invoices.id, id), eq(invoices.ownerId, ownerId))
      : eq(invoices.id, id);
    const [existing] = await db.select().from(invoices).where(whereClause);
    if (!existing) return undefined;

    const oldItems = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));

    let totalAmount = 0;
    let validCount = 0;

    for (const oldItem of oldItems) {
      const [ride] = await db.select().from(rideHistory).where(eq(rideHistory.id, oldItem.rideHistoryId));
      if (!ride) continue;

      const fromLabel = ride.fromAddressName || ride.fromAddress;
      const toLabel = ride.toAddressName || ride.toAddress;
      const description = `Trip: ${fromLabel} → ${toLabel}`;
      const amount = ride.price || 0;
      totalAmount += amount;
      validCount++;

      await db.insert(invoiceItems).values({
        id: randomUUID(),
        invoiceId: id,
        rideHistoryId: oldItem.rideHistoryId,
        description,
        amount,
        completedAt: ride.completedAt,
        fromAddress: ride.fromAddress,
        toAddress: ride.toAddress,
      });
    }

    if (validCount === 0) {
      await db.delete(invoices).where(eq(invoices.id, id));
      return undefined;
    }

    const [updated] = await db
      .update(invoices)
      .set({ totalAmount })
      .where(eq(invoices.id, id))
      .returning();
    return updated;
  }

  async getRideInvoiceStatus(rideHistoryIds: string[], ownerId?: string): Promise<Record<string, { invoiceId: string; invoiceNumber: string; status: InvoiceStatus }>> {
    if (rideHistoryIds.length === 0) return {};

    const items = await db
      .select({
        rideHistoryId: invoiceItems.rideHistoryId,
        invoiceId: invoiceItems.invoiceId,
        invoiceNumber: invoices.invoiceNumber,
        status: invoices.status,
      })
      .from(invoiceItems)
      .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .where(inArray(invoiceItems.rideHistoryId, rideHistoryIds));

    const result: Record<string, { invoiceId: string; invoiceNumber: string; status: InvoiceStatus }> = {};
    for (const item of items) {
      result[item.rideHistoryId] = {
        invoiceId: item.invoiceId,
        invoiceNumber: item.invoiceNumber,
        status: item.status as InvoiceStatus,
      };
    }
    return result;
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

  async getRouteBids(routeId: string): Promise<RouteBid[]> {
    return db.select().from(routeBids)
      .where(eq(routeBids.routeId, routeId))
      .orderBy(asc(routeBids.bidAmount));
  }

  async createRouteBid(routeId: string, bid: InsertRouteBid, driverId: string, driverName: string, driverUserId: string, ownerId: string): Promise<RouteBid> {
    const id = randomUUID();
    const [created] = await db.insert(routeBids).values({
      id,
      routeId,
      driverId,
      driverName,
      driverUserId,
      adjustmentPercent: bid.adjustmentPercent,
      adjustedDrivingRate: bid.adjustedDrivingRate,
      adjustedWaitingRate: bid.adjustedWaitingRate,
      adjustedPricePerStop: bid.adjustedPricePerStop,
      adjustedRoundTripPercent: bid.adjustedRoundTripPercent,
      bidAmount: bid.bidAmount,
      status: "pending",
      ownerId,
    }).returning();
    return created;
  }

  async acceptRouteBid(bidId: string, routeId: string, ownerId: string): Promise<RouteBid | undefined> {
    const [bid] = await db.select().from(routeBids).where(
      and(eq(routeBids.id, bidId), eq(routeBids.routeId, routeId))
    );
    if (!bid) return undefined;

    const [accepted] = await db.update(routeBids)
      .set({ status: "accepted" })
      .where(eq(routeBids.id, bidId))
      .returning();

    await db.update(routeBids)
      .set({ status: "rejected" })
      .where(and(
        eq(routeBids.routeId, routeId),
        eq(routeBids.status, "pending")
      ));

    await db.update(routes)
      .set({
        driverId: bid.driverId,
        driverName: bid.driverName,
        assignmentStatus: "accepted",
      })
      .where(and(eq(routes.id, routeId), eq(routes.ownerId, ownerId)));

    return accepted;
  }

  async getDriverBidForRoute(routeId: string, driverUserId: string): Promise<RouteBid | undefined> {
    const [bid] = await db.select().from(routeBids).where(
      and(eq(routeBids.routeId, routeId), eq(routeBids.driverUserId, driverUserId))
    );
    return bid || undefined;
  }

  async getRouteBidCount(routeId: string): Promise<number> {
    const bids = await db.select().from(routeBids).where(
      and(eq(routeBids.routeId, routeId), eq(routeBids.status, "pending"))
    );
    return bids.length;
  }
}

export const storage = new DatabaseStorage();
