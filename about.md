# CampusTrade Architecture Overview

## Project Overview

CampusTrade is a full-stack campus marketplace for students to buy, sell, and rent products and resources within a university ecosystem. It addresses the difficulty of finding trusted, nearby buyers and sellers by combining university identity details, student-ID verification, campus-focused discovery, listing management, direct messaging, and administrative moderation.

The application provides:

- Public marketplace discovery for listings, categories, universities, sellers, featured items, and promotional banners.
- Verified-student trading for creating and managing listings, saving wishlists, contacting sellers, and reporting suspicious listings.
- Real-time chat and support communication.
- Administrative workflows for identity verification, reports, featured-listing boosts, banners, support, analytics, and moderation logs.

## Target Users & Roles

### Guest

- Browse the landing page, active public listings, listing details, seller profiles, categories, universities, and promotional banners.
- Search and filter listings by keyword, university, category, listing type, condition, price, popularity, recency, and verified sellers.
- Cannot create listings, use wishlists, start chats, create support tickets, or perform profile-level actions until authenticated.

### Student

- A Google-authenticated account starts with the `student` role and is not verified.
- Must complete a profile by providing a name, university, roll number, phone number, address, department, semester, and student-ID card. A profile photo is optional.
- The account remains pending until an administrator approves the uploaded student ID.
- A completed and verified student can create and update listings, manage their seller inventory, save listings, report listings, request featured boosts, chat with other users, and open support tickets.
- A seller is not a separate database role: verified students gain seller capabilities through listing ownership and the `seller_id` relationship.
- Protected UI routes send incomplete or unverified users to profile-completion or verification states where applicable.

### Admin

- Uses the `admin` role and has access to the admin dashboard.
- Approves or rejects student verifications and may request an ID re-upload.
- Reviews listing reports and can mark reports resolved, hide/delete listings, or ban users.
- Reviews featured-listing requests, verifies payment, approves, rejects, removes, expires, or extends boosts.
- Creates, updates, activates, deactivates, pins, and deletes promotional banners.
- Views platform analytics, open support tickets, and moderation audit logs.
- Views all support tickets and can reply and manage ticket status.
- Backend routes enforce admin access with `protect` followed by `restrictTo("admin")`.

## Core Features

### Marketplace and Discovery

- Public listing browsing with:
  - Keyword search
  - University filter
  - Category filter
  - Sell/rent type
  - Item condition
  - Minimum and maximum price
  - Verified-seller-only filter
  - Latest, popular, and price sorting
- Listing detail pages with images, specifications, campus pickup/local delivery information, seller details, recommendations, sharing, wishlisting, chat entry, and reporting.
- Featured listings and active boost periods.
- Popular, featured, and recommendation sections on dashboards and the landing page.
- Public top-seller rankings based on verified users and listing activity.
- Public seller profiles with ratings, reviews, active listings, verification status, and university information.
- Recommendation ranking based on listing views and recency, with optional category, university, or excluded-listing context.

### Listing and Seller Management

- Create listings with title, description, category, sell/rent type, condition, sale price, rental rates, security deposit, original price, campus and delivery options, pickup address, and up to five images.
- Edit listings, replace or retain images, change status, and soft-delete listings.
- Listing statuses include `available`, `sold`, `rented`, `hidden`, and `deleted`.
- Uploads are handled in memory by Multer and stored through Cloudinary.
- Gemini-based AI description generation is available for verified, profile-complete users.
- Seller dashboards expose active inventory, earnings, rented-item income, total views, wishlist saves, chats, conversion rate, top listing, and buyer reviews.
- Listing view counts are maintained in the database.

### Authentication and Student Verification

- Google OAuth 2.0 authentication with Passport.
- Existing users are matched by Google ID or email; email matches link the Google profile and profile photo.
- New Google users begin in `student` role with `is_verified = false`.
- OAuth callback issues a 30-day JWT.
- Profile completion validates required academic and personal fields and prevents duplicate university/roll-number combinations.
- Admin review can approve, reject, or request re-upload of a student ID.
- Rejection and re-upload requests create user notifications.
- JWT middleware reloads the current database user for each protected request and blocks banned accounts.

### Wishlist

- Authenticated, verified, profile-complete users can add or remove listings.
- Wishlist entries are unique per user/listing pair.
- The frontend maintains optimistic wishlist state and refreshes from the backend after mutations.
- Wishlist pages show only available listings.

### Messaging

