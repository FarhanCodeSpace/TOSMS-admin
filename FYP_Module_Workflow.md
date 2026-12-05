# TOSMS Admin – Module Definitions & Workflow

This file contains the actual modules and workflows present in the codebase. It is based only on project files and implementation that were found in the repository.

## 1) Project Summary

### What the project does
The project is an admin dashboard for a school transport system named TOSMS (Transport Operations and Safety Management System). Based on the README and code, it is used by administrators to manage school transport operations, including routes, rides, drivers, students, attendance/availability, fee collection, live tracking, route assignments, payment verification, and review moderation.

### Who it is for
This project is mainly built for:
- School transport administrators
- Driver profiles managed through the admin panel
- Student profiles managed through the admin panel
- Route and ride operations staff

### Roles served by the system
From the Firestore user model and auth logic, the system expects these roles:
- admin
- driver
- student

The application enforces admin-only access on the dashboard. The login page checks whether the signed-in Firebase user exists in the Firestore users collection and whether role equals admin.

### Tech stack used
Actual technologies found in the project:
- Frontend: Next.js 15.2.1
- UI library: React 18.3.1
- Language: TypeScript
- Styling: Tailwind CSS 3.4.3
- Authentication: Firebase Authentication
- Database: Cloud Firestore
- Storage: Firebase Storage
- Serverless functions: Firebase Functions (Node.js)
- Payment integration: Paddle JS + Paddle Node SDK
- Maps: Leaflet + react-leaflet
- Charts: Recharts
- Date utilities: date-fns
- Icons: lucide-react
- Notifications: react-hot-toast
- Animations: framer-motion
- Helper logic: custom TypeScript utilities

### Key project files
- App entry and routing: [src/app](src/app)
- Auth context: [src/context/AuthContext.tsx](src/context/AuthContext.tsx)
- Firebase config: [src/lib/firebase.ts](src/lib/firebase.ts)
- Firestore collection constants: [src/lib/collections.ts](src/lib/collections.ts)
- Middleware guard: [middleware.ts](middleware.ts)
- Firebase configs: [firebase.json](firebase.json), [firestore.rules](firestore.rules), [storage.rules](storage.rules)
- Backend payment APIs: [src/app/api/paddle](src/app/api/paddle)
- Cron job API: [src/app/api/cron/cleanup-history/route.ts](src/app/api/cron/cleanup-history/route.ts)

---

## 2) Module List (Refined)

