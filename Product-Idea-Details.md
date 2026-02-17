# Druder - Product Idea & Feature Details

**Document Version:** 1.0
**Last Updated:** February 17, 2026

---

## 1. Product Overview

**Druder** is a mobile-first route and trip management application designed for individuals and small businesses that coordinate kid pickups, drop-offs, and transportation services. Think of it as an Uber-style experience tailored for recurring route management, driver coordination, and professional invoicing.

The app serves two primary user types:
- **Route Owners** — People who create and manage pickup/drop-off routes (e.g., parents, transportation coordinators)
- **Drivers** — People who are assigned to drive those routes

Users can be both a route owner AND a driver simultaneously.

**Current State:** The app is a fully functional mobile-optimized web application hosted on Replit.

**Planned Distribution:** The web app is designed to be wrapped (via Capacitor or TWA) for distribution on the Google Play Store as a hybrid app. It works fully in the browser today and is architecturally ready for native wrapping.

---

## 2. User Authentication & Onboarding

### 2.1 Splash Screen
- Full-screen branded video plays on app launch
- "Skip" button available in the top-right corner
- Automatically transitions to the login screen when the video ends
- Fade-out animation for smooth transition

### 2.2 Login / Sign Up Flow
The authentication flow follows an Uber-style step-by-step experience:

**Step 1: Welcome Screen**
- App branding and screenshot preview
- "Get Started" button
- Google Sign-In option (if configured)

**Step 2: Phone or Email Entry**
- User enters their phone number or email
- System checks if the user already exists
- Option to switch between phone and email verification

**Step 3: OTP Verification**
- 4-digit OTP code entry (currently demo code: "1234")
- Auto-submit when all 4 digits are entered
- Resend code option

**Step 4: New User Details** (new users only)
- Full name entry
- Alternative contact method (if signed up with phone, asked for email and vice versa)
- OTP verification for the alternative contact

**Step 5: Profile Photo** (new users only)
- Circular photo upload area with camera icon
- "Save Photo & Continue" button
- "Continue without photo" option to skip

**Step 6: Success Screen**
- Confirmation animation
- Auto-redirect to the main app

### 2.3 Google Sign-In
- One-tap Google authentication
- Fetches user info (name, email) from Google
- If user exists: logs in directly
- If new user: pre-fills name/email and continues to the name/alt-contact steps

### 2.4 Session Management
- Cookie-based session (userId stored in cookie)
- Session persists across browser refreshes
- Logout clears all cached data and redirects to login

---

## 3. Main App — Three-Tab Workflow

The home screen has three primary tabs displayed in a segmented control at the top:

### 3.1 My Routes Tab
Routes that the current user created. This is the user's own route schedule.

**Features:**
- View all routes organized by day of the week
- Today's routes shown prominently at the top
- Two view modes:
  - **Weekly View** — Routes grouped by day with collapsible day sections
  - **Calendar View** — Month calendar with dot indicators for days that have routes; tap a date to see that day's routes
- Route cards show: pickup time, client name(s), pickup/drop-off addresses (city extracted), car illustration, colored left strip per client
- Create new routes via the "+" button
- Complete, disable, edit, and delete routes
- Routes can be recurring (by day of week) or one-time (specific date)

### 3.2 Assigned Tab
Routes that the current user created and assigned to OTHER drivers. This is an **outbound assignment tracker** — it lets you monitor whether the drivers you sent routes to have accepted or declined.

**Key concept:** You are the route owner here. You are NOT driving these routes — you delegated them. There is no "Start Driving" button in this tab because you're tracking someone else's work.

**Features:**
- Shows routes grouped by driver (the person you assigned them to)
- Drill-in view: tap a driver to see all the routes you assigned to them
- Same weekly/calendar view modes as My Routes
- Shows assignment status per driver: pending count, accepted count
- Driver cards with initials avatar and color
- Useful for tracking: "Did my driver accept the route I sent them?"
- Driver linking happens automatically via phone number matching (see Section 6)

### 3.3 Incoming Tab
Routes that OTHER users assigned to the current user. This is your **inbound assignment inbox** — it shows routes that someone else wants you to drive.

**Key concept:** You are the potential driver here. Someone else created these routes and assigned them to you (via phone number matching). You can accept or decline.

**Features:**
- Shows pending route assignments as swipeable cards
- Swipe right to accept, swipe left to decline
- Tap to view full route details in a bottom sheet (read-only, no Start Driving/Edit/Delete)
- Accept/Decline buttons in the detail view
- Shows sender name, pickup time, addresses, and client info
- Empty state illustration when no incoming routes
- Once accepted, the route appears in the sender's Assigned tab as "accepted"

