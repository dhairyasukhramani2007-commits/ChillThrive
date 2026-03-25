import { Layout } from "@/components/layout/Layout";
import { Card, CardContent } from "@/components/ui/card";
import {
  Snowflake,
  Thermometer,
  Brain,
  Heart,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Lightbulb,
  Sparkles
} from "lucide-react";

const AwarenessPage = () => {
  return (
    <Layout>
      {/* Premium Hero */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden py-24 md:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/5" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />

        {/* Animated Particles/Dots */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <span className="inline-flex items-center gap-2 px-6 py-2 rounded-full glass mb-8 text-primary font-bold text-sm uppercase tracking-widest shadow-lg">
              <Brain className="w-4 h-4" />
              Education
            </span>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-8 leading-tight">
              The Science of <br />
              <span className="gradient-text-radial">Recovery</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground/80 max-w-2xl mx-auto leading-relaxed">
              Unlock the body's natural healing potential through scientifically-proven temperature therapy.
            </p>
          </div>
        </div>
      </section>

      {/* What is Cold Therapy */}
      <section className="py-24 relative overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-slide-up">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-8 shadow-inner">
                <Snowflake className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
                What is Cold Therapy?
              </h2>
              <div className="prose prose-lg text-muted-foreground mb-8 space-y-4">
                <p>
                  Cold therapy, or <span className="text-foreground font-medium">cryotherapy</span>, is the practice of exposing the body to cold temperatures to elicit specific physiological responses. It's not just about getting cold—it's about training your nervous system.
                </p>
                <p>
                  At Chill Thrive, we utilize precise temperatures between 10-15°C (50-59°F) to trigger the body's natural defense mechanisms, flooding your system with anti-inflammatory molecules and mood-boosting neurotransmitters.
                </p>
              </div>

              <div className="flex gap-4">
                <div className="p-4 rounded-2xl bg-muted/50 border border-border/50 text-center">
                  <p className="text-3xl font-bold text-primary mb-1">10-15°C</p>
                  <p className="text-sm text-muted-foreground">Optimal Temp</p>
                </div>
                <div className="p-4 rounded-2xl bg-muted/50 border border-border/50 text-center">
                  <p className="text-3xl font-bold text-primary mb-1">2-5 min</p>
                  <p className="text-sm text-muted-foreground">Duration</p>
                </div>
              </div>
            </div>

            <Card className="bg-gradient-to-br from-background to-muted/20 border-primary/20 shadow-premium hover-lift">
              <CardContent className="p-8 sm:p-10">
                <h3 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-3">
                  <Sparkles className="text-primary w-6 h-6" />
                  Key Benefits
                </h3>
                <ul className="space-y-4">
                  {[
                    "Drastically reduces inflammation",
                    "Accelerates muscle recovery",
                    "Boosts dopamine by up to 250%",
                    "Enhances immune system function",
                    "Increases metabolic rate",
                    "Builds mental resilience & discipline",
                    "Improves deep sleep quality",
                  ].map((benefit, index) => (
                    <li key={benefit} className="flex items-start gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors" style={{ animationDelay: `${index * 100}ms` }}>
                      <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-foreground/80 font-medium">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Science Cards */}
      <section className="py-24 bg-gradient-to-b from-muted/30 to-background relative">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              The Physiology
            </h2>
            <p className="text-xl text-muted-foreground">
              What happens inside your body when you take the plunge?
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Heart,
                title: "Vasoconstriction",
                description: "Cold causes blood vessels to constrict, forcing blood to the core to protect vital organs. Upon rewarming, vessels dilate, flushing fresh, oxygen-rich blood through the body.",
                color: "text-red-500"
              },
              {
                icon: Brain,
                title: "Neurochemistry",
                description: "Cold exposure triggers a massive release of norepinephrine and dopamine, sharpening focus, boosting mood, and reducing anxiety for hours.",
                color: "text-purple-500"
              },
              {
                icon: Thermometer,
                title: "Metabolic Activation",
                description: "Shivering and non-shivering thermogenesis activate brown adipose tissue (BAT), which burns calories to generate heat and improves insulin sensitivity.",
                color: "text-orange-500"
              },
            ].map((item, index) => (
              <Card
                key={item.title}
                className="group border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              >
                <CardContent className="p-8">
                  <div className={`w-16 h-16 rounded-2xl bg-background shadow-md border border-border/50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <item.icon className={`w-8 h-8 ${item.color}`} />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground mb-4">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Heat vs Cold Comparison */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Compare Your Therapy
            </h2>
            <p className="text-xl text-muted-foreground">
              Understanding when to use heat versus cold is key to optimal recovery.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <div className="rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-blue-500/5 to-transparent border border-blue-500/20 hover:border-blue-500/40 transition-colors shadow-lg">
              <div className="flex items-center gap-6 mb-8">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center shadow-inner">
                  <Snowflake className="w-8 h-8 text-blue-500" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Cold Therapy</h3>
                  <p className="text-blue-500 font-medium">Recovery & Resilience</p>
                </div>
              </div>
              <ul className="space-y-4">
                {[
                  "Post-workout inflammation",
                  "Acute injury management",
                  "Mental clarity & energy",
                  "Morning routine activation",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-4 text-foreground/80">
                    <CheckCircle className="w-5 h-5 text-blue-500" />
                    <span className="text-lg">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-orange-500/5 to-transparent border border-orange-500/20 hover:border-orange-500/40 transition-colors shadow-lg">
              <div className="flex items-center gap-6 mb-8">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/20 flex items-center justify-center shadow-inner">
                  <Thermometer className="w-8 h-8 text-orange-500" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Heat Therapy</h3>
                  <p className="text-orange-500 font-medium">Relaxation & Flow</p>
                </div>
              </div>
              <ul className="space-y-4">
                {[
                  "Deep muscle relaxation",
                  "Chronic stiffness & pain",
                  "Stress decompression",
                  "Evening winding down",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-4 text-foreground/80">
                    <CheckCircle className="w-5 h-5 text-orange-500" />
                    <span className="text-lg">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Safety Section */}
      <section className="py-24 bg-gradient-to-r from-destructive/5 to-background border-y border-border/50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-6 mb-10">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                Safety First
              </h2>
            </div>

            <p className="text-xl text-muted-foreground mb-10 leading-relaxed">
              Ice baths are a powerful stressor. While beneficial for most, they are not for everyone.
              <span className="font-semibold text-foreground"> Please consult a doctor if you have:</span>
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              {[
                "Cardiovascular disease or heart arrhythmias",
                "Raynaud's disease (Type II)",
                "Cold urticaria (severe cold allergy)",
                "Pregnancy",
                "Uncontrolled high blood pressure",
                "Advanced diabetes or neuropathy",
                "History of seizures",
                "Recent major surgery",
              ].map((condition) => (
                <div key={condition} className="flex items-center gap-4 bg-background border border-destructive/20 p-5 rounded-xl hover:bg-destructive/5 transition-colors">
                  <XCircle className="w-6 h-6 text-destructive flex-shrink-0" />
                  <span className="text-foreground font-medium">{condition}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Myths Debunked */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-bold text-sm uppercase mb-6">
                <Lightbulb className="w-4 h-4" />
                Fact Check
              </span>
              <h2 className="text-4xl md:text-5xl font-bold text-foreground">
                Recovery Myths
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  myth: "Longer is always better",
                  fact: "There is a minimum effective dose. 2-3 minutes is often enough to get full benefits without diminishing returns.",
                },
                {
                  myth: "It's only for athletes",
                  fact: "Metabolic and mental health benefits apply to everyone, not just those looking for physical recovery.",
                },
                {
                  myth: "It must be freezing (0°C)",
                  fact: "Water at 10-15°C is painful enough to trigger the shock response needed for adaptation. Safety matters most.",
                },
                {
                  myth: "Do it immediately after hypertrophy training",
                  fact: "If your goal is maximum muscle growth, wait 4-6 hours after lifting. For recovery/performance, do it anytime.",
                },
              ].map((item, index) => (
                <Card key={item.myth} className="hover-lift border-primary/10">
                  <CardContent className="p-8">
                    <div className="mb-4">
                      <span className="text-xs font-bold text-destructive uppercase tracking-wider block mb-1">Myth</span>
                      <h4 className="text-xl font-bold text-foreground">
                        "{item.myth}"
                      </h4>
                    </div>
                    <div>
                      <span className="text-xs font-bold text-green-500 uppercase tracking-wider block mb-1">Fact</span>
                      <p className="text-muted-foreground leading-relaxed">
                        {item.fact}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default AwarenessPage;