| Module | Purpose | Workflow | Main files | Status |
|---|---|---|---|---|
| Authentication & Access Control | Restrict dashboard access to admin users only | Login checks Firebase auth + Firestore user role, sets cookie, redirects if not admin | [src/app/login/page.tsx](src/app/login/page.tsx), [src/context/AuthContext.tsx](src/context/AuthContext.tsx), [middleware.ts](middleware.ts) | Complete |
| Dashboard Overview | Home screen with operational KPIs and charts | Loads route, driver, fee, availability, ride data and shows metrics | [src/app/dashboard/page.tsx](src/app/dashboard/page.tsx) | Complete |
| Routes Management | Manage route creation, assignment, activation, and editing | Fetches routes and assigned drivers; create/edit/toggle/ delete route flows | [src/app/dashboard/routes/page.tsx](src/app/dashboard/routes/page.tsx), [src/app/dashboard/routes/CreateRouteModal.tsx](src/app/dashboard/routes/CreateRouteModal.tsx), [src/app/dashboard/routes/EditRouteModal.tsx](src/app/dashboard/routes/EditRouteModal.tsx) | Complete |
| Drivers Management | Manage driver onboarding, approval, assignment, and review | Filters pending/approved/suspended drivers, approve/reject/suspend, assign route, view CNIC, handle delete | [src/app/dashboard/drivers/page.tsx](src/app/dashboard/drivers/page.tsx), [src/components/drivers](src/components/drivers) | Complete |
| Students Management | Manage student enrollment and route assignment | Fetches students, routes, fee payment records, supports route assignment, delete, approval, CNIC review | [src/app/dashboard/students/page.tsx](src/app/dashboard/students/page.tsx), [src/components/students](src/components/students) | Complete |
| Availability Management | Manage staff/student daily availability | Loads route and availability records and summarizes availability status | [src/app/dashboard/availability/page.tsx](src/app/dashboard/availability/page.tsx), [src/utils/availabilityHelpers.ts](src/utils/availabilityHelpers.ts) | Complete |
| Rides Management | Manage scheduled rides and ride lifecycle | Reads rides collection, creates rides, manages assignment and status | [src/app/dashboard/rides/page.tsx](src/app/dashboard/rides/page.tsx), [src/components/rides](src/components/rides) | Complete |
| Live Tracking & Monitoring | Track active rides and driver movement in real time | Reads liveLocations and rides, renders map using tracking component | [src/app/dashboard/tracking/page.tsx](src/app/dashboard/tracking/page.tsx), [src/app/dashboard/live-tracking/page.tsx](src/app/dashboard/live-tracking/page.tsx), [src/components/tracking/TrackingMap.tsx](src/components/tracking/TrackingMap.tsx) | Complete |
| Early Ride Sharing | Manage early requests and ride sharing requests | Reads earlyRideRequests, shows waiting/accepted/active/completed states | [src/app/dashboard/early-ride-sharing/page.tsx](src/app/dashboard/early-ride-sharing/page.tsx) | Complete |
| Fees & Payment Management | Collect, verify, and review fees and receipts | Fetches fee payments, checks statuses, payment verification, charts, reminders | [src/app/dashboard/fees/page.tsx](src/app/dashboard/fees/page.tsx), [src/utils/feeHelpers.ts](src/utils/feeHelpers.ts) | Complete |
| Reviews & Ratings | Review ride/driver feedback and ratings | Loads reviews, driver summaries, filtering by ride/driver/date | [src/app/dashboard/reviews/page.tsx](src/app/dashboard/reviews/page.tsx) | Complete |
| Notifications | Central alert panel for critical admin actions | Watches pending users, fee submissions, unassigned students and builds notifications list | [src/app/dashboard/notifications/page.tsx](src/app/dashboard/notifications/page.tsx) | Complete |
| Profile & Admin Settings | Account/profile and company configuration screen | Reads profile + settings; likely company settings and admin profile editing | [src/app/dashboard/profile/page.tsx](src/app/dashboard/profile/page.tsx), [src/app/dashboard/settings/page.tsx](src/app/dashboard/settings/page.tsx) | Partially done |
| Checkout / Secure Payment Flow | Browser payment initiation for Paddle | Opens secure checkout with transaction id and returns after payment completion | [src/app/checkout/page.tsx](src/app/checkout/page.tsx) | Complete |
| Backend Payment APIs | Create/verify/fulfill Paddle transactions and webhooks | API routes handle transaction creation, verification, fulfillment, webhook processing | [src/app/api/paddle/create-transaction/route.ts](src/app/api/paddle/create-transaction/route.ts), [src/app/api/paddle/verify/route.ts](src/app/api/paddle/verify/route.ts), [src/app/api/paddle/fulfill/route.ts](src/app/api/paddle/fulfill/route.ts), [src/app/api/paddle/webhook/route.ts](src/app/api/paddle/webhook/route.ts) | Complete |
| Cron / History Cleanup | Clean up stale history data via scheduled API | Route receives cron calls and deletes old history records | [src/app/api/cron/cleanup-history/route.ts](src/app/api/cron/cleanup-history/route.ts) | Complete |
| Shared UI & Utilities | Reusable design system and app logic helpers | Provides UI component library, formatting functions, Firestore helpers, route assignment logic | [src/components/ui](src/components/ui), [src/utils](src/utils), [src/constants](src/constants), [src/styles](src/styles), [src/types](src/types) | Complete |
| Firebase & Configuration | Storage, Firestore, rules, app config | Central Firebase initialization and project configuration | [src/lib/firebase.ts](src/lib/firebase.ts), [src/lib/firebase-admin.ts](src/lib/firebase-admin.ts), [firebase.json](firebase.json), [firestore.rules](firestore.rules), [storage.rules](storage.rules) | Complete |
| AI / ML | Not found | No AI or ML model or algorithm was found in the repository | Not found | Not found |

---

## 3) Module-by-Module Workflow Details

