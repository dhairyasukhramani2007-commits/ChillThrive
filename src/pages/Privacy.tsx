import { Layout } from "@/components/layout/Layout";
import { Separator } from "@/components/ui/separator";
import { Lock, Eye, Server, UserCheck, Mail, Cookie } from "lucide-react";

const Privacy = () => {
    return (
        <Layout>
            {/* Hero Section */}
            <section className="relative py-20 overflow-hidden bg-background">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-background pointer-events-none" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-20" />

                <div className="container mx-auto px-4 relative z-10 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6 animate-fade-in">
                        <Lock className="w-4 h-4" />
                        <span className="text-sm font-semibold">Data Protection</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight animate-slide-up">
                        Privacy <span className="text-primary">Policy</span>
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: "0.1s" }}>
                        Your privacy is paramount. This policy outlines how we collect, use, and protect your personal and health-related information.
                    </p>
                </div>
            </section>

            {/* Content Section */}
            <section className="pb-24">
                <div className="container mx-auto px-4 max-w-4xl">
                    <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-8 md:p-12 shadow-sm">

                        <div className="space-y-12">
                            {/* Information Collection */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <UserCheck className="w-6 h-6 text-primary" />
                                    1. Information We Collect
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground space-y-4">
                                    <p>In order to provide our services safely and effectively, we collect the following types of information:</p>
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li><strong>Personal Identification:</strong> Name, email address, phone number, and emergency contact details.</li>
                                        <li><strong>Health Data:</strong> Information regarding medical conditions relevant to cold water immersion (e.g., cardiovascular history) to ensure your safety.</li>
                                        <li><strong>Usability Data:</strong> Booking history, session preferences, and website usage analytics.</li>
                                    </ul>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Usage of Information */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Eye className="w-6 h-6 text-primary" />
                                    2. How We Use Your Information
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>All data is used strictly for the following purposes:</p>
                                    <ul className="list-disc pl-5 mt-2 space-y-2">
                                        <li>To manage your bookings and schedule.</li>
                                        <li>To evaluate safety suitability for ice bath sessions.</li>
                                        <li>To communicate updates, reminders, and promotional offers (if opted in).</li>
                                        <li>To improve our facility services based on aggregated user feedback.</li>
                                    </ul>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Data Protection */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Server className="w-6 h-6 text-primary" />
                                    3. Data Security & Sovereignty
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        We employ state-of-the-art security protocols to safeguard your information:
                                    </p>
                                    <ul className="list-disc pl-5 mt-2 space-y-2">
                                        <li><strong>Encryption:</strong> All data transmitted between your device and our servers is encrypted using TLS (Transport Layer Security).</li>
                                        <li><strong>Storage:</strong> Personal and health data is stored in secure, encrypted databases with strict access controls.</li>
                                        <li><strong>Access:</strong> Only authorized personnel with a specific business need have access to your personal information.</li>
                                    </ul>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* User Rights */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <UserCheck className="w-6 h-6 text-primary" />
                                    4. Your Rights
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        You have the right to access, correct, or delete your personal data at any time. You may also object to the processing of your data or request data portability. To exercise these rights, please contact our support team.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Cookies */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Cookie className="w-6 h-6 text-primary" />
                                    4. Cookies & Tracking
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        Our website uses cookies to enhance user experience and analyze traffic. You can control cookie preferences through your browser settings. Essential cookies for booking functionality cannot be disabled.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-border/50" />

                            {/* Contact */}
                            <div>
                                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                                    <Mail className="w-6 h-6 text-primary" />
                                    5. Contact Us
                                </h3>
                                <div className="prose prose-muted dark:prose-invert max-w-none text-muted-foreground">
                                    <p>
                                        If you have concerns about your data or wish to request deletion of your information, please contact our Date Protection Officer:
                                    </p>
                                    <p className="mt-2 font-medium text-foreground">
                                        Email: privacy@chillthrive.com<br />
                                        Address: Chill Thrive Wellness Center, Surat, Gujarat.
                                    </p>
                                </div>
                            </div>

                        </div>

                        <div className="mt-12 p-6 bg-muted/30 rounded-2xl border border-border/50 text-center">
                            <p className="text-sm text-muted-foreground">
                                Last updated: February 5, 2026.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </Layout>
    );
};

export default Privacy;
