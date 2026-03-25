import { useState, useEffect } from "react";
import { callSecureAction } from "@/lib/secure-api";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
// Supabase Data Client
import { supabase } from "@/integrations/supabase/client";
// Firebase Auth
import { auth } from "@/integrations/firebase/client";
import { onAuthStateChanged, User as FirebaseUser, updateProfile, updatePassword, signOut } from "firebase/auth";
import { format, formatDistanceToNow, isAfter, addHours, parse } from "date-fns";
import { User, Mail, Phone, Calendar, Clock, Download, Sparkles, LogOut, History, UserCircle, Lock, UserCog, Save, Loader2, ShieldCheck, Bell, ExternalLink, Trash2, CheckCircle, MapPin, XCircle, Settings2, ArrowRight, FileText, AlertTriangle } from "lucide-react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "@/assets/logo.png";
import { cn, formatPhoneNumber } from "@/lib/utils";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Booking = {
    id: string;
    created_at: string;
    service_id: string;
    center_id: string;
    booking_date: string;
    time_slot: string;
    status: string;
    payment_amount: number;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    services?: {
        name: string;
        duration_minutes: number;
    };
};

type EventRegistration = {
    id: string;
    event_id: string;
    full_name: string;
    email: string;
    phone: string;
    status: string;
    payment_status: string;
    payment_id: string | null;
    created_at: string;
    event_title: string;
    event_date: string;
    location: string;
    price: number;
    image_url: string | null;
};

type AppUser = {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    phoneNumber?: string | null;
    provider: 'firebase' | 'supabase';
}

