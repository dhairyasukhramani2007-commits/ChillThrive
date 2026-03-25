
import { useState, useEffect, useRef } from "react";
import { Calendar, MapPin, ArrowRight, Bell, Clock, Share2, Users, CreditCard, CheckCircle2, User, Mail, Phone, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { supabase } from "@/integrations/supabase/client";
import { callSecureAction } from "@/lib/secure-api";
import { format, isAfter } from "date-fns";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";

interface Event {
    id: string;
    title: string;
    description: string | null;
    event_date: string | null;
    location: string | null;
    image_url: string | null;
    is_visible: boolean | null;
    category: string;
    capacity: number;
    registered_count: number;
    status: string;
    price: number;
    benefits: string | null;
    organizer_name: string | null;
    organizer_description: string | null;
}

export function EventsSection() {
    const [events, setEvents] = useState<Event[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(false);
    const [joiningId, setJoiningId] = useState<string | null>(null);
    const [userRegistrations, setUserRegistrations] = useState<Record<string, string>>({});
    const sectionRef = useRef<HTMLElement>(null);
    const { user } = useAuth();

    // Registration Dialog State
    const [regDialogOpen, setRegDialogOpen] = useState(false);
    const [eventPreviewOpen, setEventPreviewOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [regForm, setRegForm] = useState({ fullName: "", email: "", phone: "" });
    const [missingFields, setMissingFields] = useState({ fullName: true, email: true, phone: true });
    const [regStep, setRegStep] = useState<"info" | "payment" | "success">("info");

    useEffect(() => {
        fetchEvents();
        if (user) {
            fetchUserRegistrations();
        } else {
            setUserRegistrations({});
        }

        // REAL-TIME: Optimized with debouncing
        let debounceTimer: NodeJS.Timeout;
        const debouncedFetch = (callback: () => void) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(callback, 300);
        };

        const channel = supabase
            .channel('events_realtime_home_optimized')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'events' },
                () => debouncedFetch(() => fetchEvents()))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'event_registrations' },
                () => debouncedFetch(() => {
                    fetchEvents();
                    if (user) fetchUserRegistrations();
                }))
            .subscribe();

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                }
            },
            { threshold: 0.1 }
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => {
            observer.disconnect();
            clearTimeout(debounceTimer);
            supabase.removeChannel(channel);
        };
    }, [user]);

    const fetchEvents = async () => {
        try {
            const { data, error } = await supabase
                .from("events")
                .select("*")
                .eq("is_visible", true)
                .order("event_date", { ascending: true })
                .limit(3);

            if (error) throw error;
            setEvents((data as any) || []);
        } catch (error) {
            console.error("Error fetching events:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchUserRegistrations = async () => {
        if (!user) return;
        try {
            const res = await callSecureAction('manage_events', {
                operation: 'fetch_my_registrations'
            });
            if (res && Array.isArray(res)) {
                // Map event ID to status
                const statusMap: Record<string, string> = {};
                res.forEach(r => {
                    statusMap[r.event_id] = r.status;
                });
                setUserRegistrations(statusMap);

                // Sync localStorage for consistency (optional but helps)
                if (typeof window !== 'undefined') {
                    localStorage.setItem("ct_event_reg_status", JSON.stringify(statusMap));
                }
            }
        } catch (error) {
            console.error("Error fetching registrations:", error);
        }
    };

    const getRegistrationStatus = (eventId: string) => {
        if (user) {
            return userRegistrations[eventId];
        }
        if (typeof window === 'undefined') return undefined;
        const statusMap = JSON.parse(localStorage.getItem("ct_event_reg_status") || "{}");
        return statusMap[eventId];
    };

    const hasJoinedEvent = (eventId: string) => {
        const status = getRegistrationStatus(eventId);
        return status === 'joined' || status === 'completed';
    };

    const isBlockedEvent = (eventId: string) => {
        return getRegistrationStatus(eventId) === 'cancelled';
    };

    const markEventAsJoined = (eventId: string) => {
        if (typeof window === 'undefined') return;
        const statusMap = JSON.parse(localStorage.getItem("ct_event_reg_status") || "{}");
        statusMap[eventId] = 'joined';
        localStorage.setItem("ct_event_reg_status", JSON.stringify(statusMap));
    };

    const openRegistration = async (event: Event) => {
        if (hasJoinedEvent(event.id)) {
            toast.info("You already have a spot for this event!");
            return;
        }

        setSelectedEvent(event);
        setEventPreviewOpen(true);
    };

    const proceedToRegistration = async () => {
        if (!selectedEvent) return;

        setEventPreviewOpen(false);

        let initialForm = { fullName: "", email: "", phone: "" };

        // 1. Fetch from Auth metadata first
        if (user) {
            initialForm = {
                fullName: user.displayName || "",
                email: user.email || "",
                phone: ""
            };

            // 2. Fetch from Supabase Profile for updated Phone/Name
            try {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name, phone')
                    .eq('email', user.email)
                    .maybeSingle();

                if (profile) {
                    if (profile.full_name) initialForm.fullName = profile.full_name;
                    if (profile.phone) initialForm.phone = profile.phone;
                }
            } catch (err) {
                console.error("Profile fetch error:", err);
            }
        }

        setRegForm(initialForm);
        const missing = {
            fullName: !initialForm.fullName,
            email: !initialForm.email,
            phone: !initialForm.phone
        };
        setMissingFields(missing);

        // Logic: If all details are present, skip to payment or success
        if (!missing.fullName && !missing.email && !missing.phone) {
            setRegStep(selectedEvent?.price && selectedEvent.price > 0 ? "payment" : "info");
        } else {
            setRegStep("info");
        }

        setRegDialogOpen(true);
    };

    const validateEmail = (email: string) => {
        return String(email)
            .toLowerCase()
            .match(
                /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
            );
    };

    const handleContinueToPayment = () => {
        if (!regForm.fullName.trim()) {
            toast.error("Please enter your full name");
            return;
        }

        if (!regForm.email.trim() || !validateEmail(regForm.email)) {
            toast.error("Please enter a valid email address");
            return;
        }

        if (!regForm.phone || regForm.phone.length < 8) {
            toast.error("Please enter a valid phone number");
            return;
        }

        if (selectedEvent?.price && selectedEvent.price > 0) {
            setRegStep("payment");
        } else {
            completeRegistration();
        }
    };

    const completeRegistration = async () => {
        if (!selectedEvent) return;

        setJoiningId(selectedEvent.id);
        try {
            if (!user) {
                toast.error("Login Required", {
                    description: "Please login to secure your spot at this event."
                });
                setRegDialogOpen(false);
                return;
            }

            // 1. Automatically sync profile details if they were missing
            // This satisfies the backend requirement for a phone number on the profile
            await callSecureAction('sync_profile', {
                fullName: regForm.fullName,
                phone: regForm.phone
            });

            // 2. Proceed with joining the event
            const res = await callSecureAction('manage_events', {
                operation: 'join',
                filter: { id: selectedEvent.id },
                tableData: {
                    email: user.email,
                    full_name: regForm.fullName,
                    phone: regForm.phone,
                    payment_status: selectedEvent.price > 0 ? 'paid' : 'completed',
                    payment_id: selectedEvent.price > 0 ? `EVT-${Math.random().toString(36).substr(2, 9).toUpperCase()}` : null
                }
            });

            if (res.status === 'error') {
                if (res.message === 'auth_required') {
                    toast.error("Authentication Required", { description: "Please log in to register for events." });
                    setRegDialogOpen(false);
                } else if (res.message === 'mobile_required') {
                    toast.error("Mobile Number Missing", {
                        description: "Please add your phone number in Profile settings to join this event.",
                    });
                } else {
                    toast.error(res.message || "Registration failed");
                }
                return;
            }

            if (res.status === 'warning') {
                toast.info(res.message);
                markEventAsJoined(selectedEvent.id);
                setRegDialogOpen(false);
            } else {
                setEvents(prev => prev.map(e =>
                    e.id === selectedEvent.id ? { ...e, registered_count: (e.registered_count || 0) + 1 } : e
                ));
                markEventAsJoined(selectedEvent.id);
                setUserRegistrations(prev => ({ ...prev, [selectedEvent.id]: 'joined' }));
                setRegStep("success");
            }
        } catch (error) {
            console.error("Join failed:", error);
            toast.error("Could not register. Please try again.");
        } finally {
            setJoiningId(null);
        }
    };

    const handleShare = (event: Event) => {
        const shareUrl = `${window.location.origin}/events?id=${event.id}`;
        const shareTitle = `Join me at ${event.title}!`;
        const shareText = event.description || "Discover this wellness experience at Chill Thrive.";

        if (navigator.share) {
            navigator.share({
                title: shareTitle,
                text: shareText,
                url: shareUrl,
            }).catch(() => {
                // Fallback to clipboard if share interface is cancelled or fails
                navigator.clipboard.writeText(`${shareTitle}\n\n${shareText}\n\nJoin here: ${shareUrl}`);
                toast.success("Details copied to clipboard!");
            });
        } else {
            navigator.clipboard.writeText(`${shareTitle}\n\n${shareText}\n\nJoin here: ${shareUrl}`);
            toast.success("Event link and details copied!");
        }
    };

    if (!isLoading && events.length === 0) return null;

    return (
        <section ref={sectionRef} className="py-24 sm:py-32 bg-background relative overflow-hidden">
            {/* Dynamic Background */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                    <SectionHeader
                        badge="Community & Events"
                        title="Better Together"
                        subtitle="Join our exclusive community sessions designed for recovery, connection, and transformation."
                        className="text-left mx-0 mb-0"
                    />
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex -space-x-4">
                            {[1, 2, 3, 4, 5].map(i => (
                                <div key={i} className="w-12 h-12 rounded-full border-4 border-background bg-muted overflow-hidden ring-1 ring-primary/10">
                                    <img src={`https://i.pravatar.cc/150?u=${i + 10}`} alt="user" className="w-full h-full object-cover" />
                                </div>
                            ))}
                            <div className="w-12 h-12 rounded-full border-4 border-background bg-primary flex items-center justify-center text-[10px] font-bold text-white uppercase ring-1 ring-primary/10">
                                1k+
                            </div>
                        </div>
                        <div className="grid gap-0">
                            <p className="text-sm font-bold text-foreground">Global Community</p>
                            <p className="text-xs text-muted-foreground">Members already joined</p>
                        </div>
                    </div>
                </div>

                <div className={`grid grid-cols-1 lg:grid-cols-3 gap-10 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
                    {isLoading ? (
                        [...Array(3)].map((_, i) => (
                            <div key={i} className="h-[550px] rounded-[2.5rem] bg-muted/50 animate-pulse" />
                        ))
                    ) : (
                        events.map((event) => {
                            const eventDate = event.event_date ? new Date(event.event_date) : null;
                            const isUpcoming = eventDate && isAfter(eventDate, new Date());
                            const isFull = event.capacity > 0 && event.registered_count >= event.capacity;
                            const joined = hasJoinedEvent(event.id);
                            const blocked = isBlockedEvent(event.id);

                            return (
                                <Card
                                    key={event.id}
                                    className="group relative h-[580px] rounded-[2.5rem] border-none overflow-hidden shadow-2xl hover:shadow-primary/30 transition-all duration-700 cursor-pointer hover:scale-[1.01]"
                                    onClick={() => openRegistration(event)}
                                >
                                    {/* Image Background */}
                                    <div className="absolute inset-0">
                                        <img
                                            src={event.image_url || "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=75&auto=format"}
                                            alt={event.title}
                                            loading="lazy"
                                            decoding="async"
                                            width="600"
                                            height="580"
                                            className="w-full h-full object-cover transition-transform [transition-duration:2000ms] group-hover:scale-110"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90 transition-opacity" />
                                    </div>

                                    {/* Top Content */}
                                    <div className="relative p-8 flex justify-between items-start">
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center gap-2">
                                                {isUpcoming && (
                                                    <div className="bg-primary/90 backdrop-blur-xl text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-2 shadow-lg shadow-primary/20">
                                                        <span className="relative flex h-2 w-2">
                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                                                        </span>
                                                        Live
                                                    </div>
                                                )}
                                                <Badge className="bg-white/10 backdrop-blur-xl border-white/20 text-white font-bold uppercase tracking-wider text-[9px] px-3">
                                                    {event.category}
                                                </Badge>
                                            </div>
                                            {eventDate && (
                                                <div className="bg-white/10 backdrop-blur-xl text-white border border-white/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest w-fit">
                                                    {format(eventDate, "EEEE, MMM d")}
                                                </div>
                                            )}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="rounded-full h-12 w-12 bg-white/10 backdrop-blur-xl text-white border border-white/20 hover:bg-white/20 transition-all active:scale-95"
                                            onClick={(e) => { e.stopPropagation(); handleShare(event); }}
                                        >
                                            <Share2 className="w-5 h-5" />
                                        </Button>
                                    </div>

                                    {/* Bottom Content */}
                                    <CardContent className="absolute bottom-0 left-0 right-0 p-8 text-white">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                                                <Clock className="w-4 h-4 text-primary" />
                                                <span className="text-sm font-bold opacity-90">
                                                    {eventDate ? format(eventDate, "h:mm b") : "Time TBD"}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                                                <CreditCard className="w-4 h-4 text-primary" />
                                                <span className="text-sm font-bold opacity-90">
                                                    {event.price > 0 ? `₹${event.price}` : "Free"}
                                                </span>
                                            </div>
                                        </div>

                                        <h3 className="text-4xl font-black mb-4 leading-[1.1] hover:text-primary transition-colors tracking-tight">
                                            {event.title}
                                        </h3>

                                        <p className="text-base opacity-70 mb-10 line-clamp-2 font-medium leading-relaxed max-w-[90%]">
                                            {event.description || "Join us for an incredible wellness experience at Chill Thrive."}
                                        </p>

                                        {/* Attendance Progress */}
                                        <div className="space-y-3 mb-10">
                                            <div className="flex justify-between items-end text-xs font-bold uppercase tracking-widest opacity-80">
                                                <span className="flex items-center gap-2">
                                                    <Users className="w-3 h-3 text-primary" />
                                                    {isFull ? "House Full" : `${event.registered_count} Attending`}
                                                </span>
                                                <span>{event.capacity > 0 ? `${Math.round((event.registered_count / event.capacity) * 100)}%` : "Join Now"}</span>
                                            </div>
                                            <div className="h-2 bg-white/10 rounded-full overflow-hidden border border-white/5 backdrop-blur-md">
                                                <div
                                                    className={`h-full transition-all duration-1000 ease-out ${isFull ? 'bg-red-500' : 'bg-primary'}`}
                                                    style={{ width: `${event.capacity > 0 ? Math.min((event.registered_count / event.capacity) * 100, 100) : 10}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black uppercase tracking-tighter opacity-40">Location</span>
                                                <div className="flex items-center gap-2 text-xs font-bold">
                                                    <MapPin className="w-3 h-3 text-primary" />
                                                    <span className="truncate max-w-[100px]">{event.location || "Main Center"}</span>
                                                </div>
                                            </div>

                                            <Button
                                                className={`flex rounded-2xl h-11 font-black uppercase tracking-widest shadow-2xl transition-all active:scale-95 ${!isUpcoming || isFull || joined || blocked
                                                    ? 'bg-muted/50 text-red-500 border border-white/10'
                                                    : 'bg-primary text-white hover:bg-white hover:text-black '
                                                    }`}
                                                disabled={!isUpcoming || isFull || joined || blocked || joiningId === event.id}
                                                onClick={(e) => { e.stopPropagation(); openRegistration(event); }}
                                            >
                                                <span className="flex items-center gap-2 text-sm">
                                                    {joiningId === event.id ? "Joining..." : !isUpcoming ? "Ended" : isFull ? "Full" : blocked ? "Block" : joined ? "Joined" : (
                                                        <>
                                                            <span className="max-[354px]:hidden">Secure Spot</span>
                                                            <span className="min-[355px]:hidden">Join</span>
                                                        </>
                                                    )}
                                                    {isUpcoming && !isFull && !joined && !blocked}
                                                </span>
                                            </Button>
                                        </div>
                                    </CardContent>
                                    <div className="absolute inset-0 bg-primary/20 translate-y-full group-hover:translate-y-[85%] transition-transform duration-700 pointer-events-none blur-3xl opacity-50" />
                                </Card>
                            );
                        })
                    )}
                </div>

                {/* Event Preview Dialog */}
                <Dialog open={eventPreviewOpen} onOpenChange={setEventPreviewOpen}>
                    <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-2xl bg-background border-primary/20 shadow-2xl rounded-3xl overflow-hidden p-0 gap-0">
                        <div className="max-h-[85vh] overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                            {selectedEvent && (
                                <>
                                    {/* Event Image */}
                                    {selectedEvent.image_url && (
                                        <div className="w-full h-40 sm:h-48 md:h-64 overflow-hidden relative">
                                            <img
                                                src={selectedEvent.image_url}
                                                alt={selectedEvent.title}
                                                className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                                        </div>
                                    )}

                                    <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
                                        {/* Header */}
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Badge variant="outline" className="text-primary font-bold border-primary/20 bg-primary/5 text-xs">
                                                    {selectedEvent.category}
                                                </Badge>
                                                {selectedEvent.price === 0 && (
                                                    <Badge variant="outline" className="text-green-600 font-bold border-green-600/20 bg-green-600/5 text-xs">
                                                        Free Event
                                                    </Badge>
                                                )}
                                            </div>
                                            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-foreground break-words">
                                                {selectedEvent.title}
                                            </h2>
                                        </div>

                                        {/* Description */}
                                        {selectedEvent.description && (
                                            <div className="space-y-2">
                                                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-muted-foreground">
                                                    About This Event
                                                </h3>
                                                <p className="text-sm sm:text-base text-foreground/80 leading-relaxed whitespace-pre-wrap break-words">
                                                    {selectedEvent.description}
                                                </p>
                                            </div>
                                        )}

                                        {/* Event Details Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                            {/* Date */}
                                            {selectedEvent.event_date && (
                                                <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/30 rounded-xl sm:rounded-2xl border border-border/50">
                                                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                            Event Date
                                                        </p>
                                                        <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                                                            {format(new Date(selectedEvent.event_date), "MMMM d, yyyy")}
                                                        </p>
                                                        <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                                                            {format(new Date(selectedEvent.event_date), "EEEE")}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Location */}
                                            {selectedEvent.location && (
                                                <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/30 rounded-xl sm:rounded-2xl border border-border/50">
                                                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                            Location
                                                        </p>
                                                        <p className="text-xs sm:text-sm font-bold text-foreground break-words">
                                                            {selectedEvent.location}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Price */}
                                            <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/30 rounded-xl sm:rounded-2xl border border-border/50">
                                                <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                        Investment
                                                    </p>
                                                    <p className="text-base sm:text-lg font-black text-primary">
                                                        {selectedEvent.price > 0 ? `₹${selectedEvent.price}` : "Free Experience"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Capacity */}
                                            <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/30 rounded-xl sm:rounded-2xl border border-border/50">
                                                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                        Spots Available
                                                    </p>
                                                    <p className="text-xs sm:text-sm font-bold text-foreground">
                                                        {selectedEvent.capacity - (selectedEvent.registered_count || 0)} / {selectedEvent.capacity}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Benefits Section */}
                                        {selectedEvent.benefits && (
                                            <div className="space-y-3 p-4 sm:p-5 bg-primary/5 rounded-xl sm:rounded-2xl border border-primary/10">
                                                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                                                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                                                    What You'll Get
                                                </h3>
                                                <ul className="space-y-2 text-xs sm:text-sm text-foreground/80">
                                                    {selectedEvent.benefits.split('\n').filter(b => b.trim()).map((benefit, idx) => (
                                                        <li key={idx} className="flex items-start gap-2">
                                                            <span className="text-primary mt-0.5 flex-shrink-0">•</span>
                                                            <span className="break-words">{benefit.trim()}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {/* Organizer */}
                                        <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl sm:rounded-2xl border border-border/50">
                                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                                                    Organized By
                                                </p>
                                                <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                                                    {selectedEvent.organizer_name || "Chill Thrive Wellness Center"}
                                                </p>
                                                <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                                                    {selectedEvent.organizer_description || "Trusted wellness experts in Surat"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2 sm:pt-4">
                                            <Button
                                                variant="outline"
                                                className="flex-1 h-12 sm:h-14 rounded-xl sm:rounded-2xl font-bold text-sm"
                                                onClick={() => setEventPreviewOpen(false)}
                                            >
                                                Maybe Later
                                            </Button>
                                            <Button
                                                className="flex-1 h-12 sm:h-14 rounded-xl sm:rounded-2xl font-black bg-primary text-white shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all text-sm"
                                                onClick={proceedToRegistration}
                                            >
                                                <span className="flex items-center gap-2">
                                                    Secure My Spot
                                                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                                                </span>
                                            </Button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Registration Dialog */}
                <Dialog open={regDialogOpen} onOpenChange={setRegDialogOpen}>
                    <DialogContent className="w-[95vw] sm:max-w-md bg-background border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden p-0 gap-0">
                        <div className="max-h-[85vh] overflow-y-auto no-scrollbar scroll-smooth">
                            <div className="p-6 sm:p-8 pb-12 sm:pb-16">
                                {regStep === "info" && (
                                    <>
                                        <DialogHeader className="mb-6">
                                            <DialogTitle className="text-2xl font-black tracking-tight text-primary">Secure Your Spot</DialogTitle>
                                            <DialogDescription className="font-medium text-muted-foreground/80 pt-1">
                                                {user ? "Confirm your details to join " : "Tell us who we are saving a spot for at "} <strong>{selectedEvent?.title}</strong>.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-6">
                                            {(missingFields.fullName || !user) && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="reg-name" className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/50 flex items-center gap-2">
                                                        <User className="w-3 h-3 text-primary" /> Full Name
                                                    </Label>
                                                    <Input
                                                        id="reg-name"
                                                        className="rounded-2xl border-muted bg-muted/30 focus:ring-primary h-14 text-foreground font-bold px-5"
                                                        value={regForm.fullName}
                                                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                                                        placeholder="Enter your full name"
                                                    />
                                                </div>
                                            )}

                                            {(missingFields.email || !user) && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="reg-email" className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/50 flex items-center gap-2">
                                                        <Mail className="w-3 h-3 text-primary" /> Email Address
                                                    </Label>
                                                    <Input
                                                        id="reg-email"
                                                        type="email"
                                                        className="rounded-2xl border-muted bg-muted/30 focus:ring-primary h-14 text-foreground font-bold px-5"
                                                        value={regForm.email}
                                                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                                                        placeholder="name@example.com"
                                                    />
                                                </div>
                                            )}

                                            {(missingFields.phone || !user) && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="reg-phone" className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/50 flex items-center gap-2">
                                                        <Phone className="w-3 h-3 text-primary" /> Phone Number
                                                    </Label>
                                                    <div className="phone-input-container">
                                                        <PhoneInput
                                                            country={'in'}
                                                            value={regForm.phone}
                                                            onChange={(phone) => setRegForm({ ...regForm, phone })}
                                                            containerClass="!w-full"
                                                            inputClass="!w-full !h-14 !rounded-2xl !border-muted !bg-muted/30 !text-foreground !font-bold !px-12 !border"
                                                            buttonClass="!border-none !bg-transparent !rounded-l-2xl"
                                                            dropdownClass="!bg-background !text-foreground !border-muted/20"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {user && (!missingFields.fullName || !missingFields.email || !missingFields.phone) && (
                                                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2 mb-3">
                                                        <ShieldCheck className="w-3 h-3" /> Profile Details
                                                    </p>
                                                    <div className="space-y-2 text-xs font-bold uppercase tracking-tight">
                                                        {!missingFields.fullName && (
                                                            <p className="flex justify-between items-center"><span className="opacity-40">Name</span> <span className="text-foreground">{regForm.fullName}</span></p>
                                                        )}
                                                        {!missingFields.email && (
                                                            <p className="flex justify-between items-center"><span className="opacity-40">Email</span> <span className="text-foreground lowercase">{regForm.email}</span></p>
                                                        )}
                                                        {!missingFields.phone && (
                                                            <p className="flex justify-between items-center"><span className="opacity-40">Phone</span> <span className="text-foreground">{regForm.phone}</span></p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <DialogFooter className="mt-8">
                                            <Button className="w-full rounded-2xl h-16 font-black uppercase tracking-widest bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 text-white transition-all hover:-translate-y-1 active:scale-95" onClick={handleContinueToPayment}>
                                                {selectedEvent?.price && selectedEvent.price > 0 ? "Continue to Payment" : "Confirm Spot"}
                                            </Button>
                                        </DialogFooter>
                                    </>
                                )}

                                {regStep === "payment" && (
                                    <>
                                        <DialogHeader className="mb-6 text-center">
                                            <DialogTitle className="text-2xl font-black text-primary">Complete Payment</DialogTitle>
                                            <DialogDescription className="font-medium text-muted-foreground/80">
                                                Unlock your recovery experience.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="py-8 text-center space-y-8">
                                            <div className="bg-primary/5 p-8 rounded-[2rem] border-2 border-primary/10 inline-block w-full shadow-inner">
                                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/40 mb-2">Total Amount</p>
                                                <p className="text-5xl font-black text-primary">₹{selectedEvent?.price}</p>
                                            </div>
                                            <div className="grid gap-4">
                                                <Button className="w-full h-16 rounded-2xl font-black tracking-widest bg-primary text-white shadow-2xl shadow-primary/30 hover:shadow-primary/40 transition-all hover:-translate-y-1 active:scale-95" onClick={completeRegistration} disabled={joiningId !== null}>
                                                    <span className="flex items-center gap-2">
                                                        <CreditCard className="w-6 h-6 mr-3" />
                                                        {joiningId ? "Verifying..." : "PAY NOW"}
                                                    </span>
                                                </Button>
                                                <div className="flex items-center justify-center gap-2 text-muted-foreground opacity-60">
                                                    <span className="flex items-center gap-2">
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        <p className="text-[10px] font-bold tracking-tight uppercase">Secure payment • SSL Encrypted</p>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {regStep === "success" && (
                                    <div className="py-12 text-center space-y-8">
                                        <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-green-200 animate-in zoom-in duration-700">
                                            <CheckCircle2 className="w-12 h-12 text-white" />
                                        </div>
                                        <div className="space-y-4">
                                            <h3 className="text-3xl font-black text-primary uppercase tracking-tight">You're In!</h3>
                                            <p className="text-muted-foreground font-bold leading-relaxed px-2">
                                                We've sent a confirmation to <span className="text-foreground">{regForm.email}</span>. See you at <span className="text-primary">{selectedEvent?.title}</span>!
                                            </p>
                                        </div>
                                        <Button className="w-full rounded-2xl h-16 font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-200 transition-all" onClick={() => setRegDialogOpen(false)}>Done</Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
                <div className="mt-20 flex flex-col items-center gap-8">
                    <Button
                        asChild size="lg"
                        className="rounded-2xl h-14 text-lg lg:px-5 shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group overflow-hidden relative bg-primary hover:bg-primary/90 border-0"
                    >
                        <Link to="/events">
                            <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,25%,rgba(255,255,255,0.3),50%,transparent)] translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                            <span className="relative font-bold tracking-wide whitespace-nowrap">
                                <span className="flex items-center gap-2">
                                    Explore All Events
                                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                </span>
                            </span>
                        </Link>
                    </Button>
                </div>
            </div >
        </section >
    );
}
