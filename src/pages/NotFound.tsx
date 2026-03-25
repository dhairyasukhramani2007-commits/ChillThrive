import { useLocation, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Home, ArrowLeft, Snowflake, ThermometerSnowflake, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    console.error("404 Error: Captured in the cold at:", location.pathname);
  }, [location.pathname]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    setMousePosition({
      x: (clientX / innerWidth - 0.5) * 30, // Increased movement for more depth
      y: (clientY / innerHeight - 0.5) * 30,
    });
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center bg-[#050a14] overflow-hidden relative font-sans selection:bg-cyan-500/30 selection:text-cyan-100"
      onMouseMove={handleMouseMove}
    >
      {/* --- Frozen Atmosphere Background --- */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Deep cold gradient base */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0f172a] via-[#050a14] to-black" />

        {/* Aurora / Ice Glows */}
        <div
          className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-cyan-900/10 blur-[120px] animate-pulse transition-transform [transition-duration:2000ms] ease-out"
          style={{ transform: `translate(${mousePosition.x * -0.8}px, ${mousePosition.y * -0.8}px)` }}
        />
        <div
          className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-blue-900/10 blur-[120px] animate-pulse delay-1000 transition-transform [transition-duration:2000ms] ease-out"
          style={{ transform: `translate(${mousePosition.x * 0.8}px, ${mousePosition.y * 0.8}px)` }}
        />

        {/* Frost/Noise Texture */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] mix-blend-overlay" />

        {/* Falling Snow Particles (Simulated with simple divs for performance) */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-white/20 blur-[1px] animate-float"
              style={{
                width: Math.random() * 4 + 2 + 'px',
                height: Math.random() * 4 + 2 + 'px',
                top: Math.random() * 100 + '%',
                left: Math.random() * 100 + '%',
                animationDuration: Math.random() * 10 + 10 + 's',
                animationDelay: Math.random() * 5 + 's',
                opacity: Math.random() * 0.5 + 0.1
              }}
            />
          ))}
        </div>
      </div>

      {/* --- Main Content --- */}
      <div className="relative z-10 flex flex-col items-center text-center p-6 sm:p-12 max-w-2xl w-full">

        {/* Frozen Icon Vessel */}
        <div className="relative mb-8 group">
          {/* Outer Glow Ring */}
          <div className="absolute -inset-4 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />

          <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl flex items-center justify-center shadow-[0_0_40px_-10px_rgba(8,145,178,0.3)] relative overflow-hidden transition-transform duration-500 group-hover:scale-105 group-hover:border-cyan-500/30">
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            <ThermometerSnowflake className="w-10 h-10 text-cyan-400/80 group-hover:text-cyan-300 transition-colors duration-300 relative z-10" />

            {/* Internal animation */}
            <Wind className="absolute -bottom-2 -right-2 w-12 h-12 text-white/5 rotate-12" />
          </div>
        </div>

        {/* 404 Typography */}
        <div className="relative mb-2">
          <h1 className="text-[140px] leading-[0.8] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-cyan-900/20 select-none animate-in slide-in-from-bottom-5 fade-in duration-700">
            4<span className="text-cyan-900/30 font-extralight mx-1">0</span>4
          </h1>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-cyan-500/10 blur-[80px] -z-10" />
        </div>

        <div className="space-y-4 animate-in slide-in-from-bottom-5 fade-in duration-700 delay-100">
          <h2 className="text-2xl font-bold text-white tracking-wide uppercase">Deep Freeze</h2>
          <p className="text-zinc-400 max-w-[400px] mx-auto leading-relaxed font-light">
            The page you're looking for has wandered into the uncharted tundra. It might be frozen, deleted, or never existed.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 mt-12 w-full justify-center animate-in slide-in-from-bottom-5 fade-in duration-700 delay-200">
          <Button
            asChild
            size="lg"
            className="h-12 px-8 min-w-[160px] bg-white text-[#050a14] hover:bg-cyan-50 font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_-5px_rgba(255,255,255,0.3)] hover:shadow-[0_0_30px_-5px_rgba(34,211,238,0.5)] active:scale-[0.98]"
          >
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              Warm Up
            </Link>
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="h-12 px-8 min-w-[160px] border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-cyan-500/30 hover:text-cyan-100 font-medium uppercase tracking-wider backdrop-blur-md transition-all active:scale-[0.98]"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Turn Back
          </Button>
        </div>

        {/* Footer info */}
        <div className="mt-20 flex items-center justify-center gap-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-medium animate-pulse">
          <Snowflake className="w-3 h-3 text-cyan-900" />
          <span>Chill Thrive System Status: Offline</span>
          <Snowflake className="w-3 h-3 text-cyan-900" />
        </div>
      </div>
    </div>
  );
};

export default NotFound;