---

## 4. Route Management

### 4.1 Creating a Route
A 4-step wizard presented as a bottom sheet:

**Step 1: Schedule**
- Choose between recurring (day of week) or one-time (specific date)
- Set pickup time
- Select client(s) — opens a sub-view with search bar and contact cards with colored initials avatars and checkboxes
- Assign driver(s) — opens a sub-view with "Assign to me" option and multi-select driver list

**Step 2: Addresses**
- Pickup address (with Google Maps autocomplete)
- Drop-off address (with Google Maps autocomplete)
- Optional intermediate stops (add/remove stops)
- Saved addresses can be selected from a list
- Round trip toggle

**Step 3: Notes & Summary**
- Optional note for the driver
- Route summary preview

**Step 4: Pricing**
- Price per trip
- Uses pricing settings as defaults
- Can override per route

### 4.2 Route Cards
Two card styles used throughout the app:

**Compact Route Card:**
- Car illustration thumbnail (72x72px)
- Pickup time badge
- Client name(s)
- Pickup and drop-off cities
- Stop count badge
- Colored left strip matching client color(s)
- Multi-color stripe for multiple clients

**Full Route Card (Card-based):**
- Same info as compact plus additional details
- Status badges (completed, disabled, one-time)
- Driver assignment info

### 4.3 Route Actions
Tapping a route card opens a bottom sheet with:
- Route details (addresses, time, notes, client info)
- Figma-inspired status timeline showing route progress
- Action buttons based on current state:
  - **Start** — Begin driving (gradient button)
  - **Arrive at Stop X** — Mark arrival at intermediate stop
  - **Continue** — Resume driving after a stop
  - **Arrived** — Mark arrival at final destination
  - **Head Back** — Start return trip (for round trips)
- Edit route button
- Delete route (with confirmation)
- Disable/Enable route toggle

### 4.4 Driving Timer System
A multi-state timer tracks the entire trip:

**Timer States:**
1. **Idle** — Route not started
2. **Driving** — Timer running, counting drive time
3. **Waiting** — Arrived at a stop, counting wait time
4. **Driving (to next stop)** — Resumed driving
5. **Waiting (at destination)** — Arrived at final stop
6. **Driving Return** — Heading back (round trip)
7. **Waiting Return** — Arrived back
8. **Completed** — Trip finished

**Timer Display:**
- Status pill shows current state label ("Driving" / "Waiting") with live elapsed time
- Timer updates every second
- Driving and waiting seconds tracked separately
- Total duration calculated on completion

### 4.5 Route Completion
When a route is completed:
- A ride history entry is automatically created
- Records: duration, driving time, waiting time, price, addresses, client/driver info
- One-time routes are deleted after completion (during weekly reset)
- Recurring routes reset their completion status each week

### 4.6 Weekly Reset
- Routes automatically reset completion status when the week number changes
- One-time completed routes are cleaned up (deleted)
- Ensures recurring routes are ready for the new week

---

## 5. Client Management

### 5.1 Creating Clients
- Name (required)
- Phone number (optional)
- Color assignment — each client gets a unique color
- Colors are used for the route card left-side strips

### 5.2 Client Colors
- Each client has an assigned color
- Route cards display a colored left strip based on the client(s) assigned
- Multi-client routes show a multi-color stripe (colors stacked vertically)
- Colors help quickly identify which client a route belongs to

### 5.3 Client Contact Cards
- Display client name with colored initials avatar
- Show phone number if available
- Tap-to-call functionality
- Used in route creation, route details, and history

---

## 6. Driver Management

### 6.1 Creating Drivers
- Name (required)
- Phone number (required for linking)
- Drivers are created per user (each user has their own driver list)

### 6.2 Driver Linking (Phone Number Matching)
This is a key feature that connects the app's multi-user system:

**How it works:**
1. User A creates a driver entry with a phone number (e.g., "555-1234")
2. User B signs up with the same phone number
3. The system automatically links User B to that driver entry
4. Now when User A assigns a route to that driver, it appears in User B's "Assigned" and "Incoming" tabs

**Technical details:**
- Phone numbers are normalized (stripped of non-digit characters)
- Matching is done on normalized digits
- The `userId` field on the driver record stores the linked user's ID
- Routes query: finds all drivers linked to the current user, then fetches routes assigned to those drivers

