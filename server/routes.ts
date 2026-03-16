import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { insertRouteSchema, insertClientSchema, insertDriverSchema, insertPricingSettingsSchema, insertAddressSchema, insertRideHistorySchema, insertInvoiceBrandingSchema, insertUserProfileSchema, insertAppUserSchema, insertInvoiceSchema, insertBidPricingSettingsSchema, insertPlatformSettingsSchema, insertRouteBidSchema, routes, clients, drivers, appUsers, addresses, rideHistory, invoices, invoiceItems, routeBids, CLIENT_COLORS } from "@shared/schema";
import { desc, sql, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { getUncachableSendGridClient } from "./sendgrid";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  const express = await import("express");
  app.use("/uploads", express.default.static(uploadsDir));

  // Helper to get current user ID from session cookie
  const getUserId = (req: any): string | undefined => req.cookies?.userId;

  // Clients endpoints
  app.get("/api/clients", async (req, res) => {
    try {
      const userId = getUserId(req);
      const clients = await storage.getAllClients(userId);
      res.json(clients);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertClientSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const client = await storage.createClient(parsed.data, userId);
      res.status(201).json(client);
    } catch (error) {
      res.status(500).json({ error: "Failed to create client" });
    }
  });

  app.put("/api/clients/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertClientSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const client = await storage.updateClient(req.params.id, parsed.data, userId);
      if (!client) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      res.status(500).json({ error: "Failed to update client" });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteClient(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete client" });
    }
  });

  // Drivers endpoints
  app.get("/api/drivers", async (req, res) => {
    try {
      const userId = getUserId(req);
      const drivers = await storage.getAllDrivers(userId);
      const enriched = await Promise.all(drivers.map(async (driver) => {
        if (driver.userId) {
          const profile = await storage.getUserProfile(driver.userId);
          if (profile?.profilePhotoUrl) {
            return { ...driver, profilePhotoUrl: profile.profilePhotoUrl };
          }
        }
        return driver;
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch drivers" });
    }
  });

  app.post("/api/drivers", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertDriverSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const driver = await storage.createDriver(parsed.data, userId);
      res.status(201).json(driver);
    } catch (error) {
      res.status(500).json({ error: "Failed to create driver" });
    }
  });

  app.put("/api/drivers/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertDriverSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const driver = await storage.updateDriver(req.params.id, parsed.data, userId);
      if (!driver) {
        return res.status(404).json({ error: "Driver not found" });
      }
      res.json(driver);
    } catch (error) {
      res.status(500).json({ error: "Failed to update driver" });
    }
  });

  app.delete("/api/drivers/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteDriver(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Driver not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete driver" });
    }
  });

  app.get("/api/drivers/by-user/:userId", async (req, res) => {
    try {
      const driver = await storage.getDriverByUserId(req.params.userId);
      res.json(driver || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch driver by user" });
    }
  });

  app.get("/api/routes/:routeId/assigner-driver-pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.getRoute(req.params.routeId);
      if (!route || !route.ownerId || route.ownerId === userId) {
        return res.json(null);
      }
      
      const assignerDrivers = await storage.getAllDrivers(route.ownerId);
      
      const routeDriverRecord = route.driverId
        ? assignerDrivers.find(d => d.id === route.driverId)
        : null;
      const userLinkedRecord = assignerDrivers.find(d => d.userId === userId);
      
      const pricingRecord = routeDriverRecord || userLinkedRecord;
      if (!pricingRecord) {
        return res.json(null);
      }
      
      const driverUserId = pricingRecord.userId || userId;
      const driverOwnPricing = await storage.getPricingSettings(driverUserId);
      const assignerOwnPricing = await storage.getPricingSettings(route.ownerId);
      
      const driverDefaults = {
        hourlyDrivingRate: Number(driverOwnPricing?.hourlyDrivingRate ?? 0),
        hourlyWaitingRate: Number(driverOwnPricing?.hourlyWaitingRate ?? 0),
        pricePerStop: Number(driverOwnPricing?.pricePerStop ?? 0),
        roundTripPercent: Number(driverOwnPricing?.roundTripPercent ?? 50),
      };
      
      const assignerDefaults = {
        hourlyDrivingRate: Number(assignerOwnPricing?.hourlyDrivingRate ?? 0),
        hourlyWaitingRate: Number(assignerOwnPricing?.hourlyWaitingRate ?? 0),
        pricePerStop: Number(assignerOwnPricing?.pricePerStop ?? 0),
        roundTripPercent: Number(assignerOwnPricing?.roundTripPercent ?? 50),
      };
      
      const hasPerDriverPricing = pricingRecord.hourlyDrivingRate != null || pricingRecord.hourlyWaitingRate != null || pricingRecord.pricePerStop != null || pricingRecord.roundTripPercent != null;
      
      const offeredRate = {
        hourlyDrivingRate: hasPerDriverPricing ? Number(pricingRecord.hourlyDrivingRate ?? 0) : driverDefaults.hourlyDrivingRate,
        hourlyWaitingRate: hasPerDriverPricing ? Number(pricingRecord.hourlyWaitingRate ?? 0) : driverDefaults.hourlyWaitingRate,
        pricePerStop: hasPerDriverPricing ? Number(pricingRecord.pricePerStop ?? 0) : driverDefaults.pricePerStop,
        roundTripPercent: hasPerDriverPricing ? Number(pricingRecord.roundTripPercent ?? 50) : driverDefaults.roundTripPercent,
      };
      
      const agreedRecord = userLinkedRecord || routeDriverRecord;
      const hasAgreedRates = agreedRecord?.agreedHourlyDrivingRate != null;
      
      let ratesDiffer: boolean;
      if (hasAgreedRates && agreedRecord) {
        ratesDiffer = 
          offeredRate.hourlyDrivingRate !== Number(agreedRecord.agreedHourlyDrivingRate ?? 0) ||
          offeredRate.hourlyWaitingRate !== Number(agreedRecord.agreedHourlyWaitingRate ?? 0) ||
          offeredRate.pricePerStop !== Number(agreedRecord.agreedPricePerStop ?? 0) ||
          offeredRate.roundTripPercent !== Number(agreedRecord.agreedRoundTripPercent ?? 50);
      } else {
        ratesDiffer = 
          offeredRate.hourlyDrivingRate !== driverDefaults.hourlyDrivingRate ||
          offeredRate.hourlyWaitingRate !== driverDefaults.hourlyWaitingRate ||
          offeredRate.pricePerStop !== driverDefaults.pricePerStop ||
          offeredRate.roundTripPercent !== driverDefaults.roundTripPercent;
      }
      
      const agreedDriverId = userLinkedRecord?.id || pricingRecord.id;

      const perDriverReimburseTolls = pricingRecord.reimburseTolls;
      const driverOwnReimburseTolls = driverOwnPricing?.reimburseTolls ?? false;

      let effectiveTollReimbursement: boolean;
      if (route.assignmentType === "bid") {
        const senderBidPricing = await storage.getBidPricingSettings(route.ownerId || userId);
        effectiveTollReimbursement = senderBidPricing?.reimburseTolls ?? false;
      } else {
        effectiveTollReimbursement = perDriverReimburseTolls !== null && perDriverReimburseTolls !== undefined
          ? perDriverReimburseTolls
          : driverOwnReimburseTolls;
      }

      const driverExpectsTollReimbursement = driverOwnReimburseTolls;

      const routeTollCostUsd = route.tollCostUsd ?? null;
      const tollReimburseDiffers = effectiveTollReimbursement !== driverExpectsTollReimbursement
        && routeTollCostUsd !== null && routeTollCostUsd > 0;
      const tollMismatch = tollReimburseDiffers;

      console.log(`[assigner-driver-pricing] route=${req.params.routeId} user=${userId} routeDriver=${routeDriverRecord?.id || 'none'} userLinked=${userLinkedRecord?.id || 'none'} hasPerDriverPricing=${hasPerDriverPricing} offeredRate=${JSON.stringify(offeredRate)} driverDefaults=${JSON.stringify(driverDefaults)} hasAgreedRates=${hasAgreedRates} ratesDiffer=${ratesDiffer} tollMismatch=${tollMismatch} routeTollCostUsd=${routeTollCostUsd}`);
      
      return res.json({
        driverId: agreedDriverId,
        offeredRate,
        driverDefaults,
        ratesDiffer,
        hasPerDriverPricing,
        hasAgreedRates,
        effectiveTollReimbursement,
        driverExpectsTollReimbursement,
        tollReimburseDiffers,
        routeTollCostUsd,
        tollMismatch,
      });
    } catch (error) {
      console.error("[assigner-driver-pricing] error:", error);
      res.status(500).json({ error: "Failed to get assigner driver pricing" });
    }
  });

  app.get("/api/drivers/:id/own-pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const driver = await storage.getDriver(req.params.id, userId);
      if (!driver) {
        return res.status(404).json({ error: "Driver not found" });
      }
      if (!driver.userId) {
        return res.json(null);
      }
      const driverOwnPricing = await storage.getPricingSettings(driver.userId);
      if (!driverOwnPricing) {
        return res.json(null);
      }
      res.json({
        hourlyDrivingRate: driverOwnPricing.hourlyDrivingRate,
        hourlyWaitingRate: driverOwnPricing.hourlyWaitingRate,
        pricePerStop: driverOwnPricing.pricePerStop,
        roundTripPercent: driverOwnPricing.roundTripPercent,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch driver's own pricing" });
    }
  });

  app.get("/api/users/:userId/pricing", async (req, res) => {
    try {
      const currentUserId = getUserId(req);
      if (!currentUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const targetUserId = req.params.userId;
      const pricing = await storage.getPricingSettings(targetUserId);
      if (!pricing) {
        return res.json(null);
      }
      res.json({
        hourlyDrivingRate: pricing.hourlyDrivingRate,
        hourlyWaitingRate: pricing.hourlyWaitingRate,
        pricePerStop: pricing.pricePerStop,
        roundTripPercent: pricing.roundTripPercent,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user pricing" });
    }
  });

  app.patch("/api/drivers/:id/agree-pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const driver = await storage.getDriver(req.params.id);
      if (!driver || driver.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }
      const { offeredRate } = req.body || {};
      const updateData: any = { pricingAgreedAt: new Date() };
      if (offeredRate) {
        updateData.agreedHourlyDrivingRate = offeredRate.hourlyDrivingRate ?? null;
        updateData.agreedHourlyWaitingRate = offeredRate.hourlyWaitingRate ?? null;
        updateData.agreedPricePerStop = offeredRate.pricePerStop ?? null;
        updateData.agreedRoundTripPercent = offeredRate.roundTripPercent ?? null;
      }
      const [updatedDriver] = await db
        .update(drivers)
        .set(updateData)
        .where(eq(drivers.id, req.params.id))
        .returning();
      res.json(updatedDriver || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to agree to pricing" });
    }
  });

  // Pricing settings endpoints
  app.get("/api/pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const pricing = await storage.getPricingSettings(userId);
      res.json(pricing || { weeklyRate: 0, hourlyDrivingRate: 0, hourlyWaitingRate: 0, pricePerStop: 0, roundTripPercent: 50, tollHandling: "driver_absorbs", reimburseTolls: false });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch pricing settings" });
    }
  });

  app.put("/api/pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertPricingSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const pricing = await storage.updatePricingSettings(parsed.data, userId);
      res.json(pricing);
    } catch (error) {
      res.status(500).json({ error: "Failed to update pricing settings" });
    }
  });

  app.get("/api/bid-pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const settings = await storage.getBidPricingSettings(userId);
      res.json(settings || { hourlyDrivingRate: 0, hourlyWaitingRate: 0, pricePerStop: 0, roundTripPercent: 50, reimburseTolls: false });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bid pricing settings" });
    }
  });

  app.put("/api/bid-pricing", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertBidPricingSettingsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.errors });
      const settings = await storage.updateBidPricingSettings(parsed.data, userId);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: "Failed to update bid pricing settings" });
    }
  });

  app.get("/api/admin/platform-settings/bid-range", async (req, res) => {
    try {
      const settings = await storage.getPlatformSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch platform settings" });
    }
  });

  app.put("/api/admin/platform-settings/bid-range", async (req, res) => {
    try {
      const parsed = insertPlatformSettingsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.errors });
      const settings = await storage.updatePlatformSettings(parsed.data);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: "Failed to update platform settings" });
    }
  });

  async function getRouteData(origin: string, destination: string, waypoints?: string[]): Promise<{ durationSeconds: number | null; tollCostUsd: number | null }> {
    const apiKey = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return { durationSeconds: null, tollCostUsd: null };
    try {
      const body: any = {
        origin: { address: origin },
        destination: { address: destination },
        travelMode: "DRIVE",
        extraComputations: ["TOLLS"],
        routeModifiers: { vehicleInfo: { emissionType: "GASOLINE" } },
      };
      if (waypoints && waypoints.length > 0) {
        body.intermediates = waypoints.map((w) => ({ address: w }));
      }
      const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "routes.duration,routes.travelAdvisory.tollInfo",
        },
        body: JSON.stringify(body),
      });
      const data = await res.json() as any;
      const route = data.routes?.[0];
      if (!route) return { durationSeconds: null, tollCostUsd: null };

      const durationSeconds = route.duration ? parseInt(route.duration.replace("s", ""), 10) : null;

      let tollCostUsd: number | null = null;
      const prices = route.travelAdvisory?.tollInfo?.estimatedPrice;
      if (prices && prices.length > 0) {
        const usdPrice = prices.find((p: any) => p.currencyCode === "USD") || prices[0];
        if (usdPrice) {
          const units = parseInt(usdPrice.units || "0", 10);
          const nanos = usdPrice.nanos || 0;
          tollCostUsd = Math.round((units + nanos / 1e9) * 100) / 100;
        }
      }
      return { durationSeconds, tollCostUsd };
    } catch {
      return { durationSeconds: null, tollCostUsd: null };
    }
  }

  function calculateProjectedPrice(
    outboundSeconds: number,
    returnSeconds: number | null,
    rates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number },
    stopsCount: number,
    isRoundTrip: boolean,
    tollCostUsd: number | null = null,
    tollHandling: string = "driver_absorbs"
  ) {
    const outboundHours = outboundSeconds / 3600;
    let price: number;
    if (isRoundTrip && returnSeconds !== null) {
      const returnHours = returnSeconds / 3600;
      price = (outboundHours * rates.hourlyDrivingRate) +
              (returnHours * rates.hourlyDrivingRate * (rates.roundTripPercent / 100)) +
              (stopsCount * rates.pricePerStop);
    } else {
      price = (outboundHours * rates.hourlyDrivingRate) +
              (stopsCount * rates.pricePerStop);
    }
    if (tollCostUsd !== null && tollHandling === "include") {
      price += tollCostUsd;
    }
    return Math.round(price * 100) / 100;
  }

  app.get("/api/routes/:routeId/projection", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const route = await storage.getRoute(req.params.routeId, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });

      const waypoints = route.stops?.filter((s): s is string => !!s) || [];
      const outboundData = await getRouteData(route.fromAddress, route.toAddress, waypoints.length > 0 ? waypoints : undefined);
      const outboundSeconds = outboundData.durationSeconds;
      const outboundTollCost = outboundData.tollCostUsd;

      let returnSeconds: number | null = null;
      let returnTollCost: number | null = null;
      if (route.isRoundTrip) {
        const returnData = await getRouteData(route.toAddress, route.fromAddress);
        returnSeconds = returnData.durationSeconds;
        returnTollCost = returnData.tollCostUsd;
      }

      const totalTollCostUsd =
        outboundTollCost !== null || returnTollCost !== null
          ? Math.round(((outboundTollCost || 0) + (returnTollCost || 0)) * 100) / 100
          : null;

      const bidPricing = await storage.getBidPricingSettings(route.ownerId || userId);
      const baseRates = {
        hourlyDrivingRate: bidPricing?.hourlyDrivingRate || 0,
        hourlyWaitingRate: bidPricing?.hourlyWaitingRate || 0,
        pricePerStop: bidPricing?.pricePerStop || 0,
        roundTripPercent: bidPricing?.roundTripPercent || 50,
      };

      const regularPricing = await storage.getPricingSettings(route.ownerId || userId);
      const tollHandling = regularPricing?.tollHandling || "driver_absorbs";
      const regularRates = {
        hourlyDrivingRate: regularPricing?.hourlyDrivingRate || 0,
        hourlyWaitingRate: regularPricing?.hourlyWaitingRate || 0,
        pricePerStop: regularPricing?.pricePerStop || 0,
        roundTripPercent: regularPricing?.roundTripPercent || 50,
      };

      const stopsCount = waypoints.length;
      const estimatedOutboundSeconds = outboundSeconds || 0;
      const estimatedReturnSeconds = returnSeconds !== null ? returnSeconds : null;
      const basePrice = calculateProjectedPrice(estimatedOutboundSeconds, estimatedReturnSeconds, baseRates, stopsCount, !!route.isRoundTrip);
      const regularPrice = calculateProjectedPrice(estimatedOutboundSeconds, estimatedReturnSeconds, regularRates, stopsCount, !!route.isRoundTrip, totalTollCostUsd, tollHandling);
      const drivingMinutes = Math.round(estimatedOutboundSeconds / 60);

      if (totalTollCostUsd !== null && route.tollCostUsd !== totalTollCostUsd) {
        await storage.updateRouteTollCost(route.id, totalTollCostUsd);
      }

      let senderReimbursesTolls = false;
      if (route.assignmentType === "bid") {
        senderReimbursesTolls = bidPricing?.reimburseTolls ?? false;
      } else if (route.driverId) {
        const routeOwner = route.ownerId || userId;
        const ownerDrivers = await storage.getAllDrivers(routeOwner);
        const driverRecord = ownerDrivers.find(d => d.id === route.driverId);
        if (driverRecord && driverRecord.reimburseTolls !== null && driverRecord.reimburseTolls !== undefined) {
          senderReimbursesTolls = driverRecord.reimburseTolls;
        } else if (driverRecord?.userId) {
          const driverOwnPricing = await storage.getPricingSettings(driverRecord.userId);
          senderReimbursesTolls = driverOwnPricing?.reimburseTolls ?? false;
        }
      }

      res.json({
        drivingMinutes,
        drivingSeconds: estimatedOutboundSeconds,
        returnSeconds: estimatedReturnSeconds,
        baseRates,
        basePrice,
        regularRates,
        regularPrice,
        stopsCount,
        isRoundTrip: !!route.isRoundTrip,
        tollCostUsd: totalTollCostUsd,
        tollHandling,
        senderReimbursesTolls,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get projection" });
    }
  });

  app.post("/api/routes/preview-projection", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const { fromAddress, toAddress, stops, isRoundTrip, assignmentType, driverId } = req.body;
      if (!fromAddress || !toAddress) return res.status(400).json({ error: "From and to addresses are required" });

      const waypoints = (stops || []).filter((s: string) => !!s);
      const outboundData = await getRouteData(fromAddress, toAddress, waypoints.length > 0 ? waypoints : undefined);
      const outboundSeconds = outboundData.durationSeconds;
      const outboundTollCost = outboundData.tollCostUsd;

      let returnSeconds: number | null = null;
      let returnTollCost: number | null = null;
      if (isRoundTrip) {
        const returnData = await getRouteData(toAddress, fromAddress);
        returnSeconds = returnData.durationSeconds;
        returnTollCost = returnData.tollCostUsd;
      }

      const totalTollCostUsd =
        outboundTollCost !== null || returnTollCost !== null
          ? Math.round(((outboundTollCost || 0) + (returnTollCost || 0)) * 100) / 100
          : null;

      const regularPricing = await storage.getPricingSettings(userId);
      const tollHandling = regularPricing?.tollHandling || "driver_absorbs";
      const regularRates = {
        hourlyDrivingRate: regularPricing?.hourlyDrivingRate || 0,
        hourlyWaitingRate: regularPricing?.hourlyWaitingRate || 0,
        pricePerStop: regularPricing?.pricePerStop || 0,
        roundTripPercent: regularPricing?.roundTripPercent || 50,
      };

      const stopsCount = waypoints.length;
      const estimatedOutboundSeconds = outboundSeconds || 0;
      const estimatedReturnSeconds = returnSeconds !== null ? returnSeconds : null;
      const regularPrice = calculateProjectedPrice(estimatedOutboundSeconds, estimatedReturnSeconds, regularRates, stopsCount, !!isRoundTrip, totalTollCostUsd, tollHandling);
      const drivingMinutes = Math.round(estimatedOutboundSeconds / 60);

      let driverCost: number | null = null;
      let driverRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number } | null = null;
      let driverCostLabel = "";
      let basePrice: number | null = null;

      if (assignmentType === "bid") {
        const bidPricing = await storage.getBidPricingSettings(userId);
        driverRates = {
          hourlyDrivingRate: bidPricing?.hourlyDrivingRate || 0,
          hourlyWaitingRate: bidPricing?.hourlyWaitingRate || 0,
          pricePerStop: bidPricing?.pricePerStop || 0,
          roundTripPercent: bidPricing?.roundTripPercent || 50,
        };
        driverCost = calculateProjectedPrice(estimatedOutboundSeconds, estimatedReturnSeconds, driverRates, stopsCount, !!isRoundTrip);
        basePrice = driverCost;
        driverCostLabel = "Bid baseline";
      } else if (driverId && driverId !== "none") {
        const driver = await storage.getDriver(driverId, userId);
        if (driver) {
          const hasPerDriverPricing = driver.hourlyDrivingRate != null || driver.hourlyWaitingRate != null || driver.pricePerStop != null || driver.roundTripPercent != null;
          if (hasPerDriverPricing) {
            driverRates = {
              hourlyDrivingRate: driver.hourlyDrivingRate ?? 0,
              hourlyWaitingRate: driver.hourlyWaitingRate ?? 0,
              pricePerStop: driver.pricePerStop ?? 0,
              roundTripPercent: driver.roundTripPercent ?? 50,
            };
            driverCostLabel = "Custom rate";
          } else if (driver.userId) {
            const driverOwnPricing = await storage.getPricingSettings(driver.userId);
            driverRates = {
              hourlyDrivingRate: driverOwnPricing?.hourlyDrivingRate || 0,
              hourlyWaitingRate: driverOwnPricing?.hourlyWaitingRate || 0,
              pricePerStop: driverOwnPricing?.pricePerStop || 0,
              roundTripPercent: driverOwnPricing?.roundTripPercent || 50,
            };
            driverCostLabel = "Driver's rate";
          }
          if (driverRates) {
            driverCost = calculateProjectedPrice(estimatedOutboundSeconds, estimatedReturnSeconds, driverRates, stopsCount, !!isRoundTrip);
          }
        }
      }

      const margin = driverCost !== null ? Math.round((regularPrice - driverCost) * 100) / 100 : null;
      const marginPercent = driverCost !== null && regularPrice > 0 ? Math.round(((regularPrice - driverCost) / regularPrice) * 100) : null;

      let senderReimbursesTolls = false;
      if (assignmentType === "bid") {
        const bidPricingForReimburse = await storage.getBidPricingSettings(userId);
        senderReimbursesTolls = bidPricingForReimburse?.reimburseTolls ?? false;
      } else if (driverId && driverId !== "none") {
        const driver = await storage.getDriver(driverId, userId);
        if (driver && driver.reimburseTolls !== null && driver.reimburseTolls !== undefined) {
          senderReimbursesTolls = driver.reimburseTolls;
        } else if (driver?.userId) {
          const driverOwnPricing = await storage.getPricingSettings(driver.userId);
          senderReimbursesTolls = driverOwnPricing?.reimburseTolls ?? false;
        }
      }

      res.json({
        drivingMinutes,
        durationMinutes: drivingMinutes,
        drivingSeconds: estimatedOutboundSeconds,
        returnSeconds: estimatedReturnSeconds,
        regularRates,
        regularPrice,
        basePrice,
        driverRates,
        driverCost,
        driverCostLabel,
        margin,
        marginPercent,
        stopsCount,
        isRoundTrip: !!isRoundTrip,
        tollCostUsd: totalTollCostUsd,
        tollHandling,
        senderReimbursesTolls,
      });
    } catch (error) {
      console.error("[preview-projection] error:", error);
      res.status(500).json({ error: "Failed to get preview projection" });
    }
  });

  // Route Bids endpoints
  app.get("/api/routes/:routeId/bids", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const route = await storage.getRoute(req.params.routeId, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });
      if (route.ownerId !== userId) return res.status(403).json({ error: "Not authorized" });

      const bids = await storage.getRouteBids(req.params.routeId);
      res.json(bids);
    } catch (error) {
      res.status(500).json({ error: "Failed to get bids" });
    }
  });

  app.post("/api/routes/:routeId/bids", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const parsed = insertRouteBidSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.errors });

      const route = await storage.getRoute(req.params.routeId, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });
      if (route.assignmentType !== "bid") return res.status(400).json({ error: "Route does not accept bids" });
      if (route.driverId) return res.status(400).json({ error: "Route already has an assigned driver" });

      const existingBid = await storage.getDriverBidForRoute(req.params.routeId, userId);
      if (existingBid) return res.status(409).json({ error: "You already submitted a bid for this route" });

      const driver = await storage.getDriverByUserId(userId);
      if (!driver) return res.status(400).json({ error: "No driver profile found" });

      const bid = await storage.createRouteBid(
        req.params.routeId,
        parsed.data,
        driver.id,
        driver.name,
        userId,
        route.ownerId || userId,
      );
      res.status(201).json(bid);
    } catch (error) {
      res.status(500).json({ error: "Failed to submit bid" });
    }
  });

  app.patch("/api/routes/:routeId/bids/:bidId/accept", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const route = await storage.getRoute(req.params.routeId, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });
      if (route.ownerId !== userId) return res.status(403).json({ error: "Only the route owner can accept bids" });

      const accepted = await storage.acceptRouteBid(req.params.bidId, req.params.routeId, userId);
      if (!accepted) return res.status(404).json({ error: "Bid not found" });

      res.json(accepted);
    } catch (error) {
      res.status(500).json({ error: "Failed to accept bid" });
    }
  });

  app.get("/api/routes/:routeId/bids/count", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const route = await storage.getRoute(req.params.routeId, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });

      const count = await storage.getRouteBidCount(req.params.routeId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ error: "Failed to get bid count" });
    }
  });

  app.get("/api/routes/:routeId/my-bid", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const bid = await storage.getDriverBidForRoute(req.params.routeId, userId);
      res.json(bid || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to get your bid" });
    }
  });

  // Routes endpoints
  app.get("/api/routes", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const { routes, myDriverIds } = await storage.getRoutesForUser(userId);
      
      const driverOwnPricing = await storage.getPricingSettings(userId);
      const driverDefaults = {
        hourlyDrivingRate: Number(driverOwnPricing?.hourlyDrivingRate ?? 0),
        hourlyWaitingRate: Number(driverOwnPricing?.hourlyWaitingRate ?? 0),
        pricePerStop: Number(driverOwnPricing?.pricePerStop ?? 0),
        roundTripPercent: Number(driverOwnPricing?.roundTripPercent ?? 50),
      };
      
      const ownerDriverCache: Record<string, any[]> = {};
      const assignerPricingCache: Record<string, any> = {};
      
      const routesWithFlags = await Promise.all(routes.map(async (route) => {
        const directlyAssigned = route.driverId ? myDriverIds.includes(route.driverId) : false;
        const isMyRoute = route.ownerId === userId;
        const isBroadcastToMe = !isMyRoute && !route.driverId &&
          (route.assignmentType === "open" || route.assignmentType === "bid");
        const isAssignedToMe = directlyAssigned || isBroadcastToMe;
        const isIncoming = !isMyRoute && isAssignedToMe;
        
        let hasRateOverride = false;
        if (isIncoming && route.ownerId) {
          try {
            if (!ownerDriverCache[route.ownerId]) {
              ownerDriverCache[route.ownerId] = await storage.getAllDrivers(route.ownerId);
            }
            if (!assignerPricingCache[route.ownerId]) {
              assignerPricingCache[route.ownerId] = await storage.getPricingSettings(route.ownerId);
            }
            const assignerDrivers = ownerDriverCache[route.ownerId];
            const assignerPricing = assignerPricingCache[route.ownerId];
            
            const routeDriverRecord = route.driverId
              ? assignerDrivers.find((d: any) => d.id === route.driverId)
              : null;
            const userLinkedRecord = assignerDrivers.find((d: any) => d.userId === userId);
            const pricingRecord = routeDriverRecord || userLinkedRecord;
            
            if (pricingRecord) {
              const hasPDPricing = pricingRecord.hourlyDrivingRate != null || pricingRecord.hourlyWaitingRate != null || pricingRecord.pricePerStop != null || pricingRecord.roundTripPercent != null;
              
              const assignerDefs = {
                hourlyDrivingRate: Number(assignerPricing?.hourlyDrivingRate ?? 0),
                hourlyWaitingRate: Number(assignerPricing?.hourlyWaitingRate ?? 0),
                pricePerStop: Number(assignerPricing?.pricePerStop ?? 0),
                roundTripPercent: Number(assignerPricing?.roundTripPercent ?? 50),
              };
              
              const offeredDriving = hasPDPricing ? Number(pricingRecord.hourlyDrivingRate ?? 0) : assignerDefs.hourlyDrivingRate;
              const offeredWaiting = hasPDPricing ? Number(pricingRecord.hourlyWaitingRate ?? 0) : assignerDefs.hourlyWaitingRate;
              const offeredStop = hasPDPricing ? Number(pricingRecord.pricePerStop ?? 0) : assignerDefs.pricePerStop;
              const offeredRound = hasPDPricing ? Number(pricingRecord.roundTripPercent ?? 50) : assignerDefs.roundTripPercent;
              
              const agreedRecord = userLinkedRecord || routeDriverRecord;
              const hasAgreed = agreedRecord?.agreedHourlyDrivingRate != null;
              if (hasAgreed && agreedRecord) {
                hasRateOverride = 
                  offeredDriving !== Number(agreedRecord.agreedHourlyDrivingRate ?? 0) ||
                  offeredWaiting !== Number(agreedRecord.agreedHourlyWaitingRate ?? 0) ||
                  offeredStop !== Number(agreedRecord.agreedPricePerStop ?? 0) ||
                  offeredRound !== Number(agreedRecord.agreedRoundTripPercent ?? 50);
              } else {
                hasRateOverride = 
                  offeredDriving !== driverDefaults.hourlyDrivingRate ||
                  offeredWaiting !== driverDefaults.hourlyWaitingRate ||
                  offeredStop !== driverDefaults.pricePerStop ||
                  offeredRound !== driverDefaults.roundTripPercent;
              }
            }
          } catch {}
        }
        
        return {
          ...route,
          isAssignedToMe,
          isMyRoute,
          hasRateOverride,
        };
      }));
      
      res.json(routesWithFlags);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch routes" });
    }
  });

  app.get("/api/routes/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.getRoute(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch route" });
    }
  });

  app.post("/api/routes", async (req, res) => {
    try {
      const userId = getUserId(req);
      console.log("Creating route with body:", JSON.stringify(req.body, null, 2));
      const parsed = insertRouteSchema.safeParse(req.body);
      if (!parsed.success) {
        console.error("Validation error:", parsed.error.errors);
        return res.status(400).json({ error: parsed.error.errors });
      }
      
      const routeData = { ...parsed.data };
      
      // If shareClientInfo is enabled and route has clients, embed the client contact info
      if (routeData.shareClientInfo && routeData.clientIds && routeData.clientIds.length > 0) {
        const allClients = await storage.getAllClients(userId);
        for (const clientId of routeData.clientIds) {
          const client = allClients.find(c => c.id === clientId);
          if (client?.phone) {
            routeData.sharedClientName = client.name;
            routeData.sharedClientPhone = client.phone;
            break;
          }
        }
      }
      
      // Populate assignerName/assignerPhone for any route visible to other users
      if (userId) {
        const senderAppUser = await storage.getAppUser(userId);
        const senderProfile = await storage.getUserProfile(userId);
        const profileName = [senderProfile?.firstName, senderProfile?.lastName].filter(Boolean).join(" ");
        routeData.assignerName = profileName || senderAppUser?.fullName || "";
        routeData.assignerPhone = senderProfile?.phone || senderAppUser?.phone || "";
      }

      // Determine assignment status based on driver
      if (routeData.driverId && routeData.driverId !== "none") {
        // A real driver is assigned — check if the driver represents the owner themselves
        const driver = await storage.getDriver(routeData.driverId);
        if (driver && driver.userId === userId) {
          routeData.assignmentStatus = "accepted";
        } else {
          routeData.assignmentStatus = "pending";
        }
      }
      
      const route = await storage.createRoute(routeData, userId);

      if (route.fromAddress && route.toAddress) {
        try {
          const waypoints = route.stops?.filter((s): s is string => !!s) || [];
          const outData = await getRouteData(route.fromAddress, route.toAddress, waypoints.length > 0 ? waypoints : undefined);
          let totalToll = outData.tollCostUsd;
          if (route.isRoundTrip) {
            const retData = await getRouteData(route.toAddress, route.fromAddress);
            if (totalToll !== null || retData.tollCostUsd !== null) {
              totalToll = Math.round(((totalToll || 0) + (retData.tollCostUsd || 0)) * 100) / 100;
            }
          }
          if (totalToll !== null) {
            await storage.updateRouteTollCost(route.id, totalToll);
          }
        } catch {}
      }

      res.status(201).json(route);
    } catch (error) {
      console.error("Failed to create route:", error);
      res.status(500).json({ error: "Failed to create route" });
    }
  });

  app.put("/api/routes/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertRouteSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const routeData = { ...parsed.data };
      
      // Determine assignment status based on driver change
      // Only set explicitly when the driver is actually changing — storage layer
      // handles the "keep existing status" case when driver is unchanged
      if (routeData.driverId && routeData.driverId !== "none") {
        const existingRoute = await storage.getRoute(req.params.id);
        const driverChanged = !existingRoute || existingRoute.driverId !== routeData.driverId;
        if (driverChanged) {
          const driver = await storage.getDriver(routeData.driverId);
          if (driver && driver.userId === userId) {
            routeData.assignmentStatus = "accepted";
          } else {
            routeData.assignmentStatus = "pending";
            if (userId) {
              const senderAppUser = await storage.getAppUser(userId);
              const senderProfile = await storage.getUserProfile(userId);
              const profileName = [senderProfile?.firstName, senderProfile?.lastName].filter(Boolean).join(" ");
              routeData.assignerName = profileName || senderAppUser?.fullName || "";
              routeData.assignerPhone = senderProfile?.phone || senderAppUser?.phone || "";
            }
          }
        }
        // If driver unchanged, don't set assignmentStatus — storage will keep existing
      }
      
      // Recompute shared client fields when shareClientInfo or clientIds change
      if (routeData.shareClientInfo && routeData.clientIds && routeData.clientIds.length > 0) {
        const allClients = await storage.getAllClients(userId);
        routeData.sharedClientName = null;
        routeData.sharedClientPhone = null;
        for (const clientId of routeData.clientIds) {
          const client = allClients.find(c => c.id === clientId);
          if (client?.phone) {
            routeData.sharedClientName = client.name;
            routeData.sharedClientPhone = client.phone;
            break;
          }
        }
      } else if (!routeData.shareClientInfo) {
        routeData.sharedClientName = null;
        routeData.sharedClientPhone = null;
      }
      
      const route = await storage.updateRoute(req.params.id, routeData, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }

      if (route.fromAddress && route.toAddress) {
        try {
          const waypoints = route.stops?.filter((s): s is string => !!s) || [];
          const outData = await getRouteData(route.fromAddress, route.toAddress, waypoints.length > 0 ? waypoints : undefined);
          let totalToll = outData.tollCostUsd;
          if (route.isRoundTrip) {
            const retData = await getRouteData(route.toAddress, route.fromAddress);
            if (totalToll !== null || retData.tollCostUsd !== null) {
              totalToll = Math.round(((totalToll || 0) + (retData.tollCostUsd || 0)) * 100) / 100;
            }
          }
          if (totalToll !== null) {
            await storage.updateRouteTollCost(route.id, totalToll);
          }
        } catch {}
      }

      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to update route" });
    }
  });

  app.patch("/api/routes/:id/toggle-complete", async (req, res) => {
    try {
      const userId = getUserId(req);
      const durationMinutes = req.body?.durationMinutes;
      console.log("Toggle complete for route:", req.params.id, "durationMinutes:", durationMinutes);
      const route = await storage.toggleRouteComplete(req.params.id, durationMinutes, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found or is disabled" });
      }
      res.json(route);
    } catch (error) {
      console.error("Toggle complete error:", error);
      res.status(500).json({ error: "Failed to update route" });
    }
  });

  app.patch("/api/routes/:id/toggle-disable", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.toggleRouteDisable(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to update route" });
    }
  });

  app.patch("/api/routes/:id/start-timer", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.startRouteTimer(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to start timer" });
    }
  });

  app.patch("/api/routes/:id/stop-timer", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.stopRouteTimer(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to stop timer" });
    }
  });

  // Multi-state timer endpoints
  app.patch("/api/routes/:id/start-driving", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.startDriving(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to start driving" });
    }
  });

  app.patch("/api/routes/:id/arrived", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.arrivedAtLocation(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found or not in driving state" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to record arrival" });
    }
  });

  app.patch("/api/routes/:id/resume-driving", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.resumeDriving(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found or not in waiting state" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to resume driving" });
    }
  });

  app.patch("/api/routes/:id/complete-route", async (req, res) => {
    try {
      const userId = getUserId(req);
      const route = await storage.completeRoute(req.params.id, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to complete route" });
    }
  });

  app.delete("/api/routes/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteRoute(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete route" });
    }
  });

  app.patch("/api/routes/:id/assignment-status", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { status, skipClientSave } = req.body;
      if (!status || !["accepted", "rejected"].includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be 'accepted' or 'rejected'" });
      }
      
      const route = await storage.updateRouteAssignmentStatus(req.params.id, status, userId);
      if (!route) {
        return res.status(404).json({ error: "Route not found or access denied" });
      }
      
      if (status === "accepted" && !skipClientSave && route.ownerId && route.ownerId !== userId && !route.assignerClientId) {
        // Get the sender's info from multiple sources for reliability
        const senderProfile = await storage.getUserProfile(route.ownerId);
        const senderAppUser = await storage.getAppUser(route.ownerId);
        const senderFirstName = senderProfile?.firstName || "";
        const senderLastName = senderProfile?.lastName || "";
        const profileName = [senderFirstName, senderLastName].filter(Boolean).join(" ");
        const senderFullName = profileName || senderAppUser?.fullName || route.assignerName || "";
        const senderPhone = senderProfile?.phone || senderAppUser?.phone || route.assignerPhone || "";
        
        // Only create client if we have at least a real name
        if (!senderFullName) {
          res.json(route);
          return;
        }
        
        const existingClients = await storage.getAllClients(userId);
        
        const existingClient = existingClients.find(c => 
          c.name.toLowerCase().trim() === senderFullName.toLowerCase().trim()
        );
        
        let assignerClientId: string;
        if (existingClient) {
          assignerClientId = existingClient.id;
        } else {
          const usedColors = new Set(existingClients.map((c: { color: string }) => c.color));
          const availableColor = CLIENT_COLORS.find(c => !usedColors.has(c)) || CLIENT_COLORS[0];
          
          const newClient = await storage.createClient({
            name: senderFullName,
            color: availableColor,
            phone: senderPhone,
            email: "",
          }, userId);
          assignerClientId = newClient.id;
        }
        
        // Update route with assigner client ID
        const updatedRoute = await storage.updateRouteAssignerClientId(req.params.id, assignerClientId);
        if (updatedRoute) {
          res.json(updatedRoute);
          return;
        }
      }
      
      res.json(route);
    } catch (error) {
      console.error("Failed to update assignment status:", error);
      res.status(500).json({ error: "Failed to update assignment status" });
    }
  });

  // Claim an open route (first driver to call this gets it; 409 if already claimed)
  app.patch("/api/routes/:id/claim-open", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      const route = await storage.getRoute(req.params.id, userId);
      if (!route) return res.status(404).json({ error: "Route not found" });
      if (route.assignmentType !== "open") return res.status(400).json({ error: "Route is not open type" });

      const myDrivers = await storage.getAllDrivers();
      const matchedDriver = myDrivers.find(d => d.userId === userId && d.ownerId === route.ownerId && d.includeInBroadcast);
      if (!matchedDriver) return res.status(403).json({ error: "Not authorized to claim this route" });

      const claimed = await storage.claimOpenRoute(req.params.id, matchedDriver.id, matchedDriver.name);
      if (!claimed) return res.status(409).json({ error: "Route already claimed" });
      res.json(claimed);
    } catch (error) {
      console.error("Failed to claim open route:", error);
      res.status(500).json({ error: "Failed to claim route" });
    }
  });

  // Ride history endpoints
  app.get("/api/ride-history", async (req, res) => {
    try {
      const userId = getUserId(req);
      const history = await storage.getRideHistory(userId);
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ride history" });
    }
  });

  app.get("/api/ride-history/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const ride = await storage.getRideHistoryById(req.params.id, userId);
      if (!ride) {
        return res.status(404).json({ error: "Ride history not found" });
      }
      res.json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ride history" });
    }
  });

  app.post("/api/ride-history", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertRideHistorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const ride = await storage.createRideHistory(parsed.data, userId);
      res.status(201).json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to create ride history" });
    }
  });

  app.put("/api/ride-history/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertRideHistorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const ride = await storage.updateRideHistory(req.params.id, parsed.data, userId);
      if (!ride) {
        return res.status(404).json({ error: "Ride history not found" });
      }
      res.json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to update ride history" });
    }
  });

  app.patch("/api/ride-history/:id/driver-paid", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const { paid } = req.body;
      if (typeof paid !== "boolean") return res.status(400).json({ error: "paid must be a boolean" });
      const ride = await storage.updateRideHistoryDriverPaid(req.params.id, paid, userId);
      if (!ride) return res.status(404).json({ error: "Ride history not found" });
      res.json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to update driver paid status" });
    }
  });

  app.delete("/api/ride-history/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteRideHistory(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Ride history not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete ride history" });
    }
  });

  // Reset all data endpoint
  app.delete("/api/reset-all", async (req, res) => {
    try {
      const userId = getUserId(req);
      await storage.resetAllData(userId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to reset data" });
    }
  });

  // Addresses endpoints
  app.get("/api/addresses", async (req, res) => {
    try {
      const userId = getUserId(req);
      const addressList = await storage.getAllAddresses(userId);
      res.json(addressList);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch addresses" });
    }
  });

  app.post("/api/addresses", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertAddressSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const address = await storage.createAddress(parsed.data, userId);
      res.status(201).json(address);
    } catch (error) {
      res.status(500).json({ error: "Failed to create address" });
    }
  });

  app.put("/api/addresses/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertAddressSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const address = await storage.updateAddress(req.params.id, parsed.data, userId);
      if (!address) {
        return res.status(404).json({ error: "Address not found" });
      }
      res.json(address);
    } catch (error) {
      res.status(500).json({ error: "Failed to update address" });
    }
  });

  app.delete("/api/addresses/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteAddress(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Address not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete address" });
    }
  });

  // Invoice branding endpoints
  app.get("/api/invoice-branding", async (req, res) => {
    try {
      const userId = getUserId(req);
      const branding = await storage.getInvoiceBranding(userId);
      res.json(branding || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoice branding" });
    }
  });

  app.put("/api/invoice-branding", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertInvoiceBrandingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const branding = await storage.updateInvoiceBranding(parsed.data, userId);
      res.json(branding);
    } catch (error) {
      res.status(500).json({ error: "Failed to update invoice branding" });
    }
  });

  // User profile endpoints
  app.get("/api/profile", async (req, res) => {
    try {
      const userId = getUserId(req);
      const profile = await storage.getUserProfile(userId);
      res.json(profile || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.put("/api/profile", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertUserProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const profile = await storage.updateUserProfile(parsed.data, userId);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.post("/api/profile/photo", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { photo } = req.body;
      if (!photo || typeof photo !== "string") {
        return res.status(400).json({ error: "Photo data is required" });
      }

      const matches = photo.match(/^data:image\/(jpeg|jpg|png|gif|webp|svg\+xml);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ error: "Invalid image format. Supported: JPEG, PNG, GIF, WebP" });
      }

      const mimeType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");

      if (buffer.length > 5 * 1024 * 1024) {
        return res.status(400).json({ error: "Image must be under 5MB" });
      }

      const jpegMagic = buffer[0] === 0xFF && buffer[1] === 0xD8;
      const pngMagic = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
      const gifMagic = buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
      const webpMagic = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
      
      if (!jpegMagic && !pngMagic && !gifMagic && !webpMagic && mimeType !== "svg+xml") {
        return res.status(400).json({ error: "File content does not match a valid image format" });
      }

      const ext = mimeType === "jpeg" || mimeType === "jpg" ? "jpg" : mimeType === "svg+xml" ? "svg" : mimeType;
      const filename = `${randomUUID()}.${ext}`;
      const filepath = path.join(uploadsDir, filename);
      fs.writeFileSync(filepath, buffer);

      const photoUrl = `/uploads/${filename}`;
      
      const profile = await storage.getUserProfile(userId);
      if (profile) {
        await storage.updateUserProfile({ ...profile, profilePhotoUrl: photoUrl }, userId);
      }

      res.json({ url: photoUrl });
    } catch (error) {
      res.status(500).json({ error: "Failed to upload photo" });
    }
  });

  // App Users endpoints (temporary auth system)
  app.get("/api/app-users", async (req, res) => {
    try {
      const users = await storage.getAllAppUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/app-users/:id", async (req, res) => {
    try {
      const user = await storage.getAppUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/app-users", async (req, res) => {
    try {
      const parsed = insertAppUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const user = await storage.createAppUser(parsed.data);
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.delete("/api/app-users/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteAppUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Auth check endpoint
  app.post("/api/auth/check-user", async (req, res) => {
    try {
      const { type, value } = req.body;
      
      if (!type || !value) {
        return res.status(400).json({ error: "Type and value are required" });
      }
      
      let user;
      if (type === "phone") {
        user = await storage.getAppUserByPhone(value);
      } else if (type === "email") {
        user = await storage.getAppUserByEmail(value);
      } else {
        return res.status(400).json({ error: "Invalid type" });
      }
      
      if (user) {
        res.json({ exists: true, userId: user.id });
      } else {
        res.json({ exists: false });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to check user" });
    }
  });

  // Login endpoint - creates session
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }
      
      const user = await storage.getAppUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Store user in session (simple cookie-based session)
      res.cookie("userId", userId, { 
        httpOnly: true, 
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        sameSite: "lax"
      });
      
      // Auto-create user profile if it doesn't exist
      const existingProfile = await storage.getUserProfile(userId);
      if (!existingProfile) {
        // Split full name into first and last name
        const nameParts = (user.fullName || "").trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";
        
        await storage.updateUserProfile({
          firstName,
          lastName,
          email: user.email || "",
          phone: user.phone || "",
        }, userId);
      }
      
      res.json({ success: true, user });
    } catch (error) {
      res.status(500).json({ error: "Failed to login" });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", async (req, res) => {
    res.clearCookie("userId");
    res.json({ success: true });
  });

  // Lookup user by phone number (for driver linking)
  app.get("/api/users/lookup-by-phone", async (req, res) => {
    try {
      const currentUserId = getUserId(req);
      const phone = req.query.phone as string;
      if (!phone) {
        return res.json({ user: null });
      }
      
      const user = await storage.getAppUserByPhone(phone);
      if (!user || user.id === currentUserId) {
        return res.json({ user: null });
      }
      
      const profile = await storage.getUserProfile(user.id);
      
      res.json({ 
        user: {
          id: user.id,
          fullName: user.fullName,
          phone: user.phone,
          profilePhotoUrl: profile?.profilePhotoUrl || null,
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to lookup user" });
    }
  });

  app.get("/api/users/search", async (req, res) => {
    try {
      const currentUserId = getUserId(req);
      const query = (req.query.q as string || "").trim().toLowerCase();
      if (!query || query.length < 2) {
        return res.json({ users: [] });
      }

      const allUsers = await storage.getAllAppUsers();
      const normalizedQuery = query.replace(/\D/g, "");
      const filtered = allUsers
        .filter((u) => {
          if (u.id === currentUserId) return false;
          const nameMatch = u.fullName.toLowerCase().includes(query);
          const phoneMatch = normalizedQuery.length >= 2 && u.phone && u.phone.includes(normalizedQuery);
          return nameMatch || phoneMatch;
        })
        .slice(0, 10);

      const results = await Promise.all(
        filtered.map(async (u) => {
          const profile = await storage.getUserProfile(u.id);
          return {
            id: u.id,
            fullName: u.fullName,
            phone: u.phone,
            profilePhotoUrl: profile?.profilePhotoUrl || null,
          };
        })
      );

      res.json({ users: results });
    } catch (error) {
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  // Get current session user
  app.get("/api/auth/me", async (req, res) => {
    try {
      const userId = req.cookies?.userId;
      
      if (!userId) {
        return res.json({ user: null });
      }
      
      const user = await storage.getAppUser(userId);
      if (!user) {
        res.clearCookie("userId");
        return res.json({ user: null });
      }
      
      res.json({ user });
    } catch (error) {
      res.status(500).json({ error: "Failed to get session" });
    }
  });

  // Seed test users on startup
  app.post("/api/auth/seed-test-users", async (req, res) => {
    try {
      await storage.seedTestUsers();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to seed test users" });
    }
  });

  // ========== ADMIN ENDPOINTS ==========

  app.get("/api/admin/stats", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const [usersCount] = await db.select({ count: sql<number>`count(*)` }).from(appUsers);
      const [routesCount] = await db.select({ count: sql<number>`count(*)` }).from(routes);
      const [clientsCount] = await db.select({ count: sql<number>`count(*)` }).from(clients);
      const [driversCount] = await db.select({ count: sql<number>`count(*)` }).from(drivers);
      const [activeRoutesCount] = await db.select({ count: sql<number>`count(*)` }).from(routes).where(sql`is_completed = false AND is_disabled = false`);
      const [completedRoutesCount] = await db.select({ count: sql<number>`count(*)` }).from(routes).where(sql`is_completed = true`);

      res.json({
        totalUsers: Number(usersCount.count),
        totalRoutes: Number(routesCount.count),
        totalClients: Number(clientsCount.count),
        totalDrivers: Number(driversCount.count),
        activeRoutes: Number(activeRoutesCount.count),
        completedRoutes: Number(completedRoutesCount.count),
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const users = await storage.getAllAppUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const parsed = insertAppUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const user = await storage.createAppUser(parsed.data);
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.delete("/api/admin/users/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const deleted = await storage.deleteAppUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  app.get("/api/admin/users/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const user = await storage.getAppUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const [userRoutes] = await db.select({ count: sql<number>`count(*)` }).from(routes).where(eq(routes.ownerId, req.params.id));
      const [userClients] = await db.select({ count: sql<number>`count(*)` }).from(clients).where(eq(clients.ownerId, req.params.id));
      const [userDrivers] = await db.select({ count: sql<number>`count(*)` }).from(drivers).where(eq(drivers.ownerId, req.params.id));
      const [userAddresses] = await db.select({ count: sql<number>`count(*)` }).from(addresses).where(eq(addresses.ownerId, req.params.id));
      const [userHistory] = await db.select({ count: sql<number>`count(*)` }).from(rideHistory).where(eq(rideHistory.ownerId, req.params.id));
      res.json({
        ...user,
        routesCount: Number(userRoutes.count),
        clientsCount: Number(userClients.count),
        driversCount: Number(userDrivers.count),
        addressesCount: Number(userAddresses.count),
        tripsCount: Number(userHistory.count),
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user details" });
    }
  });

  app.get("/api/admin/routes", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const allRoutes = await db.select().from(routes).orderBy(desc(routes.scheduledDate));
      res.json(allRoutes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all routes" });
    }
  });

  app.get("/api/admin/clients", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const allClients = await db.select().from(clients);
      res.json(allClients);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all clients" });
    }
  });

  app.get("/api/admin/drivers", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const allDrivers = await db.select().from(drivers);
      res.json(allDrivers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all drivers" });
    }
  });

  app.get("/api/admin/addresses", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const allAddresses = await db.select().from(addresses);
      res.json(allAddresses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all addresses" });
    }
  });

  app.get("/api/admin/ride-history", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const allHistory = await db.select().from(rideHistory).orderBy(desc(rideHistory.completedAt));
      res.json(allHistory);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all ride history" });
    }
  });

  app.get("/api/admin/endpoints", async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      res.json([
        { category: "Auth", method: "POST", path: "/api/auth/check-user", description: "Check if user exists by phone or email" },
        { category: "Auth", method: "POST", path: "/api/auth/login", description: "Login and create session" },
        { category: "Auth", method: "POST", path: "/api/auth/logout", description: "Logout and clear session" },
        { category: "Auth", method: "GET", path: "/api/auth/me", description: "Get current session user" },
        { category: "Auth", method: "POST", path: "/api/auth/seed-test-users", description: "Seed test users" },
        { category: "Auth", method: "GET", path: "/api/users/lookup-by-phone", description: "Lookup user by phone number" },

        { category: "Clients", method: "GET", path: "/api/clients", description: "Get all clients for current user" },
        { category: "Clients", method: "POST", path: "/api/clients", description: "Create a new client" },
        { category: "Clients", method: "PUT", path: "/api/clients/:id", description: "Update a client" },
        { category: "Clients", method: "DELETE", path: "/api/clients/:id", description: "Delete a client" },

        { category: "Drivers", method: "GET", path: "/api/drivers", description: "Get all drivers for current user" },
        { category: "Drivers", method: "POST", path: "/api/drivers", description: "Create a new driver" },
        { category: "Drivers", method: "PUT", path: "/api/drivers/:id", description: "Update a driver" },
        { category: "Drivers", method: "DELETE", path: "/api/drivers/:id", description: "Delete a driver" },
        { category: "Drivers", method: "GET", path: "/api/drivers/by-user/:userId", description: "Get driver by user ID" },

        { category: "Routes", method: "GET", path: "/api/routes", description: "Get all routes for current user" },
        { category: "Routes", method: "GET", path: "/api/routes/:id", description: "Get a specific route" },
        { category: "Routes", method: "POST", path: "/api/routes", description: "Create a new route" },
        { category: "Routes", method: "PUT", path: "/api/routes/:id", description: "Update a route" },
        { category: "Routes", method: "DELETE", path: "/api/routes/:id", description: "Delete a route" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/toggle-complete", description: "Toggle route completion" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/toggle-disable", description: "Toggle route disabled state" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/start-timer", description: "Start route timer" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/stop-timer", description: "Stop route timer" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/start-driving", description: "Start driving state" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/arrived", description: "Mark arrived at location" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/resume-driving", description: "Resume driving from waiting" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/complete-route", description: "Complete the route" },
        { category: "Routes", method: "PATCH", path: "/api/routes/:id/assignment-status", description: "Update route assignment status" },

        { category: "Pricing", method: "GET", path: "/api/pricing", description: "Get pricing settings" },
        { category: "Pricing", method: "PUT", path: "/api/pricing", description: "Update pricing settings" },

        { category: "History", method: "GET", path: "/api/ride-history", description: "Get ride history" },
        { category: "History", method: "GET", path: "/api/ride-history/:id", description: "Get specific ride history" },
        { category: "History", method: "POST", path: "/api/ride-history", description: "Create ride history entry" },
        { category: "History", method: "PUT", path: "/api/ride-history/:id", description: "Update ride history entry" },
        { category: "History", method: "DELETE", path: "/api/ride-history/:id", description: "Delete ride history entry" },

        { category: "Addresses", method: "GET", path: "/api/addresses", description: "Get all saved addresses" },
        { category: "Addresses", method: "POST", path: "/api/addresses", description: "Create a saved address" },
        { category: "Addresses", method: "PUT", path: "/api/addresses/:id", description: "Update a saved address" },
        { category: "Addresses", method: "DELETE", path: "/api/addresses/:id", description: "Delete a saved address" },

        { category: "Profile", method: "GET", path: "/api/profile", description: "Get user profile" },
        { category: "Profile", method: "PUT", path: "/api/profile", description: "Update user profile" },
        { category: "Profile", method: "GET", path: "/api/invoice-branding", description: "Get invoice branding settings" },
        { category: "Profile", method: "PUT", path: "/api/invoice-branding", description: "Update invoice branding settings" },
        { category: "Profile", method: "GET", path: "/api/app-users", description: "Get all app users" },
        { category: "Profile", method: "GET", path: "/api/app-users/:id", description: "Get specific app user" },
        { category: "Profile", method: "POST", path: "/api/app-users", description: "Create app user" },
        { category: "Profile", method: "DELETE", path: "/api/app-users/:id", description: "Delete app user" },
        { category: "Profile", method: "DELETE", path: "/api/reset-all", description: "Reset all user data" },

        { category: "Admin", method: "GET", path: "/api/admin/stats", description: "System overview stats (totals, active, completed)" },
        { category: "Admin", method: "GET", path: "/api/admin/users", description: "Get all app users (admin)" },
        { category: "Admin", method: "POST", path: "/api/admin/users", description: "Create a new user (admin)" },
        { category: "Admin", method: "DELETE", path: "/api/admin/users/:id", description: "Delete a user (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/users/:id", description: "Get user details with counts (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/routes", description: "Get all routes across all users (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/clients", description: "Get all clients across all users (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/drivers", description: "Get all drivers across all users (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/addresses", description: "Get all addresses across all users (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/ride-history", description: "Get all ride history across all users (admin)" },
        { category: "Admin", method: "GET", path: "/api/admin/endpoints", description: "List all API endpoints" },
      ]);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch endpoints" });
    }
  });

  // Invoice endpoints
  app.get("/api/invoices", async (req, res) => {
    try {
      const userId = getUserId(req);
      const allInvoices = await storage.getAllInvoices(userId);
      res.json(allInvoices);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const invoice = await storage.getInvoice(req.params.id, userId);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      const items = await storage.getInvoiceItems(req.params.id);
      res.json({ ...invoice, items });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoice" });
    }
  });

  app.post("/api/invoices", async (req, res) => {
    try {
      const userId = getUserId(req);
      const parsed = insertInvoiceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const invoice = await storage.createInvoice(parsed.data, userId);
      res.status(201).json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to create invoice" });
    }
  });

  app.patch("/api/invoices/:id/status", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { status } = req.body;
      if (!["draft", "sent", "paid"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const invoice = await storage.updateInvoiceStatus(req.params.id, status, userId);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to update invoice status" });
    }
  });

  app.post("/api/invoices/:id/send", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { toEmail, ccEmail, subject, message, paymentInfo } = req.body;

      if (!toEmail || typeof toEmail !== "string" || !toEmail.includes("@")) {
        return res.status(400).json({ error: "Valid email address is required" });
      }

      const invoice = await storage.getInvoice(req.params.id, userId);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      const items = await storage.getInvoiceItems(req.params.id);
      const branding = await storage.getInvoiceBranding(userId);

      const escapeHtml = (str: string): string =>
        str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

      const primaryColor = branding?.primaryColor || "#3B82F6";
      const companyName = escapeHtml(branding?.companyName || "Route Planner");
      const balanceDue = invoice.totalAmount - invoice.amountPaid;
      const dueDate = invoice.sentAt
        ? new Date(new Date(invoice.sentAt).getTime() + 30 * 24 * 60 * 60 * 1000)
        : new Date(new Date(invoice.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000);

      const formatCurrency = (amount: number) =>
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount);

      const formatDate = (date: Date) =>
        date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

      let companyLogoSrc = "";
      if (branding?.companyLogoUrl) {
        const logoUrl = branding.companyLogoUrl;
        if (logoUrl.startsWith("data:") || logoUrl.startsWith("http://") || logoUrl.startsWith("https://")) {
          companyLogoSrc = logoUrl;
        } else if (logoUrl.startsWith("/")) {
          try {
            const localPath = path.resolve("." + logoUrl);
            if (fs.existsSync(localPath)) {
              const ext = path.extname(localPath).toLowerCase().replace(".", "");
              const mimeMap: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp" };
              const mime = mimeMap[ext] || "image/png";
              companyLogoSrc = `data:${mime};base64,${fs.readFileSync(localPath).toString("base64")}`;
            }
          } catch (e) {
            console.warn("Could not convert company logo to data URI:", e);
          }
        }
      }
      const logoHtml = companyLogoSrc
        ? `<img src="${escapeHtml(companyLogoSrc)}" alt="${companyName}" style="max-height: 48px; margin-bottom: 12px;" />`
        : "";

      const messageText = (message && typeof message === "string" && message.trim())
        ? escapeHtml(message.trim())
        : `Hi <strong>${escapeHtml(invoice.clientName.split(" ")[0])}</strong>, we appreciate your business. Below is your invoice. Please submit payment at your earliest convenience.`;

      const paymentInfoText = (paymentInfo && typeof paymentInfo === "string" && paymentInfo.trim())
        ? escapeHtml(paymentInfo.trim())
        : (branding?.paymentDetails ? escapeHtml(branding.paymentDetails) : "");

      let druderLogoDataUri = "";
      try {
        const logoPath = path.resolve("attached_assets/druder-logo-white.png");
        if (fs.existsSync(logoPath)) {
          druderLogoDataUri = `data:image/png;base64,${fs.readFileSync(logoPath).toString("base64")}`;
        }
      } catch (e) {
        console.warn("Could not read druder logo for email:", e);
      }

      const htmlContent = `
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media (prefers-color-scheme: dark) {
      .email-body { background-color: #1a1a2e !important; }
      .email-card { background-color: #1e1e33 !important; border-color: #2d2d4a !important; }
      .header-section { border-bottom-color: #2d2d4a !important; }
      .invoice-row { background-color: #252545 !important; border-bottom-color: #2d2d4a !important; }
      .text-dark { color: #f0f0f5 !important; }
      .text-secondary { color: #a0a0b8 !important; }
      .text-tertiary { color: #7a7a95 !important; }
      .pdf-callout { background-color: #3d2e0a !important; border-left-color: #ffb900 !important; }
      .total-card { background: #1a2744 !important; border-color: #2a4a7a !important; }
      .total-amount { color: #f0f0f5 !important; }
      .pay-btn { background-color: #155dfc !important; }
      .payment-badge { background-color: #252545 !important; border-color: #3d3d5a !important; color: #d0d0e0 !important; }
      .payment-info-box { background-color: #252545 !important; border-color: #3d3d5a !important; }
      .payment-info-title { color: #f0f0f5 !important; }
      .payment-info-text { color: #c0c0d5 !important; }
      .payment-divider { border-top-color: #2a4a7a !important; }
      .bill-to-divider { border-top-color: #2d2d4a !important; }
      .contact-link { color: #5b8dfc !important; }
      .footer-section { background: #0d0d1a !important; }
    }
  </style>
</head>
<body class="email-body" style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 32px 16px;">
    <div class="email-card" style="background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1);">
      <!-- Header with logo -->
      <div class="header-section" style="padding: 24px 24px 24px; text-align: center; border-bottom: 1px solid #e5e7eb;">
        ${logoHtml}
        <p class="text-dark" style="font-size: 18px; font-weight: 700; color: #101828; margin: 0;">${companyName}</p>
        ${branding?.companyAddress ? `<p class="text-secondary" style="font-size: 12px; color: #6a7282; margin: 8px 0 0; white-space: pre-line;">${escapeHtml(branding.companyAddress)}</p>` : ""}
      </div>

      <!-- Invoice details row -->
      <div class="invoice-row" style="background: #f9fafb; padding: 16px 24px; border-bottom: 1px solid #e5e7eb;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="text-align: left;">
              <p class="text-secondary" style="font-size: 14px; color: #6a7282; margin: 0;">Invoice #</p>
              <p class="text-dark" style="font-size: 14px; font-weight: 600; color: #101828; margin: 4px 0 0;">${invoice.invoiceNumber}</p>
            </td>
            <td style="text-align: center;">
              <p class="text-secondary" style="font-size: 14px; color: #6a7282; margin: 0;">Date</p>
              <p class="text-dark" style="font-size: 14px; font-weight: 600; color: #101828; margin: 4px 0 0;">${formatDate(new Date(invoice.createdAt))}</p>
            </td>
            <td style="text-align: right;">
              <p class="text-secondary" style="font-size: 14px; color: #6a7282; margin: 0;">Due Date</p>
              <p class="text-dark" style="font-size: 14px; font-weight: 600; color: #101828; margin: 4px 0 0;">${formatDate(dueDate)}</p>
            </td>
          </tr>
        </table>
      </div>

      <!-- Message -->
      <div style="padding: 24px 24px 8px;">
        <p class="text-dark" style="font-size: 16px; line-height: 26px; color: #364153; margin: 0;">${messageText}</p>
      </div>

      <!-- PDF callout -->
      <div class="pdf-callout" style="margin: 16px 24px; background: #fffbeb; border-left: 4px solid #ffb900; border-radius: 4px; padding: 16px 20px;">
        <p class="text-dark" style="font-size: 16px; font-weight: 600; color: #101828; margin: 0;">Please see attached PDF for detailed invoice</p>
      </div>

      <!-- Total Due card -->
      <div class="total-card" style="margin: 16px 24px; background: linear-gradient(120deg, #eff6ff 0%, #eef2ff 100%); border: 2px solid #bedbff; border-radius: 10px; padding: 24px;">
        <p class="text-secondary" style="font-size: 14px; color: #4a5565; text-align: center; margin: 0;">Total Due</p>
        <p class="total-amount" style="font-size: 36px; font-weight: 700; color: #101828; text-align: center; margin: 4px 0 0;">${formatCurrency(balanceDue)}</p>
        <div class="pay-btn" style="margin-top: 16px; background: #155dfc; border-radius: 10px; padding: 16px; text-align: center;">
          <p style="font-size: 16px; font-weight: 600; color: white; margin: 0;">Pay Now</p>
        </div>
        <p class="text-secondary" style="font-size: 12px; color: #6a7282; text-align: center; margin: 16px 0 8px;">We accept</p>
        <div style="text-align: center;">
          <span class="payment-badge" style="display: inline-block; background: white; border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 12px; margin: 2px; font-size: 12px; font-weight: 500; color: #374151;">Apple Pay</span>
          <span class="payment-badge" style="display: inline-block; background: white; border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 12px; margin: 2px; font-size: 12px; font-weight: 500; color: #374151;">Mastercard</span>
          <span class="payment-badge" style="display: inline-block; background: white; border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 12px; margin: 2px; font-size: 12px; font-weight: 500; color: #374151;">Visa</span>
          <span class="payment-badge" style="display: inline-block; background: white; border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 12px; margin: 2px; font-size: 12px; font-weight: 500; color: #374151;">Venmo</span>
          <span class="payment-badge" style="display: inline-block; background: white; border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 12px; margin: 2px; font-size: 12px; font-weight: 500; color: #374151;">Discover</span>
        </div>
        ${paymentInfoText ? `
        <div class="payment-divider" style="margin-top: 24px; padding-top: 24px; border-top: 2px solid #8ec5ff;">
          <div class="payment-info-box" style="background: white; border: 2px solid #d1d5dc; border-radius: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); padding: 20px;">
            <p class="payment-info-title" style="font-size: 18px; font-weight: 700; color: #101828; text-align: center; margin: 0 0 16px;">Payment Information</p>
            <p class="payment-info-text" style="font-size: 14px; color: #364153; text-align: center; margin: 0; white-space: pre-line;">${paymentInfoText}</p>
          </div>
        </div>` : ""}
      </div>

      <!-- Bill To + Payment Terms -->
      <div style="padding: 0 24px 16px;">
        <p class="text-dark" style="font-size: 12px; font-weight: 600; color: #364153; margin: 0;">Bill To:</p>
        <p class="text-secondary" style="font-size: 12px; color: #6a7282; margin: 2px 0;">${escapeHtml(invoice.clientName)}</p>

        ${branding?.invoiceNote ? `
        <p class="text-dark" style="font-size: 12px; font-weight: 600; color: #364153; margin: 12px 0 0;">Payment Terms:</p>
        <p class="text-secondary" style="font-size: 12px; color: #6a7282; margin: 4px 0 0; white-space: pre-line;">${escapeHtml(branding.invoiceNote)}</p>` : ""}

        <div class="bill-to-divider" style="border-top: 1px solid #e5e7eb; margin-top: 12px; padding-top: 12px; text-align: center;">
          ${branding?.contactEmail ? `<p class="text-secondary" style="font-size: 12px; color: #6a7282; margin: 2px 0;">Questions? Contact us at <a class="contact-link" href="mailto:${escapeHtml(branding.contactEmail)}" style="color: #155dfc; text-decoration: none;">${escapeHtml(branding.contactEmail)}</a>${branding?.phoneNumber ? ` or call ${escapeHtml(branding.phoneNumber)}` : ""}</p>` : ""}
          <p class="text-tertiary" style="font-size: 12px; color: #99a1af; margin: 8px 0 0;">&copy; ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>

      <!-- Footer -->
      <div class="footer-section" style="background: linear-gradient(to right, #1e2939, #101828); padding: 24px; text-align: center;">
        <p style="font-size: 12px; color: #99a1af; margin: 0;">Invoice sent via</p>
        ${druderLogoDataUri
          ? `<img src="${druderLogoDataUri}" alt="druder" style="height: 32px; margin-top: 8px; opacity: 0.9;" />`
          : `<p style="font-size: 20px; font-weight: 700; color: white; margin: 8px 0 0; opacity: 0.9;">druder</p>`}
      </div>
    </div>
  </div>
</body>
</html>`;

      let emailSent = false;
      let emailError: string | null = null;

      try {
        const { client, fromEmail } = await getUncachableSendGridClient();

        const msg: any = {
          to: toEmail.trim(),
          from: fromEmail,
          subject: (subject && typeof subject === "string" && subject.trim()) ? subject.trim() : `Invoice ${invoice.invoiceNumber} from ${branding?.companyName || "Route Planner"}`,
          html: htmlContent,
        };

        if (ccEmail && typeof ccEmail === "string" && ccEmail.includes("@") && ccEmail.trim().toLowerCase() !== toEmail.trim().toLowerCase()) {
          msg.cc = ccEmail.trim();
        }

        await client.send(msg);
        emailSent = true;
      } catch (sendError: any) {
        console.error("SendGrid send error:", JSON.stringify(sendError?.response?.body || sendError?.message || sendError, null, 2));
        emailError = sendError?.response?.body?.errors?.[0]?.message || sendError?.message || "Email delivery failed";
      }

      if (emailSent) {
        const updated = await storage.updateInvoiceStatus(req.params.id, "sent", userId);
        res.json({ success: true, invoice: updated });
      } else {
        res.json({ success: false, warning: emailError });
      }
    } catch (error: any) {
      console.error("Failed to send invoice:", error);
      res.status(500).json({ error: error?.message || "Failed to send invoice" });
    }
  });

  app.post("/api/invoices/:id/payment", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { amount } = req.body;
      if (typeof amount !== "number" || amount <= 0) {
        return res.status(400).json({ error: "Invalid payment amount" });
      }
      const invoice = await storage.recordPayment(req.params.id, amount, userId);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to record payment" });
    }
  });

  app.delete("/api/invoices/:id/items/:itemId", async (req, res) => {
    try {
      const userId = getUserId(req);
      const invoice = await storage.removeInvoiceItem(req.params.id, req.params.itemId, userId);
      if (!invoice) {
        return res.status(200).json({ deleted: true });
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to remove invoice item" });
    }
  });

  app.post("/api/invoices/:id/regenerate", async (req, res) => {
    try {
      const userId = getUserId(req);
      const invoice = await storage.regenerateInvoice(req.params.id, userId);
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found or no valid items" });
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to regenerate invoice" });
    }
  });

  app.delete("/api/invoices/:id", async (req, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteInvoice(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete invoice" });
    }
  });

  app.post("/api/ride-history/invoice-status", async (req, res) => {
    try {
      const userId = getUserId(req);
      const { rideHistoryIds } = req.body;
      if (!Array.isArray(rideHistoryIds)) {
        return res.status(400).json({ error: "rideHistoryIds must be an array" });
      }
      const result = await storage.getRideInvoiceStatus(rideHistoryIds, userId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ride invoice status" });
    }
  });

  return httpServer;
}
