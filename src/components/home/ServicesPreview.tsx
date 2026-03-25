import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Snowflake, Waves, CloudFog, Sparkles, Clock, Star } from "lucide-react";
import iceBathImage from "@/assets/ice-bath-service.jpg";
import jacuzziImage from "@/assets/jacuzzi-therapy.jpg";
import steamImage from "@/assets/steam-bath.jpg";
import { useEffect, useState, useRef } from "react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { supabase } from "@/integrations/supabase/client";

interface Service {
  id: string;
  name: string;
  description: string | null;
  short_description: string | null;
  price: number;
  duration_minutes: number;
  image_url: string | null;
  badge: string | null;
}

export function ServicesPreview() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetchServices();

    // REAL-TIME: Listen for service changes
    const channel = supabase
      .channel('public:services_preview')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, () => fetchServices())
      .subscribe();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      observer.disconnect();
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .limit(4);

      if (error) throw error;
      setServices((data as any) || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getServiceIcon = (name: string) => {
    if (name.toLowerCase().includes("ice")) return Snowflake;
    if (name.toLowerCase().includes("jacuzzi") || name.toLowerCase().includes("aqua")) return Waves;
    if (name.toLowerCase().includes("steam")) return CloudFog;
    return Sparkles;
  };

  const getGradient = (index: number) => {
    const gradients = [
      "from-primary to-accent",
      "from-amber-500 to-orange-500",
      "from-slate-500 to-slate-600",
      "from-purple-500 to-pink-500"
    ];
    return gradients[index % gradients.length];
  };

  return (
    <section ref={sectionRef} className="py-20 sm:py-28 md:py-36 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-gradient-to-b from-muted/50 via-background to-muted/30" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <SectionHeader
          badge="Our Premium Services"
          title="Recovery & Wellness Therapies"
          subtitle="Choose from our range of premium wellness services designed to help you recover faster, rejuvenate deeper, and thrive stronger."
        />

        {/* Services Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
          {isLoading ? (
            [1, 2, 3, 4].map(i => <div key={i} className="h-[400px] rounded-3xl bg-muted/20 animate-pulse" />)
          ) : services.map((service, index) => {
            const IconComponent = getServiceIcon(service.name);
            const image = service.image_url || (service.name.toLowerCase().includes("ice") ? iceBathImage : service.name.toLowerCase().includes("steam") ? steamImage : jacuzziImage);

            return (
              <Card
                key={service.id}
                className={`group relative overflow-hidden border border-border/50 bg-card shadow-lg hover:shadow-2xl transition-all duration-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                {/* Badge */}
                {service.badge && (
                  <div className="absolute top-4 right-4 z-20 px-3 py-1 rounded-full bg-gradient-to-r from-primary to-accent text-[10px] font-bold text-primary-foreground uppercase tracking-wider shadow-lg">
                    {service.badge}
                  </div>
                )}

                {/* Image */}
                <div className="relative h-48 sm:h-52 overflow-hidden">
                  <img
                    src={image}
                    alt={service.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />

                  <div className={`absolute top-4 left-4 w-12 h-12 rounded-xl bg-gradient-to-br ${getGradient(index)} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>

                  <div className="absolute bottom-4 right-4 px-4 py-2 rounded-xl bg-card border border-border shadow-lg">
                    <span className="text-lg font-bold text-foreground">₹{service.price}</span>
                  </div>
                </div>

                {/* Content */}
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-center gap-1.5 mb-3">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-semibold text-foreground">4.9</span>
                    <span className="text-xs text-muted-foreground">rating</span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                    {service.name}
                  </h3>
                  <p className="text-muted-foreground text-sm mb-5 line-clamp-2 leading-relaxed">
                    {service.short_description || service.description}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-border/50 gap-2">
                    <Link
                      to={`/booking?service=${service.id}`}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        className="w-full rounded-xl font-semibold text-xs hover:scale-105 transition-transform"
                      >
                        Book Now
                      </Button>
                    </Link>
                    <Link
                      to="/services"
                      className="inline-flex items-center gap-1 text-primary font-semibold text-xs group/link hover:gap-2 transition-all px-2"
                    >
                      Details
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* CTA */}
        <div className={`text-center mt-12 sm:mt-16 transition-all duration-700 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <Button asChild size="lg" className="rounded-full h-9 xl:h-11 px-4 xl:px-8 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group overflow-hidden relative bg-primary hover:bg-primary/90 border-0">
            <Link to="/services" className="gap-2 relative z-20 flex items-center justify-center w-full h-full">
              View All Services
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