### 3.1 Authentication & Access Control
Workflow:
1. User opens login page at [src/app/login/page.tsx](src/app/login/page.tsx).
2. User enters email and password.
3. Firebase auth method signInWithEmailAndPassword is called.
4. The app fetches the Firestore user document using uid.
5. It checks whether the document exists and whether role equals admin.
6. If not admin, it signs out immediately and shows Access denied.
7. If admin, it writes cookie `tosms_admin_auth=true` and redirects to /dashboard.
8. All non-login pages are guarded by middleware in [middleware.ts](middleware.ts), which checks cookie presence and redirects to /login when missing.
9. AuthContext in [src/context/AuthContext.tsx](src/context/AuthContext.tsx) listens to Firebase auth state, refreshes token, validates admin access, and sets currentUser.

Files involved:
- [src/app/login/page.tsx](src/app/login/page.tsx)
- [src/context/AuthContext.tsx](src/context/AuthContext.tsx)
- [middleware.ts](middleware.ts)

### 3.2 Dashboard Overview
Workflow:
1. Dashboard loads after admin is authenticated.
2. Layout mounts sidebar and header.
3. Dashboard page subscribes to Firestore for routes, drivers, rides, fee collections, and availability.
4. It calculates summary metrics: active routes, active drivers, pending drivers, total students, unassigned students, active rides, scheduled rides, revenue, and early ride counts.
5. Recharts is used to render fee revenue trend.
6. Activity feed consumes recent records and dashboards display status summary.

Files involved:
- [src/app/dashboard/page.tsx](src/app/dashboard/page.tsx)
- [src/components/layout/DashboardLayout.tsx](src/components/layout/DashboardLayout.tsx)
- [src/components/layout/Sidebar.tsx](src/components/layout/Sidebar.tsx)

### 3.3 Routes Management
Workflow:
1. Routes page listens to the routes collection and loads route records.
2. It also starts a drivers listener for role == driver to show assigned driver names.
3. User can open Create Route modal and add fields such as route name, stops, schedule, status.
4. Existing routes can be toggled active/inactive with updateDoc.
5. Edit route modal loads route data and updates Firestore.
6. Delete action triggers deleteRoute helper.
7. Route detail pages display assigned drivers and stop sequence.

Files involved:
- [src/app/dashboard/routes/page.tsx](src/app/dashboard/routes/page.tsx)
- [src/app/dashboard/routes/CreateRouteModal.tsx](src/app/dashboard/routes/CreateRouteModal.tsx)
- [src/app/dashboard/routes/EditRouteModal.tsx](src/app/dashboard/routes/EditRouteModal.tsx)
- [src/utils/firestoreHelpers.ts](src/utils/firestoreHelpers.ts)

### 3.4 Drivers Management
Workflow:
1. Drivers page loads all users with role == driver.
2. The app categorizes drivers into pending, approved, suspended.
3. Pending drivers are reviewed through approve/reject/suspend flows.
4. Users can view full profile and CNIC documents.
5. Driver route assignment is managed with AssignDriverRoutesModal.
6. Delete account is supported via utility helpers.
7. Drivers are assigned to routes based on route assignment logic and route IDs.

Files involved:
- [src/app/dashboard/drivers/page.tsx](src/app/dashboard/drivers/page.tsx)
- [src/components/drivers/DriverCard.tsx](src/components/drivers/DriverCard.tsx)
- [src/components/drivers/DriverDetailModal.tsx](src/components/drivers/DriverDetailModal.tsx)
- [src/components/drivers/AssignDriverRoutesModal.tsx](src/components/drivers/AssignDriverRoutesModal.tsx)
- [src/components/drivers/DriverTable.tsx](src/components/drivers/DriverTable.tsx)

### 3.5 Students Management
Workflow:
1. Students page loads all users with role == student.
2. It also loads routes and fee payments.
3. It enriches student data with assigned route details and payment state.
4. Admin can view student details, assign routes, remove from a route, or delete student account.
5. It tracks CNIC review and approval/suspension state.
6. It also performs cleanup of orphaned route student IDs.

Files involved:
- [src/app/dashboard/students/page.tsx](src/app/dashboard/students/page.tsx)
- [src/app/dashboard/students/StudentDetailModal.tsx](src/app/dashboard/students/StudentDetailModal.tsx)
- [src/app/dashboard/students/AssignStudentToRouteModal.tsx](src/app/dashboard/students/AssignStudentToRouteModal.tsx)
- [src/components/students/StudentCard.tsx](src/components/students/StudentCard.tsx)

