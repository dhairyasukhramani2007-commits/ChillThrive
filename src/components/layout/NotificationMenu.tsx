import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ExternalLink } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

// Mock notification type based on DB schema assumption
export type Notification = {
    id: string;
    user_id: string;
    title: string;
    message: string;
    read: boolean;
    link?: string | null;
    created_at: string;
    type?: string;
};

interface NotificationMenuProps {
    scrolled?: boolean;
    showWhiteText?: boolean;
}

export function NotificationMenu({ scrolled, showWhiteText }: NotificationMenuProps) {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const { user, profileId } = useAuth();

    const fetchNotifications = async (targetProfileId: string) => {
        try {
            const { data, error } = await (supabase as any)
                .from("notifications")
                .select("*")
                .eq("user_id", targetProfileId)
                .order("created_at", { ascending: false })
                .limit(20);

            if (error) {
                console.warn("[Notifications] Fetch error:", error);
                return;
            }

            if (data) {
                setNotifications(data as Notification[]);
                setUnreadCount(data.filter((n: any) => !n.read).length);
            }
        } catch (e) {
            console.warn("[Notifications] Exception:", e);
        }
    };

    // 1. Initial Fetch when profileId becomes available
    useEffect(() => {
        if (profileId) {
            fetchNotifications(profileId);
        }
    }, [profileId]);

    // 2. Realtime Subscriptions
    useEffect(() => {
        if (!profileId) return;

        const channel = supabase
            .channel(`notifs_realtime_${profileId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${profileId}`
                },
                (payload) => {
                    const newNotif = payload.new as Notification;

                    // Update local state
                    setNotifications(prev => {
                        if (prev.some(n => n.id === newNotif.id)) return prev;
                        return [newNotif, ...prev];
                    });
                    setUnreadCount(prev => prev + 1);

                    // Show a toast if menu is closed
                    if (!isOpen) {
                        import("sonner").then(({ toast }) => {
                            toast(newNotif.title, {
                                description: newNotif.message,
                                icon: <Bell className="w-4 h-4 text-primary" />,
                                action: newNotif.link ? {
                                    label: "View",
                                    onClick: () => {
                                        if (newNotif.link) {
                                            if (newNotif.link.startsWith("http")) window.open(newNotif.link, "_blank");
                                            else navigate(newNotif.link);
                                        }
                                    }
                                } : undefined
                            });
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [profileId, isOpen, navigate]);

    // 3. Refresh on Open
    useEffect(() => {
        if (isOpen && profileId) {
            fetchNotifications(profileId);
        }
    }, [isOpen]);

    const markAsRead = async (id: string) => {
        await (supabase as any).from("notifications").update({ read: true }).eq("id", id);
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    const markAllAsRead = async () => {
        if (!profileId) return;
        await (supabase as any).from("notifications").update({ read: true }).eq("user_id", profileId);
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
    };

    if (!user) return null;

    return (
        <DropdownMenu open={isOpen} onOpenChange={(open) => {
            setIsOpen(open);
        }}>
            <DropdownMenuTrigger asChild>
                <button
                    className={cn(
                        "relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 overflow-hidden group z-50 hover:scale-105 active:scale-95",
                        scrolled
                            ? "bg-muted/50 hover:bg-muted text-foreground border border-border/50"
                            : showWhiteText && !isOpen
                                ? "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                                : "bg-muted/50 hover:bg-muted text-foreground border border-border/50"
                    )}
                    aria-label="Notifications"
                >
                    <div className={cn(
                        "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-tr from-primary/20",
                    )} />
                    <Bell className="w-5 h-5 relative z-10 transition-transform duration-300 group-hover:rotate-12" />
                    {unreadCount > 0 && (
                        <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-background animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)] z-20" />
                    )}
                </button>
            </DropdownMenuTrigger>

            {/* SCROLLABLE MENU - KEY REQUIREMENT - overflow-y-auto */}
            <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0 rounded-2xl border-border/50 bg-background/95 backdrop-blur-xl shadow-xl overflow-hidden z-[110]">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-muted/30">
                    <h3 className="font-semibold text-sm">Notifications</h3>
                    {unreadCount > 0 && (
                        <button
                            onClick={markAllAsRead}
                            className="text-xs text-primary hover:underline font-medium transition-colors"
                        >
                            Mark all as read
                        </button>
                    )}
                </div>

                <div className="max-h-[60vh] sm:max-h-[400px] overflow-y-auto custom-scrollbar">
                    {notifications.length === 0 ? (
                        <div className="py-20 px-8 text-center text-muted-foreground flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center">
                                <Bell className="w-8 h-8 opacity-20" />
                            </div>
                            <p className="text-sm">No notifications yet</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/20">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className={cn(
                                        "p-5 transition-all duration-300 relative group cursor-pointer border-l-4",
                                        !notification.read ? "bg-primary/5 border-primary" : "bg-transparent border-transparent hover:bg-muted/30"
                                    )}
                                    onClick={() => !notification.read && markAsRead(notification.id)}
                                >
                                    <div className="flex gap-4 items-start">
                                        <div className="flex-1 space-y-1">
                                            <div className="flex justify-between items-start gap-2">
                                                <div className="flex items-center gap-2">
                                                    {!notification.read && (
                                                        <span className="w-2 h-2 bg-primary rounded-full animate-pulse shadow-[0_0_8px_rgba(1,107,150,0.8)]" />
                                                    )}
                                                    <p className={cn("text-base font-bold tracking-tight", !notification.read ? "text-foreground" : "text-muted-foreground")}>
                                                        {notification.title}
                                                    </p>
                                                </div>
                                            </div>
                                            <p className="text-sm text-muted-foreground leading-relaxed pr-8">
                                                {notification.message}
                                            </p>
                                            <p className="text-xs text-muted-foreground/50 pt-1 font-medium italic">
                                                {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                                            </p>

                                            {notification.link && (
                                                <div className="pt-3">
                                                    {notification.link.startsWith("http") ? (
                                                        <a
                                                            href={notification.link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-xl transition-all border border-primary/20 shadow-sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                markAsRead(notification.id);
                                                            }}
                                                        >
                                                            {notification.link.includes("google") ? "Review Booking" : "View Details"}
                                                            <ExternalLink className="w-3.5 h-3.5" />
                                                        </a>
                                                    ) : (
                                                        <Link
                                                            to={notification.link}
                                                            className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-xl transition-all border border-primary/20 shadow-sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                markAsRead(notification.id);
                                                                setIsOpen(false);
                                                            }}
                                                        >
                                                            View Details
                                                            <ExternalLink className="w-3.5 h-3.5" />
                                                        </Link>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
