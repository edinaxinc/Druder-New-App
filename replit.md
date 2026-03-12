# Route Planning Mobile Web App

## Overview

A mobile-first web application for managing weekly kid pickup and drop-off routes. The app displays today's routes prominently, allows viewing routes for the entire week organized by day, and supports creating, completing, disabling, and deleting routes. Routes automatically reset their completion status each week, and one-time routes are deleted after completion.

## User Preferences

Preferred communication style: Simple, everyday language.

### UX Rules
- **Destructive action confirmation**: ALL destructive actions (delete, remove, disable, etc.) MUST show a ConfirmSheet confirmation before executing. Never perform a destructive action directly on button press without confirmation. Use the ConfirmSheet component (`client/src/components/confirm-sheet.tsx`) with variant="destructive" for delete/remove actions.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Design System**: Material Design-inspired adaptation with mobile-optimized touch targets (minimum 48px height)
- **ActionButton Component** (`client/src/components/action-button.tsx`): Reusable button for all primary user-facing actions (auth flow, main app). Variants: dark (black bg, white text), light (white bg, dark text), outline. Sizes: default (55px height, text-base), compact (48px height, text-sm). Props: variant, size (default "default"), fullWidth (default true), loading, disabled. Use standard Shadcn Button for small utility actions in settings/admin.
- **ActionInput Component** (`client/src/components/action-input.tsx`): Reusable input for primary user-facing forms (auth flow, main app). Matches ActionButton dimensions: 55px height, 20px radius. Props: icon (optional ReactNode for left icon), plus all standard HTML input attributes. Use standard Shadcn Input for settings/admin utility forms and specialized inputs (route creation, search bars).
- **ConfirmSheet Component** (`client/src/components/confirm-sheet.tsx`): Reusable confirmation dialog styled as a floating bottom card (NOT a traditional centered dialog). Slides up from bottom with 1px margins on left/right/bottom, rounded top corners like a bottom sheet, drag handle, X close button, centered title/description, and ActionButton-styled buttons. Props: open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm, onCancel, variant (default/destructive), loading. Auto-closes on confirm. Use this instead of AlertDialog for all confirmation prompts.
- **SwipeableRouteCard Component** (`client/src/components/swipeable-route-card.tsx`): Wraps CompactRouteCard with touch-based horizontal swipe gestures for accept/reject actions. Swipe right reveals green Accept indicator, swipe left reveals red Decline indicator. Uses ConfirmSheet for confirmation after swipe threshold.
- **IncomingRouteSheet Component** (`client/src/components/incoming-route-sheet.tsx`): Bottom sheet for viewing incoming route details (read-only). Shows Accept Route (ActionButton dark) and Decline Route (ActionButton outline red) buttons. No Start Driving/Edit/Delete options for unaccepted routes.
- **RideDetailSheet Component** (`client/src/components/ride-detail-sheet.tsx`): Bottom sheet for viewing completed ride/trip details (read-only). Shows car illustration, client info, address cards (pickup/stops/drop-off), duration/price stats grid, driver info, invoice status. Has "Edit Trip" ActionButton at the bottom that opens CreateRouteSheet for editing. Used in history tab as an intermediary view before editing.
- **CreateRouteSheet Wizard** (`client/src/components/create-route-sheet.tsx`): 4-step wizard with sub-view pattern for client/driver selection. Step 1: Schedule (collapsible rounded-[20px] card), Client selection (sub-view with search bar, contact cards with initials avatars, checkboxes), Driver selection (sub-view with "Assign to me" option, multi-select). Steps 2-4: Addresses, Note/Summary, Pricing. All cards/inputs use rounded-[20px], all primary buttons use ActionButton. State: `selectedDriverIds` syncs to `driverId` via useEffect; `"__self__"` maps to `driverId="none"`. Both editing paths (editingRoute, editingRide) initialize `selectedDriverIds` for reverse sync.

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript using tsx for development
- **API Pattern**: RESTful JSON API under `/api` prefix
- **Build System**: Vite for frontend bundling, esbuild for server bundling

### Data Layer
- **Schema Definition**: Drizzle ORM with PostgreSQL dialect
- **Validation**: Zod schemas generated via drizzle-zod
- **Storage Abstraction**: IStorage interface allowing swappable implementations (currently in-memory MemStorage, designed for PostgreSQL migration)