- Creating or opening a listing chat creates or retrieves a unique chat room for a listing, buyer, and seller.
- REST endpoints load chat lists, contact details, message history, and attachments.
- Socket.IO provides:
  - User online/offline status
  - Chat-room joins and leaves
  - Live message delivery
  - Typing indicators
  - Seen receipts
- Messages can include text and a single uploaded attachment.

### Support

- Profile-complete students can create support tickets with subject, category, description, and priority.
- The first ticket message is stored as the initial support message.
- Users can view and reply to their own tickets; admins can view all tickets.
- Admin replies move tickets to `in_progress`; user replies reopen resolved or closed tickets.
- Users or admins can mark a ticket resolved.
- Ticket activity is available through REST and Socket.IO support rooms.

### Reporting and Moderation

- Verified students can report listings with a reason and optional comment.
- The backend prevents duplicate reports by the same reporter for the same listing.
- Admin report actions can:
  - Resolve a report without deleting the listing
  - Hide or delete the listing
  - Warn or ban the seller
- Ban actions hide the banned user's listings.
- Administrative moderation actions are written to the moderation log.

### Featured Listings and Promotion

- Verified sellers can submit featured-request boosts for their listings.
- Requests include duration, amount, note, payment status, and requested-by identity.
- Admin actions support verification, approval, rejection, removal, expiration, and extension.
- Approved boosts mark listings featured until a calculated boost end date.
- Homepage and dashboard banners support priority, active scheduling, pinning, calls to action, image uploads, impressions, and clicks.

### Notifications and Analytics

- Notification records track verification decisions, re-upload requests, featured updates, reports, warnings, and other account events.
- Users can list notifications and mark individual or all notifications as read.
- Socket.IO sends live notification events to connected users.
- Admin analytics aggregate users, verification states, listing states, reports, support tickets, boosts, revenue, top categories, and top universities.
- Recharts displays selected analytics in the frontend.

## System Architecture & Flow

### Request Flow

```text
Browser / React SPA
  -> React Router route guards and Zustand stores
  -> Axios REST calls or Socket.IO events
  -> Express API route
  -> Authentication and profile/role middleware
  -> Controller
  -> MySQL pool
  -> Cloudinary or Gemini when an external integration is required
```

The Express application applies Helmet security headers, CORS, JSON/form parsing, session configuration, Passport initialization, rate limits on selected API groups, and a global error handler. The backend also creates an HTTP server and attaches Socket.IO to the same server process.

### Authentication Flow

1. The frontend starts Google OAuth through `/api/auth/google`.
2. Passport finds or creates the user and establishes the Passport profile.
3. `/api/auth/google/callback` creates a JWT containing the user ID.
4. The frontend stores the JWT in `localStorage` and `AuthCallback` fetches `/api/auth/me`.
5. Axios sends the JWT as `Authorization: Bearer <token>` on protected REST calls.
6. `protect` validates the JWT, reloads the current user from MySQL, and rejects banned or missing users.
7. `restrictTo`, `checkProfileComplete`, and `checkVerified` add role, profile, and verification gates.
8. Socket.IO receives the same JWT during socket authentication.

### Key User Journeys

- **Discover a listing:** Guest or student browses `/explore`; React sends filter parameters to `GET /api/listings`; the listing controller builds a filtered MySQL query and returns cards; opening a listing increments views and loads detail/recommendation data.
- **Post and trade:** Verified student opens the create-listing flow, uploads up to five images, and submits the listing; the controller stores image URLs and listing fields; the seller can edit, update status, or soft-delete inventory.
- **Complete verification:** New Google user completes profile information and uploads a student ID; the student becomes pending; an admin approves the ID or requests rejection/re-upload; approval sets `is_verified` and changes the role to `verified_student`.
- **Wishlist:** Listing card or detail page updates the Zustand wishlist optimistically, then calls the wishlist REST endpoint; MySQL enforces one saved row per user/listing pair.
- **Chat:** Buyer opens a chat for a listing; REST creates or retrieves the chat and message history; Socket.IO joins the chat room for live delivery, typing, seen state, and online status.
- **Report and moderate:** Student submits a listing report; admin reviews reports and takes a moderation action; the backend updates the report/listing/user state and creates notifications and audit-log records.
- **Boost and advertise:** Verified seller submits a featured request; admin handles payment and approval; listing and request records determine whether a listing remains featured; admin banners appear on public and student dashboards.
- **Support:** Student creates or replies to a support ticket; an admin sees the full queue, joins support rooms, and replies; the ticket status is updated from REST or support-room activity.

## Project Structure

