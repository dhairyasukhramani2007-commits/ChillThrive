import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ReactNode, useEffect, useState, lazy, Suspense } from "react";
import { PageGuard } from "@/components/layout/PageGuard";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { RealtimeNotifications } from "@/components/layout/RealtimeNotifications";

// Lazy load page components
const Index = lazy(() => import("./pages/Index"));
const Services = lazy(() => import("./pages/Services"));
const Booking = lazy(() => import("./pages/Booking"));
const Awareness = lazy(() => import("./pages/Awareness"));
const Founder = lazy(() => import("./pages/Founder"));
const Contact = lazy(() => import("./pages/Contact"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Auth = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/Profile"));
const Events = lazy(() => import("./pages/Events"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings"));
const AdminServices = lazy(() => import("./pages/admin/AdminServices"));
const AdminTestimonials = lazy(() => import("./pages/admin/AdminTestimonials"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents"));
const AdminGallery = lazy(() => import("./pages/admin/AdminGallery"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminCalendar = lazy(() => import("./pages/admin/AdminCalendar"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminPages = lazy(() => import("./pages/admin/AdminPages"));
const AdminCenters = lazy(() => import("./pages/admin/AdminCenters"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Maintenance = lazy(() => import("./pages/Maintenance"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));


const queryClient = new QueryClient();

// Enhanced page transition wrapper with smooth animations
function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [isExiting, setIsExiting] = useState(false);
  const [isEntering, setIsEntering] = useState(true);
  const [currentChildren, setCurrentChildren] = useState(children);
  const [currentKey, setCurrentKey] = useState(location.pathname);

  useEffect(() => {
    if (location.pathname !== currentKey) {
      // Start exit animation
      setIsExiting(true);

      const exitTimer = setTimeout(() => {
        setCurrentChildren(children);
        setCurrentKey(location.pathname);
        setIsExiting(false);
        setIsEntering(true);

        // Reset entering state after animation
        const enterTimer = setTimeout(() => {
          setIsEntering(false);
        }, 400);

        return () => clearTimeout(enterTimer);
      }, 250);

      return () => clearTimeout(exitTimer);
    } else {
      setCurrentChildren(children);
      const timer = setTimeout(() => setIsEntering(false), 400);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, children, currentKey]);

  return (
    <>
      {/* Page loading indicator */}
      <div
        className={`fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary z-[100] transition-all duration-300 ${isExiting ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0"
          }`}
        style={{ transformOrigin: "left" }}
      />

      {/* Page Content with animations */}
      <div
        className={`transition-all duration-300 ease-out ${isExiting
          ? "opacity-0 translate-x-4 scale-[0.99]"
          : isEntering
            ? "opacity-100 translate-x-0 scale-100 animate-fade-in"
            : "opacity-100"
          }`}
      >
        {currentChildren}
      </div>
    </>
  );
}

// Scroll to top on route change
function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  return null;
}

// Loading Fallback
const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
  </div>
);

function AppRoutes() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <PageTransition>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<PageGuard><Index /></PageGuard>} />
            <Route path="/services" element={<PageGuard><Services /></PageGuard>} />
            <Route path="/booking" element={<PageGuard><Booking /></PageGuard>} />
            <Route path="/awareness" element={<PageGuard><Awareness /></PageGuard>} />
            <Route path="/founder" element={<PageGuard><Founder /></PageGuard>} />
            <Route path="/contact" element={<PageGuard><Contact /></PageGuard>} />
            <Route path="/gallery" element={<PageGuard><Gallery /></PageGuard>} />
            <Route path="/terms" element={<PageGuard><Terms /></PageGuard>} />
            <Route path="/privacy" element={<PageGuard><Privacy /></PageGuard>} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<PageGuard><Profile /></PageGuard>} />
            <Route path="/events" element={<PageGuard><Events /></PageGuard>} />

            <Route path="/maintenance" element={<Maintenance />} />

            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="calendar" element={<AdminCalendar />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="centers" element={<AdminCenters />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="testimonials" element={<AdminTestimonials />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="pages" element={<AdminPages />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </ErrorBoundary>
  );
}

import { Preloader } from "./components/Preloader";
import { AnimatePresence } from "framer-motion";

const App = () => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            {/* 1. Preloader Overlay */}
            <AnimatePresence mode="wait">
              {isLoading && (
                <Preloader key="preloader" onComplete={() => setIsLoading(false)} />
              )}
            </AnimatePresence>

            {/* 2. Main App Content (Loads in background) */}
            <div
              className={`transition-opacity duration-1000 ease-in-out ${isLoading ? "opacity-0 h-0 overflow-hidden pointer-events-none" : "opacity-100 min-h-screen"
                }`}
            >
              {!isLoading && <RealtimeNotifications />}
              <AppRoutes />
            </div>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