### 3.6 Availability Management
Workflow:
1. Availability page loads availability records and route data.
2. It computes a driver or user availability map by date and route.
3. It categorizes each responder as available, unavailable, no response, or pending.
4. It computes response rate and route summaries.
5. The data is used to support admin operational decisions for transport readiness.

Files involved:
- [src/app/dashboard/availability/page.tsx](src/app/dashboard/availability/page.tsx)
- [src/utils/availabilityHelpers.ts](src/utils/availabilityHelpers.ts)
- [src/components/availability](src/components/availability)

### 3.7 Rides Management
Workflow:
1. Rides collection is monitored for scheduled rides.
2. Ride records include route, assigned driver, date, passenger/student counts, and status.
3. The admin can create and manage ride entries.
4. Ride lifecycle statuses include scheduled, active, completed, cancelled, auto_cancelled.
5. The system is designed to support real tracking and completion flows.

Files involved:
- [src/app/dashboard/rides/page.tsx](src/app/dashboard/rides/page.tsx)
- [src/components/rides](src/components/rides)
- [src/lib/collections.ts](src/lib/collections.ts)

### 3.8 Live Tracking & Monitoring
Workflow:
1. Tracking page subscribes to rides and liveLocations.
2. It resolves driver information and route information for each active ride.
3. It renders a map component and location markers.
4. It compares updated timestamps and shows speed, last updated time, and route progress.
5. Live location updates are pulled from Firestore for active rides.

Files involved:
- [src/app/dashboard/tracking/page.tsx](src/app/dashboard/tracking/page.tsx)
- [src/app/dashboard/live-tracking/page.tsx](src/app/dashboard/live-tracking/page.tsx)
- [src/components/tracking/TrackingMap.tsx](src/components/tracking/TrackingMap.tsx)
- [src/components/routes/TrackingMap.tsx](src/components/routes/TrackingMap.tsx)

### 3.9 Early Ride Sharing
Workflow:
1. The page listens to the earlyRideRequests collection.
2. Requests are categorized by display statuses: waiting, accepted, active, completed, cancelled, rejected, withdrawn.
3. Each request includes route, driver, students joined, and counts for boys/girls.
4. Admin can inspect student and driver details from the request card.
5. The request can be linked to a ride timeline and the ride status is shown.

Files involved:
- [src/app/dashboard/early-ride-sharing/page.tsx](src/app/dashboard/early-ride-sharing/page.tsx)
- [src/lib/collections.ts](src/lib/collections.ts)

### 3.10 Fees & Payment Management
Workflow:
1. Fees page loads all student records and routes.
2. It listens to fee payments collection for the selected month.
3. It normalizes payment status into verification states such as verified, submitted, pending, exempt.
4. It calculates monthly revenue and unpaid student amounts.
5. It displays receipt image modal, financial summary cards, and a revenue chart.
6. It supports filtering by status, payment method, and route.
7. It also tracks exemption data and monthly payment history.

Files involved:
- [src/app/dashboard/fees/page.tsx](src/app/dashboard/fees/page.tsx)
- [src/utils/feeHelpers.ts](src/utils/feeHelpers.ts)
- [src/utils/dateHelpers.ts](src/utils/dateHelpers.ts)
- [src/components/fees](src/components/fees)

### 3.11 Reviews & Ratings
Workflow:
1. Reviews page listens to the reviews collection.
2. It also listens to drivers and students collections.
3. It builds driver summaries from rating data, with average rating and distribution per star.
4. It filters reviews by driver, ride type, start date, and end date.
5. It calculates summary snapshots based on ride completion and review creation date.

Files involved:
- [src/app/dashboard/reviews/page.tsx](src/app/dashboard/reviews/page.tsx)
- [src/components/ui/StarRating.tsx](src/components/ui/StarRating.tsx)

### 3.12 Notifications
Workflow:
1. Notifications page watches pending users from the users collection.
2. It creates driver approval and student approval notifications when approvals are pending.
3. It also watches submitted fee payments and creates verification reminders.
4. It marks unassigned students based on assignedRouteId == empty string.
5. All notifications are assembled into a single list with type, severity, metadata, and action links.

Files involved:
- [src/app/dashboard/notifications/page.tsx](src/app/dashboard/notifications/page.tsx)
- [src/components/notifications/NotificationCard.tsx](src/components/notifications/NotificationCard.tsx)

