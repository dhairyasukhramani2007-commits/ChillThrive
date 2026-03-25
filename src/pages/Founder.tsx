import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Quote, Instagram, Mail, Award, Target, Heart, Sparkles, Users, TrendingUp } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import founderImage from "/founder.jpg";

const achievements = [
  { icon: Award, value: "500+", label: "Lives Transformed" },
  { icon: Users, value: "3+", label: "Years Experience" },
  { icon: TrendingUp, value: "98%", label: "Success Rate" },
  { icon: Heart, value: "4.9", label: "Client Rating" },
];

const values = [
  {
    icon: Target,
    title: "Mission-Driven",
    description: "Dedicated to making premium wellness accessible to everyone in Surat and beyond.",
  },
  {
    icon: Heart,
    title: "Wellness First",
    description: "Every decision is guided by what's best for our clients' health and recovery.",
  },
  {
    icon: Sparkles,
    title: "Innovation",
    description: "Constantly evolving our methods with the latest in recovery science.",
  },
];

const FounderPage = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setIsVisible(true);

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Layout>
      {/* Premium Hero Section with Glassmorphism */}
      <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute inset-0 animated-gradient opacity-10" />

        {/* Floating Elements */}
        <div className="absolute top-10 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/15 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 py-20">
          <div className={`max-w-4xl mx-auto text-center transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass mb-6 hover:glass-strong transition-all duration-300">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Meet the Visionary</span>
            </div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold mb-6">
              The Story Behind{" "}
              <span className="gradient-text-radial">Chill Thrive</span>
            </h1>

            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              From a personal wellness journey to building Surat's premier recovery center
            </p>
          </div>
        </div>
      </section>

      {/* Main Content with Premium Cards */}
      <section className="py-20 relative overflow-hidden" ref={sectionRef}>
        {/* Background Decoration */}
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center max-w-7xl mx-auto">
            {/* Image Column with Premium Effects */}
            <div className={`relative transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'}`}>
              <div className="relative rounded-3xl overflow-hidden shadow-premium-lg hover-lift">
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-accent/20 z-10" />

                {/* Main Image */}
                <img
                  src={founderImage}
                  alt="Founder of Chill Thrive"
                  loading="lazy"
                  className="w-full h-auto object-cover aspect-[4/5]"
                />

                {/* Glass Info Card Overlay */}
                <div className="absolute bottom-6 left-6 right-6 glass-strong rounded-2xl p-6 z-20">
                  <p className="text-white font-bold text-2xl mb-1">Founder & CEO</p>
                  <p className="text-white/80">Wellness Entrepreneur</p>
                </div>
              </div>

              {/* Decorative Floating Element */}
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-gradient-to-br from-primary to-accent rounded-full blur-2xl opacity-50 animate-pulse" />
            </div>

            {/* Content Column */}
            <div className={`space-y-8 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'}`}>
              {/* Quote Card */}
              <Card variant="glass" className="p-8 hover-glow">
                <div className="flex gap-4">
                  <Quote className="w-12 h-12 text-primary flex-shrink-0 opacity-50" />
                  <div>
                    <p className="text-lg md:text-xl leading-relaxed text-foreground font-medium italic mb-4">
                      "My journey with ice baths transformed not just my body, but my entire perspective on wellness. I created Chill Thrive to share this life-changing experience with others."
                    </p>
                    <p className="text-sm text-muted-foreground">
                      - Founder, Chill Thrive
                    </p>
                  </div>
                </div>
              </Card>

              {/* Story */}
              <div className="space-y-6">
                <h2 className="text-3xl md:text-4xl font-bold gradient-text-radial">
                  The Journey
                </h2>
                <div className="prose prose-lg max-w-none space-y-4 text-muted-foreground">
                  <p className="leading-relaxed">
                    What started as a personal quest for better recovery has evolved into Surat's first and finest ice bath center. After experiencing the transformative power of cold therapy firsthand, I knew this wasn't just about recovery—it was about unlocking human potential.
                  </p>
                  <p className="leading-relaxed">
                    At Chill Thrive, we've created more than a wellness center. We've built a community where athletes, entrepreneurs, and wellness enthusiasts come together to push their limits and discover what they're truly capable of.
                  </p>
                  <p className="leading-relaxed">
                    Every session, every client transformation, every success story fuels our mission to make premium wellness accessible and to help people thrive, not just survive.
                  </p>
                </div>
              </div>

              {/* Social Links */}
              <div className="flex gap-4 pt-4">
                <Button variant="glass" size="icon" className="hover-lift" asChild>
                  <a href="https://www.instagram.com/chill.thrive/" target="_blank" rel="noopener noreferrer">
                    <Instagram className="w-5 h-5" />
                  </a>
                </Button>
                <Button variant="glass" size="icon" className="hover-lift" asChild>
                  <a href="mailto:hello@chillthrive.com">
                    <Mail className="w-5 h-5" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements Section with Premium Cards */}
      <section className="py-20 bg-gradient-to-b from-muted/30 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass mb-6">
              <Award className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Impact & Achievements</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold gradient-text-radial mb-4">
              Making a Difference
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {achievements.map((achievement, index) => (
              <Card
                key={achievement.label}
                variant="premium"
                className={`p-8 text-center hover-lift transition-all duration-500`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <achievement.icon className="w-8 h-8 text-primary" />
                </div>
                <div className="text-4xl font-bold gradient-text-radial mb-2">
                  {achievement.value}
                </div>
                <div className="text-sm text-muted-foreground font-medium">
                  {achievement.label}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass mb-6">
                <Heart className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold">Our Core Values</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold gradient-text-radial mb-4">
                What Drives Us
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {values.map((value, index) => (
                <Card
                  key={value.title}
                  variant="glass"
                  className={`p-8 hover-lift hover-glow transition-all duration-500`}
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-6">
                    <value.icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{value.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {value.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section with Premium Gradient */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 animated-gradient-fast opacity-20" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <Card variant="glass" className="max-w-4xl mx-auto p-12 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Ready to Start Your{" "}
              <span className="gradient-text-radial">Transformation?</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Join our community and experience the life-changing benefits of premium wellness therapy
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="premium" size="xl" className="shadow-glow">
                <Link to="/booking">Book Your First Session</Link>
              </Button>
              <Button variant="glass" size="xl" className="hover-lift" asChild>
                <Link to="/services">Explore Services</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </Layout>
  );
};

export default FounderPage;
