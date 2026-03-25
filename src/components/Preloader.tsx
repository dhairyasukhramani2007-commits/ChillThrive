import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export const Preloader = ({ onComplete }: { onComplete: () => void }) => {
    const [phase, setPhase] = useState("init");
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const sequence = [
            { t: 500, p: "wireframe" },
            { t: 2000, p: "frost" },
            { t: 3500, p: "image" },
            { t: 5500, p: "complete" }
        ];

        sequence.forEach(step => {
            setTimeout(() => {
                if (step.p === "complete") onComplete();
                else setPhase(step.p);
            }, step.t);
        });

        const timer = setInterval(() => {
            setProgress(prev => (prev >= 100 ? 100 : prev + 0.5));
        }, 20);
        return () => clearInterval(timer);
    }, [onComplete]);

    const silhouettePath = "M 20 65 L 120 65 L 125 55 L 145 55 L 165 45 L 185 45 L 180 60 L 165 95 L 145 105 L 110 120 L 95 160 L 75 160 L 55 140 L 25 125 L 20 90 Z";
    const internalWeb = [
        "M 25 78 L 115 78", "M 50 78 L 45 140", "M 85 78 L 80 120",
        "M 25 95 L 120 98", "M 50 125 L 110 120", "M 60 120 L 70 150",
        "M 100 120 L 90 150"
    ];

    return (
        <motion.div
            className="fixed inset-0 z-[9999] bg-[#020617] flex flex-col items-center justify-center overflow-hidden font-sans text-white p-4"
            exit={{ opacity: 0, scale: 1.1, filter: "blur(20px)" }}
            transition={{ duration: 1 }}
        >

            {/* 1. ATMOSPHERE */}
            <div className="absolute inset-0 bg-[#020617] pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[80vw] h-[80vw] bg-cyan-500/20 rounded-full blur-[80px] md:blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[80vw] h-[80vw] bg-blue-600/20 rounded-full blur-[80px] md:blur-[120px] animate-pulse" />
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#22d3ee 1px, transparent 1px)", backgroundSize: "clamp(20px, 4vw, 40px) clamp(20px, 4vw, 40px)" }} />
            </div>

            {/* 2. STAGE (Responsive Dimensions) */}
            <div className="relative z-10 w-full max-w-[320px] aspect-square flex flex-col items-center justify-center">

                {/* Rotating Rings */}
                <motion.div
                    className="absolute inset-4 md:inset-[-20px] border border-cyan-500/10 rounded-full"
                    animate={{ rotate: 360 }} transition={{ duration: 20, ease: "linear", repeat: Infinity }}
                />
                <motion.div
                    className="absolute inset-8 md:inset-0 border border-t-cyan-400/50 border-r-transparent border-b-transparent border-l-transparent rounded-full"
                    animate={{ rotate: -360 }} transition={{ duration: 3, ease: "linear", repeat: Infinity }}
                />

                {/* LOGO CONTAINER */}
                <div className="relative w-[60%] h-[60%] flex items-center justify-center perspective-1000">

                    <AnimatePresence>
                        {phase === "wireframe" && (
                            <motion.svg
                                viewBox="0 0 200 200" className="absolute w-full h-full drop-shadow-[0_0_10px_#22d3ee]"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            >
                                <motion.path
                                    d={silhouettePath} stroke="#22d3ee" strokeWidth="1" fill="transparent"
                                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, ease: "easeInOut" }}
                                />
                                {internalWeb.map((d, i) => (
                                    <motion.path
                                        key={i} d={d} stroke="#22d3ee" strokeWidth="0.5" fill="transparent"
                                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5 + (i * 0.1), duration: 1 }}
                                    />
                                ))}
                            </motion.svg>
                        )}
                    </AnimatePresence>

                    <AnimatePresence>
                        {phase === "frost" && (
                            <motion.svg
                                viewBox="0 0 200 200" className="absolute w-full h-full"
                                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
                            >
                                <motion.path
                                    d={silhouettePath} fill="url(#frostGrad)"
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}
                                />
                                <defs>
                                    <linearGradient id="frostGrad" x1="0" y1="1" x2="0" y2="0">
                                        <stop offset="0%" stopColor="#083344" />
                                        <stop offset="100%" stopColor="#22d3ee" />
                                    </linearGradient>
                                </defs>
                            </motion.svg>
                        )}
                    </AnimatePresence>

                    {phase === "image" && (
                        <motion.div
                            className="relative w-full h-full"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        >
                            <motion.div
                                className="absolute inset-0 bg-white z-20 mix-blend-overlay rounded-full"
                                initial={{ scale: 0, opacity: 1 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.8 }}
                            />
                            <motion.img
                                src="/logo.png" alt="Chill Thrive" className="w-full h-full object-contain drop-shadow-[0_0_30px_rgba(34,211,238,0.6)]"
                                initial={{ filter: "blur(10px)", scale: 0.9 }} animate={{ filter: "blur(0px)", scale: 1 }} transition={{ duration: 0.8 }}
                                onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                            />
                        </motion.div>
                    )}
                </div>

                {/* TEXT - RESPONSIVE SIZING */}
                <div className="absolute -bottom-16 md:-bottom-20 w-full text-center whitespace-nowrap">
                    <motion.h1
                        className="text-2xl md:text-3xl font-light tracking-[0.3em] uppercase bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-white"
                        animate={{ backgroundPosition: ["0%", "200%"] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                        style={{ backgroundSize: "200% auto" }}
                    >
                        Chill Thrive
                    </motion.h1>

                    <motion.div
                        initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.5 }}
                        className="mt-2 text-[10px] md:text-xs font-bold tracking-[0.3em] md:tracking-[0.4em] text-cyan-500 uppercase flex items-center justify-center gap-2 md:gap-3"
                    >
                        <span className="h-px w-4 md:w-8 bg-cyan-800" />
                        Cryotherapy & Wellness
                        <span className="h-px w-4 md:w-8 bg-cyan-800" />
                    </motion.div>
                </div>

                {/* PROGRESS BAR */}
                <div className="absolute -bottom-28 md:-bottom-32 w-32 md:w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>
        </motion.div>
    );
};