const Profile = () => {
    const navigate = useNavigate();
    const { toast } = useToast();

    // Unified User State

    const [user, setUser] = useState<AppUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [receiptData, setReceiptData] = useState<any | null>(null);
    const [supabaseProfileId, setSupabaseProfileId] = useState<string | null>(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get("tab") || "bookings";
    const targetBookingId = searchParams.get("booking");

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const appUserData: AppUser = {
                    uid: currentUser.uid,
                    email: currentUser.email,
                    displayName: currentUser.displayName,
                    photoURL: currentUser.photoURL,
                    phoneNumber: currentUser.phoneNumber,
                    provider: 'firebase'
                };
                setUser(appUserData);

                // Parallel fetch for bookings, notifications and profile details
                fetchAllUserData(currentUser.email);
            } else {
                setUser(null);
                setLoading(false);
                navigate("/auth");
            }
        });

        return () => unsubscribe();
    }, [navigate]);

    // Handle Deep-linking Scroll & Highlight
    useEffect(() => {
        if (targetBookingId && activeTab === "bookings" && bookings.length > 0) {
            const timer = setTimeout(() => {
                const element = document.getElementById(`booking-${targetBookingId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [targetBookingId, activeTab, bookings.length]);

    const fetchAllUserData = async (email: string | null) => {
        if (!email) {
            setLoading(false);
            return;
        }

        try {
            // 1. Resolve Supabase User ID from Email (First step needed for others)
            const { data: profile } = await supabase
                .from('profiles')
                .select('id, full_name, phone')
                .eq('email', email)
                .maybeSingle();

            if (!profile?.id) {
                setLoading(false);
                return;
            }

            setSupabaseProfileId(profile.id);

            // Set profile form optimistically from DB profile info
            setProfileForm({
                fullName: profile.full_name || "",
                phone: profile.phone || "",
            });

            // 2. Fetch Bookings, Notifications and Events in parallel
            const [bookingsRes, notificationsRes, eventsRes] = await Promise.all([
                supabase
                    .from("bookings")
                    .select(`*, services (name, duration_minutes)`)
                    .eq("user_id", profile.id)
                    .order("created_at", { ascending: false }),
                (supabase as any)
                    .from("notifications")
                    .select("*")
                    .eq("user_id", profile.id)
                    .order("created_at", { ascending: false }),
                callSecureAction('manage_events', { operation: 'fetch_my_registrations' })
            ]);

            if (bookingsRes.data) setBookings(bookingsRes.data as any);
            if (notificationsRes.data) setNotifications(notificationsRes.data);
            if (eventsRes) setEventRegistrations(eventsRes);

        } catch (error) {
            console.error("Error fetching user data:", error);
        } finally {
            setLoading(false);
        }
    };


    // Realtime Subscriptions
    useEffect(() => {
        if (!supabaseProfileId) return;

        const channel = supabase
            .channel(`profile-bookings-${supabaseProfileId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'bookings',
                    filter: `user_id=eq.${supabaseProfileId}`
                },
                (payload) => {
                    if (user?.email) {
                        fetchAllUserData(user.email);
                    }
                }
            )
            .subscribe();

        // Notifications Realtime
        const notifChannel = supabase
            .channel(`profile-notifs-${supabaseProfileId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${supabaseProfileId}`
                },
                () => {
                    fetchNotifications(supabaseProfileId);
                }
            )
            .subscribe();

        // Registrations Realtime
        const regChannel = supabase
            .channel(`profile-registrations-${supabaseProfileId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'event_registrations',
                    filter: `profile_id=eq.${supabaseProfileId}`
                },
                () => {
                    if (user?.email) fetchAllUserData(user.email);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            supabase.removeChannel(notifChannel);
            supabase.removeChannel(regChannel);
        };
    }, [supabaseProfileId, user?.email]);

    // UI Render logic for status badge
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'confirmed':
                return <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-700 dark:text-green-400 text-[10px] font-bold uppercase tracking-wider">Confirmed</span>;
            case 'pending':
                return <span className="px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 text-[10px] font-bold uppercase tracking-wider">Pending</span>;
            case 'completed':
                return <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider">Completed</span>;
            case 'cancelled':
                return <span className="px-2 py-0.5 rounded-full bg-red-500/10 text-red-700 dark:text-red-400 text-[10px] font-bold uppercase tracking-wider">Cancelled</span>;
            default:
                return <span className="px-2 py-0.5 rounded-full bg-gray-500/10 text-gray-700 text-[10px] font-bold uppercase tracking-wider">{status}</span>;
        }
    };
    const [isUpdating, setIsUpdating] = useState(false);
    const [profileForm, setProfileForm] = useState({
        fullName: "",
        phone: "",
    });
    const [passwordForm, setPasswordForm] = useState({
        newPassword: "",
        confirmPassword: "",
    });

    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelStep, setCancelStep] = useState(1);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelDetails, setCancelDetails] = useState("");
    const [cancelConfirmationText, setCancelConfirmationText] = useState("");
    const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<string | null>(null);

    // Advanced Validation Logic
    const validateCancelDetails = (details: string) => {
        if (!details) return { valid: false, error: "Details are required." };
        if (details.length < 10) return { valid: false, error: "Minimum 10 characters required." };

        const words = details.trim().split(/\s+/);
        if (words.length < 3) return { valid: false, error: "Please provide at least 3 words." };

        // Gibberish Checks
        if (/(.)\1{3,}/.test(details)) return { valid: false, error: "Repeated characters detected." };
        if (/[b-df-hj-np-tv-z]{5,}/i.test(details)) return { valid: false, error: "Unusual consonant patterns detected." };
        if (/\b\w{20,}\b/.test(details)) return { valid: false, error: "Words satisfy valid length limit." };
        if (/\b[a-z]+\d+[a-z]*\b|\b\d+[a-z]+\b/i.test(details)) return { valid: false, error: "Please rely on standard words." };

        // Coherency Ratio Check (Must happen last)
        const COMMON_WORDS = new Set(["i", "me", "my", "myself", "we", "our", "ours", "us", "you", "your", "yours", "he", "him", "his", "she", "her", "hers", "it", "its", "they", "them", "their", "theirs", "what", "which", "who", "whom", "this", "that", "these", "those", "am", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "having", "do", "does", "did", "doing", "a", "an", "the", "and", "but", "if", "or", "because", "as", "until", "while", "of", "at", "by", "for", "with", "about", "against", "between", "into", "through", "during", "before", "after", "above", "below", "to", "from", "up", "down", "in", "out", "on", "off", "over", "under", "again", "further", "then", "once", "here", "there", "when", "where", "why", "how", "all", "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "can", "will", "just", "don", "should", "now", "hello", "hi", "change", "cancel", "reason", "booking", "schedule", "time", "date", "sorry", "please", "help", "need", "want", "issue", "problem", "sick", "ill", "work", "family", "emergency", "doctor", "meeting", "conflict", "found", "better", "price", "cost", "money", "expensive", "mistake", "error", "wrong", "accidental", "plan", "plans", "changed"]);

        // Count how many words are "recognized"
        const validWordCount = words.filter(w => COMMON_WORDS.has(w.toLowerCase().replace(/[.,!?;:]/g, ''))).length;
        const validRatio = validWordCount / words.length;

        // If less than 40% of words are recognized, assume gibberish
        if (validRatio < 0.4) return { valid: false, error: "Too many unrecognized words. Please be clearer." };

        return { valid: true };
    };

    const openCancelModal = (bookingId: string) => {
        setSelectedBookingForCancel(bookingId);
        setCancelStep(0);
        setCancelReason("");
        setCancelDetails("");
        setCancelConfirmationText("");
        setCancelDialogOpen(true);
    };

    const executeCancellation = async () => {
        if (!selectedBookingForCancel) return;

        setIsUpdating(true);
        try {
            const result = await callSecureAction('cancel_booking', {
                bookingId: selectedBookingForCancel,
                reason: cancelReason,
                details: cancelDetails
            });

            if (result.success) {
                toast({
                    title: "Cancellation Successful",
                    description: "Your secure cancellation request has been processed.",
                    variant: "default"
                });
                setCancelDialogOpen(false);
                // Refresh data
                if (user?.email) fetchAllUserData(user.email);
            } else {
                toast({
                    title: "Cancellation Failed",
                    description: result.error || "Unable to cancel booking.",
                    variant: "destructive"
                });
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "An unexpected error occurred.",
                variant: "destructive"
            });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setIsUpdating(true);
        try {
            // 1. Update Firebase Auth Profile
            const fbUser = auth.currentUser;
            if (fbUser) {
                await updateProfile(fbUser, { displayName: profileForm.fullName });
            }

            // 2. Update Supabase Database Profile
            try {
                await callSecureAction('sync_profile', {
                    fullName: profileForm.fullName,
                    avatarUrl: user.photoURL,
                    phone: profileForm.phone
                });
            } catch (err) {
                console.warn("Supabase update error:", err);
            }

            toast({ title: "Profile updated", description: "Your details have been saved successfully." });

        } catch (error: any) {
            toast({ title: "Update failed", description: error.message, variant: "destructive" });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toast({ title: "Passwords match error", description: "New passwords do not match.", variant: "destructive" });
            return;
        }
        if (!user) return;

        setIsUpdating(true);
        try {
            const fbUser = auth.currentUser;
            if (fbUser) {
                await updatePassword(fbUser, passwordForm.newPassword);
            }

            toast({ title: "Password updated", description: "Your password has been changed securely." });
            setPasswordForm({ newPassword: "", confirmPassword: "" });
        } catch (error: any) {
            toast({ title: "Update failed", description: error.message, variant: "destructive" });
        } finally {
            setIsUpdating(false);
        }
    };


    const markAsRead = async (id: string) => {
        await (supabase as any).from("notifications").update({ read: true }).eq("id", id);
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const deleteNotification = async (id: string) => {
        await (supabase as any).from("notifications").delete().eq("id", id);
        setNotifications(prev => prev.filter(n => n.id !== id));
        toast({ title: "Notification deleted" });
    };


    const fetchNotifications = (profileId: string) => {
        if (user?.email) fetchAllUserData(user.email);
    };

    const handleLogout = async () => {
        await signOut(auth); // Firebase only
        navigate("/");
    };



    const isCancellable = (booking: Booking) => {
        if (booking.status === 'cancelled' || booking.status === 'completed') return false;

        try {
            // Combine date and time slot start to get booking datetime
            const startTime = booking.time_slot.split(' - ')[0] || "09:00 AM"; // Fallback safe
            const bookingDateTimeStr = `${booking.booking_date} ${startTime}`;
            const bookingDate = parse(bookingDateTimeStr, 'yyyy-MM-dd hh:mm a', new Date());

            // Check if booking is more than 24 hours from now
            const cancellationCutoff = addHours(new Date(), 24);
            return isAfter(bookingDate, cancellationCutoff);
        } catch (e) {
            console.error("Date parsing error", e);
            return false;
        }
    };

    const handleDownloadReceipt = async (data: any) => {
        setReceiptData(data);

        toast({
            title: "Preparing Receipt...",
            description: "Generating your receipt securely.",
        });

        setTimeout(async () => {
            const element = document.getElementById("receipt-for-pdf");
            if (!element) {
                toast({ title: "Error", description: "Receipt generation failed.", variant: "destructive" });
                return;
            }

            try {
                const canvas = await html2canvas(element, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    logging: false
                });

                const imgData = canvas.toDataURL("image/png");
                const pdf = new jsPDF({
                    orientation: "p",
                    unit: "mm",
                    format: "a4"
                });

                const pdfWidth = pdf.internal.pageSize.getWidth();
                const marginX = 10;
                const marginY = 10;
                const availableWidth = pdfWidth - (marginX * 2);

                const imgProps = pdf.getImageProperties(imgData);
                const imgRatio = imgProps.width / imgProps.height;
                const printWidth = availableWidth;
                const printHeight = printWidth / imgRatio;

                pdf.addImage(imgData, "PNG", marginX, marginY, printWidth, printHeight);
                pdf.save(`ChillThrive_Receipt_${data.id.slice(0, 8).toUpperCase()}.pdf`);

                toast({
                    title: "Download Complete",
                    description: "Receipt saved to your device.",
                });
            } catch (error) {
                console.error("PDF Error:", error);
                toast({ title: "Error", description: "Failed to generate PDF.", variant: "destructive" });
            } finally {
                setReceiptData(null);
            }
        }, 500);
    };

    if (loading) {
        return (
            <Layout>
                <div className="min-h-screen pt-24 pb-12 flex justify-center items-center">
                    <p className="text-muted-foreground animate-pulse">Loading profile...</p>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="min-h-screen pt-24 pb-12 bg-slate-50/50 dark:bg-zinc-950/20">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="flex flex-col md:flex-row gap-8 items-start">

                        {/* Sidebar / Profile Info */}
                        <div className="w-full md:w-1/3 md:sticky md:top-24">
                            <Card className="border border-border/50 shadow-lg bg-card rounded-[2rem] overflow-hidden md:max-h-[calc(100vh-120px)] flex flex-col">
                                <div className="overflow-y-auto custom-scrollbar flex-1">
                                    <CardHeader className="text-center pb-2">
                                        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 ring-2 ring-background shadow-sm overflow-hidden">
                                            {user?.photoURL ? (
                                                <img
                                                    src={user.photoURL}
                                                    alt="User"
                                                    className="w-full h-full object-cover"
                                                    referrerPolicy="no-referrer"
                                                    crossOrigin="anonymous"
                                                />
                                            ) : (
                                                <UserCircle className="w-12 h-12 text-primary" />
                                            )}
                                        </div>
                                        <CardTitle className="text-xl">{user?.displayName || "User"}</CardTitle>
                                        <p className="text-sm text-muted-foreground break-all">{user?.email}</p>
                                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 border border-border px-2 py-0.5 rounded-full inline-block">
                                            via {user?.provider}
                                        </p>
                                    </CardHeader>
                                    <CardContent className="space-y-6 pt-6">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-xl border border-border/30">
                                                <Mail className="w-4 h-4 text-primary" />
                                                <div className="overflow-hidden">
                                                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Email</p>
                                                    <p className="text-sm font-medium truncate">{user?.email}</p>
                                                </div>
                                            </div>
                                            {user?.phoneNumber && (
                                                <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-xl border border-border/30">
                                                    <Phone className="w-4 h-4 text-primary" />
                                                    <div>
                                                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Phone</p>
                                                        <p className="text-sm font-medium">{formatPhoneNumber(user.phoneNumber)}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <Button
                                            variant="destructive"
                                            className="w-full gap-2 mt-4"
                                            onClick={handleLogout}
                                        >
                                            <span className="flex items-center gap-2">
                                                <LogOut className="w-4 h-4 group-hover:translate-x-1 transition-transform" /> Sign Out
                                            </span>
                                        </Button>
                                    </CardContent>
                                </div>
                            </Card>
                        </div>

                        {/* Main Content / Tabs - Premium Scrollable Panel */}
                        <div className="w-full md:w-2/3 relative h-fit">
                            <Tabs value={activeTab} onValueChange={(v) => setSearchParams({ tab: v })} className="w-full">
                                <div className="sticky top-[88px] z-30 bg-slate-50/80 dark:bg-background/80 backdrop-blur-xl -mx-1 px-1 pt-1 pb-4 rounded-b-3xl">
                                    <TabsList className="grid w-full grid-cols-4 bg-card/50 backdrop-blur-md p-1.5 rounded-2xl border border-divider/10 shadow-lg transition-all duration-300">
                                        <TabsTrigger
                                            value="bookings"
                                            className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground/70 rounded-xl font-bold transition-all duration-300 text-[10px] sm:text-xs uppercase tracking-tighter sm:tracking-widest py-3"
                                        >
                                            <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                                            <span className="hidden xs:inline">Bookings</span>
                                            <span className="xs:hidden">Book</span>
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="events"
                                            className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground/70 rounded-xl font-bold transition-all duration-300 text-[10px] sm:text-xs uppercase tracking-tighter sm:tracking-widest py-3"
                                        >
                                            <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                                            <span className="hidden xs:inline">Events</span>
                                            <span className="xs:hidden">Event</span>
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="notifications"
                                            className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground/70 rounded-xl font-bold transition-all duration-300 text-[10px] sm:text-xs uppercase tracking-tighter sm:tracking-widest relative py-3"
                                        >
                                            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                                            <span className="hidden xs:inline">Inbox</span>
                                            <span className="xs:hidden">Inbox</span>
                                            {notifications.filter(n => !n.read).length > 0 && (
                                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-background shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse" />
                                            )}
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="settings"
                                            className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground/70 rounded-xl font-bold transition-all duration-300 text-[10px] sm:text-xs uppercase tracking-tighter sm:tracking-widest py-3"
                                        >
                                            <UserCog className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                                            <span className="hidden xs:inline">Settings</span>
                                            <span className="xs:hidden">Set</span>
                                        </TabsTrigger>
                                    </TabsList>
                                </div>

                                {/* Scrollable Panel Body */}
                                <div className="md:max-h-[calc(100vh-210px)] md:overflow-y-auto custom-scrollbar md:pr-4 pb-20 md:pb-6">
                                    {/* Booking History Tab */}
                                    <TabsContent value="bookings" className="space-y-6 animate-fade-in mt-0">
                                        <div className="flex items-center gap-2 mb-4">
                                            <h2 className="text-xl font-bold text-foreground">Your Sessions</h2>
                                        </div>

                                        {bookings.length === 0 ? (
                                            <Card className="border border-border/50 shadow-sm p-8 text-center bg-card/50">
                                                <div className="flex flex-col items-center gap-3">
                                                    <Calendar className="w-10 h-10 text-muted" />
                                                    <h3 className="text-lg font-medium text-foreground">No bookings found</h3>
                                                    <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                                                        You haven't made any bookings yet. Browse our services to get started.
                                                    </p>
                                                    <Button
                                                        variant="outline"
                                                        className="mt-4"
                                                        onClick={() => navigate("/booking")}
                                                    >
                                                        Book a Session
                                                    </Button>
                                                </div>
                                            </Card>
                                        ) : (
                                            <div className="grid gap-4">
                                                {bookings.map((booking) => (
                                                    <Card
                                                        key={booking.id}
                                                        id={`booking-${booking.id}`}
                                                        className={cn(
                                                            "border border-border shadow-sm hover:shadow-md transition-all duration-500 group bg-card relative overflow-hidden",
                                                            targetBookingId === booking.id && "ring-2 ring-primary ring-offset-2 border-primary shadow-lg scale-[1.01]"
                                                        )}
                                                    >
                                                        {/* Stamp */}
                                                        <div className={cn(
                                                            "receipt-stamp top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 scale-[0.45] pointer-events-none opacity-[0.15]",
                                                            booking.status === 'completed' ? "text-emerald-600" :
                                                                (booking.status === 'confirmed' || booking.status === 'pending') ? "text-amber-500" :
                                                                    booking.status === 'cancelled' ? "text-red-600" : "text-gray-400"
                                                        )}>
                                                            <span className="stamp-label">ChillThrive Official Recovery</span>
                                                            <span className="stamp-text">
                                                                {booking.status === 'completed' ? "PAID" :
                                                                    (booking.status === 'confirmed' || booking.status === 'pending') ? "PAYING AT VENUE" :
                                                                        booking.status === 'cancelled' ? "CANCELLED" : booking.status.toUpperCase()}
                                                            </span>
                                                        </div>
                                                        <div className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-bold text-lg text-primary">{booking.services?.name || "Service"}</span>
                                                                    {getStatusBadge(booking.status)}
                                                                </div>

                                                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-2">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Calendar className="w-3.5 h-3.5" />
                                                                        {format(new Date(booking.booking_date), "MMM d, yyyy")}
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Clock className="w-3.5 h-3.5" />
                                                                        {booking.time_slot}
                                                                    </div>
                                                                    <div className="font-semibold text-foreground">
                                                                        ₹{booking.payment_amount}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                                                                {isCancellable(booking) && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="w-full sm:w-auto gap-2 border-primary/20 hover:bg-primary/5 text-primary hover:text-foreground"
                                                                        onClick={() => openCancelModal(booking.id)}
                                                                    >
                                                                        <span className="flex items-center gap-2">
                                                                            <Settings2 className="w-3.5 h-3.5" />
                                                                            Manage
                                                                        </span>
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="w-full sm:w-auto gap-2 border-border text-foreground hover:text-primary hover:border-primary/30 group-hover:bg-primary/5"
                                                                    onClick={() => handleDownloadReceipt(booking)}
                                                                >
                                                                    <span className="flex items-center gap-2">
                                                                        <Download className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" /> Receipt
                                                                    </span>
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </Card>
                                                ))}
                                            </div>
                                        )}
                                    </TabsContent>

                                    {/* Events Tab Dashboard */}
                                    <TabsContent value="events" className="space-y-6 animate-fade-in">
                                        <div className="flex items-center gap-2 mb-4">
                                            <h2 className="text-xl font-bold text-foreground">Event Dashboard</h2>
                                        </div>

                                        {eventRegistrations.length === 0 ? (
                                            <Card className="border border-border/10 shadow-sm p-16 text-center bg-card/50 rounded-3xl">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="w-20 h-20 bg-muted/20 rounded-full flex items-center justify-center">
                                                        <Calendar className="w-10 h-10 text-muted" />
                                                    </div>
                                                    <h3 className="text-xl font-bold">No events joined</h3>
                                                    <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                                                        You haven't registered for any Events yet. Join our community events to level up your recovery journey.
                                                    </p>
                                                    <Button
                                                        variant="outline"
                                                        className="mt-6 rounded-xl px-8"
                                                        onClick={() => navigate("/")}
                                                    >
                                                        Explore Events
                                                    </Button>
                                                </div>
                                            </Card>
                                        ) : (
                                            <div className="grid gap-6">
                                                {eventRegistrations.map((reg) => (
                                                    <Card
                                                        key={reg.id}
                                                        className="border border-border shadow-sm hover:shadow-xl transition-all duration-500 group bg-card relative overflow-hidden rounded-3xl"
                                                    >
                                                        {/* Event Stamp */}
                                                        <div className={cn(
                                                            "receipt-stamp top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 scale-[0.45] pointer-events-none opacity-[0.12]",
                                                            reg.status === 'completed' ? "text-emerald-600" :
                                                                reg.status === 'joined' ? "text-primary" :
                                                                    reg.status === 'cancelled' ? "text-red-600" : "text-gray-400"
                                                        )}>
                                                            <span className="stamp-label">ChillThrive Event Registry</span>
                                                            <span className="stamp-text">
                                                                {reg.status === 'completed' ? "ATTENDED" :
                                                                    reg.status === 'joined' ? "CONFIRMED" :
                                                                        reg.status === 'cancelled' ? "CANCELLED" : reg.status.toUpperCase()}
                                                            </span>
                                                        </div>

                                                        <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-6 relative z-10">
                                                            {/* Event Image Mini */}
                                                            <div className="w-full h-48 sm:h-32 sm:w-32 rounded-2xl overflow-hidden shrink-0 border border-border/50">
                                                                <img
                                                                    src={reg.image_url || "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b"}
                                                                    alt=""
                                                                    className="w-full h-full object-cover transition-transform group-hover:scale-110"
                                                                />
                                                            </div>

                                                            <div className="flex-1 space-y-3">
                                                                <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                                                                    <div className="space-y-1 flex-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <h3 className="text-lg sm:text-xl font-black text-foreground break-words">{reg.event_title}</h3>
                                                                            {getStatusBadge(reg.status)}
                                                                        </div>
                                                                        {reg.price > 0 && <Badge variant="outline" className="text-primary font-bold border-primary/20 bg-primary/5">Premium Session</Badge>}
                                                                    </div>
                                                                    <div className="text-left sm:text-right w-full sm:w-auto">
                                                                        <p className="text-xs font-black text-muted-foreground uppercase tracking-wider mb-1">Registration ID</p>
                                                                        <p className="text-[10px] font-mono text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-md border border-border/50 inline-block">#{reg.id.slice(0, 8).toUpperCase()}</p>
                                                                    </div>
                                                                </div>

                                                                <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 pb-4">
                                                                    <div className="space-y-0.5">
                                                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Date</p>
                                                                        <div className="flex items-center gap-1.5 text-sm font-bold">
                                                                            <Calendar className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                                                            <span className="truncate">{format(new Date(reg.event_date), "MMM d, yyyy")}</span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="space-y-0.5">
                                                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Location</p>
                                                                        <div className="flex items-center gap-1.5 text-sm font-bold">
                                                                            <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                                                            <span className="truncate">{reg.location || "Wellness Center"}</span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="space-y-0.5">
                                                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Investment</p>
                                                                        <p className="text-sm font-black text-foreground truncate">
                                                                            {reg.price > 0 ? `₹${reg.price.toLocaleString()}` : "Free Experience"}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
                                                                    <Button
                                                                        size="sm"
                                                                        className="w-full sm:w-auto gap-2 text-xs sm:text-sm"
                                                                        onClick={() => handleDownloadReceipt(reg)}
                                                                    >
                                                                        <span className="flex items-center gap-2">
                                                                            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                                            <span className="hidden xs:inline">Download Event Receipt</span>
                                                                            <span className="xs:hidden">Download Receipt</span>
                                                                        </span>
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="w-full sm:w-auto rounded-xl h-9 sm:h-10 text-xs sm:text-sm"
                                                                        onClick={() => navigate("/")}
                                                                    >
                                                                        <span className="hidden sm:inline">View Event Details</span>
                                                                        <span className="sm:hidden">View Details</span>
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </Card>
                                                ))}
                                            </div>
                                        )}
                                    </TabsContent>

                                    {/* Notifications Tab */}
                                    <TabsContent value="notifications" className="space-y-6 animate-fade-in">
                                        <div className="flex items-center justify-between mb-4 px-1">
                                            <div className="space-y-1">
                                                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                                                    Inbox <Badge variant="secondary" className="rounded-full px-2 h-5 text-[10px] bg-primary/10 text-primary">{notifications.filter(n => !n.read).length} New</Badge>
                                                </h2>
                                                <p className="text-xs text-muted-foreground font-medium">Manage your updates and alerts</p>
                                            </div>
                                            {notifications.length > 0 && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-xs gap-2 rounded-xl border-dashed hover:bg-primary/5 hover:text-primary transition-colors"
                                                    onClick={async () => {
                                                        await (supabase as any).from("notifications").update({ read: true }).eq("user_id", supabaseProfileId);
                                                        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                                                    }}
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" /> Mark all read
                                                </Button>
                                            )}
                                        </div>

                                        {notifications.length === 0 ? (
                                            <Card className="border border-border/40 shadow-sm p-12 text-center bg-card/50 rounded-3xl backdrop-blur-sm">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="w-16 h-16 bg-gradient-to-br from-primary/10 to-blue-500/10 rounded-full flex items-center justify-center shadow-inner">
                                                        <Bell className="w-8 h-8 text-primary/60" />
                                                    </div>
                                                    <h3 className="text-lg font-bold text-foreground">You're all caught up!</h3>
                                                    <p className="text-muted-foreground text-sm max-w-[250px] mx-auto leading-relaxed">
                                                        No new notifications. We'll let you know when something important happens.
                                                    </p>
                                                </div>
                                            </Card>
                                        ) : (
                                            <div className="space-y-3">
                                                {notifications.map((notification) => {
                                                    const isUnread = !notification.read;
                                                    const isSuccess = notification.type === 'success';
                                                    const isWarning = notification.type === 'warning';
                                                    const isError = notification.type === 'error' || notification.type === 'cancelled';

                                                    return (
                                                        <div
                                                            key={notification.id}
                                                            className={cn(
                                                                "group relative p-5 rounded-2xl border transition-all duration-300",
                                                                isUnread
                                                                    ? "bg-primary/5 border-primary/20 shadow-sm border-l-4 border-l-primary dark:bg-primary/10 dark:border-primary/40"
                                                                    : "bg-transparent border-gray-200/50 hover:bg-muted/30 hover:border-border/80 dark:border-white/5 dark:hover:bg-white/5"
                                                            )}
                                                        >
                                                            {isUnread && (
                                                                <div className="absolute top-5 right-5 w-2 h-2 bg-primary/80 rounded-full animate-pulse shadow-sm" />
                                                            )}

                                                            <div className="flex gap-4 items-start">
                                                                <div className={cn(
                                                                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors shadow-sm ring-1 ring-inset",
                                                                    isSuccess ? "bg-background text-emerald-600 ring-emerald-500/20" :
                                                                        isWarning ? "bg-background text-amber-600 ring-amber-500/20" :
                                                                            isError ? "bg-background text-red-600 ring-red-500/20" :
                                                                                "bg-background text-blue-600 ring-blue-500/20",
                                                                    "dark:bg-slate-800 dark:ring-white/10"
                                                                )}>
                                                                    {isSuccess ? <CheckCircle className="w-5 h-5" /> :
                                                                        isWarning ? <AlertTriangle className="w-5 h-5" /> :
                                                                            isError ? <XCircle className="w-5 h-5" /> :
                                                                                <Bell className="w-5 h-5" />}
                                                                </div>

                                                                <div className="flex-1 min-w-0 space-y-1">
                                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pr-6">
                                                                        <h4 className={cn("text-base font-bold leading-tight tracking-tight",
                                                                            isUnread ? "text-foreground dark:text-gray-100" : "text-muted-foreground/90 dark:text-gray-200"
                                                                        )}>
                                                                            {notification.title}
                                                                        </h4>
                                                                        <span className="text-[10px] font-medium text-muted-foreground/60 dark:text-gray-400 whitespace-nowrap">
                                                                            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                                                                        </span>
                                                                    </div>

                                                                    <p className="text-sm leading-relaxed text-muted-foreground/80 dark:text-gray-300 max-w-xl">
                                                                        {notification.message}
                                                                    </p>

                                                                    {/* Actions Overlay/Area */}
                                                                    <div className="flex items-center gap-2 pt-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                                                                        {notification.link && (
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                className="h-7 px-2.5 text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary rounded-md dark:bg-primary/20 dark:text-primary-foreground dark:hover:bg-primary/30"
                                                                                asChild
                                                                            >
                                                                                {notification.link.startsWith("http") ? (
                                                                                    <a href={notification.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
                                                                                        Review <ExternalLink className="w-3 h-3" />
                                                                                    </a>
                                                                                ) : (
                                                                                    <Link to={notification.link} className="flex items-center gap-1.5">
                                                                                        View <ArrowRight className="w-3 h-3" />
                                                                                    </Link>
                                                                                )}
                                                                            </Button>
                                                                        )}

                                                                        <div className="flex-1" />

                                                                        {isUnread && (
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                onClick={() => markAsRead(notification.id)}
                                                                                className="h-7 text-[10px] font-semibold text-muted-foreground hover:text-foreground dark:text-gray-400 dark:hover:text-white"
                                                                            >
                                                                                Mark read
                                                                            </Button>
                                                                        )}

                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            onClick={() => deleteNotification(notification.id)}
                                                                            className="h-7 w-7 text-muted-foreground/40 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md dark:text-gray-500 dark:hover:text-red-400"
                                                                            title="Delete"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </TabsContent>

                                    {/* Account Settings Tab - PREMIUM & SECURE */}
                                    <TabsContent value="settings" className="space-y-8 animate-fade-in">
                                        <div className="grid gap-8">

                                            {/* Personal Details Section */}
                                            <Card className="border border-border/40 shadow-xl shadow-black/5 bg-gradient-to-br from-card/80 via-card to-card/50 backdrop-blur-xl rounded-[2rem] overflow-hidden dark:from-slate-900/80 dark:via-slate-900 dark:to-slate-950/80 dark:border-white/5 dark:shadow-black/20">
                                                <CardHeader className="border-b border-border/40 pb-6 bg-muted/20 dark:bg-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/10 shadow-sm shadow-primary/5">
                                                            <UserCog className="w-6 h-6 text-primary" />
                                                        </div>
                                                        <div>
                                                            <CardTitle className="text-xl font-bold tracking-tight text-foreground">Personal Profile</CardTitle>
                                                            <CardDescription className="text-sm text-muted-foreground">Manage your identity and contact information</CardDescription>
                                                        </div>
                                                    </div>
                                                </CardHeader>
                                                <form onSubmit={handleUpdateProfile}>
                                                    <CardContent className="space-y-6 pt-8">
                                                        <div className="grid md:grid-cols-2 gap-6">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="fullName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 ml-1">Full Name</Label>
                                                                <div className="relative group">
                                                                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors duration-300" />
                                                                    <Input
                                                                        id="fullName"
                                                                        value={profileForm.fullName}
                                                                        onChange={(e) => setProfileForm(prev => ({ ...prev, fullName: e.target.value }))}
                                                                        className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all rounded-xl shadow-sm dark:bg-black/20 dark:focus:bg-black/40"
                                                                        placeholder="Your Name"
                                                                    />
                                                                </div>
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 ml-1">Phone Number</Label>
                                                                <div className="relative group z-20">
                                                                    <PhoneInput
                                                                        country={"in"}
                                                                        value={profileForm.phone}
                                                                        onChange={(phone) => setProfileForm(prev => ({ ...prev, phone }))}
                                                                        containerClass="!w-full shadow-sm rounded-xl"
                                                                        inputClass="!w-full !h-11 !bg-muted/30 !border-border/60 !text-foreground !rounded-xl !pl-[48px] focus:!bg-background focus:!ring-2 focus:!ring-primary/20 focus:!border-primary/50 transition-all font-sans text-sm dark:!bg-black/20 dark:focus:!bg-black/40"
                                                                        buttonClass="!bg-muted/30 !border-border/60 !rounded-l-xl hover:!bg-muted/50 dark:!bg-white/5 dark:!border-white/10"
                                                                        dropdownClass="!bg-popover !text-popover-foreground !border-border !shadow-xl !rounded-xl !z-50"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="space-y-2">
                                                            <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 ml-1">Email Address</Label>
                                                            <div className="relative group opacity-90">
                                                                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                                                <Input
                                                                    id="email"
                                                                    value={user?.email || ""}
                                                                    disabled
                                                                    className="pl-10 h-11 bg-muted/60 border-dashed border-border text-muted-foreground font-mono text-sm rounded-xl cursor-not-allowed dark:bg-white/5"
                                                                />
                                                                <div className="absolute right-3 top-3.5">
                                                                    <Badge variant="outline" className="text-[10px] h-4 px-2 py-0 border-emerald-500/30 text-emerald-600 bg-emerald-500/10 rounded-md font-medium dark:text-emerald-400 dark:border-emerald-400/20">Verified</Badge>
                                                                </div>
                                                            </div>
                                                            <p className="text-[10px] text-muted-foreground pl-1">* Email changes require support verification.</p>
                                                        </div>
                                                    </CardContent>
                                                    <CardFooter className="bg-muted/30 border-t border-border/10 py-5 flex justify-between items-center dark:bg-black/20">
                                                        <span className="text-xs text-muted-foreground italic">Last updated: {(user as any)?.metadata?.lastSignInTime ? formatDistanceToNow(new Date((user as any).metadata.lastSignInTime)) : 'Recently'} ago</span>
                                                        <Button
                                                            type="submit"
                                                            disabled={isUpdating}
                                                            className="rounded-xl px-8 h-10 font-bold bg-gradient-to-r from-primary to-primary/80 hover:to-primary/90 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                                                        >
                                                            {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                                            Save Changes
                                                        </Button>
                                                    </CardFooter>
                                                </form>
                                            </Card>

                                            {/* Security Section */}
                                            <Card className="border border-border/40 shadow-xl shadow-black/5 bg-gradient-to-br from-card/80 via-card to-card/50 backdrop-blur-xl rounded-[2rem] overflow-hidden dark:from-slate-900/80 dark:via-slate-900 dark:to-slate-950/80 dark:border-white/5 dark:shadow-black/20">
                                                <CardHeader className="border-b border-border/40 pb-6 bg-muted/20 dark:bg-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/10 shadow-sm shadow-blue-500/5">
                                                            <ShieldCheck className="w-6 h-6 text-blue-500 dark:text-blue-400" />
                                                        </div>
                                                        <div>
                                                            <CardTitle className="text-xl font-bold tracking-tight text-foreground">Security & Authentication</CardTitle>
                                                            <CardDescription className="text-sm text-muted-foreground">Update your password and manage account security</CardDescription>
                                                        </div>
                                                    </div>
                                                </CardHeader>
                                                <form onSubmit={handleUpdatePassword}>
                                                    <CardContent className="space-y-6 pt-8">
                                                        <div className="grid md:grid-cols-2 gap-6">
                                                            <div className="space-y-2">
                                                                <div className="flex justify-between">
                                                                    <Label htmlFor="newPassword" className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 ml-1">New Password</Label>
                                                                </div>
                                                                <div className="relative group">
                                                                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-blue-500 transition-colors duration-300" />
                                                                    <Input
                                                                        id="newPassword"
                                                                        type="password"
                                                                        value={passwordForm.newPassword}
                                                                        onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                                                                        className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all rounded-xl shadow-sm dark:bg-black/20 dark:focus:bg-black/40"
                                                                        placeholder="Enter new password"
                                                                        minLength={6}
                                                                    />
                                                                </div>
                                                                {/* Password Strength Meter */}
                                                                {passwordForm.newPassword && (
                                                                    <div className="h-1.5 w-full bg-muted/50 overflow-hidden rounded-full mt-3 dark:bg-white/10">
                                                                        <div
                                                                            className={cn(
                                                                                "h-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(0,0,0,0.2)]",
                                                                                passwordForm.newPassword.length < 8 ? "w-1/3 bg-red-500 shadow-red-500/50" :
                                                                                    passwordForm.newPassword.length < 12 ? "w-2/3 bg-amber-500 shadow-amber-500/50" : "w-full bg-emerald-500 shadow-emerald-500/50"
                                                                            )}
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 ml-1">Confirm Password</Label>
                                                                <div className="relative group">
                                                                    <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-blue-500 transition-colors duration-300" />
                                                                    <Input
                                                                        id="confirmPassword"
                                                                        type="password"
                                                                        value={passwordForm.confirmPassword}
                                                                        onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                                                        className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all rounded-xl shadow-sm dark:bg-black/20 dark:focus:bg-black/40"
                                                                        placeholder="Confirm new password"
                                                                        minLength={6}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                    <CardFooter className="bg-muted/30 border-t border-border/10 py-5 flex justify-end dark:bg-black/20">
                                                        <Button
                                                            type="submit"
                                                            disabled={isUpdating || !passwordForm.newPassword}
                                                            className="rounded-xl px-8 h-10 font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all hover:scale-[1.02] active:scale-[0.98] outline-none ring-0 border-none"
                                                        >
                                                            {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                                                            Update Credentials
                                                        </Button>
                                                    </CardFooter>
                                                </form>
                                            </Card>

                                            {/* Danger Zone */}
                                            <Card className="border border-destructive/30 border-dashed bg-destructive/5 shadow-none rounded-[2rem] overflow-hidden hover:bg-destructive/10 dark:bg-red-500/10 dark:border-red-500/20 transition-colors duration-500">
                                                <div className="p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                                                    <div className="space-y-2 flex-1">
                                                        <h3 className="text-xl font-bold text-destructive dark:text-red-400 flex items-center gap-2">
                                                            <AlertTriangle className="w-5 h-5" />
                                                            Danger Zone
                                                        </h3>
                                                        <p className="text-sm text-destructive/70 dark:text-red-400/80 font-medium leading-relaxed max-w-lg">
                                                            Deleting your account is permanent. All your data, bookings, and history will be wiped instantly.
                                                        </p>
                                                    </div>
                                                    <Button variant="destructive" size="default" className="bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold shadow-lg shadow-destructive/20 rounded-xl px-6 h-11">
                                                        Delete Account
                                                    </Button>
                                                </div>
                                            </Card>

                                        </div>
                                    </TabsContent>
                                </div>
                            </Tabs>
                        </div>
                    </div>
                </div>
            </div>

            {/* Hidden Receipt Rendering Container - FORCED A4 DIMENSIONS */}
            {receiptData && (
                <div id="receipt-for-pdf" className="fixed top-0 left-[-9999px] w-[794px] min-h-[1123px] bg-white text-black p-12 font-sans z-[-1] flex flex-col relative overflow-hidden">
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
                            <p className="text-base font-mono text-gray-500 mt-1 font-bold">#{receiptData.id.slice(0, 8).toUpperCase()}</p>
                        </div>
                    </div>

                    {/* Premium Stamp - Centered globally in the A4 page */}
                    <div className={cn(
                        "receipt-stamp top-[55%] left-[50%] -translate-x-1/2 -translate-y-1/2",
                        receiptData.status === 'completed' ? "text-emerald-600" :
                            (receiptData.status === 'confirmed' || receiptData.status === 'pending') ? "text-amber-500" :
                                receiptData.status === 'cancelled' ? "text-red-600" : "text-gray-400"
                    )}>
                        <span className="stamp-label">ChillThrive Official Recovery</span>
                        <span className="stamp-text">
                            {receiptData.status === 'completed' ? "PAID" :
                                (receiptData.status === 'confirmed' || receiptData.status === 'pending') ? "PAYING AT VENUE" :
                                    receiptData.status === 'cancelled' ? "CANCELLED" : receiptData.status.toUpperCase()}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-10 mb-8">
                        <div>
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Billed To</h3>
                            <p className="font-bold text-xl mb-1 text-gray-900">{receiptData.customer_name || receiptData.full_name}</p>
                            <p className="text-base text-gray-600 mb-1 break-words max-w-[350px]">{receiptData.customer_email || receiptData.email}</p>
                            <p className="text-base text-gray-600">Ph: {formatPhoneNumber(receiptData.customer_phone || receiptData.phone)}</p>
                        </div>
                        <div className="text-right">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Details</h3>
                            <p className="text-base mb-1 text-gray-700">
                                <span className="font-semibold text-gray-900">Date:</span> {format(new Date(receiptData.booking_date || receiptData.event_date), "MMMM dd, yyyy")}
                            </p>
                            {receiptData.time_slot && (
                                <p className="text-base mb-3 text-gray-700"><span className="font-semibold text-gray-900">Time:</span> {receiptData.time_slot}</p>
                            )}
                            {receiptData.location && !receiptData.time_slot && (
                                <p className="text-base mb-3 text-gray-700"><span className="font-semibold text-gray-900">Location:</span> {receiptData.location}</p>
                            )}

                            <div className="text-xs text-gray-400 mb-2 space-y-1 font-mono border-l-2 border-gray-100 pl-2 inline-block text-left">
                                <p>Generated: {format(new Date(), "PPpp")}</p>
                                <p>Status: <span className="uppercase font-bold tracking-wide text-gray-600">{receiptData.status || "CONFIRMED"}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Services Table */}
                    <div className="mb-10">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b-2 border-gray-100">
                                    <th className="py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Service Description</th>
                                    <th className="py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Duration</th>
                                    <th className="py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b border-gray-50">
                                    <td className="py-6">
                                        <p className="font-bold text-lg text-gray-900">{receiptData.services?.name || receiptData.event_title || "Premium Wellness Session"}</p>
                                        <p className="text-sm text-gray-500 mt-1 italic">
                                            {receiptData.event_id ? "Event Registration & Community Session" : "Professional recovery therapy at ChillThrive Wellness Center"}
                                        </p>
                                    </td>
                                    <td className="py-6 text-right font-medium text-gray-700">
                                        {receiptData.services?.duration_minutes ? `${receiptData.services.duration_minutes} mins` : "Full Day"}
                                    </td>
                                    <td className="py-6 text-right font-bold text-gray-900">
                                        ₹{(receiptData.payment_amount || receiptData.price || 0).toLocaleString()}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end border-t-2 border-gray-900 pt-6">
                        <div className="w-64 space-y-3">
                            <div className="flex justify-between text-base">
                                <span className="text-gray-500 font-medium">Subtotal</span>
                                <span className="font-semibold text-gray-900">₹{(receiptData.payment_amount || receiptData.price || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-base">
                                <span className="text-gray-500 font-medium">Tax (GST 0%)</span>
                                <span className="font-semibold text-gray-900">₹0</span>
                            </div>
                            <div className="flex justify-between text-2xl font-bold border-t border-gray-200 pt-4 mt-2">
                                <span className="text-gray-700">Total</span>
                                <span className="text-primary-dark">₹{(receiptData.payment_amount || receiptData.price || 0).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    {/* Footer / Terms */}
                    <div className="mt-auto pt-10 border-t border-gray-100 grid grid-cols-2 gap-10">
                        <div>
                            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-widest mb-3">Center Location</h4>
                            <p className="text-sm text-gray-500 leading-relaxed">
                                ChillThrive Recovery & Wellness Center<br />
                                At Samavesh, Auqa Therapy Centre, Plot no - 3, SD jain school lane, Piplod, Surat, Gujarat 395007<br />
                                <span className="text-xs mt-2 block font-medium">This is a computer-generated receipt.</span>
                            </p>
                        </div>
                        <div className="text-right">
                            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-widest mb-3">Contact Support</h4>
                            <p className="text-sm text-gray-500 leading-relaxed">
                                hello@chillthrive.com<br />
                                {formatPhoneNumber("+919227025160")}<br />
                                www.chillthrive.com
                            </p>
                        </div>
                    </div>
                </div>
            )}
            {/* Cancellation Modal - Advanced & Secure */}
            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent className="sm:max-w-[500px] border-l-4 border-l-primary rounded-xl shadow-2xl max-h-[80vh] overflow-y-auto top-[55%]">
                    <DialogHeader>
                        <DialogTitle className={cn("text-xl font-bold flex items-center gap-2",
                            cancelStep === 0 ? "text-primary" : "text-red-600"
                        )}>
                            {cancelStep === 0 ? <><Settings2 className="w-5 h-5" /> Manage Booking</> : <><ShieldCheck className="w-5 h-5" /> Secure Cancellation</>}
                        </DialogTitle>
                        <DialogDescription className="text-base pt-2">
                            {cancelStep === 0 && "Choose an action for this booking."}
                            {cancelStep === 1 && "Please provide a reason for cancelling this session. This helps us improve our services."}
                            {cancelStep === 2 && "Review our cancellation policy and confirm your request."}
                        </DialogDescription>
                    </DialogHeader>

                    {cancelStep === 0 && (
                        <div className="grid gap-4 py-6">
                            {/* Reschedule Option - Highlighted */}
                            <div
                                className="relative group cursor-pointer rounded-2xl border-2 border-primary/20 hover:border-primary/50 bg-gradient-to-br from-primary/5 to-transparent hover:from-primary/10 transition-all duration-300 p-5 shadow-sm hover:shadow-md"
                                onClick={() => {
                                    const booking = bookings.find(b => b.id === selectedBookingForCancel);
                                    if (booking) {
                                        navigate(`/booking?service=${booking.service_id}&center=${booking.center_id}&mode=reschedule&bookingId=${booking.id}`);
                                    } else {
                                        navigate('/booking');
                                    }
                                }}
                            >
                                <div className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl rounded-tr-lg uppercase tracking-wider">
                                    Recommended
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm group-hover:scale-110 transition-transform duration-300 ring-1 ring-black/5">
                                        <Calendar className="w-6 h-6 text-primary" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">Reschedule Session</h3>
                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                            Keep your credit and move your session to a more convenient date or time.
                                        </p>
                                    </div>
                                    <div className="self-center">
                                        <ArrowRight className="w-5 h-5 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                    </div>
                                </div>
                            </div>

                            {/* Cancel Option */}
                            <div
                                className="group cursor-pointer rounded-2xl border border-border hover:border-red-200 bg-card hover:bg-red-50/50 transition-all duration-300 p-5 shadow-sm hover:shadow-md"
                                onClick={() => setCancelStep(1)}
                            >
                                <div className="flex items-start gap-4">
                                    <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm group-hover:scale-110 transition-transform duration-300 ring-1 ring-black/5">
                                        <XCircle className="w-6 h-6 text-gray-400 group-hover:text-red-500 transition-colors" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <h3 className="font-bold text-lg text-foreground group-hover:text-red-600 transition-colors">Cancel Booking</h3>
                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                            Permanently cancel this reservation. Refunds are subject to our policy.
                                        </p>
                                    </div>
                                    <div className="self-center">
                                        <ArrowRight className="w-5 h-5 text-muted-foreground/50 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {cancelStep === 1 && (
                        <div className="space-y-6 py-4 animate-in fade-in slide-in-from-right-4 duration-300">
                            {/* Proactive Help - Styled as a helpful nudge */}
                            <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 rounded-xl p-4 flex gap-3 items-start">
                                <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-full text-blue-600 shrink-0">
                                    <Sparkles className="w-4 h-4" />
                                </div>
                                <div className="space-y-1">
                                    <h4 className="text-sm font-bold text-blue-900 dark:text-blue-300">Before you cancel...</h4>
                                    <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                                        Did you know you can reschedule this session to a later date for free?
                                        It's instant and keeps your wellness journey on track.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2 text-foreground/80">
                                        <FileText className="w-3.5 h-3.5" /> Reason for Cancellation
                                    </Label>
                                    <Select value={cancelReason} onValueChange={setCancelReason}>
                                        <SelectTrigger className="h-11 bg-background/50 border-input/60 focus:ring-2 focus:ring-red-500/20">
                                            <SelectValue placeholder="Select a reason..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Schedule Conflict">Schedule Conflict</SelectItem>
                                            <SelectItem value="Health Issue">Health / Personal Issue</SelectItem>
                                            <SelectItem value="Booked by Mistake">Booked by Mistake</SelectItem>
                                            <SelectItem value="Found Alternative">Found Alternative</SelectItem>
                                            <SelectItem value="Other">Other (Please specify)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2 text-foreground/80">
                                        <Settings2 className="w-3.5 h-3.5" /> Additional Details
                                        <span className={cn("font-normal ml-auto text-xs", cancelReason === "Other" ? "text-red-500 font-bold" : "text-muted-foreground")}>
                                            {cancelReason === "Other" ? "(Required)" : "(Optional)"}
                                        </span>
                                    </Label>
                                    <Textarea
                                        placeholder={cancelReason === "Other" ? "Please verify the specific reason (min 3 words)..." : "Please share any feedback so we can improve..."}
                                        value={cancelDetails}
                                        onChange={(e) => setCancelDetails(e.target.value)}
                                        className={cn(
                                            "resize-none h-24 bg-background/50 border-input/60 focus-visible:ring-red-500/20",
                                            cancelReason === "Other" && !validateCancelDetails(cancelDetails).valid && "border-red-200 focus-visible:ring-red-500"
                                        )}
                                    />
                                    {cancelReason === "Other" && !validateCancelDetails(cancelDetails).valid && cancelDetails.length > 0 && (
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-red-500 flex items-center gap-1 animate-pulse">
                                                <AlertTriangle className="w-3 h-3" /> {validateCancelDetails(cancelDetails).error}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {cancelStep === 2 && (
                        <div className="space-y-6 py-6 animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="rounded-xl border border-red-100 bg-red-50/50 p-4 text-center space-y-2">
                                <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-2 animate-pulse">
                                    <AlertTriangle className="w-6 h-6 text-red-600" />
                                </div>
                                <h3 className="text-lg font-bold text-red-900">Are you absolutely sure?</h3>
                                <p className="text-sm text-red-700 max-w-[90%] mx-auto">
                                    This action cannot be undone. You will lose your reserved slot.
                                    <br /><span className="font-semibold mt-1 block">Refunds are processed within 5-7 business days.</span>
                                </p>
                            </div>

                            <div className="space-y-3">
                                <Label className="text-center block text-xs uppercase tracking-widest text-muted-foreground font-bold">
                                    Type <span className="text-red-600 select-all">CANCEL</span> to confirm
                                </Label>
                                <Input
                                    className="border-2 border-red-100 focus-visible:border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/10 font-mono tracking-[0.5em] uppercase text-center text-2xl h-14 font-black placeholder:tracking-normal placeholder:font-normal placeholder:text-sm placeholder:text-muted-foreground/50 transition-all"
                                    placeholder="Type CANCEL here"
                                    value={cancelConfirmationText}
                                    onChange={(e) => setCancelConfirmationText(e.target.value)}
                                    maxLength={6}
                                />
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:gap-0 flex-col sm:flex-row">
                        {cancelStep === 0 && (
                            <Button variant="ghost" onClick={() => setCancelDialogOpen(false)} className="w-full sm:w-auto">Close</Button>
                        )}

                        {cancelStep === 1 && (
                            <>
                                <Button variant="ghost" onClick={() => setCancelStep(0)}>Back</Button>
                                <Button
                                    onClick={() => setCancelStep(2)}
                                    disabled={
                                        !cancelReason ||
                                        (cancelReason === "Other" && !validateCancelDetails(cancelDetails).valid)
                                    }
                                    className="bg-red-600 hover:bg-red-700 text-white w-full sm:w-auto"
                                >
                                    Next: Review
                                </Button>
                            </>
                        )}

                        {cancelStep === 2 && (
                            <>
                                <Button variant="ghost" onClick={() => setCancelStep(1)} className="mt-2 sm:mt-0">Back</Button>
                                <Button
                                    onClick={executeCancellation}
                                    disabled={isUpdating || cancelConfirmationText !== "CANCEL"}
                                    className="bg-red-600 hover:bg-red-700 text-white gap-2 w-full sm:w-auto"
                                >
                                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    Confirm Cancellation
                                </Button>
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Layout>
    );
};

export default Profile;
