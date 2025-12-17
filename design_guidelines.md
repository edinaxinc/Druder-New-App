# Design Guidelines: Route Planning Mobile Web App

## Design Approach

**Selected Approach:** Design System - Material Design adaptation
**Justification:** Utility-focused application requiring clear information hierarchy, reliable interaction patterns, and mobile-optimized components. Material Design provides proven mobile patterns for expansion panels, floating action buttons, and status indicators.

## Core Design Elements

### A. Typography
- **Primary Font:** Inter or Roboto via Google Fonts CDN
- **Heading Hierarchy:**
  - Day Headers: text-lg font-semibold (16-18px)
  - Route Names: text-base font-medium (14-16px)
  - Meta Info (times, addresses): text-sm (12-14px)
  - Timestamps/Notes: text-xs (11-12px)
- **Line Height:** Generous spacing for touch targets (leading-relaxed for addresses)

### B. Layout System
**Spacing Units:** Tailwind units of 2, 4, 6, and 8 (p-4, mb-6, gap-2, etc.)
- Mobile padding: px-4 (sides), py-6 (vertical sections)
- Card spacing: p-4 internal padding
- Element gaps: gap-3 for form fields, gap-2 for inline items
- Touch targets: minimum h-12 for all interactive elements

### C. Component Library

**Today's Section (Top)**
- Full-width card with elevated appearance (shadow-md)
- Badge indicator: "TODAY" in small caps
- Route cards stacked vertically with mb-3 spacing
- Each route shows: time badge, kid name, from → to addresses, notes (if present)
- Completion checkbox prominently on the right side

**Weekly Overview (Collapsible)**
- Accordion-style day sections (Sunday-Friday)
- Header shows: Day name, route count badge (e.g., "3 routes")
- Collapsed state: Single line with chevron-down icon
- Expanded state: Reveals route cards identical to today's format
- Smooth expand/collapse animation (transition-all duration-200)

**Route Cards**
- Bordered container with rounded corners (rounded-lg border)
- Left side: Checkbox for completion status
- Center: Route details in vertical stack
  - Time displayed as badge (e.g., "3:30 PM")
  - Kid name in semibold
  - "Pick up from:" + address
  - "Drop off at:" + address
  - Note section (if present) with subtle text
- Right side: Three-dot menu icon for actions

**Floating Action Button (FAB)**
- Fixed position bottom-right (bottom-6 right-6)
- Large circular button (h-14 w-14)
- Plus icon from Heroicons (outline style)
- Elevated shadow (shadow-lg)
- Stays above all content when scrolling

**Route Creation Modal/Sheet**
- Slides up from bottom (mobile sheet pattern)
- Full-width form with generous spacing
- Input fields in vertical stack with gap-4:
  - Day selector (dropdown/select)
  - Time picker (native input type="time")
  - Kid name (text input)
  - Pick up address (text input with location icon)
  - Drop off address (text input with location icon)
  - Notes (textarea, 3 rows)
  - One-time route toggle (switch/checkbox with clear label)
- Bottom action bar: Cancel + Save buttons

**Route Actions Menu**
- Appears as bottom sheet when route clicked
- Three clear options in list format:
  - "Mark Complete" with checkmark icon
  - "Disable Route" with slash icon
  - "Delete Route" with trash icon (destructive styling)

**Status Indicators**
- Completed: Checkmark icon, subtle strikethrough on text
- Disabled: Reduced opacity (opacity-50), slash indicator
- Active/Pending: Full opacity, no indicators
- One-time badge: Small pill badge near time

### D. Icons
**Library:** Heroicons (outline style) via CDN
**Usage:**
- Plus icon (FAB)
- Chevron-down/up (expansion)
- Check (completion)
- MapPin (addresses)
- Clock (time)
- Trash (delete)
- Slash (disable)
- More-vertical (three-dot menu)

### E. Interaction Patterns
- Tap entire route card to open action menu
- Swipe gestures: NOT implemented (use explicit menu for clarity)
- Checkbox tap area: Minimum 44x44px touch target
- Form validation: Inline error messages below fields
- Loading states: Subtle spinner when saving

### F. Animations
**Minimal and functional only:**
- Accordion expand/collapse: 200ms ease
- FAB scale on press: subtle scale-95 active state
- Modal slide-up: 250ms ease-out
- Checkbox check animation: quick bounce (100ms)

## Mobile Optimization

**Viewport:**
- Maximum container width: Full viewport (no desktop max-width)
- Safe areas: Account for iOS notches/home bar with pb-safe classes
- Minimum font size: 14px for body text (readability)

**Touch Interactions:**
- All interactive elements minimum 44px height
- Adequate spacing between adjacent touch targets (minimum 8px)
- No hover states required (mobile-first)

**Layout Stack:**
- Single column always
- Full-width components edge-to-edge within container
- Scrollable main content area with FAB floating over it

## Form Design
- Labels above inputs (no floating labels)
- Clear placeholder text with examples
- Native mobile inputs (date, time pickers)
- Large, easy-to-hit buttons (h-12 minimum)
- Submit button full-width at bottom