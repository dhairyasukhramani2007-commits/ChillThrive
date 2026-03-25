import { Shield, Users, Sparkles, HeartPulse, Award, Star, Activity, Play, Pause, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import chillThriveVideo from "@/assets/chillthrive.mp4";

const features = [
  {
    icon: Shield,
    title: "Science-Backed Recovery",
    description: "All our therapies are grounded in scientific research and proven methodologies for optimal results.",
  },
  {
    icon: Users,
    title: "Trained Professionals",
    description: "Our certified wellness experts guide you through every session ensuring safety and effectiveness.",
  },
  {
    icon: Sparkles,
    title: "Premium & Hygienic Setup",
    description: "State-of-the-art facilities with the highest standards of cleanliness and comfort.",
  },
  {
    icon: HeartPulse,
    title: "Community-Driven Wellness",
    description: "Join a community of like-minded individuals committed to health and high-performance living.",
  },
];

const stats = [
  { icon: Users, value: 500, suffix: "+", label: "Happy Clients" },
  { icon: Award, value: 3, suffix: "+", label: "Years Experience" },
  { icon: Activity, value: 1000, suffix: "+", label: "Sessions Done" },
  { icon: Star, value: 4.9, suffix: "", decimals: 1, label: "Average Rating" },
];

export function WhyChillThrive() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Video Controls
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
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

    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    if (isVisible && videoRef.current) {
      videoRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [isVisible]);

  return (
    <section ref={sectionRef} className="py-20 sm:py-28 md:py-36 relative overflow-hidden bg-background">
      {/* Premium Dynamic Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-blue-500/5 via-transparent to-transparent opacity-70" />

      {/* Decorative dividers */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent opacity-50" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent opacity-50" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col gap-16 lg:gap-24">
          {/* Header Section */}
          <div className={`text-center max-w-3xl mx-auto transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
            <SectionHeader
              badge="Why Choose ChillThrive"
              title="Elevate Your Recovery Game"
              subtitle="We combine ancient wisdom with modern science to deliver a recovery experience that transforms your body and mind."
              align="center"
              className="mb-0"
            />
          </div>

          {/* Features Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className={`group relative p-8 rounded-3xl bg-muted/30 border border-white/5 hover:border-primary/20 hover:bg-muted/50 transition-all duration-500 overflow-hidden ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
                style={{ transitionDelay: `${index * 100 + 200}ms` }}
              >
                <div className="relative z-10 flex flex-col items-center text-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm border border-white/10">
                    <feature.icon className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground mb-3 text-lg group-hover:text-primary transition-colors duration-300">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Multimedia Section */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">

            {/* Stats Column */}
            <div className={`lg:col-span-5 grid grid-cols-2 gap-4 sm:gap-6 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'} transition-all duration-700 delay-300`}>
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="group relative overflow-hidden rounded-3xl bg-card/50 border border-white/5 p-6 hover:border-primary/20 hover:shadow-lg transition-all duration-500 backdrop-blur-sm"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10 flex flex-col items-center text-center">
                    <stat.icon className="w-6 h-6 text-foreground/80 mb-3 group-hover:text-primary transition-colors" />
                    <div className="text-3xl font-bold text-foreground mb-1 tracking-tight">
                      <AnimatedCounter
                        end={stat.value}
                        suffix={stat.suffix}
                        decimals={stat.decimals || 0}
                        duration={2500}
                      />
                    </div>
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Premium Video Player Column - Optimized with lazy loading */}
            <div className={`lg:col-span-7 h-[500px] relative group rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10 bg-black ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'} transition-all duration-700 delay-500`}>
              <video
                ref={videoRef}
                className="w-full h-full object-cover transition-transform duration-700 scale-100 group-hover:scale-105"
                muted
                loop
                playsInline
                preload="metadata"
                onClick={togglePlay}
                poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='500'%3E%3Crect fill='%23000000' width='800' height='500'/%3E%3C/svg%3E"
              >
                {isVisible && <source src={chillThriveVideo} type="video/mp4" />}
              </video>


              {/* Cinematic Gradient Overlay */}
              <div className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none transition-opacity duration-500 ${!isPlaying ? 'opacity-80' : 'opacity-40'}`} />

              {/* Center Play Button Icon (Visible on Pause) */}
              <div
                className={`absolute inset-0 flex items-center justify-center transition-all duration-500 pointer-events-none ${isPlaying ? 'opacity-0 scale-110' : 'opacity-100 scale-100'}`}
              >
                <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl">
                  <Play className="w-8 h-8 text-white fill-white ml-1" />
                </div>
              </div>

              {/* Minimalist Controls - Only Mute Toggle */}
              <div className="absolute bottom-6 right-6 z-20">
                <button
                  onClick={toggleMute}
                  className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/10 hover:bg-black/60 flex items-center justify-center transition-all duration-300 text-white/90 group-hover:scale-110 shadow-lg"
                  aria-label={isMuted ? "Unmute video" : "Mute video"}
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}