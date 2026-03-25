import { auth } from "@/integrations/firebase/client";
import { supabase } from "@/integrations/supabase/client";

// TEMPORARY SHIM: Direct RPC calls until Edge Functions are deployed
// This bypasses the secure-action Edge Function and calls the Database RPCs directly.
export const callSecureAction = async (action: string, payload: any = {}) => {
    const user = auth.currentUser;
    const email = user?.email;

    // console.log(`[SecureShim] Calling ${action} for ${email || 'guest'}`);

    try {
        if (action === 'sync_profile') {
            // payload: { fullName, avatarUrl, phone }
            // We must have an email to sync. 
            if (!email) throw new Error("User email required for profile sync");

            const { data, error } = await (supabase as any).rpc('sync_user_profile', {
                p_email: email,
                p_full_name: payload.fullName || user?.displayName,
                p_avatar_url: payload.avatarUrl || user?.photoURL,
                p_phone: payload.phone || null
            });

            if (error) throw error;
            return data;
        }

        if (action === 'get_my_profile') {
            if (!email) throw new Error("Not authenticated");
            const { data, error } = await (supabase as any).rpc('get_profile_by_email', {
                p_email: email
            });
            if (error) throw error;
            // RPC returns array
            const results = data as any[];
            return (results && results.length > 0) ? results[0] : null;
        }

        if (action === 'update_booking_status') {
            // payload: { bookingId, status, reason }
            if (!email) throw new Error("Authentication required");
            
            const { error } = await (supabase as any).rpc('admin_update_booking_status', {
                p_booking_id: payload.bookingId,
                p_status: payload.status,
                p_admin_email: email,
                p_reason: payload.reason || null
            });
            if (error) throw error;
            return { success: true };
        }

        if (action === 'get_admin_users') {
            const { data, error } = await (supabase as any).rpc('get_admin_users_list');
            if (error) throw error;
            return data;
        }

        if (action === 'manage_gallery') {
            // Updated to use Postgres RPC to avoid Edge Function deployment issues
            if (!email) throw new Error("Authentication required");

            const { data, error } = await (supabase as any).rpc('manage_gallery_rpc', {
                p_params: payload,
                p_user_email: email
            });

            if (error) throw error;
            // RPC returns the result directly, or wrapped.
            // My RPC returns jsonb.
            return data;
        }

        if (action === 'manage_services') {
            if (!email) throw new Error("Authentication required");

            const { data, error } = await (supabase as any).rpc('manage_services_rpc', {
                p_params: payload,
                p_user_email: email
            });

            if (error) throw error;
            return data;
        }

        if (action === 'manage_testimonials') {
            if (!email) throw new Error("Authentication required");

            const { data, error } = await (supabase as any).rpc('manage_testimonials_rpc', {
                p_params: payload,
                p_user_email: email
            });

            if (error) throw error;
            return data;
        }

        if (action === 'manage_events') {
            // Allow 'join' operation without strict check here if we want public vanity counts
            // Other operations (insert, update, delete) are protected inside the RPC itself
            const { data, error } = await (supabase as any).rpc('manage_events_rpc', {
                p_params: payload,
                p_user_email: email || null
            });

            if (error) throw error;
            return data;
        }

        if (action === 'manage_user_roles') {
            if (!email) throw new Error("Authentication required");
            const { data, error } = await (supabase as any).rpc('manage_user_roles_rpc', {
                p_params: payload,
                p_user_email: email
            });
            if (error) throw error;
            return data;
        }

        if (action === 'manage_time_slots') {
            if (!email) throw new Error("Authentication required");
            const { data, error } = await (supabase as any).rpc('manage_time_slots_rpc', {
                p_params: payload,
                p_user_email: email
            });
            if (error) throw error;
            return data;
        }

        if (action === 'manage_site_settings') {
            if (!email) throw new Error("Authentication required");
            const { data, error } = await (supabase as any).rpc('manage_site_settings_rpc', {
                p_params: payload,
                p_user_email: email
            });
            if (error) throw error;
            return data;
        }

        if (action === 'manage_blocked_dates') {
            if (!email) throw new Error("Authentication required");
            const { data, error } = await (supabase as any).rpc('manage_blocked_dates_rpc', {
                p_params: payload,
                p_user_email: email
            });
            if (error) throw error;
            return data;
        }

        if (action === 'manage_page_settings') {
            if (!email) throw new Error("Authentication required");
            const { data, error } = await (supabase as any).rpc('manage_page_settings_rpc', {
                p_params: payload,
                p_user_email: email
            });
            if (error) throw error;
            return data;
        }

        if (action === 'manage_centers') {
            if (!email) throw new Error("Authentication required");
            
            const { data, error } = await (supabase as any).rpc('manage_centers_rpc', {
                p_params: payload,
                p_user_email: email
            });
            
            if (error) throw error;
            return data;
        }

        if (action === 'cancel_booking') {
            if (!email) throw new Error("Authentication required");

            // payload: { bookingId, reason, details }
            const { data, error } = await (supabase as any).rpc('customer_cancel_booking', {
                p_booking_id: payload.bookingId,
                p_user_email: email,
                p_reason: payload.reason || 'Other',
                p_details: payload.details || '',
                p_user_agent: navigator.userAgent,
                p_ip_address: null 
            });

            if (error) throw error;
            return data;
        }

        if (action === 'reschedule_booking') {
            if (!email) throw new Error("Authentication required");

            // payload: { bookingId, date, timeSlot, centerId }
            const { data, error } = await (supabase as any).rpc('customer_reschedule_booking', {
                p_booking_id: payload.bookingId,
                p_user_email: email,
                p_new_date: payload.date,
                p_new_time_slot: payload.timeSlot,
                p_new_center_id: payload.centerId || null,
                p_user_agent: navigator.userAgent,
                p_ip_address: null
            });

             if (error) throw error;
             return data;
        }

        throw new Error(`Unknown action: ${action}`);

    } catch (error: any) {
        console.error(`[SecureShim] Error in ${action}:`, error);
        throw error;
    }
};
