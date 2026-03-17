# Route Planning Mobile Web App

## Overview

A mobile-first web application designed for efficient management of weekly kid pickup and drop-off routes. The application prominently displays today's routes, provides a weekly overview organized by day, and supports comprehensive route lifecycle management including creation, completion, disabling, and deletion. A key feature is the automatic weekly reset of route completion statuses and the automated deletion of one-time routes post-completion, ensuring an up-to-date and streamlined routing schedule.

## User Preferences

Preferred communication style: Simple, everyday language.

### UX Rules
- **Destructive action confirmation**: ALL destructive actions (delete, remove, disable, etc.) MUST show a ConfirmSheet confirmation before executing. Never perform a destructive action directly on button press without confirmation. Use the ConfirmSheet component (`client/src/components/confirm-sheet.tsx`) with variant="destructive" for delete/remove actions.

## System Architecture

### Frontend Architecture
- **Framework & Libraries**: React with TypeScript, Wouter for routing, TanStack React Query for state management, shadcn/ui (built on Radix UI) for UI components.
- **Styling**: Tailwind CSS with custom CSS variables, Material Design-inspired adaptation for mobile optimization.
- **Custom Components**:
    - `ActionButton`: Reusable button for primary actions (dark, light, outline variants; default/compact sizes).
    - `ActionInput`: Reusable input field matching `ActionButton` styling.
    - `ConfirmSheet`: Bottom-sheet style confirmation dialog for all destructive actions.
    - `SwipeableRouteCard`: Enables horizontal swipe gestures for route actions with confirmation.
    - `IncomingRouteSheet`: Bottom sheet for viewing and accepting/declining new routes.
    - `RideDetailSheet`: Displays completed trip details with an option to edit.
    - `CreateRouteSheet Wizard`: A 4-step wizard for route creation and editing, featuring client/driver selection and detailed scheduling.
- **Route Map View**: Full-screen Google Maps integration (`RouteMapView`) for visualizing routes, featuring custom styling, distinct markers for pickup/drop-off/stops, and a teal driving route line. Integrates with Vaul Drawer for interactive snap points, allowing map visibility behind sheets.
- **Iconography**: Lucide icons with a global `strokeWidth` of 2.25, with specific overrides for settings.
- **Settings Page**: Airbnb-style layout with a prominent profile card, followed by a clean, flat menu structure.
- **Sign-up Flow**: Includes an optional profile photo upload step after OTP verification.

### PWA (Progressive Web App)
- **Plugin**: `vite-plugin-pwa` with workbox, production-only service worker (`devOptions.enabled: false`).
- **App shell caching**: Precaches all static assets (JS, CSS, HTML, images, fonts) via `globPatterns`. Allows instant load from cache on revisit.
- **Manifest**: Druder name/short_name, standalone display, references `/favicon.png` for icons.
- **Offline banner**: `OfflineBanner` component (`client/src/components/offline-banner.tsx`) uses `useNetworkStatus` hook (`client/src/hooks/use-network-status.ts`) to listen for `online`/`offline` browser events and shows a slim pill banner when offline.
- **Navigate fallback**: `/index.html` for all non-API, non-admin navigation, enabling SPA routing offline.

### Backend Architecture
- **Runtime**: Node.js with Express, TypeScript using `tsx` for development.
- **API**: RESTful JSON API under the `/api` prefix.
- **Build System**: Vite for frontend, esbuild for server.

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect.
- **Validation**: Zod schemas, generated via drizzle-zod.
- **Storage**: Abstracted `IStorage` interface, currently using in-memory `MemStorage`, with plans for PostgreSQL.

### Key Data Models
- **Routes**: Stores route details including schedule, addresses, status flags (`isOneTime`, `isCompleted`, `isDisabled`), and `assignmentType` ("specific," "open," or "bid").
- **Users**: Basic authentication.
- **UserProfile**: Includes `profilePhotoUrl`.

### File Uploads
- **Profile Photos**: Base64 encoded uploads, server-side validated, stored in `uploads/` directory. Max JSON payload size 10MB.

### Authentication & Data Normalization
- **Phone Numbers & Emails**: Normalized (digits-only for phones, lowercase/trimmed for emails) for storage and lookup.
- **Login Flow**: Clears `queryClient` to ensure accurate session data.
- **OTP**: Hardcoded "1234" for demo.

### Route Assignment & Client Auto-Save
- **Accept Flow**: Prompts to save new senders as clients via `SaveClientSheet`.
- **Route Card Labels**: Displays `assignerName` for incoming/unaccepted routes.
- **Client Matching**: Based on exact name match only.

### AssignedRouteSheet Enhancements
- **Delete Route**: Button with `ConfirmSheet` for all assignment types.
- **Pricing Snapshot (Bid Routes)**: Displays revenue and cost projections for bid-type routes, including built-in margin and detailed rate breakdowns. Each bid card shows profit pills.
- **Bid Overflow — AllBidsSheet** (`client/src/components/all-bids-sheet.tsx`): When a bid route has >5 pending bids, AssignedRouteSheet shows only the first 5 and renders a "View all X bids →" button. Tapping it opens AllBidsSheet — a dedicated bottom Sheet with the full Pricing Snapshot card at top and all pending bids listed with profit pills and Accept buttons. Bids/projection data is passed from AssignedRouteSheet (no extra fetch). Has its own ConfirmSheet for acceptance.
- **Bid Management**: Drivers can adjust and submit bids via a slider. Senders can view and accept bids, which assigns the driver and rejects others.
- **Rate-based Billing**: Accepted bid rates are used for final price calculation on route completion for bid-type routes.

