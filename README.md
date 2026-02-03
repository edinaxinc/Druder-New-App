# Driver/Client Trip Management System - Central Admin

## Overview

This is the **Central Admin System** for a driver/client trip management application. It serves as the backend API and admin dashboard that manages all data for routes, clients, drivers, pricing, and ride history.

### Architecture

This project is designed to work as a **two-project system**:

1. **This Project (Central Admin)** - Contains:
   - All database and data storage
   - Complete REST API for all operations
   - Admin dashboard to view/manage all users and their data
   - Pricing configuration
   - Invoice branding settings

2. **Mobile App (Forked Version)** - A separate frontend application that:
   - Provides user-facing mobile interface
   - Communicates with this Central Admin API
   - Has no local database - all data comes from this API
   - Users sign up and login through the mobile app

```
┌─────────────────────────────────────────────────────────────┐
│                     CENTRAL ADMIN SYSTEM                     │
│                      (This Project)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Database   │  │  REST API   │  │  Admin Dashboard    │  │
│  │  (PostgreSQL)│  │  (Express)  │  │  (React)            │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ API Calls (HTTPS)
                              │
┌─────────────────────────────────────────────────────────────┐
│                     MOBILE APP (Forked)                      │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  React Frontend - No local DB                        │    │
│  │  Calls Central Admin API for all data                │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## Key Features

### Route Management
- **Recurring Routes**: Routes that repeat on specific days of the week (Sunday-Friday)
- **One-Time Routes**: Single occurrence routes for specific dates
- **Round-Trip Support**: Routes that include a return journey
- **Multi-Stop Routes**: Routes with intermediate stops between pickup and dropoff
- **Timer System**: Multi-state timer workflow for tracking driving/waiting time
  - States: `idle` → `driving` → `waiting` → `driving_return` → `completed`
- **Route Assignment**: Assign routes to specific drivers with acceptance workflow

### Client Management
- Create and manage clients with names and color coding
- Multiple clients can be assigned to a single route
- Client contact information storage

### Driver Management
- Driver profiles with contact information
- Link drivers to app user accounts
- Track which driver is assigned to which routes

### Pricing System
- **Hourly Driving Rate**: Cost per hour of driving time
- **Hourly Waiting Rate**: Cost per hour of waiting time
- **Price Per Stop**: Additional cost for each intermediate stop
- **Round-Trip Percentage**: Additional percentage added for round trips

**Pricing Calculation** (computed on frontend in `create-route-sheet.tsx`):
```javascript
// One-way price (2× because driver returns after dropoff)
const oneWayPrice = (drivingHours * 2 * hourlyDrivingRate) + (stopsCount * pricePerStop);