### 6.3 Assignment Status
Routes assigned to drivers have an assignment status:
- **Pending** — Newly assigned, not yet accepted
- **Accepted** — Driver accepted the assignment
- **Declined** — Driver declined the assignment

---

## 7. Address Management

### 7.1 Saved Addresses
- Users can save frequently used addresses
- Each address has:
  - Custom name (e.g., "Home", "School", "Church")
  - Full address (from Google Maps autocomplete)
  - Icon category (home, school, church, restaurant, store, building, park, hospital, or generic pin)

### 7.2 Google Maps Integration (Built)
- **Address Autocomplete** — Real-time suggestions as the user types addresses during route creation
- **Address Validation** — Ensures entered addresses are real locations

### 7.3 Google Maps Features (Not Yet Built — Roadmap)
These features are possible with the existing Google Maps API but have not been implemented yet:
- **Route Map Visualization** — Show driving route on a map between pickup, stops, and drop-off
- **"Start Driving" Navigation** — Open Google Maps with pre-filled directions
- **Estimated Drive Time & Distance** — Calculate ETA and mileage using Directions API
- **Distance-Based Pricing** — Auto-calculate prices based on actual driving distance
- **Live Driver Tracking** — Real-time GPS tracking during active trips (see Section 12)

---

## 8. Invoice System

### 8.1 Overview
A QuickBooks-style invoicing system built into the app. Invoices are generated from ride history and can be customized, previewed, and sent via email.

### 8.2 Invoice Creation
- Generated from ride history entries
- Automatically pulls: client name, addresses, duration, price
- Invoice number auto-generated
- Due date configurable
- Line items can be added, edited, or removed

### 8.3 Three View Modes
The invoice detail modal has three views accessible via a segmented control:

**Detail View:**
- Client name and amount due
- Due date
- Invoice status badge (Draft, Sent, Viewed, Paid, Overdue)
- Bill-to section (expandable with client details)
- Line items list (expandable per item showing trip details)
- Subtotal, tax, and total calculations
- Action buttons: Record Payment, Preview, Send, More options

**PDF Preview:**
- Visual representation of the invoice as it would appear printed
- Company branding header with logo, name, address (colored background)
- Invoice details: number, date, due date
- Bill-to section
- Items table with descriptions, quantities, rates, amounts
- Totals section
- Payment information
- Notes section

**Email Preview:**
- Compose view for sending the invoice
- To field (auto-populated with client email if available)
- CC field (optional)
- Subject line (auto-generated, editable)
- Custom message body
- Payment information field
- Send button

### 8.4 Invoice Branding
Configurable in Settings:
- Company logo (uploaded image)
- Company name
- Company address
- Primary color (used in invoice headers and email templates)
- Contact email
- Phone number
- Tax ID
- Payment details (bank info, payment methods)
- Default invoice note

### 8.5 Email Sending (SendGrid Integration)
- Invoices sent via SendGrid API
- Professional HTML email template with:
  - Company logo embedded as base64 image
  - Branded header with company color
  - Invoice summary (number, date, amount)
  - Line items table
  - Payment information
  - Custom message from sender
  - Druder footer logo
- Dark mode support in email (for compatible email clients)
- HTML escaping for security (prevents XSS in email content)
- CC support (duplicate addresses automatically skipped)

### 8.6 Payment Tracking
- Record partial or full payments
- Balance due automatically calculated
- Invoice status updates:
  - **Draft** — Created but not sent
  - **Sent** — Emailed to client
  - **Viewed** — Client opened the invoice (future)
  - **Paid** — Full payment received
  - **Overdue** — Past due date

---

## 9. Ride History

### 9.1 History Tab
- Displays all completed trips
- Each entry shows: client name(s), addresses, completion date, price, duration
- Tap to view ride details

### 9.2 Ride Detail Sheet
A bottom sheet showing complete trip information:
- Car illustration header
- Client information
- Address cards (pickup, stops, drop-off)
- Stats grid: duration, price, driving time, waiting time
- Driver information
- Invoice status
- "Edit Trip" button to modify details via the route creation wizard

### 9.3 Export
- Export ride history data
- Configurable export options via Export Sheet

---

## 10. Settings Page

Airbnb-style settings with a large profile card at the top and clean flat menu items below.

### 10.1 Profile Section
- Large circular avatar/photo with edit option
- User's full name
- Stats display (routes count, trips count)

### 10.2 Menu Items
Each menu item opens a bottom sheet with full editing capabilities:

**My Profile**
- First name, last name
- Email address
- Phone number

