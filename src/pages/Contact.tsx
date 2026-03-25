import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Phone,
  Mail,
  MapPin,
  Instagram,
  Clock,
  Send,
  CheckCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatPhoneNumber } from "@/lib/utils";

const ContactPage = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.displayName || "",
        email: user.email || "",
        phone: "" // Phone will be fetched from profile if needed
      }));
    }
  }, [user]);

  const normalizePhone = (phone: string) => {
    return phone.replace(/\D/g, ''); // Remove all non-numeric characters
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Validate against user data if logged in
    if (user) {
      const currentPhone = normalizePhone(formData.phone);
      const userPhone = ""; // Phone validation can be done at backend if needed

      // We check if the entered phone ends with the user phone (to handle potential country code mismatches like +91 vs no +91)
      // or just strict match if possible.
      // Let's do a strict check on name and email, and a "contains" check for phone to be safe against formatting.

      const isNameMatch = !user.displayName || formData.name === user.displayName;
      const isEmailMatch = !user.email || formData.email === user.email;
      // Phone match: if user has phone, form phone must contain it (or vice versa) or match.
      // Simplifying to strict string match or simple clean match.
      const isPhoneMatch = !userPhone || currentPhone.includes(userPhone) || userPhone.includes(currentPhone);

      if (!isNameMatch || !isEmailMatch || !isPhoneMatch) {
        toast({
          title: "Data Mismatch",
          description: "Please use your registered account details (Name, Email, Phone).",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }
    }

    // Simulate submission/Processing time
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const message = `*New Message from Contact Form*\n\n*Name:* ${formData.name}\n*Email:* ${formData.email}\n*Phone:* ${formatPhoneNumber(formData.phone)}\n\n*Message:*\n${formData.message}`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/919428833210?text=${encodedMessage}`;

    window.open(whatsappUrl, '_blank');

    toast({
      title: "Message Sent!",
      description: "Redirecting to WhatsApp...",
    });

    setFormData({ name: "", phone: "", email: "", message: "" });
    setIsSubmitting(false);
  };

  return (
    <Layout>
      {/* Premium Hero Section */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/5" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />

        {/* Grid Pattern Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 pt-20">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6 hover:glass-strong transition-all duration-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              <span className="text-sm font-semibold">We're here to help</span>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 tracking-tight">
              Get in <span className="gradient-text-radial">Touch</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground/80 max-w-2xl mx-auto leading-relaxed">
              Have questions about our therapies? Want to book a private session?
              We'd love to hear from you.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 max-w-7xl mx-auto">
            {/* Contact Info */}
            <div className="space-y-12 animate-slide-up" style={{ animationDelay: "0.2s" }}>
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-8">
                  Contact Information
                </h2>

                <div className="grid gap-6">
                  {[
                    {
                      icon: Phone,
                      label: "Phone",
                      value: formatPhoneNumber("+919227025160"),
                      href: "tel:+919227025160",
                      color: "text-blue-500"
                    },
                    {
                      icon: Mail,
                      label: "Email",
                      value: "hello@chillthrive.com",
                      href: "mailto:hello@chillthrive.com",
                      color: "text-purple-500"
                    },
                    {
                      icon: MapPin,
                      label: "Visit Us",
                      value: "At Samavesh, Auqa Therapy Centre, Plot no - 3, SD jain school lane, Piplod, Surat, Gujarat 395007",
                      href: null,
                      color: "text-red-500"
                    },
                    {
                      icon: Instagram,
                      label: "Follow Us",
                      value: "@chill.thrive",
                      href: "https://www.instagram.com/chill.thrive/",
                      color: "text-pink-500"
                    },
                  ].map((item, index) => (
                    <div
                      key={item.label}
                      className="group flex items-start gap-4 p-4 rounded-2xl hover:bg-muted/50 transition-all duration-300 border border-transparent hover:border-border/50"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className={`w-12 h-12 rounded-xl bg-background shadow-sm border border-border/50 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                        <item.icon className={`w-6 h-6 ${item.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">
                          {item.label}
                        </p>
                        {item.href ? (
                          <a
                            href={item.href}
                            target={item.href.startsWith("http") ? "_blank" : undefined}
                            rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                            className="text-lg font-semibold text-foreground hover:text-primary transition-colors block"
                          >
                            {item.value}
                          </a>
                        ) : (
                          <p className="text-lg font-semibold text-foreground leading-snug">{item.value}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hours Card */}
              <Card variant="glass" className="p-8 hover-glow transition-all duration-500">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                    Operating Hours
                  </h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-border/50">
                    <span className="font-medium">Monday - Sunday</span>
                    <span className="text-primary font-bold">7:00 AM - 9:00 PM</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Open on all public holidays</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Contact Form */}
            <div className="relative animate-slide-up" style={{ animationDelay: "0.4s" }}>
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-accent/20 blur-3xl -z-10" />

              <Card className="border-0 shadow-premium-lg overflow-hidden backdrop-blur-sm bg-background/80">
                <CardContent className="p-8 sm:p-10">
                  <div className="mb-8">
                    <h2 className="text-2xl font-bold mb-2">Send us a Message</h2>
                    <p className="text-muted-foreground">We typically respond within 2 hours during operating hours.</p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2 group">
                      <Label htmlFor="name" className="text-sm font-medium transition-colors group-focus-within:text-primary">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        className="h-12 bg-muted/30 border-border/50 focus:bg-background transition-all duration-300 rounded-xl"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="space-y-2 group">
                        <Label htmlFor="email" className="text-sm font-medium transition-colors group-focus-within:text-primary">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="john@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          required
                          className="h-12 bg-muted/30 border-border/50 focus:bg-background transition-all duration-300 rounded-xl"
                        />
                      </div>
                      <div className="space-y-2 group">
                        <Label htmlFor="phone" className="text-sm font-medium transition-colors group-focus-within:text-primary">Phone</Label>
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="+91 98765 43210"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="h-12 bg-muted/30 border-border/50 focus:bg-background transition-all duration-300 rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 group">
                      <Label htmlFor="message" className="text-sm font-medium transition-colors group-focus-within:text-primary">Message</Label>
                      <Textarea
                        id="message"
                        placeholder="Hello, I would like to know more about..."
                        rows={5}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                        className="resize-none bg-muted/30 border-border/50 focus:bg-background transition-all duration-300 rounded-xl p-4"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-14 text-lg font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] transition-all duration-300"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Sending...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>Send Message</span>
                          <Send className="w-5 h-5" />
                        </div>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="mb-6 text-center">
              <h2 className="text-3xl font-bold mb-2">Find Us</h2>
              <p className="text-muted-foreground">Visit our wellness center in Surat</p>
            </div>

            <div className="rounded-3xl overflow-hidden shadow-premium-lg border border-border/50 relative group bg-gradient-to-br from-muted/50 to-muted/30">
              {/* Map Container with Fixed Aspect Ratio */}
              <div className="relative w-full h-[400px] sm:h-[500px] md:h-[600px]">
                {/* Gradient Fallback Background */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-muted/50 to-accent/5" />

                {/* Google Maps Iframe */}
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3720.9654778586173!2d72.7719262!3d21.153772099999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be04d71f6a8ac3b%3A0xb610c6ffed190bbe!2sChill%20thrive%20Ice%20bath!5e0!3m2!1sen!2sin!4v1769023577403!5m2!1sen!2sin"
                  className="absolute top-0 left-0 w-full h-full grayscale hover:grayscale-0 transition-all duration-700 z-10"
                  style={{ border: 0 }}
                  allowFullScreen={true}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Chill Thrive Location"
                  aria-label="Google Maps showing Chill Thrive location"
                />
              </div>

              {/* Interaction Hint */}
              <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg text-sm font-medium border border-border/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20">
                Click to interact
              </div>

              {/* Open in Maps Button */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
                <a
                  href="https://maps.app.goo.gl/ypPZkdKbuimj9RrPA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 font-semibold text-sm"
                >
                  <MapPin className="w-4 h-4" />
                  <span className="max-[529px]:hidden">Open in Google Maps</span>
                  <span className="min-[530px]:hidden">Open</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default ContactPage;
