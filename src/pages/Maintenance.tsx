import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Wrench, Phone, Mail, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const Maintenance = ({ message = "We are currently performing scheduled maintenance. We will be back shortly." }: { message?: string }) => {
    const [contactInfo, setContactInfo] = useState({
        phone: "+91 94288 33210",
        email: "support@chillthrive.com"
    });

    useEffect(() => {
        const fetchSettings = async () => {
            const { data } = await supabase.from("site_settings" as any).select("contact_email, contact_phone").single();
            if (data) {
                const settings = data as any;
                setContactInfo({
                    phone: settings.contact_phone || contactInfo.phone,
                    email: settings.contact_email || contactInfo.email
                });
            }
        };
        fetchSettings();
    }, []);

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
            {/* Background Decor */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-accent/10 rounded-full blur-3xl animate-pulse delay-700" />
            </div>

            <div className="z-10 max-w-2xl w-full">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex justify-center mb-8"
                >
                    <div className="p-6 bg-accent/10 rounded-full relative">
                        <Wrench className="w-16 h-16 text-primary animate-spin-slow" />
                        <AlertTriangle className="w-8 h-8 text-amber-500 absolute -top-1 -right-1 animate-bounce" />
                    </div>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="text-4xl md:text-6xl font-display font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent"
                >
                    Under Maintenance
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4, duration: 0.5 }}
                    className="text-xl text-muted-foreground mb-8 leading-relaxed"
                >
                    {message}
                </motion.p>

                <div className="grid md:grid-cols-2 gap-4 mb-8">
                    <div className="p-4 rounded-xl border bg-card/50 backdrop-blur-sm card-hover">
                        <Phone className="w-6 h-6 text-primary mb-2 mx-auto" />
                        <h3 className="font-semibold">Urgent Inquiry?</h3>
                        <p className="text-sm text-muted-foreground mb-2">Call us directly</p>
                        <a href={`tel:${contactInfo.phone}`} className="text-primary hover:underline font-medium">{contactInfo.phone}</a>
                    </div>
                    <div className="p-4 rounded-xl border bg-card/50 backdrop-blur-sm card-hover">
                        <Mail className="w-6 h-6 text-primary mb-2 mx-auto" />
                        <h3 className="font-semibold">Email Us</h3>
                        <p className="text-sm text-muted-foreground mb-2">We'll respond ASAP</p>
                        <a href={`mailto:${contactInfo.email}`} className="text-primary hover:underline font-medium">{contactInfo.email}</a>
                    </div>
                </div>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="flex flex-col sm:flex-row gap-4 justify-center"
                >
                    <Button asChild variant="outline">
                        <Link to="/">Try Refreshing</Link>
                    </Button>
                    {/* Report Issue Button could go here if we link it to the alert system */}
                </motion.div>

                <div className="mt-12 text-sm text-muted-foreground">
                    <p>Technical Issue ID: {Math.random().toString(36).substring(7).toUpperCase()}</p>
                </div>
            </div>
        </div>
    );
};

export default Maintenance;
