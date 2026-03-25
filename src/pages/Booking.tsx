import { useState, useEffect, useMemo } from "react";
import { callSecureAction } from "@/lib/secure-api";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import "react-phone-input-2/lib/style.css";
import logo from "@/assets/logo.png";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Snowflake,
  Waves,
  CloudFog,
  Sparkles,
  Check,
  ArrowRight,
  ArrowLeft,
  Clock,
  Calendar as CalendarIcon,
  User,
  Mail,
  Phone,
  CreditCard,
  Download,
  FileText,
  MapPin,
  Building2,
  Wallet
} from "lucide-react";
import { cn, formatPhoneNumber } from "@/lib/utils";
import { format } from "date-fns";
import { CenterSelection } from "@/components/booking/CenterSelection";
import { PaymentMethodSelection } from "@/components/booking/PaymentMethodSelection";

const fallbackServices = [
  { id: "ice-bath", name: "Ice Bath Therapy", price: 1500, duration: "60 min", icon: Snowflake },
  { id: "jacuzzi", name: "Jacuzzi Therapy", price: 1200, duration: "45 min", icon: Waves },
  { id: "steam", name: "Steam Bath", price: 800, duration: "30 min", icon: CloudFog },
  { id: "ice-steam", name: "Ice + Steam Combo", price: 1999, duration: "75 min", icon: Sparkles },
  { id: "ice-jacuzzi", name: "Ice + Jacuzzi Combo", price: 2299, duration: "90 min", icon: Sparkles },
  { id: "full-combo", name: "Full Recovery Combo", price: 2999, duration: "120 min", icon: Sparkles },
];

const fallbackTimeSlots = [
  "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM"
];

const steps = [
  { num: 1, label: "Service", icon: Sparkles },
  { num: 2, label: "Center", icon: MapPin },
  { num: 3, label: "Date", icon: CalendarIcon },
  { num: 4, label: "Time", icon: Clock },
  { num: 5, label: "Details", icon: User },
  { num: 6, label: "Confirm", icon: Check },
];

const BookingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [services, setServices] = useState(fallbackServices);
  const [timeSlots, setTimeSlots] = useState(fallbackTimeSlots);
  const [slotCapacities, setSlotCapacities] = useState<Record<string, number>>({});
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedCenter, setSelectedCenter] = useState<string | null>(null);
  const [centers, setCenters] = useState<any[]>([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'venue'>('venue');
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
  });
  const [errors, setErrors] = useState({
    name: "",
    phone: "",
    email: "",
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [bookingId, setBookingId] = useState<string>("");
  const [userIp, setUserIp] = useState<string>("");
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then(res => res.json())
      .then(data => setUserIp(data.ip))
      .catch(err => console.error("Error fetching IP:", err));
  }, []);

  useEffect(() => {
    fetchServicesAndSlots();
    fetchCenters();
  }, []);

  // Auto-select service and center from URL parameter
  useEffect(() => {
    const serviceParam = searchParams.get('service');
    const centerParam = searchParams.get('center');

    // Only proceed if services and centers are loaded
    if (services.length > 0 && centers.length > 0) {
      let nextStep = step;

      // Auto-Select Service
      if (serviceParam && !selectedService) {
        const service = services.find(s =>
          s.id === serviceParam ||
          s.name.toLowerCase().replace(/\s+/g, '-') === serviceParam.toLowerCase()
        );
        if (service) {
          setSelectedService(service.id);
          if (nextStep < 2) nextStep = 2;
        }
      }

      // Auto-Select Center (if Service is set or just set)
      if (centerParam && !selectedCenter) {
        const center = centers.find(c => c.id === centerParam);
        if (center) {
          setSelectedCenter(center.id);
          if (nextStep < 3) nextStep = 3;
        }
      }

      // Final Navigation Decision
      if (nextStep !== step) {
        if (!user && nextStep > 1) {
          // Require login for advanced steps
          toast({
            title: "Please Log In",
            description: "Selections restored. Please log in to continue.",
            action: (
              <Button variant="outline" size="sm" onClick={() => navigate("/auth")}>Login</Button>
            )
          });
        } else if (user) {
          setStep(nextStep);
        }
      }
    }
  }, [searchParams, services, centers, user, step, selectedService, selectedCenter]);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        email: user.email || "",
        name: user.displayName || prev.name,
        // Firebase user usually doesn't have phone accessible directly here unless we read from token or if user signed in with phone, so we leave it or preserve input
      }));
    }
  }, [user]);

  // Check slot availability when date changes
  useEffect(() => {
    const checkAvailability = async () => {
      if (!selectedDate) return;

      setLoadingSlots(true);
      setTakenSlots([]);

      try {
        const dateStr = format(selectedDate, "yyyy-MM-dd");

        // Parallel Fetch: Bookings (RPC) + Capacities (Fresh DB Config)
        const [rpcResponse, capacityResponse] = await Promise.all([
          supabase.rpc("get_total_bookings_for_date" as any, { target_date: dateStr }),
          supabase.from("time_slots").select("slot_time, capacity").eq("is_active", true)
        ]);

        const { data: rpcData, error: rpcError } = rpcResponse;
        const { data: capacityData } = capacityResponse;

        // Map Bookings: Normalize keys to facilitate matching
        const bookingCounts: Record<string, number> = {};
        if (!rpcError && rpcData) {
          (rpcData as any[]).forEach((row) => {
            const count = Number(row.total_count);
            // Store exact match
            if (row.slot_time) {
              bookingCounts[row.slot_time] = count;
              // Store normalized match
              bookingCounts[row.slot_time.toLowerCase().trim()] = count;

              // Handle HH:MM:SS -> hh:mm aa conversion
              // e.g., "09:00:00" -> "09:00 AM"
              if (row.slot_time.includes(':') && row.slot_time.split(':').length === 3) {
                const [h, m] = row.slot_time.split(':');
                const hour = parseInt(h);
                const ampm = hour >= 12 ? 'PM' : 'AM';
                const hour12 = hour % 12 || 12; // 0 -> 12
                // Ensure double-digit hour for sorting/matching if needed, but UI uses 09:00 AM usually
                const formatted = `${String(hour12).padStart(2, '0')}:${m} ${ampm}`;
                bookingCounts[formatted.toLowerCase().trim()] = count;
              }
            }
          });
        } else {
          // FALLBACK: If RPC fails, try standard query
          // This ensures we at least respect local/known bookings instead of failing OPEN
          console.warn("RPC Availability Check failed, using fallback.", rpcError);

          const { data: rawBookings } = await supabase
            .from("bookings")
            .select("time_slot")
            .eq("booking_date", dateStr)
            .neq("status", "cancelled");

          if (rawBookings) {
            rawBookings.forEach((b) => {
              const count = (bookingCounts[b.time_slot] || 0) + 1;
              bookingCounts[b.time_slot] = count;
              // Safe handling in case time_slot is unexpectedly null
              if (b.time_slot) {
                bookingCounts[b.time_slot.toLowerCase().trim()] = count;
              }
            });
          }
        }

        // Map Capacities: Normalize keys
        const freshCapacities: Record<string, number> = {};
        if (capacityData) {
          capacityData.forEach(row => {
            const key = row.slot_time;
            freshCapacities[key] = row.capacity;
            freshCapacities[key.toLowerCase().trim()] = row.capacity;

            // Also store normalized capacity for HH:MM:SS if needed
            if (key.includes(':') && key.split(':').length === 3) {
              const [h, m] = key.split(':');
              const hour = parseInt(h);
              const ampm = hour >= 12 ? 'PM' : 'AM';
              const hour12 = hour % 12 || 12;
              const formatted = `${String(hour12).padStart(2, '0')}:${m} ${ampm}`;
              freshCapacities[formatted.toLowerCase().trim()] = row.capacity;
            }
          });
        }

        // Determine Full Slots based on the displayed list
        const fullSlots = timeSlots.filter(slot => {
          const normalizedSlot = slot.toLowerCase().trim();

          // Get count (try exact, then normalized)
          const count = bookingCounts[slot] || bookingCounts[normalizedSlot] || 0;

          // Get capacity (try exact, then normalized, fallback from state, default 1)
          let capacity = freshCapacities[slot];
          if (capacity === undefined) capacity = freshCapacities[normalizedSlot];
          if (capacity === undefined) capacity = slotCapacities[slot];
          if (capacity === undefined || capacity === null) capacity = 1;

          return count >= capacity;
        });
        setTakenSlots(fullSlots);

      } catch (err) {
        console.error("Failed to check availability:", err);
      } finally {
        setLoadingSlots(false);
      }
    };

    checkAvailability();
  }, [selectedDate, slotCapacities, timeSlots]);

  const fetchServicesAndSlots = async () => {
    // Try to load from cache first for instant UI
    const cachedServices = localStorage.getItem("chill_thrive_services");
    const cachedSlots = localStorage.getItem("chill_thrive_slots");
    const cachedCapacities = localStorage.getItem("chill_thrive_capacities");

    const resolveIcon = (name: string) => {
      const n = name.toLowerCase();
      if (n.includes("ice")) return Snowflake;
      if (n.includes("jacuzzi")) return Waves;
      if (n.includes("steam")) return CloudFog;
      return Sparkles;
    };

    // Cache disabled to ensure fresh capacity data and prevent sync issues
    /* 
    const cacheTime = localStorage.getItem("chill_thrive_cache_time");

    if (cachedServices && cachedSlots && cacheTime) {
      const isFresh = Date.now() - parseInt(cacheTime) < 1000 * 60 * 5; // 5 minute cache
      if (isFresh) {
        const parsedServices = JSON.parse(cachedServices);
        // Re-hydrate icons since functions/components are lost in JSON
        const hydratedServices = parsedServices.map((s: any) => ({
          ...s,
          icon: resolveIcon(s.name)
        }));

        setServices(hydratedServices);
        setTimeSlots(JSON.parse(cachedSlots));
        if (cachedCapacities) {
          setSlotCapacities(JSON.parse(cachedCapacities));
        }
        setIsDataLoading(false);
        // Still fetch in background to ensure freshness (stale-while-revalidate)
      }
    }
    */

    const [servicesRes, slotsRes] = await Promise.all([
      supabase.from("services").select("id, name, price, duration_minutes").eq("is_active", true),
      supabase.from("time_slots").select("slot_time, capacity").eq("is_active", true).order("slot_time"),
    ]);

    if (servicesRes.data && servicesRes.data.length > 0) {
      const mappedServices = servicesRes.data.map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: `${s.duration_minutes} min`,
        icon: resolveIcon(s.name),
      }));
      setServices(mappedServices);
      // We store in local storage without the icon (it gets stripped anyway), 
      // but we re-hydrate it on load.
      localStorage.setItem("chill_thrive_services", JSON.stringify(mappedServices));
    }

    if (slotsRes.data && slotsRes.data.length > 0) {
      const slots = slotsRes.data.map((s) => s.slot_time);
      const capacities: Record<string, number> = {};
      slotsRes.data.forEach(s => {
        capacities[s.slot_time] = s.capacity;
      });

      setTimeSlots(slots);
      setSlotCapacities(capacities);

      localStorage.setItem("chill_thrive_slots", JSON.stringify(slots));
      localStorage.setItem("chill_thrive_capacities", JSON.stringify(capacities));
    }

    localStorage.setItem("chill_thrive_cache_time", Date.now().toString());
    setIsDataLoading(false);
  };

  const fetchCenters = async () => {
    setLoadingCenters(true);
    try {

      const result = await supabase
        .from("centers")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (result.error) throw result.error;
      const data = result.data;

      setCenters(data || []);

    } catch (error) {
      console.error("❌ Error fetching centers:", error);
      toast({
        title: "Error loading centers",
        description: "Could not load available centers. Please refresh.",
        variant: "destructive"
      });
    } finally {
      setLoadingCenters(false);
    }
  };





  const [blockedReasonsMap, setBlockedReasonsMap] = useState<Map<string, string>>(new Map());
  const [hoveredBlockedReason, setHoveredBlockedReason] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const fetchBlockedDates = async () => {
      try {
        // Use Secure RPC to ensure we get data even if RLS is strict
        const { data, error } = await supabase.rpc("get_blocked_dates_secure" as any);

        if (error) {
          console.error("Error fetching blocked dates:", error);
          // Fallback to table select if RPC doesn't exist yet
          const { data: tableData } = await supabase.from("blocked_dates").select("blocked_date, reason");
          if (tableData) {
            const map = new Map<string, string>();
            tableData.forEach(d => map.set(d.blocked_date, d.reason || "Unavailable"));
            setBlockedReasonsMap(map);
          }
          return;
        }

        if (data) {
          // RPC returns array of { blocked_date: "YYYY-MM-DD", reason: ... }
          const map = new Map<string, string>();
          (data as any[]).forEach(d => map.set(d.blocked_date, d.reason || "Unavailable"));
          setBlockedReasonsMap(map);
        }
      } catch (err) {
        console.error("Failed to fetch blocked dates:", err);
      }
    };

    fetchBlockedDates();
  }, []);

  const blockedDatesSet = useMemo(() => {
    return new Set(blockedReasonsMap.keys());
  }, [blockedReasonsMap]);

  const selectedServiceData = services.find((s) => s.id === selectedService);
  const selectedCenterData = centers.find((c) => c.id === selectedCenter);

  const validateForm = () => {
    let isValid = true;
    const newErrors = { name: "", phone: "", email: "" };

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
      isValid = false;
    }

    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Valid email is required";
      isValid = false;
    }

    if (!formData.phone.trim() || !/^\d{10,}$/.test(formData.phone.replace(/\D/g, ''))) {
      newErrors.phone = "Valid phone number is required (10+ digits)";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleNext = () => {
    // Auth Check at start
    if (step === 1 && !user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to book a session.",
        variant: "destructive",
        action: (
          <Button variant="outline" size="sm" onClick={() => navigate("/auth")}>
            Login
          </Button>
        )
      });
      return;
    }

    if (step === 5 && !validateForm()) {
      toast({ title: "Please fix errors", variant: "destructive" });
      return;
    }

    if (step < 6) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };


  const handleDownloadReceipt = async () => {
    // Target the specialized A4-optimized off-screen element
    const element = document.getElementById("receipt-for-pdf");
    if (!element) return;

    toast({
      title: "Generating Receipt...",
      description: "Please wait while we prepare your download.",
    });

    try {
      // Lazy load heavy libraries
      const [html2canvas, { default: jsPDF }] = await Promise.all([
        import("html2canvas").then(m => m.default),
        import("jspdf")
      ]);

      // Capture with high scale for clarity
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false
      });

      const imgData = canvas.toDataURL("image/png");

      // A4 dimensions in mm (210 x 297)
      const pdf = new jsPDF({
        orientation: "p",
        unit: "mm",
        format: "a4"
      });

      const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm

      // Margins
      const marginX = 10;
      const marginY = 10;

      // Calculate dimensions to fit width (minus margins) keeping aspect ratio
      const availableWidth = pdfWidth - (marginX * 2);
      const imgProps = pdf.getImageProperties(imgData);
      const imgRatio = imgProps.width / imgProps.height;

      const printWidth = availableWidth;
      const printHeight = printWidth / imgRatio;

      // Add image centered horizontally, starting at top margin
      pdf.addImage(imgData, "PNG", marginX, marginY, printWidth, printHeight);
      pdf.save(`ChillThrive_Receipt_${bookingId || "CONFIRMED"}.pdf`);

      toast({
        title: "Download Started",
        description: "Your receipt has been downloaded successfully.",
      });

    } catch (error) {
      console.error("Download failed", error);
      toast({
        title: "Download Failed",
        description: "Could not generate receipt PDF. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);

    if (!acceptedTerms) {
      toast({ title: "Terms Required", description: "Please accept the terms and conditions.", variant: "destructive" });
      setIsLoading(false);
      return;
    }



    try {
      if (!selectedDate || !selectedTime) throw new Error("Date and time needed");
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      // Check for availability
      // 1. Try secure RPC
      let currentCount = 0;
      const { data: slotCountsData, error: rpcError } = await supabase.rpc("get_total_bookings_for_date" as any, {
        target_date: dateStr
      });

      if (!rpcError && slotCountsData) {
        const slotRow = (slotCountsData as any[]).find((r: any) => r.slot_time === selectedTime);
        currentCount = slotRow ? Number(slotRow.total_count) : 0;
      } else {
        // 2. Fallback (Local Check Only)
        const { data: rawBookings } = await supabase
          .from("bookings")
          .select("id")
          .eq("booking_date", dateStr)
          .eq("time_slot", selectedTime)
          .neq("status", "cancelled");

        currentCount = rawBookings ? rawBookings.length : 0;
      }

      // Fetch the specific capacity for this slot to ensure we have the latest admin setting
      const { data: slotData } = await supabase
        .from("time_slots")
        .select("capacity")
        .eq("slot_time", selectedTime)
        .single();

      const capacity = (slotData?.capacity !== null && slotData?.capacity !== undefined)
        ? slotData.capacity
        : (slotCapacities[selectedTime] || 1);

      if (currentCount >= capacity) {
        toast({
          title: "Booking Limit Reached",
          description: `This time slot is full (${currentCount}/${capacity}). Please select another time.`,
          variant: "destructive"
        });
        setIsLoading(false);
        // Refresh availability grid to show the user the updated state
        setTakenSlots(prev => [...prev, selectedTime]);
        return;
      }

      // Get Profile ID (using email from form or auth, preferably auth)
      const searchEmail = user?.email || formData.email;

      // Use RPC to get/create profile ID securely (bypassing specific RLS if needed)
      const { data: profileData, error: profileError } = await supabase.rpc('sync_user_profile' as any, {
        p_email: searchEmail,
        p_full_name: formData.name,
        p_avatar_url: null
      });

      if (profileError) {
        console.warn("Could not sync/fetch profile:", profileError);
        if (user) throw new Error("Profile synchronization failed. Please contact support.");
      }

      const profileId = (profileData as any)?.id;


      const isRescheduleMode = searchParams.get("mode") === "reschedule";
      const rescheduleBookingId = searchParams.get("bookingId");

      let finalBookingId = "";

      if (isRescheduleMode && rescheduleBookingId) {
        // Perform Reschedule
        finalBookingId = rescheduleBookingId;
        const result = await callSecureAction('reschedule_booking', {
          bookingId: rescheduleBookingId,
          date: format(selectedDate, "yyyy-MM-dd"),
          timeSlot: selectedTime,
          centerId: selectedCenter
        });

        if (!result.success) {
          throw new Error(result.error || "Reschedule failed");
        }

        toast({ title: "Booking Rescheduled!", description: "Your appointment has been updated." });
        // We can skip email confirmation for reschedule or send a different one, currently reuse flow or stop.
        // Let's assume we proceed to submitted state.

      } else {
        // Perform New Booking
        const newBookingId = crypto.randomUUID();
        finalBookingId = newBookingId;

        const { error } = await supabase.from("bookings").insert({
          id: newBookingId,
          customer_name: formData.name,
          customer_email: formData.email,
          customer_phone: formData.phone,
          service_id: selectedService,
          center_id: selectedCenter,
          booking_date: selectedDate ? format(selectedDate, "yyyy-MM-dd") : "",
          time_slot: selectedTime || "",
          payment_amount: selectedServiceData?.price || 0,
          payment_method: paymentMethod,
          user_id: profileId,
          status: 'pending'
        });

        if (error) throw error;
      }

      // Update state for Receipt
      setBookingId(finalBookingId);


      try {
        await supabase.functions.invoke("send-booking-confirmation", {
          body: {
            customerName: formData.name,
            customerEmail: formData.email,
            serviceName: selectedServiceData?.name || "",
            bookingDate: selectedDate ? format(selectedDate, "MMMM d, yyyy") : "",
            timeSlot: selectedTime || "",
            bookingId: finalBookingId,
          },
        });
      } catch (emailError) {
      }

      setIsSubmitted(true);
      toast({ title: "Request Sent!", description: "Waiting for admin confirmation." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "An unknown error occurred";
      toast({ title: "Booking failed", description: message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return selectedService !== null;
      case 2: return selectedCenter !== null;
      case 3: return selectedDate !== undefined;
      case 4: return selectedTime !== null;
      case 5: return !!(formData.name && formData.phone && formData.email);
      case 6: return acceptedTerms;
      default: return false;
    }
  };

  if (isSubmitted) {
    return (
      <Layout>
        <section className="py-16 sm:py-20 md:py-28 min-h-[70vh] flex items-center print:py-0 print:min-h-0">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <Card className="max-w-lg mx-auto text-center border-0 shadow-2xl print:shadow-none print:border-0 print:max-w-none">
              <CardContent className="py-10 sm:py-12 print:p-0">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-6 shadow-lg print:hidden">
                  <Check className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 print:hidden">
                  Request Received! ⏳
                </h2>
                <p className="text-muted-foreground mb-8 print:hidden">
                  Your booking request has been sent. You will receive a notification once confirmed.
                </p>

                {/* Premium Receipt - Visible on Screen & Print */}
                <div id="receipt-content" className="relative bg-white text-black p-5 sm:p-8 max-w-2xl mx-auto rounded-xl shadow-lg border border-gray-200 text-left mt-6 mb-8 print:shadow-none print:border-none print:mb-0 print:rounded-none">
                  {/* Decorative Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 border-b pb-6 gap-4">
                    <div className="flex items-center gap-3">
                      <img src={logo} alt="ChillThrive Logo" className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-lg" />
                      <div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">ChillThrive</h1>
                        <p className="text-[10px] sm:text-xs text-gray-500 uppercase tracking-widest">Recovery & Wellness</p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right w-full sm:w-auto flex flex-row sm:block justify-between items-end">
                      <h2 className="text-2xl sm:text-3xl font-light text-gray-400">RECEIPT</h2>
                      <p className="text-xs sm:text-sm font-mono text-gray-600 mt-1 sm:ml-0 ml-2">#{bookingId.slice(0, 8).toUpperCase()}</p>
                    </div>

                    {/* Stamp */}
                    <div className="receipt-stamp top-[60%] left-[50%] -translate-x-1/2 -translate-y-1/2 text-amber-500/30">
                      <span className="stamp-label">ChillThrive Official Recovery</span>
                      <span className="stamp-text">PAYING AT VENUE</span>
                    </div>
                  </div>

                  {/* Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8 print:grid-cols-2">
                    <div>
                      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Billed To</h3>
                      <p className="font-bold text-base sm:text-lg">{formData.name}</p>
                      <p className="text-sm text-gray-600 break-all">{formData.email}</p>
                      <p className="text-sm text-gray-600">t: ({formatPhoneNumber(formData.phone)})</p>
                    </div>
                    <div className="sm:text-right">
                      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Session Details</h3>
                      <p className="text-sm"><span className="font-semibold">Date:</span> {selectedDate && format(selectedDate, "MMMM dd, yyyy")}</p>
                      <p className="text-sm"><span className="font-semibold">Time:</span> {selectedTime}</p>
                      <div className="mt-2 inline-block border-2 border-orange-500 text-orange-600 font-bold px-3 py-1 rounded-sm transform -rotate-1 sm:-rotate-2 text-xs sm:text-sm">
                        PAY AT VENUE
                      </div>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="mb-8 overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[300px]">
                      <thead>
                        <tr className="border-b-2 border-black">
                          <th className="py-2 text-xs uppercase tracking-wider font-bold whitespace-nowrap">Service Description</th>
                          <th className="py-2 text-xs uppercase tracking-wider font-bold text-right whitespace-nowrap">Duration</th>
                          <th className="py-2 text-xs uppercase tracking-wider font-bold text-right whitespace-nowrap">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-gray-100">
                          <td className="py-4 font-medium">{selectedServiceData?.name}</td>
                          <td className="py-4 text-right text-gray-600">{selectedServiceData?.duration}</td>
                          <td className="py-4 text-right font-mono">₹{selectedServiceData?.price?.toFixed(2)}</td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={2} className="pt-4 text-right font-bold">Total</td>
                          <td className="pt-4 text-right font-bold text-xl">₹{selectedServiceData?.price?.toFixed(2)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Footer */}
                  <div className="border-t pt-6 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-4 print:flex-row print:items-end">
                    <div className="text-xs text-gray-500">
                      <p className="font-bold mb-1">{selectedCenterData?.name || "ChillThrive Wellness Center"}</p>
                      <p>{selectedCenterData?.address || "At Samavesh, Auqa Therapy Centre, Plot no - 3, SD jain school lane, Piplod, Surat, Gujarat 395007"}</p>
                      <p>{selectedCenterData?.email || "support@chillthrive.com"} | {selectedCenterData?.phone || "+91 92270 25160"}</p>
                    </div>

                    {/* QR Code Placeholder */}
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gray-100 border border-gray-200 flex items-center justify-center mb-1">
                        <Sparkles className="w-8 h-8 text-gray-300" />
                      </div>
                      <p className="text-[10px] text-gray-400">SCAN TO VERIFY</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 print:hidden">
                  <Button onClick={handleDownloadReceipt} className="w-full gap-2" variant="outline">
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 group-hover:translate-x-1 transition-transform" /> Download Receipt
                    </span>
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Please arrive 10 minutes before your scheduled time.
                    Payment can be made at the venue.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* OFF-SCREEN RECEIPT GENERATOR - FORCED A4 DIMENSIONS */}
            <div id="receipt-for-pdf" className="fixed top-0 left-[-9999px] w-[794px] min-h-[1123px] bg-white text-black p-12 font-sans z-[-1] flex flex-col relative overflow-hidden">
              {/* Header */}
              <div className="flex justify-between items-start mb-8 border-b pb-6">
                <div className="flex items-center gap-4">
                  <img src={logo} alt="ChillThrive Logo" className="w-20 h-20 object-contain rounded-lg shadow-sm" />
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">ChillThrive</h1>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-[0.2em] mt-1">Recovery & Wellness</p>
                  </div>
                </div>
                <div className="text-right">
                  <h2 className="text-4xl font-light text-gray-300 tracking-wide">RECEIPT</h2>
                  <p className="text-base font-mono text-gray-500 mt-1 font-bold">#{bookingId.slice(0, 8).toUpperCase()}</p>
                </div>
              </div>

              {/* Premium Stamp - Centered globally in the A4 page */}
              <div className="receipt-stamp top-[55%] left-[50%] -translate-x-1/2 -translate-y-1/2 text-amber-500/30">
                <span className="stamp-label">ChillThrive Official Recovery</span>
                <span className="stamp-text">PAYING AT VENUE</span>
              </div>

              {/* Info Grid - FORCED DESKTOP LAYOUT */}
              <div className="grid grid-cols-2 gap-10 mb-8">
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Billed To</h3>
                  <p className="font-bold text-xl mb-1 text-gray-900">{formData.name}</p>
                  <p className="text-base text-gray-600 mb-1 break-words max-w-[350px]">{formData.email}</p>
                  <p className="text-base text-gray-600">Ph: {formatPhoneNumber(formData.phone)}</p>
                </div>
                <div className="text-right">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Session Details</h3>
                  <p className="text-base mb-1 text-gray-700"><span className="font-semibold text-gray-900">Date:</span> {selectedDate && format(selectedDate, "MMMM dd, yyyy")}</p>
                  <p className="text-base mb-3 text-gray-700"><span className="font-semibold text-gray-900">Time:</span> {selectedTime}</p>

                  <div className="text-xs text-gray-400 mb-2 space-y-1 font-mono border-l-2 pl-2 border-gray-100">
                    <p>Generated: {format(new Date(), "PPpp")}</p>
                    <p>IP: {userIp || "Recorded"}</p>
                    <p>Status: <span className="text-orange-500 font-bold tracking-wide">PENDING APPROVAL</span></p>
                  </div>

                  <div className="mt-1 inline-block border-2 border-orange-500 text-orange-600 font-bold px-3 py-1.5 rounded transform -rotate-2 text-xs uppercase tracking-wider">
                    Payment Pending (Venue)
                  </div>
                </div>
              </div>

              {/* Line Items - NO OVERFLOW */}
              <div className="mb-8">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-black">
                      <th className="py-2 text-xs uppercase tracking-wider font-bold text-gray-500">Service Description</th>
                      <th className="py-2 text-xs uppercase tracking-wider font-bold text-right text-gray-500">Duration</th>
                      <th className="py-2 text-xs uppercase tracking-wider font-bold text-right text-gray-500">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-100">
                      <td className="py-4 font-medium text-lg text-gray-900">{selectedServiceData?.name}</td>
                      <td className="py-4 text-right text-gray-600 text-lg">{selectedServiceData?.duration}</td>
                      <td className="py-4 text-right font-mono text-lg font-bold text-gray-900">₹{selectedServiceData?.price?.toFixed(2)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} className="pt-6 text-right font-bold text-lg text-gray-900">Total Due</td>
                      <td className="pt-6 text-right font-bold text-2xl text-primary">₹{selectedServiceData?.price?.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Footer - FORCED ROW */}
              <div className="mt-auto border-t-2 border-gray-100 pt-6 flex justify-between items-end">
                <div className="text-xs text-gray-500 leading-relaxed">
                  <p className="font-bold text-gray-900">{selectedCenterData?.name || "ChillThrive Recovery & Wellness Center"}</p>
                  <p>{selectedCenterData?.address || "At Samavesh, Auqa Therapy Centre, Plot no - 3, SD jain school lane, Piplod, Surat, Gujarat 395007"}</p>
                  <p>{selectedCenterData?.email || "hello@chillthrive.com"} | {selectedCenterData?.phone || "+91 92270 25160"}</p>
                </div>

                <div className="text-center opacity-80">
                  <div className="w-16 h-16 bg-gray-50 border border-gray-200 flex items-center justify-center mb-2 rounded-lg mx-auto">
                    <Sparkles className="w-6 h-6 text-gray-300" />
                  </div>
                  <p className="text-[10px] text-gray-400 font-mono tracking-widest">SCAN TO VERIFY</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <>
      <Layout>
        {/* Hero */}
        <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-b from-primary/5 to-background print:hidden">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary font-medium text-xs uppercase tracking-wider mb-4">
                <CalendarIcon className="w-3.5 h-3.5" />
                Book Your Session
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4">
                Reserve Your Spot
              </h1>
              <p className="text-muted-foreground text-base sm:text-lg">
                Book your transformative wellness experience in just a few steps.
              </p>
            </div>
          </div>
        </section>

        {/* Booking Steps */}
        <section className="py-8 sm:py-12 print:hidden">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            {/* Progress */}
            <div className="flex items-center justify-center mb-8 sm:mb-12 max-w-5xl mx-auto overflow-x-auto py-2 px-1 scrollbar-hide">
              {steps.map((s, index) => (
                <div key={s.num} className="flex items-center flex-shrink-0">
                  <div className="flex flex-col items-center">
                    <div className={cn(
                      "w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center font-semibold transition-all",
                      step >= s.num
                        ? "bg-primary text-primary-foreground shadow-lg"
                        : "bg-muted text-muted-foreground"
                    )}>
                      {step > s.num ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <s.icon className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </div>
                    <span className={cn(
                      "text-[10px] sm:text-xs mt-1 sm:mt-2 font-medium block",
                      step >= s.num ? "text-primary" : "text-muted-foreground"
                    )}>
                      {s.label}
                    </span>
                  </div>
                  {
                    index < 4 && (
                      <div className={cn(
                        "w-6 sm:w-16 md:w-24 h-0.5 sm:h-1 mx-1 sm:mx-3 rounded-full transition-colors",
                        step > s.num ? "bg-primary" : "bg-muted"
                      )} />
                    )}
                </div>
              ))}
            </div>

            <Card className="max-w-4xl mx-auto border-0 shadow-xl overflow-visible">
              <CardHeader className="pb-2">
                <CardTitle className="text-center text-xl sm:text-2xl">
                  {step === 1 && "Select Your Service"}
                  {step === 2 && "Choose Your Center"}
                  {step === 3 && "Choose Your Date"}
                  {step === 4 && "Pick a Time Slot"}
                  {step === 5 && "Enter Your Details"}
                  {step === 6 && "Review & Confirm"}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 md:p-8 overflow-visible">
                {/* Step 1: Service Selection */}
                {step === 1 && (
                  isDataLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="p-5 rounded-xl border-2 border-border/50 space-y-3">
                          <Skeleton className="h-12 w-12 rounded-xl" />
                          <Skeleton className="h-5 w-3/4 rounded" />
                          <Skeleton className="h-4 w-1/2 rounded" />
                          <Skeleton className="h-6 w-20 rounded" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {services.map((service) => {
                        const IconComponent = service.icon;
                        return (
                          <button
                            key={service.id}
                            onClick={() => setSelectedService(service.id)}
                            className={cn(
                              "p-4 sm:p-5 rounded-xl border-2 text-left transition-all hover:border-primary group",
                              selectedService === service.id
                                ? "border-primary bg-primary/5 shadow-lg"
                                : "border-border hover:shadow-md"
                            )}
                          >
                            <div className={cn(
                              "w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors",
                              selectedService === service.id ? "bg-primary text-white" : "bg-primary/10 text-primary"
                            )}>
                              <IconComponent className="w-6 h-6" />
                            </div>
                            <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">
                              {service.name}
                            </h3>
                            <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground mb-2">
                              <Clock className="w-3.5 h-3.5" />
                              {service.duration}
                            </div>
                            <div className="text-lg sm:text-xl font-bold text-primary">
                              ₹{service.price}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )
                )}


                {/* Step 2: Center Selection */}
                {step === 2 && (
                  <CenterSelection
                    centers={centers}
                    selectedCenter={selectedCenter}
                    loadingCenters={loadingCenters}
                    onSelectCenter={setSelectedCenter}
                  />
                )}

                {/* Step 3: Date Selection */}
                {step === 3 && (
                  <div
                    className="flex justify-center relative"
                    onMouseMove={(e) => {
                      // Update tooltip position relative to viewport or page
                      // Using pageX/Y allows scrolling support, clientX/Y for fixed.
                      // Let's use fixed for standard tooltip feel if we use Z-index.
                      setMousePos({ x: e.clientX, y: e.clientY });
                    }}
                  >
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => {
                        if (!date) {
                          setSelectedDate(undefined);
                          return;
                        }
                        const str = format(date, "yyyy-MM-dd");
                        if (!blockedDatesSet.has(str)) {
                          setSelectedDate(date);
                        }
                      }}
                      disabled={(date) => {
                        return (
                          date < new Date(new Date().setHours(0, 0, 0, 0)) ||
                          date.getDay() === 0
                        );
                      }}
                      modifiers={{
                        blocked: (date) => blockedDatesSet.has(format(date, "yyyy-MM-dd"))
                      }}
                      modifiersClassNames={{
                        blocked: "opacity-50 text-destructive line-through decoration-destructive cursor-not-allowed hover:opacity-100 hover:bg-destructive/10"
                      }}
                      className="rounded-xl border shadow-sm"
                      onDayMouseEnter={(date) => {
                        const str = format(date, "yyyy-MM-dd");
                        if (blockedReasonsMap.has(str)) {
                          setHoveredBlockedReason(blockedReasonsMap.get(str) || "Unavailable");
                        }
                      }}
                      onDayMouseLeave={() => setHoveredBlockedReason(null)}
                    />

                    {/* Floating Tooltip */}
                    {hoveredBlockedReason && (
                      <div
                        className="fixed z-50 px-3 py-1.5 text-xs font-semibold text-white bg-destructive rounded shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-75"
                        style={{
                          left: mousePos.x + 12, // Offset to not overlap cursor
                          top: mousePos.y + 12
                        }}
                      >
                        {hoveredBlockedReason}
                      </div>
                    )}
                  </div>
                )}

                {/* Step 4: Time Selection */}
                {step === 4 && (
                  <div className="space-y-4">
                    {loadingSlots && (
                      <div className="flex items-center justifying-center gap-2 text-primary">
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-sm font-medium">Checking availability...</span>
                      </div>
                    )}

                    {!loadingSlots && (
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3">
                        {timeSlots.map((time) => {
                          const isTaken = takenSlots.includes(time);
                          return (
                            <button
                              key={time}
                              onClick={() => !isTaken && setSelectedTime(time)}
                              disabled={isTaken}
                              className={cn(
                                "py-3 px-2 sm:px-4 rounded-xl border-2 font-medium transition-all text-sm sm:text-base relative overflow-hidden",
                                selectedTime === time
                                  ? "border-primary bg-primary text-primary-foreground shadow-lg"
                                  : isTaken
                                    ? "border-border bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                    : "border-border text-foreground hover:border-primary hover:shadow-md"
                              )}
                            >
                              {time}
                              {isTaken && (
                                <span className="absolute inset-0 flex items-center justify-center bg-background/50 text-xs font-bold text-destructive rotate-12 backdrop-blur-[1px]">
                                  FULL

                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Step 5: User Details */}
                {step === 5 && (
                  <div className="space-y-5 max-w-md mx-auto">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        Full Name
                      </Label>
                      <Input
                        id="name"
                        placeholder="Enter your name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        className={cn("h-12", errors.name && "border-destructive")}
                      />
                      {errors.name && <p className="text-destructive text-sm">{errors.name}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        Phone Number
                      </Label>
                      <div className={cn("rounded-md", errors.phone && "border-destructive ring-1 ring-destructive")}>
                        <PhoneInput
                          country={'in'}
                          value={formData.phone}
                          onChange={(phone) => setFormData({ ...formData, phone })}
                          inputClass="!w-full !h-12 !text-base !bg-background !border-input hover:!border-primary focus:!border-primary !rounded-md"
                          containerClass="!w-full"
                          buttonClass="!bg-background !border-input !rounded-l-md hover:!bg-muted/50"
                          dropdownClass="!bg-background !text-foreground"
                          specialLabel=""
                        />
                      </div>
                      {errors.phone && <p className="text-destructive text-sm">{errors.phone}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        Email Address
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                        className={cn("h-12", errors.email && "border-destructive")}
                      />
                      {errors.email && <p className="text-destructive text-sm">{errors.email}</p>}
                    </div>

                    <PaymentMethodSelection
                      paymentMethod={paymentMethod}
                      onSelectPaymentMethod={setPaymentMethod}
                    />
                  </div>
                )}

                {/* Step 6: Confirmation & Terms */}
                {step === 6 && (
                  <div className="space-y-6 max-w-lg mx-auto">
                    <div className="bg-muted/50 rounded-xl p-6 space-y-4">
                      <h4 className="font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2">
                        <FileText className="w-4 h-4" />
                        Booking Summary
                      </h4>
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Customer</span>
                          <span className="font-medium text-right">{formData.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Phone</span>
                          <span className="font-medium text-right">{formatPhoneNumber(formData.phone)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Service</span>
                          <span className="font-medium text-right text-primary">{selectedServiceData?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Center</span>
                          <span className="font-medium text-right">
                            {centers.find(c => c.id === selectedCenter)?.name || 'Not selected'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Date & Time</span>
                          <span className="font-medium text-right">
                            {selectedDate && format(selectedDate, "PPP")} at {selectedTime}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Payment Method</span>
                          <span className="font-medium text-right capitalize">
                            {paymentMethod === 'venue' ? 'Pay at Venue' : 'Pay Online'}
                          </span>
                        </div>
                      </div>
                      <div className="h-px bg-border/50 my-2" />
                      <div className="flex justify-between items-center text-lg">
                        <span className="font-medium">Total Amount</span>
                        <span className="font-bold text-primary">₹{selectedServiceData?.price}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-5 border-2 border-primary/10 rounded-xl bg-secondary/10 hover:bg-secondary/20 transition-all">
                      <Checkbox
                        id="terms"
                        checked={acceptedTerms}
                        onCheckedChange={(checked) => setAcceptedTerms(checked as boolean)}
                        className="mt-1 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground border-primary"
                      />
                      <div className="grid gap-2 leading-none">
                        <label
                          htmlFor="terms"
                          className="text-base font-semibold leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          Agree to Terms & Conditions
                        </label>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          By continuing, I confirm that I have read and agree to the <Link to="/terms" target="_blank" className="text-primary font-medium hover:underline hover:text-primary/80">Terms of Service</Link>, <Link to="/privacy" target="_blank" className="text-primary font-medium hover:underline hover:text-primary/80">Privacy Policy</Link>, and cancellation policy of ChillThrive.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex justify-between mt-6 sm:mt-8 gap-4">
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    disabled={step === 1}
                    className="h-11 sm:h-12"
                  >
                    <span className="flex items-center gap-2">
                      <ArrowLeft className="mr-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      Back
                    </span>
                  </Button>

                  {step < 6 ? (
                    <Button onClick={handleNext} disabled={!canProceed()} className="h-11 sm:h-12">
                      <span className="flex items-center gap-2">
                        Next
                        <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </Button>
                  ) : (
                    <Button onClick={handleSubmit} disabled={!canProceed() || isLoading} className="h-11 sm:h-12">
                      <span className="flex items-center gap-2">
                        {isLoading ? "Confirming..." : "Confirm Booking"}
                        <Check className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
        <style>{`
@media print {
  /* Hide the main layout elements */
  nav, footer, header, .site - header, .site - footer {
    display: none!important;
  }

  /* Hide everything by default using visibility to avoid layout shifting (though we overlay anyway) */
  body * {
    visibility: hidden;
  }

  /* Reset visibility for the receipt and its children */
  #receipt - content, #receipt - content * {
    visibility: visible!important;
  }

  /* Position the receipt to take over the page */
  #receipt - content {
    display: block!important;
    position: fixed!important; /* Fixed ensures it's relative to viewport */
    left: 0!important;
    top: 0!important;
    width: 100vw!important;
    height: 100vh!important;
    margin: 0!important;
    padding: 40px!important; /* Premium margins */
    border: none!important;
    background: white!important;
    z - index: 2147483647!important; /* Max z-index */
    overflow: visible!important;
  }

  /* Ensure text contrasts are perfect for print */
  #receipt - content {
    color: black!important;
    -webkit - print - color - adjust: exact!important;
    print - color - adjust: exact!important;
  }

  /* Helper for flex layouts */
  #receipt - content.flex {
    display: flex!important;
  }
  #receipt - content.grid {
    display: grid!important;
  }
}
`}</style>
      </Layout >
    </>
  );
};

export default BookingPage;
