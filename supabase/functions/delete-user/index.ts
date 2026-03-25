import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FIREBASE_API_KEY = "AIzaSyDmFnljVkLua8ha_fRJ1oMi95Mx6mjjasE";
// Get this from Firebase Console → Project Settings → Web API Key
const FIREBASE_WEB_API_KEY = Deno.env.get("FIREBASE_WEB_API_KEY") || FIREBASE_API_KEY;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { idToken, targetEmail } = await req.json();

    if (!idToken || !targetEmail) {
      throw new Error("Missing required parameters");
    }

    // 1. Verify admin user
    const verifyUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`;
    const verifyRes = await fetch(verifyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });

    const verifyData = await verifyRes.json();
    if (verifyData.error || !verifyData.users?.[0]?.email) {
      throw new Error("Invalid admin token");
    }

    const adminEmail = verifyData.users[0].email;

    // 2. Initialize Supabase
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // 3. Check admin permission
    const { data: roles } = await supabase.rpc('get_user_roles', { p_email: adminEmail });
    if (!roles?.some((r: { role: string }) => r.role === 'admin')) {
      throw new Error("Only administrators can delete users");
    }

    // 4. Prevent self-deletion
    if (targetEmail === adminEmail) {
      throw new Error("You cannot delete your own account");
    }

    // 5. Get target user's Firebase info
    const lookupRes = await fetch(verifyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: [targetEmail] }),
    });

    const lookupData = await lookupRes.json();
    let firebaseUID: string | null = null;
    let firebaseDeleted = false;
    let firebaseError: string | null = null;

    if (lookupData.users?.[0]) {
      firebaseUID = lookupData.users[0].localId;
      
      // Note: Firebase REST API doesn't support user deletion
      // User must be deleted via Firebase Console or Admin SDK
      firebaseDeleted = false;
      firebaseError = "Firebase REST API limitation - manual deletion required";
    } else {
      // User doesn't exist in Firebase
      firebaseDeleted = true;
    }

    // 6. Delete from Supabase database
    const { error: dbError } = await supabase.rpc('delete_user_completely_rpc', {
      p_params: { email: targetEmail },
      p_user_email: adminEmail
    });

    if (dbError) throw new Error(dbError.message);

    // 7. Return result
    return new Response(
      JSON.stringify({
        success: true,
        databaseDeleted: true,
        firebaseDeleted: firebaseDeleted,
        firebaseUID: firebaseUID,
        firebaseError: firebaseError,
        message: firebaseDeleted
          ? "✅ User deleted from database (no Firebase account found)"
          : `⚠️ User deleted from database. Firebase account (UID: ${firebaseUID}) must be deleted manually.`,
        targetEmail: targetEmail,
        manualFirebaseDeletionRequired: !firebaseDeleted
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error) {
    console.error("Delete User Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        databaseDeleted: false,
        firebaseDeleted: false
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};
serve(handler);
