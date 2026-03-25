import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
// Hardcode the API Key or pass it? Better to pass or hardcode if public.
// From client.ts
const FIREBASE_API_KEY = "AIzaSyDmFnljVkLua8ha_fRJ1oMi95Mx6mjjasE";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
    action: "sync_profile" | "update_booking_status" | "get_admin_users";
    idToken: string;
    payload: any;
}

const handler = async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        const { action, idToken, payload }: RequestBody = await req.json();

        if (!idToken) {
            throw new Error("Missing ID Token");
        }

        // 1. Verify Token with Firebase Integration
        const verifyUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`;
        const verifyRes = await fetch(verifyUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
        });

        const verifyData = await verifyRes.json();

        if (verifyData.error || !verifyData.users || verifyData.users.length === 0) {
            throw new Error("Invalid Token: " + (verifyData.error?.message || "Unknown error"));
        }

        const firebaseUser = verifyData.users[0];
        const userEmail = firebaseUser.email;

        if (!userEmail) {
            throw new Error("User has no email");
        }

        // 2. Initialize Supabase Admin
        if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
            throw new Error("Server configuration error");
        }
        const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

        let result;

        // 3. Handle Actions
        if (action === "sync_profile") {
            // Payload: { fullName, avatarUrl, phone }
            // Security: We trust the email from the Token, not the payload (if payload tried to spoof)

            const { error, data } = await supabaseAdmin.rpc('sync_user_profile', {
                p_email: userEmail, // Validated Email
                p_full_name: payload.fullName || firebaseUser.displayName,
                p_avatar_url: payload.avatarUrl || firebaseUser.photoUrl,
                p_phone: payload.phone
            });
            if (error) throw error;
            result = data;

        } else if (action === "update_booking_status") {
            // Check Admin Role
            const { data: roles } = await supabaseAdmin.rpc('get_user_roles', { p_email: userEmail });
            const isAdmin = roles.some((r: any) => r.role === 'admin' || r.role === 'staff'); // Staff can update too? Assume yes.

            if (!isAdmin) throw new Error("Unauthorized: Admin/Staff only");

            const { data, error } = await supabaseAdmin.rpc('admin_update_booking_status', {
                p_booking_id: payload.bookingId,
                p_status: payload.status
            });
            if (error) throw error;
            result = { success: true };

        } else if (action === "get_admin_users") {
            // Check Admin Role
            const { data: roles } = await supabaseAdmin.rpc('get_user_roles', { p_email: userEmail });
            const isAdmin = roles.some((r: any) => r.role === 'admin');

            if (!isAdmin) throw new Error("Unauthorized: Admin only");

            const { data, error } = await supabaseAdmin.rpc('get_admin_users_list');
            if (error) throw error;
            result = data;
        } else if (action === "get_my_profile") {
            // Get own profile
            const { data, error } = await supabaseAdmin.rpc('get_profile_by_email', { p_email: userEmail });
            if (error) throw error;
            result = (data && data.length > 0) ? data[0] : null;
        } else if (action === "manage_gallery") {
            // Check Admin Role
            const { data: roles } = await supabaseAdmin.rpc('get_user_roles', { p_email: userEmail });
            const isAdmin = roles.some((r: any) => r.role === 'admin' || r.role === 'staff');

            if (!isAdmin) throw new Error("Unauthorized: Admin/Staff only");

            const { operation, tableData, ids, filter } = payload;

            if (operation === 'fetch') {
                const { data, error } = await supabaseAdmin
                    .from("gallery_images")
                    .select("*")
                    .order("display_order", { ascending: true });
                if (error) throw error;
                result = data;
            } else if (operation === 'insert') {
                const { error } = await supabaseAdmin.from("gallery_images").insert(tableData);
                if (error) throw error;
                result = { success: true };
            } else if (operation === 'update') {
                if (ids && ids.length > 0) {
                    // Batch update
                    const { error } = await supabaseAdmin.from("gallery_images").update(tableData).in("id", ids);
                    if (error) throw error;
                    result = { success: true };
                } else if (filter && filter.id) {
                    // Single update by ID
                    const { error } = await supabaseAdmin.from("gallery_images").update(tableData).eq("id", filter.id);
                    if (error) throw error;
                    result = { success: true };
                }
            } else if (operation === 'delete') {
                const { error } = await supabaseAdmin.from("gallery_images").delete().in("id", ids);
                if (error) throw error;
                result = { success: true };
            } else if (operation === 'get_upload_url') {
                const { fileName, contentType } = payload;
                if (!fileName) throw new Error("fileName required");
                // Generate a signed upload URL valid for 60 seconds (or more)
                const { data, error } = await supabaseAdmin.storage
                    .from('gallery-uploads')
                    .createSignedUploadUrl(fileName); // 4th arg is options, default is 60s

                if (error) throw error;
                result = data;
            }
        } else {
            throw new Error("Unknown action");
        }

        return new Response(JSON.stringify({ success: true, data: result }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
        });

    } catch (error: any) {
        console.error("Secure Action Error:", error);
        return new Response(
            JSON.stringify({ success: false, error: error.message }),
            {
                status: 400, // Or 401/403
                headers: { "Content-Type": "application/json", ...corsHeaders },
            }
        );
    }
};

serve(handler);
