import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertRouteSchema, insertClientSchema, insertDriverSchema, insertPricingSettingsSchema, insertAddressSchema, insertRideHistorySchema, insertInvoiceBrandingSchema, insertUserProfileSchema, insertAppUserSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Clients endpoints
  app.get("/api/clients", async (req, res) => {
    try {
      const clients = await storage.getAllClients();
      res.json(clients);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    try {
      const parsed = insertClientSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const client = await storage.createClient(parsed.data);
      res.status(201).json(client);
    } catch (error) {
      res.status(500).json({ error: "Failed to create client" });
    }
  });

  app.put("/api/clients/:id", async (req, res) => {
    try {
      const parsed = insertClientSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const client = await storage.updateClient(req.params.id, parsed.data);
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
      const deleted = await storage.deleteClient(req.params.id);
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
      const drivers = await storage.getAllDrivers();
      res.json(drivers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch drivers" });
    }
  });

  app.post("/api/drivers", async (req, res) => {
    try {
      const parsed = insertDriverSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const driver = await storage.createDriver(parsed.data);
      res.status(201).json(driver);
    } catch (error) {
      res.status(500).json({ error: "Failed to create driver" });
    }
  });

  app.put("/api/drivers/:id", async (req, res) => {
    try {
      const parsed = insertDriverSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const driver = await storage.updateDriver(req.params.id, parsed.data);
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
      const deleted = await storage.deleteDriver(req.params.id);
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

  // Pricing settings endpoints
  app.get("/api/pricing", async (req, res) => {
    try {
      const pricing = await storage.getPricingSettings();
      res.json(pricing || { weeklyRate: 0, hourlyDrivingRate: 0, hourlyWaitingRate: 0, pricePerStop: 0, roundTripPercent: 50 });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch pricing settings" });
    }
  });

  app.put("/api/pricing", async (req, res) => {
    try {
      const parsed = insertPricingSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const pricing = await storage.updatePricingSettings(parsed.data);
      res.json(pricing);
    } catch (error) {
      res.status(500).json({ error: "Failed to update pricing settings" });
    }
  });

  // Routes endpoints
  app.get("/api/routes", async (req, res) => {
    try {
      const routes = await storage.getAllRoutes();
      res.json(routes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch routes" });
    }
  });

  app.get("/api/routes/:id", async (req, res) => {
    try {
      const route = await storage.getRoute(req.params.id);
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
      console.log("Creating route with body:", JSON.stringify(req.body, null, 2));
      const parsed = insertRouteSchema.safeParse(req.body);
      if (!parsed.success) {
        console.error("Validation error:", parsed.error.errors);
        return res.status(400).json({ error: parsed.error.errors });
      }
      const route = await storage.createRoute(parsed.data);
      res.status(201).json(route);
    } catch (error) {
      console.error("Failed to create route:", error);
      res.status(500).json({ error: "Failed to create route" });
    }
  });

  app.put("/api/routes/:id", async (req, res) => {
    try {
      const parsed = insertRouteSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const route = await storage.updateRoute(req.params.id, parsed.data);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      res.status(500).json({ error: "Failed to update route" });
    }
  });

  app.patch("/api/routes/:id/toggle-complete", async (req, res) => {
    try {
      const durationMinutes = req.body?.durationMinutes;
      console.log("Toggle complete for route:", req.params.id, "durationMinutes:", durationMinutes);
      const route = await storage.toggleRouteComplete(req.params.id, durationMinutes);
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
      const route = await storage.toggleRouteDisable(req.params.id);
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
      const route = await storage.startRouteTimer(req.params.id);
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
      const route = await storage.stopRouteTimer(req.params.id);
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
      const route = await storage.startDriving(req.params.id);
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
      const route = await storage.arrivedAtLocation(req.params.id);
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
      const route = await storage.resumeDriving(req.params.id);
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
      const route = await storage.completeRoute(req.params.id);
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
      const deleted = await storage.deleteRoute(req.params.id);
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
      const { status } = req.body;
      if (!status || !["accepted", "rejected"].includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be 'accepted' or 'rejected'" });
      }
      
      // Get the route first to access assigner info
      const existingRoute = await storage.getRoute(req.params.id);
      if (!existingRoute) {
        return res.status(404).json({ error: "Route not found" });
      }
      
      let assignerClientId = existingRoute.assignerClientId;
      
      // If accepting route and there's assigner info, auto-create client for the assigner
      if (status === "accepted" && existingRoute.assignerName && !existingRoute.assignerClientId) {
        // Check if a client with this name already exists
        const existingClients = await storage.getAllClients();
        const existingClient = existingClients.find((c: { name: string }) => c.name === existingRoute.assignerName);
        
        if (existingClient) {
          assignerClientId = existingClient.id;
        } else {
          // Create new client for the assigner with a unique color
          const usedColors = new Set(existingClients.map((c: { color: string }) => c.color));
          const CLIENT_COLORS = [
            "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6",
            "#EC4899", "#06B6D4", "#F97316", "#14B8A6", "#6366F1"
          ];
          const availableColor = CLIENT_COLORS.find(c => !usedColors.has(c)) || CLIENT_COLORS[0];
          
          const newClient = await storage.createClient({
            name: existingRoute.assignerName,
            color: availableColor,
            phone: existingRoute.assignerPhone || "",
          });
          assignerClientId = newClient.id;
        }
        
        // Update the route with the assigner client ID
        await storage.updateRoute(req.params.id, {
          ...existingRoute,
          assignerClientId,
        } as any);
      }
      
      const route = await storage.updateRouteAssignmentStatus(req.params.id, status);
      if (!route) {
        return res.status(404).json({ error: "Route not found" });
      }
      res.json(route);
    } catch (error) {
      console.error("Failed to update assignment status:", error);
      res.status(500).json({ error: "Failed to update assignment status" });
    }
  });

  // Ride history endpoints
  app.get("/api/ride-history", async (req, res) => {
    try {
      const history = await storage.getRideHistory();
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ride history" });
    }
  });

  app.get("/api/ride-history/:id", async (req, res) => {
    try {
      const ride = await storage.getRideHistoryById(req.params.id);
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
      const parsed = insertRideHistorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const ride = await storage.createRideHistory(parsed.data);
      res.status(201).json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to create ride history" });
    }
  });

  app.put("/api/ride-history/:id", async (req, res) => {
    try {
      const parsed = insertRideHistorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const ride = await storage.updateRideHistory(req.params.id, parsed.data);
      if (!ride) {
        return res.status(404).json({ error: "Ride history not found" });
      }
      res.json(ride);
    } catch (error) {
      res.status(500).json({ error: "Failed to update ride history" });
    }
  });

  app.delete("/api/ride-history/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteRideHistory(req.params.id);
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
      await storage.resetAllData();
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to reset data" });
    }
  });

  // Addresses endpoints
  app.get("/api/addresses", async (req, res) => {
    try {
      const addressList = await storage.getAllAddresses();
      res.json(addressList);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch addresses" });
    }
  });

  app.post("/api/addresses", async (req, res) => {
    try {
      const parsed = insertAddressSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const address = await storage.createAddress(parsed.data);
      res.status(201).json(address);
    } catch (error) {
      res.status(500).json({ error: "Failed to create address" });
    }
  });

  app.put("/api/addresses/:id", async (req, res) => {
    try {
      const parsed = insertAddressSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const address = await storage.updateAddress(req.params.id, parsed.data);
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
      const deleted = await storage.deleteAddress(req.params.id);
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
      const branding = await storage.getInvoiceBranding();
      res.json(branding || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoice branding" });
    }
  });

  app.put("/api/invoice-branding", async (req, res) => {
    try {
      const parsed = insertInvoiceBrandingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const branding = await storage.updateInvoiceBranding(parsed.data);
      res.json(branding);
    } catch (error) {
      res.status(500).json({ error: "Failed to update invoice branding" });
    }
  });

  // User profile endpoints
  app.get("/api/profile", async (req, res) => {
    try {
      const profile = await storage.getUserProfile();
      res.json(profile || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.put("/api/profile", async (req, res) => {
    try {
      const parsed = insertUserProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      const profile = await storage.updateUserProfile(parsed.data);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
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

  return httpServer;
}
