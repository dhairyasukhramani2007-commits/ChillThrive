import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Maintenance from "@/pages/Maintenance";
import NotFound from "@/pages/NotFound";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface PageSetting {
    id: string;
    path: string;
    is_active: boolean;
    is_maintenance_mode: boolean;
    maintenance_message: string;
}

export const PageGuard = ({ children }: { children: React.ReactNode }) => {
    const location = useLocation();
    const { isAdmin, isStaff, loading: authLoading } = useAuth();

    const [pageSetting, setPageSetting] = useState<PageSetting | null>(null);
    const [globalMaintenance, setGlobalMaintenance] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkPageStatus();

        // Realtime Subscription to DB changes
        const channel = supabase
            .channel('page-guard-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'site_settings'
                },
                () => {
                    checkPageStatus(false);
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'page_settings'
                },
                () => {
                    checkPageStatus(false);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [location.pathname]);

    const checkPageStatus = async (showLoading = true) => {
        if (showLoading && !pageSetting) setLoading(true);

        let path = location.pathname;
        if (path.length > 1 && path.endsWith('/')) {
            path = path.slice(0, -1);
        }

        try {
            const [pageRes, siteRes] = await Promise.all([
                supabase
                    .from('page_settings' as any)
                    .select('*')
                    .eq('path', path)
                    .maybeSingle(),
                supabase
                    .from('site_settings' as any)
                    .select('maintenance_mode')
                    .single()
            ]);

            setPageSetting(pageRes.data as unknown as PageSetting | null);
            setGlobalMaintenance((siteRes.data as any)?.maintenance_mode || false);
        } catch (err) {
            console.error("Error checking page status:", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading || authLoading) {
        return <div className="min-h-screen bg-background"></div>;
    }

    // 0. Check Global Maintenance first
    if (globalMaintenance && !isAdmin && !isStaff) {
        return <Maintenance message="We are currently undergoing scheduled maintenance. Please check back later." />;
    }

    // If no config found for this page, allow access (default behavior)
    if (!pageSetting) {
        return <>{children}</>;
    }

    // 1. Check inactive (404)
    if (!pageSetting.is_active) {
        return <NotFound />;
    }

    // 2. Check Page-Specific Maintenance
    if (pageSetting.is_maintenance_mode) {
        // Only return pure maintenance page now, no admin bypass
        return <Maintenance message={pageSetting.maintenance_message} />;
    }

    return (
        <>
            {children}

        </>
    );
};
