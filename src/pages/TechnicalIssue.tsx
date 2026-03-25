
import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, RefreshCw, Home, WifiOff, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TechnicalIssueProps {
    error?: Error;
    resetErrorBoundary?: () => void;
}

const TechnicalIssue: React.FC<TechnicalIssueProps> = ({ error, resetErrorBoundary }) => {
    const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (error) {
            setErrorMessage(error.message || error.toString());
        }
    }, [error]);

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0f172a] overflow-hidden relative font-sans selection:bg-rose-500/30 selection:text-rose-100">

            {/* --- Broken Atmosphere Background --- */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {/* Deep dark gradient base */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1e1b4b] via-[#0f172a] to-black" />

                {/* Glitch Glows */}
                <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-rose-900/10 blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-900/10 blur-[120px] animate-pulse delay-700" />

                {/* Noise Texture */}
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] mix-blend-overlay" />
            </div>

            {/* --- Main Content --- */}
            <div className="relative z-10 flex flex-col items-center text-center p-6 sm:p-12 max-w-2xl w-full">

                {/* Icon Vessel */}
                <div className="relative mb-8 group">
                    <div className="absolute -inset-4 bg-gradient-to-r from-rose-500/20 to-orange-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />

                    <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl flex items-center justify-center shadow-[0_0_40px_-10px_rgba(244,63,94,0.3)] relative overflow-hidden transition-transform duration-500 group-hover:scale-105 group-hover:border-rose-500/30">
                        <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                        <ServerCrash className="w-10 h-10 text-rose-400/80 group-hover:text-rose-300 transition-colors duration-300 relative z-10" />

                        {/* Internal glitch icon */}
                        <AlertTriangle className="absolute -bottom-2 -right-2 w-12 h-12 text-white/5 rotate-12" />
                    </div>
                </div>

                {/* Text Content */}
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-4 bg-clip-text text-transparent bg-gradient-to-b from-white via-rose-100 to-rose-900/20">
                    System Malfunction
                </h1>

                <p className="text-zinc-400 max-w-[500px] mx-auto leading-relaxed font-light mb-8">
                    The application encountered a critical error and could not complete your request.
                    Our thermal regulators are working on a fix.
                </p>

                {/* Error Details (Dev Mode only or if desired) */}
                {errorMessage && (
                    <div className="w-full max-w-md bg-black/30 border border-rose-500/20 rounded-lg p-4 mb-8 text-left backdrop-blur-md overflow-hidden">
                        <div className="flex items-center gap-2 text-rose-400 mb-2 text-xs uppercase tracking-wider font-semibold">
                            <WifiOff className="w-3 h-3" />
                            Error Diagnostics
                        </div>
                        <code className="block font-mono text-xs text-rose-100/70 break-all whitespace-pre-wrap max-h-32 overflow-y-auto custom-scrollbar">
                            {errorMessage}
                        </code>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
                    <Button
                        size="lg"
                        onClick={() => resetErrorBoundary ? resetErrorBoundary() : window.location.reload()}
                        className="h-12 px-8 min-w-[160px] bg-white text-[#0f172a] hover:bg-rose-50 font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_-5px_rgba(255,255,255,0.3)] hover:shadow-[0_0_30px_-5px_rgba(244,63,94,0.5)] active:scale-[0.98]"
                    >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reboot System
                    </Button>

                    <Button
                        variant="outline"
                        asChild
                        size="lg"
                        className="h-12 px-8 min-w-[160px] border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-rose-500/30 hover:text-rose-100 font-medium uppercase tracking-wider backdrop-blur-md transition-all active:scale-[0.98]"
                    >
                        <Link to="/">
                            <Home className="mr-2 h-4 w-4" />
                            Return Home
                        </Link>
                    </Button>
                </div>

                {/* Footer */}
                <div className="mt-16 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-medium">
                    Error Code: 500_INTERNAL_SERVER_ERROR
                </div>

            </div>
        </div>
    );
};

export default TechnicalIssue;