// Round-trip: adds percentage bonus + waiting time charges
const roundTripPrice = (oneWayPrice * (1 + roundTripPercent / 100)) + (waitingHours * hourlyWaitingRate);
```
*Note: The "2×" factor accounts for the driver's return journey after dropping off the passenger.*

### Ride History
- Automatic logging when routes are completed
- Stores all trip details including timing and pricing
- Can manually add historical rides

### Address Book
- Save frequently used addresses with custom names
- Address icons for quick identification (home, school, office, etc.)
- Google Places Autocomplete integration

### Invoice Branding
- Company branding settings for invoices
- Custom logo, colors, and contact information

---

## Database Schema

### Tables

#### `app_users`
Mobile app users who sign up through the app.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| phone | text | Phone number (unique) |
| email | text | Email address (unique) |
| full_name | text | User's full name |
| phone_verified | boolean | Phone verification status |
| email_verified | boolean | Email verification status |
| created_at | timestamp | Account creation time |

#### `clients`
People/entities being transported (passengers).

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| name | text | Client name |
| color | text | Color code for UI display |
| phone | text | Contact phone number |

#### `drivers`
People who drive the routes.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| name | text | Driver name |
| phone | text | Contact phone number |
| user_id | varchar(36) | Link to app_users (optional) |

#### `routes`
Active and scheduled routes.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| day | text | Day of week (for recurring routes) |
| scheduled_date | text | Specific date (for one-time routes) |
| pickup_time | text | Time of pickup (HH:MM format) |
| client_ids | text[] | Array of client IDs |
| client_names | text[] | Array of client names |
| driver_id | varchar(36) | Assigned driver ID |
| driver_name | text | Driver name |
| from_address | text | Pickup address |
| from_address_name | text | Saved address name |
| from_address_icon | text | Address icon type |
| to_address | text | Dropoff address |
| to_address_name | text | Saved address name |
| to_address_icon | text | Address icon type |
| stops | text[] | Intermediate stop addresses |
| note | text | Additional notes |
| is_one_time | boolean | One-time vs recurring |
| is_round_trip | boolean | Includes return journey |
| is_completed | boolean | Completion status |
| is_disabled | boolean | Temporarily disabled |
| week_number | integer | ISO week number |
| price | real | Calculated price |
| timer_started | timestamp | Timer start time |
| timer_ended | timestamp | Timer end time |
| timer_state | text | Current timer state |
| driving_start_time | timestamp | Current driving segment start |
| waiting_start_time | timestamp | Current waiting segment start |
| total_driving_seconds | integer | Accumulated driving time |
| total_waiting_seconds | integer | Accumulated waiting time |
| current_stop_index | integer | Progress through stops |
| assignment_status | text | pending/accepted/rejected |
| share_client_info | boolean | Share client info with driver |
| assigner_name | text | Name of person assigning route |
| assigner_phone | text | Phone of assigner |
| assigner_client_id | varchar(36) | Auto-created client for assigner |

#### `ride_history`
Completed ride records.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| route_id | varchar(36) | Original route ID |
| client_ids | text[] | Client IDs |
| client_names | text[] | Client names |
| driver_id | varchar(36) | Driver ID |
| driver_name | text | Driver name |
| from_address | text | Pickup address |
| to_address | text | Dropoff address |
| stops | text[] | Intermediate stops |
| completed_at | timestamp | Completion timestamp |
| is_recurring | boolean | Was this a recurring route |
| is_round_trip | boolean | Was this a round trip |
| price | real | Final price |
| duration | integer | Total duration in minutes |
| driving_seconds | integer | Total driving time |
| waiting_seconds | integer | Total waiting time |
| stops_count | integer | Number of stops |

#### `pricing_settings`
Global pricing configuration.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| weekly_rate | real | Weekly flat rate (not currently used) |
| hourly_driving_rate | real | Cost per hour driving |
| hourly_waiting_rate | real | Cost per hour waiting |
| price_per_stop | real | Cost per intermediate stop |
| round_trip_percent | real | Percentage added for round trips |

#### `addresses`
Saved address book.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| name | text | Custom name for address |
| address | text | Full address string |
| icon | text | Icon type (home, school, office, etc.) |

#### `user_profile`
Admin user profile settings.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| first_name | text | First name |
| last_name | text | Last name |
| email | text | Email address |
| phone | text | Phone number |

#### `invoice_branding`
Invoice customization settings.

| Column | Type | Description |
|--------|------|-------------|
| id | varchar(36) | Primary key (UUID) |
| company_name | text | Company name |
| company_address | text | Company address |
| company_logo_url | text | Logo URL |
| primary_color | text | Brand color |
| contact_email | text | Contact email |
| phone_number | text | Contact phone |
| tax_id | text | Tax ID number |
| payment_details | text | Payment instructions |
| invoice_note | text | Default invoice note |

---

## API Endpoints

Base URL: `/api`

### Clients

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/clients` | Get all clients |
| POST | `/clients` | Create new client |
| PUT | `/clients/:id` | Update client |
| DELETE | `/clients/:id` | Delete client |

**Request body for POST/PUT:**
```json
{
  "name": "string (required)",
  "color": "string (required, hex color)",
  "phone": "string (optional)"
}
```

