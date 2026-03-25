import { useState, useEffect, useRef } from "react";
import { Star, Quote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TestimonialSkeleton } from "@/components/ui/PageSkeleton";
import { supabase } from "@/integrations/supabase/client";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { googleReviews, Testimonial } from "@/data/testimonials";
import { formatDistanceToNow } from "date-fns";

export function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [, setCurrent] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  const autoplayPlugin = useRef(
    Autoplay({ delay: 4000, stopOnInteraction: true, stopOnMouseEnter: true })
  );

  useEffect(() => {
    fetchTestimonials();

    // REAL-TIME: Listen for testimonial updates
    const channel = supabase
      .channel('public:testimonials_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'testimonials' }, () => fetchTestimonials())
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

  const fetchTestimonials = async () => {
    try {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .eq("is_visible", true)
        .order("display_order", { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        // Map database results to the component's format
        const mappedData: Testimonial[] = data.map((t: any) => ({
          id: t.id,
          customer_name: t.customer_name,
          feedback: t.feedback,
          rating: t.rating || 5,
          date: t.created_at ? formatDistanceToNow(new Date(t.created_at), { addSuffix: true }) : "Recently",
          is_video: t.is_video || false,
          video_url: t.video_url,
          video_thumbnail: t.video_thumbnail,
        }));
        setTestimonials(mappedData);
      } else {
        // Fallback to static reviews if DB is empty
        setTestimonials(googleReviews);
      }
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      setTestimonials(googleReviews);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!api) return;

    setCurrent(api.selectedScrollSnap());
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <section ref={sectionRef} className="py-20 sm:py-28 md:py-36 relative overflow-hidden bg-background">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-background to-muted/50" />
      <div className="absolute top-1/2 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-72 h-72 bg-accent/5 rounded-full blur-3xl -translate-y-1/2" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <SectionHeader
          badge="Client Testimonials"
          title="What our clients say"
          subtitle="Real experiences from our community of wellness enthusiasts who have transformed their lives."
        />

        {/* Testimonials Carousel */}
        <div className={`relative transition-all duration-700 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {[...Array(3)].map((_, i) => (
                <TestimonialSkeleton key={i} />
              ))}
            </div>
          ) : (
            <Carousel
              setApi={setApi}
              opts={{
                align: "start",
                loop: true,
                dragFree: true,
              }}
              plugins={[autoplayPlugin.current]}
              className="w-full"
            >
              <CarouselContent className="-ml-4">
                {testimonials.map((testimonial) => (
                  <CarouselItem key={testimonial.id} className="pl-4 md:basis-1/2 lg:basis-1/3">
                    {/* Text Testimonial Card */}
                    <Card className="group relative bg-card border border-border/50 hover:border-primary/30 hover:shadow-2xl transition-all duration-500 overflow-hidden h-full flex flex-col">
                      {/* Decorative gradient */}
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />

                      <CardContent className="p-6 sm:p-8 flex-1 flex flex-col">
                        {/* Quote Icon */}
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                          <Quote className="w-7 h-7 text-primary" />
                        </div>

                        {/* Feedback */}
                        {/* Feedback */}
                        <p className="text-foreground mb-6 leading-relaxed text-base sm:text-lg line-clamp-6 flex-1">
                          "{testimonial.feedback}"
                        </p>

                        {/* Rating */}
                        <div className="flex items-center gap-1 mb-6">
                          {Array.from({ length: testimonial.rating || 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className="w-5 h-5 fill-amber-400 text-amber-400"
                            />
                          ))}
                        </div>

                        {/* Author */}
                        <div className="flex items-center gap-4 pt-6 border-t border-border/50 mt-auto">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-sm shadow-lg shrink-0">
                            {getInitials(testimonial.customer_name)}
                          </div>
                          <div>
                            <div className="font-bold text-foreground text-base">
                              {testimonial.customer_name}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-green-500" />
                              {testimonial.date || "Verified Customer"}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="-left-4 lg:-left-6" />
              <CarouselNext className="-right-4 lg:-right-6" />
            </Carousel>
          )}
        </div>
      </div>
    </section>
  );
}