```text
Campus Trade/
├── about.md                         # Architectural overview of the complete workspace
├── backend/
│   ├── package.json                 # Backend dependencies and npm scripts
│   ├── package-lock.json            # Locked backend dependency versions
│   ├── schema.sql                   # MySQL database and core table definitions
│   └── src/
│       ├── app.js                   # Express middleware, CORS/security, and API route mounting
│       ├── server.js                # Database initialization, HTTP server, seeding, and Socket.IO startup
│       ├── config/
│       │   ├── db.js                # MySQL connection pool and startup migrations
│       │   ├── passport.js          # Google OAuth strategy and Passport user serialization
│       │   ├── cloudinary.js        # Cloudinary credentials and client configuration
│       │   ├── seed.js              # Seed data for universities and categories
│       │   └── socket.js            # Socket.IO authentication, rooms, typing/seen events, and notifications
│       ├── middlewares/
│       │   ├── auth.js              # JWT protection, role checks, profile completion, and verification gates
│       │   └── upload.js            # Multer file validation and Cloudinary upload helper
│       ├── routes/
│       │   ├── authRoutes.js        # Google OAuth, current-user, and profile-completion endpoints
│       │   ├── listingRoutes.js     # Listing CRUD, filters, views, recommendations, and AI descriptions
│       │   ├── wishlistRoutes.js    # Wishlist operations
│       │   ├── adminRoutes.js       # Verification, reports, boosts, analytics, and moderation
│       │   ├── supportRoutes.js     # Support ticket and support-message endpoints
│       │   ├── notificationRoutes.js# Notification retrieval and read-state operations
│       │   ├── categoryRoutes.js    # Active category lookup
│       │   ├── universityRoutes.js  # Active university lookup
│       │   ├── chatRoutes.js        # Chat-room and message endpoints
│       │   ├── userRoutes.js        # Seller, profile, inventory, and profile-stat endpoints
│       │   └── bannerRoutes.js      # Public/admin banner CRUD and banner metrics
│       ├── controllers/
│       │   ├── authController.js    # OAuth callback, current user, and profile completion
│       │   ├── listingController.js # Marketplace queries, listing CRUD, views, AI, and recommendations
│       │   ├── wishlistController.js# Wishlist persistence and joins
│       │   ├── adminController.js   # Verification, moderation, boosts, reports, logs, and analytics
│       │   ├── supportController.js # Support ticket lifecycle and messages
│       │   ├── chatController.js    # Chat creation, history, contacts, messages, and attachments
│       │   ├── notificationController.js
│       │   │                         # Notification retrieval and read updates
│       │   ├── userController.js    # Seller profiles, inventory, review, and dashboard statistics
│       │   ├── bannerController.js  # Banner lifecycle and impression/click tracking
│       │   ├── categoryController.js# Active category queries
│       │   └── universityController.js
│       │                             # Active university queries
│       └── utils/
│           ├── logger.js            # Event and error logging helper
│           ├── parseBoolean.js       # Boolean request/query parsing
│           └── validateText.js       # Text validation utility
└── frontend/
    ├── package.json                 # Frontend dependencies and Vite scripts
    ├── package-lock.json            # Locked frontend dependency versions
    ├── vite.config.js               # Vite build configuration
    ├── tailwind.config.js           # Tailwind theme configuration
    ├── postcss.config.js            # PostCSS/Tailwind processing
    ├── eslint.config.js             # ESLint configuration
    ├── vercel.json                  # Frontend deployment routing configuration
    ├── index.html                   # Vite HTML entry document
    ├── public/                      # Static public assets
    └── src/
        ├── main.jsx                 # React application entry point
        ├── App.jsx                  # Public/protected route definitions and global initialization
        ├── App.css                  # Component-level application styles
        ├── index.css                # Global styles and Tailwind layers
        ├── assets/                  # Imported frontend assets
        ├── components/
        │   ├── Navbar.jsx           # Navigation and notification controls
        │   ├── Footer.jsx           # Shared footer
        │   ├── ListingCard.jsx      # Marketplace listing card
        │   ├── SellerListingCard.jsx# Seller inventory card
        │   ├── BillboardCard.jsx    # Featured-listing billboard
        │   ├── AdminBroadcastCard.jsx
        │   │                         # Admin banner display
        │   ├── CreateListingModal.jsx
        │   │                         # Listing creation dialog
        │   ├── ProfileSidebar.jsx   # Profile navigation
        │   ├── VerificationPending.jsx
        │   │                         # Pending/incomplete verification state
        │   ├── WishlistButton.jsx   # Wishlist interaction control
        │   └── ScrollToTop.jsx      # Route-change scroll behavior
        ├── pages/
        │   ├── Landing.jsx          # Public marketing and discovery page
        │   ├── AuthCallback.jsx     # OAuth callback token/user handling
        │   ├── ProfileCompletion.jsx# Academic identity and ID upload form
        │   ├── StudentDashboard.jsx # Verified-student overview
        │   ├── Explore.jsx          # Filterable marketplace search
        │   ├── ProductDetail.jsx    # Listing details, reviews, reports, chat, and wishlist
        │   ├── CreateListing.jsx    # Listing create/edit form
        │   ├── SellerDashboard.jsx  # Seller performance and inventory
        │   ├── SellerProfile.jsx    # Public seller profile
        │   ├── Profile.jsx           # User profile, stats, reviews, and trust data
        │   ├── Wishlist.jsx         # Saved listings
        │   ├── ChatPage.jsx         # Real-time buyer/seller messaging
        │   ├── SupportCenter.jsx    # Ticket creation and conversation
        │   └── AdminDashboard.jsx   # Admin verification, reports, boosts, banners, support, and analytics
        └── store/
            ├── authStore.js         # JWT, current user, and logout state
            ├── socketStore.js       # Socket connection, online users, and notifications
            └── wishlistStore.js     # Wishlist items and optimistic mutations
```