### Drivers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/drivers` | Get all drivers |
| POST | `/drivers` | Create new driver |
| PUT | `/drivers/:id` | Update driver |
| DELETE | `/drivers/:id` | Delete driver |
| GET | `/drivers/by-user/:userId` | Get driver by app user ID |

**Request body for POST/PUT:**
```json
{
  "name": "string (required)",
  "phone": "string (optional)",
  "userId": "string (optional, links to app_users)"
}
```

### Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/routes` | Get all routes |
| GET | `/routes/:id` | Get single route |
| POST | `/routes` | Create new route |
| PUT | `/routes/:id` | Update route |
| DELETE | `/routes/:id` | Delete route |
| PATCH | `/routes/:id/toggle-complete` | Toggle completion status |
| PATCH | `/routes/:id/toggle-disable` | Toggle disabled status |
| PATCH | `/routes/:id/assignment-status` | Update assignment status |

**Timer Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| PATCH | `/routes/:id/start-timer` | Start basic timer |
| PATCH | `/routes/:id/stop-timer` | Stop basic timer |
| PATCH | `/routes/:id/start-driving` | Begin driving (multi-state) |
| PATCH | `/routes/:id/arrived` | Arrived at location |
| PATCH | `/routes/:id/resume-driving` | Resume driving after waiting |
| PATCH | `/routes/:id/complete-route` | Complete the route |

**Request body for POST/PUT:**
```json
{
  "day": "sunday|monday|tuesday|wednesday|thursday|friday (optional)",
  "scheduledDate": "YYYY-MM-DD (optional, for one-time routes)",
  "pickupTime": "HH:MM (required)",
  "clientIds": ["uuid", "uuid"],
  "clientNames": ["name", "name"],
  "driverId": "uuid (optional)",
  "driverName": "string (optional)",
  "fromAddress": "string (required)",
  "fromAddressName": "string (optional)",
  "fromAddressIcon": "string (optional)",
  "toAddress": "string (required)",
  "toAddressName": "string (optional)",
  "toAddressIcon": "string (optional)",
  "stops": ["address1", "address2"],
  "note": "string (optional)",
  "isOneTime": "boolean",
  "isRoundTrip": "boolean"
}
```

**Request body for PATCH /routes/:id/toggle-complete:**
```json
{
  "durationMinutes": 45
}
```
*Note: durationMinutes is optional, used for manual completion without timer*

**Request body for PATCH /routes/:id/assignment-status:**
```json
{
  "status": "accepted" | "rejected"
}
```
*Returns updated route. When accepting, auto-creates a client for the assigner if needed.*

### Ride History

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ride-history` | Get all ride history |
| GET | `/ride-history/:id` | Get single ride record |
| POST | `/ride-history` | Create ride history entry |
| PUT | `/ride-history/:id` | Update ride history |
| DELETE | `/ride-history/:id` | Delete ride history |

### Pricing

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/pricing` | Get pricing settings |
| PUT | `/pricing` | Update pricing settings |

**Request body for PUT:**
```json
{
  "weeklyRate": 0,
  "hourlyDrivingRate": 95,
  "hourlyWaitingRate": 55,
  "pricePerStop": 15,
  "roundTripPercent": 50
}
```

### Addresses

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/addresses` | Get all saved addresses |
| POST | `/addresses` | Create new address |
| PUT | `/addresses/:id` | Update address |
| DELETE | `/addresses/:id` | Delete address |

**Request body for POST/PUT:**
```json
{
  "name": "string (required)",
  "address": "string (required)",
  "icon": "home|school|synagogue|restaurant|store|office|park|hospital|other"
}
```

### App Users (Mobile App Users)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/app-users` | Get all app users |
| GET | `/app-users/:id` | Get single user |
| POST | `/app-users` | Create new user |
| DELETE | `/app-users/:id` | Delete user |
| POST | `/auth/check-user` | Check if user exists by phone/email |

