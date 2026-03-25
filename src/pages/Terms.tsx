import { Layout } from "@/components/layout/Layout";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, Scale, FileText, AlertTriangle, Clock, CreditCard, Lock } from "lucide-react";

const Terms = () => {
    return (
        <Layout>
            {/* Hero Section */}
            <section className="relative py-20 overflow-hidden bg-background">
                <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-background pointer-events-none" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />

                <div className="container mx-auto px-4 relative z-10 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6 animate-fade-in">
                        <Scale className="w-4 h-4" />
                        <span className="text-sm font-semibold">Legal Agreement</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight animate-slide-up">
                        Terms of <span className="text-primary">Service</span>
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: "0.1s" }}>
                        Please read these terms carefully before using our services. By booking a session or using our facilities, you agree to be bound by these terms.
                    </p>
                </div>
            </section>

            {/* Content Section */}
            <section className="pb-24">
                <div className="container mx-auto px-4 max-w-4xl">
                    <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-8 md:p-12 shadow-sm">

                        <div className="space-y-12">
                            {/* Introduction */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <FileText className="w-6 h-6 text-primary" />
                                    1. Agreement to Terms
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        These Terms of Service constitute a legally binding agreement between you ("User", "Client") and Chill Thrive ("we", "us", "our"), concerning your access to and use of our wellness center, website, and related services.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Health Disclaimer - CRITICAL */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3 text-destructive">
                                    <AlertTriangle className="w-6 h-6" />
                                    2. Health & Safety Disclaimer
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground space-y-4">
                                    <p className="font-medium text-foreground">
                                        Cold water immersion (ice baths) involves physical strain and is not suitable for everyone.
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li>
                                            You confirm that you do not suffer from any medical condition that would prevent you from safely participating in cold therapy, including but not limited to: heart disease, high blood pressure, epilepsy, or pregnancy.
                                        </li>
                                        <li>
                                            You agree to consult with a physician before starting any cold therapy regimen.
                                        </li>
                                        <li>
                                            We reserve the right to refuse service to anyone we deem medically unfit or under the influence of alcohol or drugs.
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Booking & Cancellation */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Clock className="w-6 h-6 text-primary" />
                                    3. Booking & Cancellation Policy
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground space-y-4">
                                    <p>
                                        To ensure smooth operations and fairness to all clients, we adhere to the following policies:
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li>
                                            <strong>Cancellations:</strong> Appointments must be cancelled or rescheduled at least 24 hours in advance to receive a full refund or credit.
                                        </li>
                                        <li>
                                            <strong>Late Arrivals:</strong> Please arrive 10-15 minutes before your scheduled session. Late arrivals may result in a shortened session time to accommodate the next appointment.
                                        </li>
                                        <li>
                                            <strong>No-Shows:</strong> Failure to arrive for a booked session without prior notice will result in the forfeiture of the session fee.
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Liability Waiver */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <ShieldCheck className="w-6 h-6 text-primary" />
                                    4. Liability Waiver
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        By using Chill Thrive facilities, you voluntarily assume all risks associated with participation. You hereby release, waive, and discharge Chill Thrive, its owners, employees, and agents from any and all liability, claims, demands, or causes of action whatsoever arising out of any damage, loss, or injury to you or your property, except where caused by gross negligence or willful misconduct.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Account Security */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Lock className="w-6 h-6 text-primary" />
                                    5. Account Security
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to immediately notify us of any unauthorized use of your account or any other breach of security. We implement robust security measures, including encryption and secure session management, to protect your data.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Payments */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <CreditCard className="w-6 h-6 text-primary" />
                                    5. Payment & Refunds
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        All sessions must be paid for in advance. We accept major credit cards and digital payments. Packages and memberships are non-refundable and non-transferable unless otherwise stated in a specific promotional offer.
                                    </p>
                                </div>
                            </div>

                        </div>

                        <div className="mt-12 p-6 bg-muted/30 rounded-2xl border border-border/50 text-center">
                            <p className="text-sm text-muted-foreground">
                                Last updated: February 5, 2026. <br />
                                If you have any questions about these Terms, please contact us at <a href="mailto:legal@chillthrive.com" className="text-primary hover:underline">legal@chillthrive.com</a>.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </Layout>
    );
};

export default Terms;