### Key Data Models
- **Routes**: Contains day of week, pickup time, kid name, pickup/drop-off addresses, notes, status flags (isOneTime, isCompleted, isDisabled), and `assignmentType` ("specific" | "open" | "bid"). "specific" = pick a named driver; "open" = first driver to accept gets it; "bid" = drivers submit price bids, sender picks one.
- **Users**: Basic authentication structure with username/password
- **UserProfile**: Includes profilePhotoUrl field for optional profile photos, uploaded via POST /api/profile/photo endpoint

### File Uploads
- **Profile Photos**: Uploaded as base64, validated server-side (mime type whitelist + magic bytes), stored in `uploads/` directory served statically at `/uploads/`
- **Body size limit**: 10MB for JSON payloads (to support photo uploads)

### Route Map View
- **RouteMapView Component** (`client/src/components/route-map-view.tsx`): Full-screen Google Maps view shown behind bottom sheets when any route card is tapped. Features custom-styled map (light/dark mode with matching color schemes), green "P" marker for pickup, black/white "D" marker for drop-off, lettered circle markers (A, B, C...) for stops, teal driving route line via Directions API, and auto-zoom to fit all points. Sheet overlays set to transparent (`overlayClassName="bg-transparent"`) so the map shows through. Uses the same Google Maps API key as address autocomplete (`VITE_GOOGLE_MAPS_API_KEY`).
- **Drawer with snap points**: Route detail sheets (RouteActionsSheet, AssignedRouteSheet, IncomingRouteSheet) use vaul Drawer with snap points [0.4, 0.55, 1] instead of Sheet. Opens at 0.55 (mid position) showing map above. User can drag down to see more map or up to see full details. Content scrolling only enabled at full height (snap=1). Top navigation bar hides with smooth transition when any drawer is open.
- **SheetContent overlayClassName**: SheetContent component (`client/src/components/ui/sheet.tsx`) accepts optional `overlayClassName` prop to customize the overlay appearance (e.g., transparent for map views). DrawerContent also supports `overlayClassName` and `noCloseOnOverlayClick` (uses pointer-events-none overlay so map clicks don't dismiss the drawer).
- **Map close button**: Circular X button in top-right corner of map (z-40). Address pills (pickup with MapPin, drop-off with Flag) shown as rounded badges at top-left. Route line color is black (dark: white) matching app primary color. Map fitBounds padding accounts for drawer height.

### Icon Styling
- **Global stroke width**: All Lucide icons use strokeWidth 2.25 via CSS rule `svg[class*="lucide"]` in index.css. Individual icons can override with explicit strokeWidth prop (e.g., settings page menu icons use strokeWidth={1.5} for lighter Airbnb-style look).

### Settings Page Design
- **Airbnb-style layout**: Large profile card at top with avatar/photo, name, stats (routes count, trips count). Below: clean flat menu items with icons (strokeWidth 1.5) and chevrons, separated by thin dividers. No section headers or cards for menu items.

### Sign-up Flow
- **Profile photo step**: After alt-contact OTP verification, before success screen. Shows circular photo upload area with camera icon, "Save Photo & Continue" or "Continue without photo" buttons, optional skip.

### Authentication & Data Normalization
- **Phone numbers**: Stored as digits-only (non-digit characters stripped via `normalizePhone()` in `server/storage.ts`). Lookups also normalize input so `(555) 111-1` matches `5551111`.
- **Emails**: Stored as lowercase trimmed. Lookups also normalize so `Jon@Gmail.COM` matches `jon@gmail.com`.
- **Login flow**: Login page uses `useAuth().login` from auth context (not a local mutation), which calls `queryClient.clear()` to ensure session and profile always reflect the correct user.
- **OTP**: Hardcoded "1234" for demo purposes.

### Route Assignment & Client Auto-Save
- **Accept flow**: When accepting a route from a new sender (not already a client), a SaveClientSheet prompt appears showing the sender's contact card and asking to save them as a client. Two options: "Save & Accept" (backend auto-creates client) or "Just Accept" (accepts route without saving as client, passes `skipClientSave: true`). X close button leaves route pending. Backend endpoint: `PATCH /api/routes/:id/assignment-status`.
- **SaveClientSheet Component** (`client/src/components/save-client-sheet.tsx`): ConfirmSheet-style bottom card prompt for first-time sender acceptance. Shows sender avatar, name, phone. "Save & Accept" triggers acceptance with client creation. "Just Accept" accepts without saving. X close dismisses without action.
- **Incoming tab behavior**: IncomingRouteSheet shows "{sender}'s Route" title (using assignerName). No contact card or client info shown before accepting — all client/contact info only visible after accepting in My Routes detail view via RouteActionsSheet.
- **Route card labels**: For incoming/accepted-incoming routes (`!isMyRoute`), compact route cards show the sender's name (`assignerName`) instead of client/passenger names (`clientNames`). Uses `displayLabel` prop on CompactRouteCard, propagated through TodaySection, DayAccordion, and SwipeableRouteCard via `getRouteDisplayLabel` helper.
- **Client matching**: Checks existing clients by exact name match only to determine if sender is already a client (phone-only matching removed to avoid false positives).

### Bidding Flow (Accept Bids)
- **Schema**: `routeBids` table stores bids with adjustmentPercent, adjusted rates (driving, waiting, perStop, roundTrip), bidAmount, status (pending/accepted/rejected), driverId, driverName, driverUserId, routeId, ownerId.
- **API Endpoints**: `GET/POST /api/routes/:routeId/bids`, `PATCH /api/routes/:routeId/bids/:bidId/accept`, `GET /api/routes/:routeId/bids/count`, `GET /api/routes/:routeId/my-bid`.
- **Driver bid UI**: IncomingRouteSheet shows rate adjustment slider (min/max from platformSettings) for bid-type routes. Displays adjusted rates and estimated total. Submit Bid button replaces Accept Route. Shows "Bid Submitted" confirmation if already bid.
- **Sender bid management**: AssignedRouteSheet shows pending bids list with driver name, adjustment %, and bid amount for bid-type routes. Accept Bid button with ConfirmSheet confirmation. Accepting a bid assigns the driver and rejects all other pending bids.
- **Bid count badge**: CompactRouteCard shows violet Gavel badge with pending bid count for unclaimed bid-type routes.
- **Rate-based billing**: On route completion, if assignmentType is "bid" and a driver is assigned, the accepted bid's adjusted rates are used for price calculation instead of per-driver or global pricing settings. Falls back to bidPricingSettings if no accepted bid found.

### Application Logic
- Routes are organized by day of week (Sunday through Friday, no Saturday)
- Weekly reset mechanism clears completion status when the week number changes
- One-time routes are automatically deleted upon completion after weekly reset
- Today's routes are displayed prominently; other days shown in collapsible accordions

### Admin Panel
- **Location**: `/admin` route with dedicated sidebar layout
- **Pages**: Dashboard (stats), Users (CRUD), Routes, Clients, Drivers (cross-user views), API Reference
- **API Endpoints**: Under `/api/admin/*` prefix, all require authentication via userId cookie
- **Authorization**: Currently open to any authenticated user (no admin-role restriction yet)
- **Key Files**: `client/src/pages/admin/` directory, admin endpoints in `server/routes.ts`
- **Design**: Uses Shadcn sidebar for navigation, Card-based data display, consistent with main app theming
- **Car illustration asset**: `attached_assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png` (dark car with headlights) for route cards

## External Dependencies

### Database
- **PostgreSQL**: Primary database (configured via DATABASE_URL environment variable)
- **Drizzle Kit**: Database migrations and schema pushing (`db:push` script)

### UI Component Libraries
- **Radix UI**: Full suite of accessible primitive components (dialog, accordion, checkbox, select, toast, etc.)
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel functionality
- **Vaul**: Drawer component
- **cmdk**: Command menu component

### Build and Development
- **Vite**: Frontend development server with HMR
- **esbuild**: Production server bundling
- **Tailwind CSS**: Utility-first CSS framework
- **PostCSS/Autoprefixer**: CSS processing

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay during development
- **@replit/vite-plugin-cartographer**: Development tooling
- **@replit/vite-plugin-dev-banner**: Development environment indicator