**Request body for POST /app-users:**
```json
{
  "phone": "string (optional)",
  "email": "string (optional, valid email)",
  "fullName": "string (required)",
  "phoneVerified": "boolean (optional, default false)",
  "emailVerified": "boolean (optional, default false)"
}
```

**Request body for POST /auth/check-user:**
```json
{
  "type": "phone" | "email",
  "value": "555-123-4567" | "user@example.com"
}
```
**Response:**
```json
{
  "exists": true,
  "userId": "uuid (if user exists)"
}
```

### Profile & Branding

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/profile` | Get admin profile |
| PUT | `/profile` | Update admin profile |
| GET | `/invoice-branding` | Get invoice branding |
| PUT | `/invoice-branding` | Update invoice branding |

### System

| Method | Endpoint | Description |
|--------|----------|-------------|
| DELETE | `/reset-all` | Reset all data (dangerous!) |

---

## Timer State Machine

The route timer follows this state flow:

```
     ┌──────────────────────────────────────────────────┐
     │                                                  │
     v                                                  │
   IDLE ──> DRIVING ──> WAITING ──> DRIVING_RETURN ──> COMPLETED
              │            │              │
              │            │              │
              └────────────┴──────────────┘
                    (can complete from any driving/waiting state)
```

### Timer States:
- **idle**: Route not started
- **driving**: Actively driving to destination
- **waiting**: Arrived and waiting (for client, at stop, etc.)
- **driving_return**: Driving on return leg (for round trips)
- **completed**: Route finished

---

## Frontend Pages

### Home (`/`)
- Three-tab navigation: My Routes, Assigned, Incoming
- Today's routes displayed prominently
- Week view organized by day
- Create route wizard (3-step: Schedule → Addresses → Notes)

### History (`/history`)
- List of all completed rides
- Detailed pricing breakdown
- Edit capability with 4-step wizard (adds Pricing step)

### Settings (`/settings`)
- Profile management
- Clients management
- Drivers management
- Addresses management
- Pricing configuration
- Invoice branding
- Data reset option

### Login (`/login`)
- UI template for authentication (demo mode)
- Phone/email OTP flow design
- Demo code: 1234

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps API key for Places Autocomplete |

---

## Tech Stack

### Frontend
- React with TypeScript
- Wouter (routing)
- TanStack React Query (data fetching)
- Tailwind CSS
- shadcn/ui components
- Radix UI primitives

### Backend
- Node.js with Express
- TypeScript
- Drizzle ORM
- PostgreSQL

### Build Tools
- Vite (frontend)
- esbuild (server bundling)

---

## Running the Application

### Development
```bash
npm run dev
```
This starts both the Express server and Vite dev server on port 5000.

### Database Setup
```bash
npm run db:push
```
Pushes the schema to the database.

---

## Connecting the Mobile App

The forked mobile app should:

1. **Set the API base URL** to point to this Central Admin's URL
2. **Make all API calls** to the endpoints listed above
3. **Handle authentication** through the `/api/auth/check-user` and `/api/app-users` endpoints
4. **Include CORS headers** - this system will need CORS configured to allow requests from the mobile app domain

### Example Mobile App Configuration:
```javascript
// In the mobile app
const API_BASE_URL = "https://your-central-admin-url.replit.app";

// All API calls prefix with this URL
fetch(`${API_BASE_URL}/api/routes`)
```

---

## Future Admin Features (Planned)

1. **Admin Authentication** - Password-protected admin login
2. **User Management Dashboard** - View all app users, click to see their data
3. **User-Filtered Views** - See routes/clients/drivers per user
4. **Staff Roles** - Different access levels for admin staff
5. **Analytics** - Usage statistics across all users
6. **Multi-tenant Data** - userId foreign keys on all data tables

---

## Notes for Developers

- The login page at `/login` is a UI template only - integrate proper authentication before production
- Timer state is persisted so routes can survive page refreshes
- Weekly reset clears completion status based on ISO week number
- One-time routes are automatically deleted after completion
- Google Places Autocomplete requires a valid API key with Places API enabled