## Tech Stack & Data Models

### Technology Stack

**Frontend**

- React 19 and React Router 7
- Vite 8
- Tailwind CSS 3
- Zustand for authentication, socket, and wishlist state
- Axios for REST communication
- TanStack React Query
- Socket.IO Client
- Recharts for analytics
- Framer Motion and Lucide icons

**Backend**

- Node.js ES modules
- Express 4
- MySQL 8-compatible access through `mysql2/promise`
- Google OAuth through Passport and `passport-google-oauth20`
- JWT authentication through `jsonwebtoken`
- Express sessions for Passport OAuth
- Socket.IO over the HTTP server
- Multer for in-memory uploads
- Cloudinary for image/document storage
- Google Gemini (`gemini-1.5-flash-latest`) for listing-description generation
- Helmet and CORS for HTTP hardening
- Express rate limiting

**Data and External Services**

- MySQL database: `campustrade_db`
- Cloudinary for profile photos, student-ID images, listing images, and banner images
- Google OAuth for identity
- Gemini API for AI copy generation
- Socket.IO for real-time communication

### Core Database Entities

- **universities**: Seeded and selectable campus institutions. Fields include name, city, state, domain, and active/inactive status.
- **users**: Google identity, name, email, phone, academic details, profile/photo/ID URLs, role, verification and ban state, rating, and university association.
- **categories**: Marketplace taxonomy with name, icon, and active/inactive status.
- **listings**: Seller-owned products or rentals with category and university relationships, title/description, type, condition, sale/rental/deposit prices, pickup/delivery options, images, status, views, likes, and featured/boost metadata.
- **wishlist**: Many-to-many join between users and listings; user/listing pairs are unique.
- **chats**: Conversation room for a listing, buyer, and seller; each listing/buyer/seller combination is unique.
- **messages**: Chat text or attachment owned by a chat and sender, with seen state.
- **reports**: Listing reports from users, including reason, comment, status, and moderation action.
- **reviews**: Buyer rating and feedback about a seller, optionally associated with a listing.
- **support_tickets**: User support requests with status, priority, optional assignee, and ownership.
- **support_messages**: Individual support-ticket messages sent by users or admins.
- **notifications**: Per-user account and marketplace events with read state.
- **featured_requests**: Seller requests to boost listings, including duration, amount, note, payment status, dates, and requested-by user.
- **banners**: Homepage broadcast content with image, call-to-action, priority, schedule, pinning, metrics, and creator.
- **moderation_logs**: Administrative audit records containing admin, action, target type/ID, reason, and timestamp.

### Core Relationships

- One university has many users and listings.
- One user can own many listings and have many wishlist entries.
- One category has many listings.
- One listing belongs to one seller, one category, and one university.
- One wishlist record links exactly one user to exactly one listing.
- One chat belongs to one listing and connects one buyer and one seller.
- One chat has many messages; each message belongs to one chat and one sender.
- One user can submit many reports and reviews; reports refer to listings and reviews can refer to listings.
- One support ticket belongs to one user and has many support messages.
- One support message belongs to one ticket and one sender.
- One notification belongs to one user.
- One featured request belongs to a seller and listing.
- Moderation logs belong to an administrator user.
