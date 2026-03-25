
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Calendar as CalendarIcon, MapPin, Clock, CreditCard, Share2, Users, Search, Filter, ArrowRight, User, Mail, Phone, ShieldCheck, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { callSecureAction } from "@/lib/secure-api";
import { format, isAfter } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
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

const CATEGORIES = ["All", "Workshop", "Social", "Recovery", "Community", "Special"];

const Events = () => {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [searchParams] = useSearchParams();
    const targetEventId = searchParams.get("id");
    const [userRegistrations, setUserRegistrations] = useState<Record<string, string>>({});
    const [joiningId, setJoiningId] = useState<string | null>(null);
    const { user } = useAuth();

    // Registration Dialog State
    const [regDialogOpen, setRegDialogOpen] = useState(false);
    const [eventPreviewOpen, setEventPreviewOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [regForm, setRegForm] = useState({ fullName: "", email: "", phone: "" });
    const [missingFields, setMissingFields] = useState({ fullName: true, email: true, phone: true });
    const [regStep, setRegStep] = useState<"info" | "payment" | "success" | "preview">("info");

    useEffect(() => {
        fetchEvents();
        if (user) {
            fetchUserRegistrations();
        } else {
            setUserRegistrations({});
        }

        // REAL-TIME: Optimized single channel with debouncing
        let debounceTimer: NodeJS.Timeout;
        const debouncedFetch = (callback: () => void) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(callback, 300); // 300ms debounce
        };

        const channel = supabase
            .channel('events_realtime_optimized')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'events' },
                () => debouncedFetch(() => fetchEvents())
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'event_registrations' },
                () => debouncedFetch(() => {
                    if (user) fetchUserRegistrations();
                    fetchEvents();
                })
            )
            .subscribe();

        return () => {
            clearTimeout(debounceTimer);
            supabase.removeChannel(channel);
        };
    }, [user]);

    // Handle Deep-linking Scroll & Highlight
    useEffect(() => {
        if (targetEventId && !loading && events.length > 0) {
            const timer = setTimeout(() => {
                const element = document.getElementById(`event-${targetEventId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Visual pulse effect could be added here
                }
            }, 800);
            return () => clearTimeout(timer);
        }
    }, [targetEventId, loading, events.length]);

    const fetchEvents = async () => {
        try {
            const { data, error } = await supabase
                .from("events")
                .select("*")
                .eq("is_visible", true)
                .order("event_date", { ascending: true });

            if (error) throw error;
            setEvents((data as any) || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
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

                // Sync localStorage for consistency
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
            toast.info("You already have a spot!");
            return;
        }

        setSelectedEvent(event);
        setEventPreviewOpen(true);
    };

    const proceedToRegistration = async () => {
        if (!selectedEvent) return;

        setEventPreviewOpen(false);

        const initialForm = { fullName: user?.displayName || "", email: user?.email || "", phone: "" };

        if (user) {
            try {
                const { data: profile } = await supabase.from('profiles').select('full_name, phone').eq('email', user.email).maybeSingle();
                if (profile) {
                    if (profile.full_name) initialForm.fullName = profile.full_name;
                    if (profile.phone) initialForm.phone = profile.phone;
                }
            } catch (err) { console.error(err); }
        }

        setRegForm(initialForm);
        setMissingFields({ fullName: !initialForm.fullName, email: !initialForm.email, phone: !initialForm.phone });
        setRegStep(!initialForm.fullName || !initialForm.email || !initialForm.phone ? "info" : "payment");
        setRegDialogOpen(true);
    };

    const handleContinueToPayment = () => {
        if (!regForm.fullName.trim() || !regForm.email.trim() || !regForm.phone || regForm.phone.length < 8) {
            return toast.error("Please fill all details correctly");
        }
        if (selectedEvent?.price && selectedEvent.price > 0) setRegStep("payment");
        else completeRegistration();
    };

    const completeRegistration = async () => {
        if (!selectedEvent || !user) return;
        setJoiningId(selectedEvent.id);
        try {
            await callSecureAction('sync_profile', { fullName: regForm.fullName, phone: regForm.phone });
            const res = await callSecureAction('manage_events', {
                operation: 'join',
                filter: { id: selectedEvent.id },
                tableData: {
                    email: user.email,
                    payment_status: selectedEvent.price > 0 ? 'paid' : 'completed',
                    payment_id: selectedEvent.price > 0 ? `EVT-${Math.random().toString(36).substr(2, 9).toUpperCase()}` : null
                }
            });

            if (res.status === 'success' || res.status === 'warning') {
                setEvents(prev => prev.map(e =>
                    e.id === selectedEvent.id ? { ...e, registered_count: (e.registered_count || 0) + 1 } : e
                ));
                markEventAsJoined(selectedEvent.id);
                setUserRegistrations(prev => ({ ...prev, [selectedEvent.id]: 'joined' }));
                setRegStep("success");
            } else {
                toast.error(res.message || "Registration failed");
            }
        } catch (error) { toast.error("Connection error"); }
        finally { setJoiningId(null); }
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

    const filteredEvents = events.filter(e => {
        const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || (e.category && e.category.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesCategory = selectedCategory === "All" || e.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <Layout>
            <div className="min-h-screen bg-background relative overflow-hidden pt-32 pb-24">
                <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-accent/5 rounded-full blur-[150px] translate-y-1/2 -translate-x-1/2" />

                <div className="container mx-auto px-4 relative z-10">
                    <SectionHeader badge="Official Events" title="Community Event Hub" subtitle="Discover expert-led recovery sessions and exclusive wellness workshops and Events." />

                    {/* Advanced Search & Filter Section */}
                    <div className="mb-12 max-w-6xl mx-auto">
                        {/* Search Bar */}
                        <div className="relative mb-6">
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-3xl blur-xl opacity-50" />
                            <div className="relative bg-card/80 backdrop-blur-2xl p-2 rounded-3xl border border-primary/20 shadow-2xl shadow-primary/10">
                                <div className="relative group">
                                    <div className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-primary/60 group-focus-within:text-primary transition-colors z-10">
                                        <Search className="w-5 h-5" />
                                    </div>
                                    <Input
                                        placeholder="Search events by name or category..."
                                        className="h-16 pl-16 pr-6 rounded-[1.5rem] bg-background/50 border-2 border-transparent focus:border-primary/30 text-base font-medium placeholder:text-muted-foreground/60 transition-all shadow-inner"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    {searchQuery && (
                                        <button
                                            onClick={() => setSearchQuery("")}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-muted/80 hover:bg-muted flex items-center justify-center transition-all hover:scale-110 active:scale-95"
                                        >
                                            <span className="text-foreground/60 text-lg">×</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Category Pills */}
                        <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-r from-accent/5 via-primary/5 to-accent/5 rounded-3xl blur-2xl" />
                            <div className="relative bg-card/60 backdrop-blur-xl p-4 rounded-3xl border border-border/30 shadow-xl">
                                <div className="flex items-center gap-2 mb-3 px-2">
                                    <div className="w-1 h-5 bg-gradient-to-b from-primary to-accent rounded-full" />
                                    <span className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Filter by Category</span>
                                </div>

                                {/* Scrollable Category Container with Fade Indicators */}
                                <div className="relative group/scroll">
                                    {/* Left Fade Indicator */}
                                    <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-card/60 to-transparent pointer-events-none z-10 opacity-100 md:opacity-0" />

                                    {/* Right Fade Indicator */}
                                    <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-card/60 to-transparent pointer-events-none z-10 opacity-100 md:opacity-0" />

                                    {/* Scrollable Categories */}
                                    <div className="overflow-x-auto overflow-y-hidden scrollbar-none scroll-smooth md:overflow-x-visible">
                                        <div className="flex md:flex-wrap gap-2 sm:gap-3 pb-2 min-w-min px-1">
                                            {CATEGORIES.map(cat => {
                                                const isActive = selectedCategory === cat;
                                                return (
                                                    <Button
                                                        key={cat}
                                                        variant={isActive ? "default" : "ghost"}
                                                        className={cn(
                                                            "h-11 sm:h-12 px-4 sm:px-6 rounded-2xl font-bold uppercase tracking-wider text-[10px] sm:text-xs transition-all duration-300 flex-shrink-0",
                                                            isActive
                                                                ? "bg-gradient-to-r from-primary to-primary/90 text-white shadow-lg shadow-primary/30 scale-105 hover:scale-110"
                                                                : "bg-muted/40 hover:bg-muted/60 text-foreground/70 hover:text-primary border border-border/30 hover:border-primary/30 hover:shadow-md hover:scale-105"
                                                        )}
                                                        onClick={() => setSelectedCategory(cat)}
                                                    >
                                                        <span className="relative whitespace-nowrap">
                                                            {cat}
                                                            {isActive && (
                                                                <span className="absolute -bottom-1 left-0 right-0 h-[2px] bg-white/50 rounded-full" />
                                                            )}
                                                        </span>
                                                    </Button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Active Filter Indicator */}
                                {(searchQuery || selectedCategory !== "All") && (
                                    <div className="mt-4 pt-4 border-t border-border/30 flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-muted-foreground">Active Filters:</span>
                                        {searchQuery && (
                                            <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium flex items-center gap-1.5">
                                                <Search className="w-3 h-3" />
                                                "{searchQuery}"
                                            </span>
                                        )}
                                        {selectedCategory !== "All" && (
                                            <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-xs font-medium">
                                                {selectedCategory}
                                            </span>
                                        )}
                                        <button
                                            onClick={() => {
                                                setSearchQuery("");
                                                setSelectedCategory("All");
                                            }}
                                            className="ml-auto px-3 py-1 bg-muted/60 hover:bg-muted rounded-full text-xs font-medium text-foreground/70 hover:text-foreground transition-all"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-[580px] rounded-[2.5rem] bg-muted/30 animate-pulse" />)}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                            {filteredEvents.map((event) => {
                                const eventDate = event.event_date ? new Date(event.event_date) : null;
                                const isUpcoming = eventDate && isAfter(eventDate, new Date());
                                const isFull = event.capacity > 0 && (event.registered_count || 0) >= event.capacity;
                                const joined = hasJoinedEvent(event.id);
                                const blocked = isBlockedEvent(event.id);

                                return (
                                    <Card
                                        key={event.id}
                                        id={`event-${event.id}`}
                                        className={cn(
                                            "group relative h-[580px] rounded-[2.5rem] border-none overflow-hidden shadow-2xl transition-all duration-700 cursor-pointer",
                                            event.id === targetEventId ? "ring-4 ring-primary ring-offset-4 ring-offset-background scale-[1.02] shadow-primary/40" : "hover:shadow-primary/30 hover:scale-[1.01]"
                                        )}
                                        onClick={() => openRegistration(event)}
                                    >
                                        <div className="absolute inset-0">
                                            <img
                                                src={event.image_url || "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=75&auto=format"}
                                                alt={event.title || "Event"}
                                                loading="lazy"
                                                decoding="async"
                                                width="800"
                                                height="580"
                                                className="w-full h-full object-cover transition-transform [transition-duration:2000ms] group-hover:scale-110"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90" />
                                        </div>

                                        <div className="relative p-8 flex justify-between items-start">
                                            <Badge className="bg-white/10 backdrop-blur-xl border-white/20 text-white font-black uppercase tracking-[0.2em] text-[10px] px-4 py-1.5 rounded-full">{event.category}</Badge>
                                            <Button variant="ghost" size="icon" className="rounded-full h-12 w-12 bg-white/10 backdrop-blur-xl text-white border border-white/20" onClick={(e) => { e.stopPropagation(); handleShare(event); }}><Share2 className="w-5 h-5" /></Button>
                                        </div>

                                        <CardContent className="absolute bottom-0 left-0 right-0 p-10 text-white">
                                            <div className="flex items-center gap-4 mb-6">
                                                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                                                    <CalendarIcon className="w-4 h-4 text-primary" />
                                                    <span className="text-xs font-bold">{eventDate ? format(eventDate, "MMM d, yyyy") : "TBD"}</span>
                                                </div>
                                                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                                                    <Clock className="w-4 h-4 text-primary" />
                                                    <span className="text-xs font-bold">{eventDate ? format(eventDate, "h:mm a") : "TBA"}</span>
                                                </div>
                                            </div>
                                            <h3 className="text-3xl font-black mb-3 leading-tight tracking-tight">{event.title}</h3>
                                            <p className="text-sm opacity-70 mb-8 line-clamp-2">{event.description || "Join us for an exclusive experience."}</p>
                                            <div className="space-y-3 mb-8">
                                                <div className="flex justify-between items-end text-[10px] font-black uppercase tracking-widest opacity-80">
                                                    <span className="flex items-center gap-2"><Users className="w-3.5 h-3.5 text-primary" /> {isFull ? "Full" : `${event.registered_count || 0} Registrations`}</span>
                                                    <span>{event.capacity > 0 ? `${Math.round(((event.registered_count || 0) / event.capacity) * 100)}%` : "Join Now"}</span>
                                                </div>
                                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden border border-white/5 backdrop-blur-md">
                                                    <div className={cn("h-full transition-all duration-1000", isFull ? "bg-red-500" : "bg-primary")} style={{ width: `${event.capacity > 0 ? ((event.registered_count || 0) / event.capacity) * 100 : 10}%` }} />
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between gap-4">
                                                <div className="grid"><span className="text-[10px] font-black uppercase opacity-40">Entry</span><span className="text-lg font-black text-primary">{event.price > 0 ? `₹${event.price}` : "Free"}</span></div>
                                                <Button
                                                    className={cn("flex h-14 rounded-2xl font-black uppercase tracking-widest", !isUpcoming || isFull || joined || blocked ? "bg-muted/20 text-red-500 border border-white/10" : "bg-primary text-white shadow-xl shadow-primary/30")}
                                                    disabled={!isUpcoming || isFull || joined || blocked || joiningId === event.id}
                                                    onClick={(e) => { e.stopPropagation(); openRegistration(event); }}
                                                >
                                                    <span className="flex items-center gap-2">
                                                        {joiningId === event.id ? "Joining..." : !isUpcoming ? "Ended" : isFull ? "Full" : blocked ? "Block" : joined ? "Joined" : "Secure Spot"}
                                                        {isUpcoming && !isFull && !joined && !blocked && <ArrowRight className="w-5 h-5 ml-1" />}
                                                    </span>
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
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

                                    <div className="p-6 sm:p-8 space-y-6">
                                        {/* Header */}
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Badge variant="outline" className="text-primary font-bold border-primary/20 bg-primary/5">
                                                    {selectedEvent.category}
                                                </Badge>
                                                {selectedEvent.price === 0 && (
                                                    <Badge variant="outline" className="text-green-600 font-bold border-green-600/20 bg-green-600/5">
                                                        Free Event
                                                    </Badge>
                                                )}
                                            </div>
                                            <h2 className="text-2xl sm:text-3xl font-black text-foreground">
                                                {selectedEvent.title}
                                            </h2>
                                        </div>

                                        {/* Description */}
                                        {selectedEvent.description && (
                                            <div className="space-y-2">
                                                <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                                                    About This Event
                                                </h3>
                                                <p className="text-base text-foreground/80 leading-relaxed whitespace-pre-wrap">
                                                    {selectedEvent.description}
                                                </p>
                                            </div>
                                        )}

                                        {/* Event Details Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {/* Date */}
                                            {selectedEvent.event_date && (
                                                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                                                    <CalendarIcon className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                            Event Date
                                                        </p>
                                                        <p className="text-sm font-bold text-foreground">
                                                            {format(new Date(selectedEvent.event_date), "MMMM d, yyyy")}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {format(new Date(selectedEvent.event_date), "EEEE")}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Location */}
                                            {selectedEvent.location && (
                                                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                                                    <MapPin className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                                                    <div>
                                                        <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                            Location
                                                        </p>
                                                        <p className="text-sm font-bold text-foreground">
                                                            {selectedEvent.location}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Price */}
                                            <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                                                <CreditCard className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                        Investment
                                                    </p>
                                                    <p className="text-lg font-black text-primary">
                                                        {selectedEvent.price > 0 ? `₹${selectedEvent.price}` : "Free Experience"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Capacity */}
                                            <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                                                <Users className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">
                                                        Spots Available
                                                    </p>
                                                    <p className="text-sm font-bold text-foreground">
                                                        {selectedEvent.capacity - (selectedEvent.registered_count || 0)} / {selectedEvent.capacity}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Benefits Section */}
                                        {selectedEvent.benefits && (
                                            <div className="space-y-3 p-5 bg-primary/5 rounded-2xl border border-primary/10">
                                                <h3 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    What You'll Get
                                                </h3>
                                                <ul className="space-y-2 text-sm text-foreground/80">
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
                                        <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl border border-border/50">
                                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                <ShieldCheck className="w-6 h-6 text-primary" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                                                    Organized By
                                                </p>
                                                <p className="text-sm font-bold text-foreground">
                                                    {selectedEvent.organizer_name || "Chill Thrive Wellness Center"}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {selectedEvent.organizer_description || "Trusted wellness experts in Surat"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-col sm:flex-row gap-3 pt-4">
                                            <Button
                                                variant="outline"
                                                className="flex-1 h-14 rounded-2xl font-bold"
                                                onClick={() => setEventPreviewOpen(false)}
                                            >
                                                Maybe Later
                                            </Button>
                                            <Button
                                                className="flex-1 h-14 rounded-2xl font-black bg-primary text-white shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
                                                onClick={proceedToRegistration}
                                            >
                                                <span className="flex items-center gap-2">
                                                    Secure My Spot
                                                    <ArrowRight className="w-5 h-5" />
                                                </span>
                                            </Button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>

                <Dialog open={regDialogOpen} onOpenChange={setRegDialogOpen}>
                    <DialogContent className="w-[95vw] sm:max-w-md bg-background border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden p-0 gap-0">
                        <div className="max-h-[85vh] overflow-y-auto p-6 sm:p-8 pb-12">
                            {regStep === "info" && (
                                <>
                                    <DialogHeader className="mb-6"><DialogTitle className="text-2xl font-black text-primary">Secure Your Spot</DialogTitle></DialogHeader>
                                    <div className="space-y-6">
                                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase tracking-widest opacity-50">Full Name</Label><Input className="rounded-2xl h-14 font-bold" value={regForm.fullName} onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })} /></div>
                                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase tracking-widest opacity-50">Email</Label><Input className="rounded-2xl h-14 font-bold" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} disabled={user !== null} /></div>
                                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase tracking-widest opacity-50">Phone</Label><PhoneInput country={'in'} value={regForm.phone} onChange={(phone) => setRegForm({ ...regForm, phone })} containerClass="!w-full" inputClass="!w-full !h-14 !rounded-2xl !bg-muted/30 !text-foreground !font-bold !px-12 !border !border-input" /></div>
                                    </div>
                                    <DialogFooter className="mt-8"><Button className="w-full rounded-2xl h-16 bg-primary" onClick={handleContinueToPayment}>Continue</Button></DialogFooter>
                                </>
                            )}
                            {regStep === "payment" && (
                                <div className="py-8 text-center space-y-8">
                                    <div className="bg-primary/5 p-8 rounded-[2rem] border-2 border-primary/10 inline-block w-full"><p className="text-[10px] font-black uppercase opacity-40 mb-2">Total Amount</p><p className="text-5xl font-black text-primary">₹{selectedEvent?.price || 0}</p></div>
                                    <Button className="w-full h-16 rounded-2xl font-black bg-primary text-white shadow-2xl" onClick={completeRegistration} disabled={joiningId !== null}>{joiningId ? "Verifying..." : "CONFIRM NOW"}</Button>
                                </div>
                            )}
                            {regStep === "success" && (
                                <div className="py-12 text-center space-y-8">
                                    <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto shadow-2xl"><CheckCircle2 className="w-12 h-12 text-white" /></div>
                                    <h3 className="text-3xl font-black text-primary">Spot Secured!</h3>
                                    <p className="text-muted-foreground font-bold">Confirmation sent to {regForm.email}.</p>
                                    <Button className="w-full rounded-2xl h-16 bg-emerald-600 text-white" onClick={() => setRegDialogOpen(false)}>Done</Button>
                                </div>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </Layout>
    );
};

export default Events;