**Manage Clients**
- Create, edit, delete clients
- Client list with search
- Color assignment

**Manage Drivers**
- Create, edit, delete drivers
- Driver list with search
- Phone number for linking

**Manage Addresses**
- Create, edit, delete saved addresses
- Icon category selection
- Address autocomplete

**Pricing Settings**
- Weekly rate (for recurring routes)
- Hourly driving rate
- Hourly waiting rate
- Price per stop
- Round trip add-on percentage

**Invoice Branding**
- Full company branding configuration (see Section 8.4)

**Dark Mode Toggle**
- Switch between light and dark themes

**Logout**
- Clears session and redirects to login

---

## 11. Admin Panel (Built — Basic Implementation)

A separate administrative interface accessible at `/admin` with a sidebar navigation. Currently open to any authenticated user (no admin-role restriction yet). This is primarily a development/management tool, not a user-facing feature.

### 11.1 Dashboard
- System-wide statistics: total users, routes, clients, drivers
- Active vs completed route counts

### 11.2 Users
- List all registered users with search and filter
- Create new users
- Navigate to user detail pages

### 11.3 Data Views (Routes, Clients, Drivers, Addresses, History)
- Read-only cross-user views of all data in the system
- Search and filter by user/owner
- Useful for debugging and system oversight

### 11.4 API Reference
- Auto-generated list of all API endpoints
- Grouped by category (Routes, Clients, Drivers, Auth, Admin, etc.)
- Shows HTTP method, path, and description

### 11.5 Admin Panel — Not Yet Built (Roadmap)
- Role-based access control (restrict admin access to specific users)
- Bulk operations (delete, disable, reassign)
- Analytics dashboard with charts and trends
- User impersonation for support

---

## 12. Live Driver Tracking (Not Yet Built — Roadmap)

### 12.1 Overview
Real-time GPS tracking during active trips, providing an Uber-like tracking experience. This feature has not been built yet but is planned for a future release.

### 12.2 Planned Features

**For Drivers:**
- When "Start Driving" is tapped, GPS tracking begins
- Location updates sent to the server in real-time
- Works in foreground (browser) and background (when wrapped as native app via Capacitor)
- Auto-detect arrival at pickup/drop-off locations based on proximity

**For Route Owners:**
- Live map showing driver's current position
- Moving car icon on the map
- Real-time ETA updates as driver progresses
- Status notifications: "Driver is on the way", "Driver arriving", "Driver arrived"

**Trip Recording:**
- Record the actual path driven (GPS breadcrumbs)
- Calculate actual distance driven vs estimated
- Compare actual vs estimated trip duration
- Store trip path for review in ride history

### 12.3 Hybrid App Compatibility
The tracking system is designed to work in both environments:

**Browser (Web):**
- Uses the standard Geolocation API
- Foreground tracking (active while the tab is open)
- Good for testing and desktop use

**Native Wrapper (Capacitor/TWA):**
- Uses native GPS plugin for background tracking
- Continues tracking even when the app is minimized or screen is locked
- Push notifications for status updates
- This is the recommended experience for drivers

---

## 13. UI Design System

### 13.1 Design Language
- **Font:** Inter (system font stack)
- **Border Radius:** 20px for cards and sheets, 10px for compact cards, 16px for tab buttons
- **Color Scheme:** Primarily black-and-white with colored accents for tab icons and client strips
- **Design Inspiration:** Figma (status timeline), Airbnb (settings page), Uber (auth flow), iOS (bottom sheets, swipe gestures)

