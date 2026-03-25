
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Bell } from "lucide-react";

export function RealtimeNotifications() {
    useEffect(() => {
        // Subscribe to real-time changes on the events table
        const channel = supabase
            .channel('schema-db-changes')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'events',
                },
                (payload) => {
                    const newEvent = payload.new as any;
                    if (newEvent.is_visible) {
                        toast.info(`New Event House! ${newEvent.title}`, {
                            description: "A new wellness session has been added. Check it out!",
                            icon: <Bell className="w-4 h-4 text-primary" />,
                            duration: 10000,
                        });
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'events',
                },
                (payload) => {
                    const updatedEvent = payload.new as any;
                    const oldEvent = payload.old as any;

                    // Only notify if it was just made visible, or if the date changed
                    if (updatedEvent.is_visible && (!oldEvent.is_visible || updatedEvent.event_date !== oldEvent.event_date)) {
                        toast.info(`Event Updated: ${updatedEvent.title}`, {
                            description: "The event details have been updated. View the latest schedule!",
                            icon: <Bell className="w-4 h-4 text-primary" />,
                            duration: 8000,
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return null; // This component doesn't render anything visually by itself
}