### 3.13 Profile & Admin Settings
Workflow:
1. The profile page provides an admin view of the current account.
2. Settings page loads company-level configuration and admin-related settings.
3. The project references a companyInfo collection and settings usage in several areas.
4. The implementation appears present but not as deeply developed as the core operational modules.

Files involved:
- [src/app/dashboard/profile/page.tsx](src/app/dashboard/profile/page.tsx)
- [src/app/dashboard/settings/page.tsx](src/app/dashboard/settings/page.tsx)
- [src/constants/companyInfo.ts](src/constants/companyInfo.ts)

### 3.14 Checkout / Secure Payment Flow
Workflow:
1. The browser page at [src/app/checkout/page.tsx](src/app/checkout/page.tsx) is opened with required transaction data.
2. It initializes Paddle using the public client token.
3. It opens the checkout and listens to events: checkout.completed, checkout.closed, checkout.error.
4. On successful completion, it redirects back to a custom return URL via `tosms://` format.
5. This is a secure external checkout flow used for card payment processing.

### 3.15 Backend Payment APIs
Workflow:
1. [src/app/api/paddle/create-transaction/route.ts](src/app/api/paddle/create-transaction/route.ts) creates a transaction.
2. [src/app/api/paddle/verify/route.ts](src/app/api/paddle/verify/route.ts) validates a payment verification request.
3. [src/app/api/paddle/fulfill/route.ts](src/app/api/paddle/fulfill/route.ts) finalizes the transaction and updates the system.
4. [src/app/api/paddle/webhook/route.ts](src/app/api/paddle/webhook/route.ts) receives Paddle webhook events.
5. These endpoints tie the payment process to real app records.

### 3.16 Cron / Cleanup Jobs
Workflow:
1. [src/app/api/cron/cleanup-history/route.ts](src/app/api/cron/cleanup-history/route.ts) is a scheduled API endpoint.
2. It is intended for cleanup of historical or stale records.
3. It connects to the server-side logic for maintenance tasks.

### 3.17 Shared UI & Utilities
Workflow:
1. Reusable components are stored under [src/components/ui](src/components/ui).
2. Utility functions are in [src/utils](src/utils), such as availability logic, fees logic, route assignment logic, date formatting, and Firestore helper functions.
3. Constants and visual rules live in [src/constants](src/constants) and [src/styles](src/styles).
4. This layer supports the rest of the app by centralizing formatting, validation, and helper logic.

---

## 4) Screens / Pages Present in the Project

| Screen/Page | Purpose | Main actions / fields |
|---|---|---|
| [src/app/page.tsx](src/app/page.tsx) | Root landing redirect | Redirects to /login |
| [src/app/login/page.tsx](src/app/login/page.tsx) | Admin login page | Email field, password field, show/hide password, sign in action |
| [src/app/dashboard/page.tsx](src/app/dashboard/page.tsx) | Main dashboard | KPI cards, revenue chart, availability summary, fee summary |
| [src/app/dashboard/routes/page.tsx](src/app/dashboard/routes/page.tsx) | Route list | Create route, toggle active, edit, delete |
| [src/app/dashboard/drivers/page.tsx](src/app/dashboard/drivers/page.tsx) | Driver management | Search, filter, approval, route assignment, view CNIC |
| [src/app/dashboard/students/page.tsx](src/app/dashboard/students/page.tsx) | Student management | Filter, search, route assign, delete, CNIC review |
| [src/app/dashboard/availability/page.tsx](src/app/dashboard/availability/page.tsx) | Availability dashboard | View daily availability summary and response rate |
| [src/app/dashboard/rides/page.tsx](src/app/dashboard/rides/page.tsx) | Rides dashboard | Ride listing, management and status view |
| [src/app/dashboard/tracking/page.tsx](src/app/dashboard/tracking/page.tsx) | Tracking overview | Live vehicle tracking and status overview |
| [src/app/dashboard/live-tracking/[rideId]/page.tsx](src/app/dashboard/live-tracking/%5BrideId%5D/page.tsx) | Per-ride tracking screen | Ride detail, driver details, map details |
| [src/app/dashboard/early-ride-sharing/page.tsx](src/app/dashboard/early-ride-sharing/page.tsx) | Early ride requests screen | View request status and joined students |
| [src/app/dashboard/fees/page.tsx](src/app/dashboard/fees/page.tsx) | Fee and revenue screen | Payment filtering, charts, verification, receipts |
| [src/app/dashboard/reviews/page.tsx](src/app/dashboard/reviews/page.tsx) | Reviews dashboard | Driver rating summaries and review filters |
| [src/app/dashboard/notifications/page.tsx](src/app/dashboard/notifications/page.tsx) | Notification screen | Approval/fee/unassigned alerts |
| [src/app/dashboard/profile/page.tsx](src/app/dashboard/profile/page.tsx) | Admin profile screen | Profile display |
| [src/app/dashboard/settings/page.tsx](src/app/dashboard/settings/page.tsx) | Settings page | Company config and settings |
| [src/app/checkout/page.tsx](src/app/checkout/page.tsx) | Payment checkout page | Paddle payment completion flow |

