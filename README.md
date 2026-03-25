#  Chill Thrive - Premium Wellness & Recovery Studio

![Chill Thrive Banner](/public/og-image.jpg)

**Chill Thrive** is a state-of-the-art web application designed for a premium wellness and recovery studio. It offers a seamless digital experience for users to book elite recovery sessions—including **Ice Baths**, **Jacuzzi Therapy**, and **Steam Baths**—while providing robust management tools for administrators.

Built with performance, security, and aesthetics in mind, this platform connects health enthusiasts with top-tier recovery centers across Gujarat.

---

##  Key Features

###For Users (Clients)
*   **Multi-Center Booking**: Browse and select from multiple wellness centers (Surat, Ahmedabad, Vadodara) with real-time location data and Google Maps integration.
*   **Real-Time Scheduling**: View live slot availability and book sessions instantly. The system prevents overbooking and handles time slots dynamically.
*   **Seamless Payments**: Integrated payment workflow ( Razorpay / Stripe ready) with ease of access.
*   **User Profiles**: Manage personal details, view booking history, and track recovery sessions.
*   **Smart Notifications**: Receive instant updates via Email and Toast notifications for booking confirmations, cancellations, and reminders.
*   **Responsive Experience**: A mobile-first design that looks stunning on all devices, featuring glassmorphism UI and smooth animations.

### For Administrators
*   **Comprehensive Dashboard**: A powerful admin panel to oversee all business operations at a glance.
*   **User & Staff Management**: Manage user roles, assign staff to specific centers, and handle permissions securely.
*   **Center & Service Control**: Add or edit centers, update amenities, manage operating hours, and configure service pricing/duration dynamically.
*   **Booking Oversight**: View, reschedule, or cancel bookings. Access detailed logs of all studio activity.
*   **Analytics**: Insightful data presentation on peak hours, revenue, and customer retention.
*   **Crisis & Maintenance Mode**: Capabilities to instantly toggle site maintenance or handle emergency closures.

---

## Technology Stack

This project is built using a modern, high-performance tech stack:

*   **Frontend**: [React 18](https://reactjs.org/) (TypeScript)
*   **Build Tool**: [Vite](https://vitejs.dev/) - For lightning-fast development and optimized production builds.
*   **Styling**: 
    *   [Tailwind CSS](https://tailwindcss.com/) - Utility-first styling.
    *   [Shadcn/ui](https://ui.shadcn.com/) - Premium, accessible, and customizable components.
    *   [Framer Motion](https://www.framer.com/motion/) - For complex animations and gestures.
*   **Backend / Database**: [Supabase](https://supabase.com/) (PostgreSQL)
    *   **Auth**: Secure user authentication and RLS (Row Level Security).
    *   **Database**: robust relational data modeling.
    *   **Edge Functions**: Serverless compute for sensitive logic (e.g., payments, emails).
    *   **Storage**: Secure image hosting for profile pictures and center galleries.
*   **State Management**: React Context & Hooks.
*   **Maps**: Google Maps API integration for location services.

---

## Project Structure

A clean, modular architecture ensures scalability and maintainability.

```bash
Chill Thrive/
├── src/
│   ├── components/       # Reusable UI components (Buttons, Modals, Layouts)
│   ├── pages/            # Main route pages (Booking, Home, Admin, Profile)
│   ├── hooks/            # Custom React Hooks (useRealtimeBookings, useAuth)
│   ├── lib/              # Utilities & Helper functions (Supabase client, Date formatting)
│   └── types/            # TypeScript definitions
├── supabase/
│   ├── migrations/       # SQL Database Schema & RLS Policies (Organized by feature)
│   └── functions/        # Edge Functions (Node.js/Deno)
├── public/               # Static assets (Images, Icons)
└── index.html            # Entry point
```

---

##  Database & Security

The database is built on **PostgreSQL** and managed via Supabase.

*   **Row Level Security (RLS)**: Strictly enforced policies ensure users can only access their own data, while Admins have oversight privileges.
*   **Encrypted Data**: Sensitive user information is handled with industry-standard encryption.
*   **Organized Migrations**:
    1.  `20260206_001_auth_users.sql` - Auth & Profiles
    2.  `20260206_002_centers_services.sql` - Centers & Business Logic
    3.  `20260206_003_bookings_events.sql` - Transactions & Events
    4.  `20260206_004_notifications_admin.sql` - Admin Tools

---

##  Getting Started

### Prerequisites
*   Node.js (v18+)
*   npm or yarn

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/your-username/chill-thrive.git
    cd chill-thrive
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Run Locally**
    ```bash
    npm run dev
    ```

4.  **Build for Production**
    ```bash
    npm run build
    ```

---

##  Contact & Support

For support or business inquiries, please reach out to the Chill Thrive team.

*   **Email**: support@chillthrive.com
*   **Phone**: +91 94288 33210
*   **Address**: 214, Western Business Park, Udhana Magdalla Road, Surat, Gujarat 395007

---

© 2026 Chill Thrive. All rights reserved.