### Toll Calculation
- **API**: Switched from deprecated Directions API to **Google Routes API v2** (`computeRoutes`). Returns both `durationSeconds` and `tollCostUsd` in a single call.
- **Toll Handling Setting**: Stored as `tollHandling` on `pricingSettings` table. Options: `"include"` (added to route price), `"driver_absorbs"` (not charged to client), `"passthrough"` (separate invoice line).
- **Projection endpoint**: Returns `tollCostUsd` (null if no tolls on route) and `tollHandling`. When `"include"`, toll is added to `regularPrice` (client billing). `basePrice` (bid baseline) is always toll-free. Also stores `tollCostUsd` on the route record for use at completion time.
- **UI**: Toll row shown in Pricing Snapshot card (AssignedRouteSheet, AllBidsSheet) and Projected Price card (IncomingRouteSheet) whenever toll data is available, with color-coded pill labels per handling mode.
- **Settings**: Segmented control in Pricing Settings sheet to choose toll handling mode.
- **Driver Toll Reimbursement**: `reimburseTolls` boolean on `pricingSettings`, `bidPricingSettings`, and `drivers` tables. Toggle in Pricing Settings, Bid Pricing Settings, and per-driver contact form.
  - **Priority**: Per-driver contact `reimburseTolls` (nullable) → driver's own `pricingSettings.reimburseTolls`.
  - **At completion**: When `effectiveReimburseTolls` is true, `route.tollCostUsd` is added to driver pay.
  - **Owner price**: `tollCostUsd` added to owner's ride history price when `tollHandling === "include"`.
  - **Mismatch warning**: `assigner-driver-pricing` endpoint returns `tollMismatch` when driver expects reimbursement but sender's toll handling is "driver_absorbs". Shown as amber warning banner in SaveClientSheet during acceptance flow.
  - **`tollCostUsd` on routes table**: Stored at projection time so it's available for completion calculations without re-querying Google.
  - **Bid routes**: For bid-type routes, `bidPricingSettings.reimburseTolls` is used instead of per-driver contact override. This applies in both the `assigner-driver-pricing` endpoint and `completeRoute` handler.

### Driver Pay Rate Fallback
- **Priority order**: (1) Per-driver custom rate from sender's driver contact, (2) Driver's own pricing settings, (3) Sender's pricing settings (last resort if driver has no user account).
- Applied in both `assigner-driver-pricing` endpoint (acceptance flow) and `completeRoute` (final pay calculation).

### Pre-Submission Margin Preview
- **Endpoint**: `POST /api/routes/preview-projection` — accepts route params (fromAddress, toAddress, stops, isRoundTrip, assignmentType, driverId) without requiring a saved route. Calls Google Routes API for estimated duration, returns `regularPrice` (client revenue), `driverCost`, `margin`, `marginPercent`, `driverCostLabel`.
- **UI**: Pricing Preview card on CreateRouteSheet Step 3 (summary) shows estimated revenue, driver cost, and margin. Red warning banner appears when margin is negative.
- **Assignment types**: Specific driver shows custom/driver's rate; bid shows bid baseline; open/broadcast shows message that cost depends on claiming driver.

### Finance Page (Single Financial Hub)
- **Route**: `/finance` with bottom navbar entry (FaDollarSign icon). History page merged into Finance — `/history` redirects to `/finance`.
- **Four tabs**: Trips (indigo), Earnings (blue), Payables (green), Invoices (amber).
- **Trips tab**: Replaces the old History page. Shows all completed rides with period filter (today/week/month/custom/all), search, weekly accordion groupings with totals, and unified HistoryRideCard design (car thumbnail, client color stripe, Clock badge, bold City → City, price). Click any ride to open RideDetailSheet for viewing/editing.
- **Earnings tab**: Shows total earned vs outstanding by client, with period filter (week/month/custom/all), search, and invoice status filters. Client drill-down shows individual rides with per-ride or batch invoice creation (Select All / Generate Invoice flow).
- **Payables tab**: Tracks driver pay status via `driverPaid` boolean on `rideHistory`. Shows total owed vs paid out, driver summaries with "Mark paid" buttons, and driver drill-down with individual ride pay toggles.
- **Invoices tab**: Lists all invoices with status/client filters, or "By client" view showing client contact cards with invoice summaries. Click any invoice to open InvoiceDetailModal. Invoice sending via SendGrid is enabled.
- **Unified Route Card Style**: Both HistoryRideCard and RideCard use the same visual pattern: `rounded-[20px]`, `bg-muted/50`, `hover-elevate active-elevate-2`, car image thumbnail, left client color stripe (`w-1.5`), Clock badge with date, bold "City → City", price float-right.
- **API**: `PATCH /api/ride-history/:id/driver-paid` toggles `driverPaid` status. Uses ConfirmSheet for all toggle/mark-all actions.

### Application Logic
- Routes organized by day (Sunday-Friday).
- Weekly reset of completion status.
- One-time routes deleted post-completion.

### Admin Panel
- **Access**: `/admin` route with a dedicated sidebar.
- **Functionality**: Dashboard, CRUD for Users, Routes, Clients, Drivers, API Reference.
- **Authorization**: Currently open to any authenticated user.

## External Dependencies

### Database
- **PostgreSQL**: Primary database.
- **Drizzle Kit**: For migrations and schema management.

### UI Component Libraries
- **Radix UI**: Primitives for accessible UI components.
- **Lucide React**: Icon library.
- **Embla Carousel**: Carousel functionality.
- **Vaul**: Drawer component.
- **cmdk**: Command menu.

### Build and Development
- **Vite**: Frontend development with HMR.
- **esbuild**: Production server bundling.
- **Tailwind CSS**: Utility-first CSS framework.
- **PostCSS/Autoprefixer**: CSS processing.

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay.
- **@replit/vite-plugin-cartographer**: Development tooling.
- **@replit/vite-plugin-dev-banner**: Development environment indicator.