### Screen flow
- /login -> dashboard after valid admin login
- /dashboard -> routes, drivers, students, rides, fees, reviews, notifications, tracking, settings
- routes -> route detail subpages and edit/create modals
- drivers -> detail modal and route assignment modal
- students -> detail modal and assign modal
- tracking -> live tracking details for selected ride
- fees -> receipt modal + verification details

---

## 5) Backend / APIs

### Endpoint table
| Method | URL | Purpose | Input | Output | Auth required |
|---|---|---|---|---|---|
| POST | /api/paddle/create-transaction | Create Paddle transaction | transaction metadata | transaction response | Not found in code |
| POST | /api/paddle/verify | Verify a payment | transaction ID / data | verification result | Not found in code |
| POST | /api/paddle/fulfill | Finalize fulfilled transaction | transaction info | success/failure result | Not found in code |
| POST | /api/paddle/webhook | Paddle webhook handler | Paddle webhook payload | internal fulfillment processing | Not found in code |
| GET/POST | /api/cron/cleanup-history | Cleanup stale history | cron trigger details | cleanup result | Not found in code |

The project uses Next.js route handlers under [src/app/api](src/app/api) for these endpoints. Authentication requirement was not explicitly enforced in the route code inspected.

---

## 6) Database

### Firestore collection names found
The collection IDs are defined in [src/lib/collections.ts](src/lib/collections.ts):
- users
- routes
- rides
- earlyRideRequests
- availability
- feePayments
- challans
- liveLocations
- reviews
- settings
- adminNotifications

### Important data patterns
- users: stores admin, driver, and student profiles, role, status, approved, route assignments, profile info, CNIC data
- routes: route metadata, stops, driver assignment, student assignment, active status
- rides: ride schedule and status lifecycle
- availability: daily availability updates
- feePayments: fee amounts, month, paymentStatus, method, verification data
- reviews: ratings and review content
- settings: company info and monthly fee values
- liveLocations: GPS and movement state for active rides
- earlyRideRequests: carpool/early ride request records
- adminNotifications: admin-facing alerts

### Relationships
- users -> routes via routeId / assignedRouteIds / studentIds
- routes -> drivers through route assignment arrays
- rides -> drivers/routes through assignedDriverId and routeId
- students -> feePayments through studentId and month
- reviews -> driverId and rideId
- liveLocations -> driverId and rideId

---

## 7) Authentication & Roles

### Auth flow found
- Email/password sign in is implemented in [src/app/login/page.tsx](src/app/login/page.tsx)
- Firebase auth listener exists in [src/context/AuthContext.tsx](src/context/AuthContext.tsx)
- Middleware redirects unauthenticated users in [middleware.ts](middleware.ts)

### Role logic found
- admin: allowed to access dashboard
- driver: fetchable and managed in admin panels
- student: fetchable and managed in admin panels

### Logout flow
- signOut(auth) is called from sidebar button
- cookie `tosms_admin_auth` is cleared

### Password reset
Not found.

### Signup flow
Not found as an end-user registration page. The project expects admin creation outside the app, in Firebase Authentication + Firestore user document creation.

---

## 8) AI / ML / Special Logic

No AI, ML, or model-based logic was found in the repository.

### Special logic found
- Route assignment helpers under [src/utils/routeAssignments.ts](src/utils/routeAssignments.ts)
- Fee validation logic under [src/utils/feeHelpers.ts](src/utils/feeHelpers.ts)
- Availability aggregation under [src/utils/availabilityHelpers.ts](src/utils/availabilityHelpers.ts)
- cleanup logic and data normalization functions under [src/utils](src/utils)