### 13.2 Tab Icon Colors
- **My Routes:** Calendar Blue (#4285F4) — filled navigation icon
- **Assigned:** Deeper Blue (#3B82F6) — filled users icon
- **Incoming:** Green (#22C55E) — filled inbox icon
- Icons are solid/filled (not outline) with distinct colors
- Active tab shows colored icon on black background
- Inactive tabs show gray icons

### 13.3 Key UI Components
- **ActionButton** — Primary CTA button (55px height, 20px radius). Variants: dark, light, outline
- **ActionInput** — Primary input field matching ActionButton dimensions
- **ConfirmSheet** — Floating bottom card for confirmations (not centered dialog). Slides up from bottom with drag handle
- **SwipeableRouteCard** — Touch-based horizontal swipe for accept/reject actions
- **Bottom Navbar** — iOS-style with glass morphism effect, animated sliding indicator, and "+" button for route creation
- **Bottom Sheets** — Used extensively for detail views, forms, and actions (Vaul drawer component)

### 13.4 Dark Mode
- Full dark mode support throughout the app
- Toggle in settings
- Respects system preference
- All components adapt: backgrounds, text, borders, cards, badges
- Invoice emails include dark mode CSS for compatible email clients

### 13.5 Mobile Optimizations
- Minimum 48px touch targets
- Safe area inset handling (notch, home indicator)
- iOS-specific bottom navbar styling with backdrop blur
- Pull-to-refresh ready architecture
- Smooth 60fps animations and transitions

---

## 14. Technical Architecture

### 14.1 Frontend
- **Framework:** React + TypeScript
- **Routing:** Wouter (lightweight)
- **State:** TanStack React Query (server state)
- **UI:** Shadcn/ui + Radix UI primitives
- **Styling:** Tailwind CSS
- **Build:** Vite

### 14.2 Backend
- **Runtime:** Node.js + Express
- **Language:** TypeScript
- **Database:** PostgreSQL (via Drizzle ORM)
- **Email:** SendGrid API
- **Maps:** Google Maps JavaScript API (Places Autocomplete)

### 14.3 Data Models
- **AppUsers** — User accounts (phone, email, fullName)
- **Routes** — Pickup/drop-off schedules with timer state, assignment status
- **Clients** — Contact entries with color assignments
- **Drivers** — Driver entries with phone-based user linking
- **Addresses** — Saved locations with icon categories
- **RideHistory** — Completed trip records
- **Invoices** — Generated invoices with status tracking
- **InvoiceItems** — Line items per invoice
- **InvoiceBranding** — Company branding settings per user
- **PricingSettings** — Rate configuration per user
- **UserProfiles** — Extended user info (photo, names)

### 14.4 Key Technical Decisions
- **Phone number normalization:** All phone numbers stored as digits-only for reliable matching
- **Email normalization:** Stored lowercase and trimmed for consistent lookups
- **Cookie-based auth:** Simple session management via userId cookie
- **OTP:** Currently hardcoded "1234" for demo (production would use SMS/email service)
- **File uploads:** Profile photos stored as base64, validated server-side (MIME type + magic bytes)
- **Weekly reset:** Automatic completion status reset when week number changes

---

## 15. Deployment & Distribution

### 15.1 Current State (Built)
- Hosted on Replit with automatic deployment
- Accessible via `.replit.app` domain
- PostgreSQL database (Neon-backed)
- Full web app experience — works in any mobile browser

### 15.2 Play Store Distribution (Not Yet Done — Roadmap)
- Wrap the web app using Capacitor or TWA (Trusted Web Activity)
- The web app already follows mobile-first design patterns and is ready for wrapping
- Native features (background GPS, push notifications) would be added via Capacitor plugins
- Same codebase serves both web and native experiences

### 15.3 Production Readiness Checklist
Items needed before the app is production-ready:

**Authentication & Security:**
- [ ] Replace demo OTP ("1234") with real SMS/email verification (e.g., Twilio, SendGrid)
- [ ] Implement proper authentication (JWT or session tokens instead of plain userId cookie)
- [ ] Add rate limiting to API endpoints
- [ ] Add input validation and sanitization across all endpoints
- [ ] Role-based admin access control

**Integrations:**
- [ ] Set up SendGrid verified sender identity for invoice emails
- [ ] Configure Google Maps API key restrictions (domain/app restrictions)

**Infrastructure:**
- [ ] Add error monitoring (Sentry or similar)
- [ ] Set up automated database backups
- [ ] Performance optimization (lazy loading, code splitting)

**Features to Complete:**
- [ ] Implement push notifications for route assignments
- [ ] Implement live driver tracking (Section 12)
- [ ] Wrap with Capacitor for Play Store submission

---

## 16. Summary

Druder is a comprehensive route management solution that combines the simplicity of a scheduling app with the power of professional invoicing and multi-user driver coordination. Its key differentiators are:

1. **Phone-based driver linking** — Seamlessly connects route owners with drivers through phone number matching
2. **Three-tab workflow** — Clean separation between your own routes (My Routes), routes you delegated to drivers (Assigned), and routes others sent to you (Incoming)
3. **Built-in invoicing** — Professional QuickBooks-style invoices with email delivery, eliminating the need for separate billing software
4. **Driving timer system** — Precise time tracking with separate driving and waiting time calculations
5. **Hybrid-ready architecture** — Built as a web app but designed to be wrapped for native Play Store distribution

The app is designed to scale from individual parents coordinating school pickups to small transportation businesses managing multiple drivers and clients.