Not found: model, training data, inference endpoint, AI integration.

---

## 9) Third-Party Services

| Service | Used for | Where found |
|---|---|---|
| Firebase Authentication | Admin login and session handling | [src/app/login/page.tsx](src/app/login/page.tsx), [src/context/AuthContext.tsx](src/context/AuthContext.tsx) |
| Firebase Firestore | Main application database | [src/lib/firebase.ts](src/lib/firebase.ts), [firebase.json](firebase.json) |
| Firebase Storage | Storage for uploaded files/images | [storage.rules](storage.rules) |
| Paddle | Card payment checkout and transaction processing | [src/app/checkout/page.tsx](src/app/checkout/page.tsx), [src/app/api/paddle](src/app/api/paddle) |
| Leaflet | Map rendering and markers | [src/components/tracking/TrackingMap.tsx](src/components/tracking/TrackingMap.tsx) |
| Recharts | Dashboard revenue and metric charting | [src/app/dashboard/page.tsx](src/app/dashboard/page.tsx) |
| react-hot-toast | Toast notifications | Used throughout the app |
| Lucide icons | UI icons | Used throughout the app |

---

## 10) Complete Features List

1. Admin login with email/password
2. Admin-only route protection middleware
3. Dashboard KPI overview screen
4. Route creation, activation, editing, and deletion
5. Driver approval and rejection workflow
6. Driver route assignment workflow
7. Student record management and route assignment
8. Student approval and CNIC review flow
9. Availability tracking by route and date
10. Ride scheduling and status tracking
11. Real-time live location tracking for rides
12. Early ride request management
13. Fee payment tracking and verification
14. Revenue/payout chart generation
15. Payment receipt viewing
16. Reviews and rating summary screen
17. Notifications for pending approvals and unpaid fees
18. Admin profile page and settings configuration page
19. Secure Paddle checkout flow
20. Firebase-based persistent data storage and auth
21. Cron-based cleanup route

---

## 11) What is Incomplete / Not Fully Working / TODO / Dummy Data

### Incomplete or partial items
- The project appears to have a real system architecture, but some sections may still be UI-heavy without full backend logic. This is not clearly confirmed in every screen.
- Password reset flow: Not found.
- Signup flow for end-users: Not found.
- AI/ML module: Not found.
- Dedicated role-based permission system beyond admin check: Not found in a robust access-control layer.
- Some code contains debugging cleanup utilities and temporary database cleanup logic in the student and driver pages. This indicates maintenance scripts are embedded in front-end pages.

### TODO/FIXME comments
Not found in the inspected files.

### Dummy or hardcoded data
- Some values and UI labels exist, but no obvious static fake dataset was found in the core app flow.
- The project references placeholder values like `admin@tosms.com` in the sidebar UI, but these are display values and not necessarily live data.

### UI-only parts
- Some modules exist as pages and UI only, but the code base suggests Firestore-backed data flows for most major features.
- Areas with lighter implementation include profile/settings screens compared to the more complete operational modules.

---

## 12) Project Statistics

### Counts found from code inspection
- Modules: 17 major modules listed above
- Screens/pages: 17+ screens/pages found in app routes
- APIs: 5 major API routes found
- Database tables/collections: 11 Firestore collections defined
- Key files: 40+ source files and config files across app, components, utils, lib, and config

### Approximate count summary
- Modules: 17
- Screens/pages: 17
- APIs: 5
- Firestore collections: 11
- Shared supporting files: 40+

---

## 13) Final Note
This project is a working admin dashboard for a transport and safety management system, with a strong operational focus on route, driver, student, fee, ride, tracking, and notification management. The codebase is mostly full-stack in the sense that frontend pages are connected to Firestore and server-side API routes, especially for payment workflows.

The most complete operational modules are:
- Authentication
- Routes
- Drivers
- Students
- Fees
- Tracking
- Reviews
- Notifications

The least complete or less explicit areas are:
- Signup flow
- Password reset
- AI/ML
- Advanced role-based authorization beyond admin check
- Some settings/profile functionality

Not found: AI/ML, signup, password reset, robust user management beyond admin-only access.
