import { cn } from "@/lib/utils";

// Page loader with brand animation
export function PageLoader() {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-background">
            <div className="relative">
                {/* Animated rings */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-32 h-32 rounded-full border-4 border-primary/20 animate-ping" />
                    <div className="absolute w-24 h-24 rounded-full border-4 border-accent/20 animate-ping" style={{ animationDelay: "0.5s" }} />
                    <div className="absolute w-16 h-16 rounded-full border-4 border-primary/40 animate-spin" />
                </div>

                {/* Logo */}
                <div className="relative z-10 w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-2xl shadow-primary/50 animate-pulse">
                    <span className="text-3xl font-bold text-white">CT</span>
                </div>
            </div>

            {/* Loading text */}
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2">
                <p className="text-muted-foreground font-medium animate-pulse">
                    Loading your experience...
                </p>
            </div>
        </div>
    );
}

// Skeleton loader for content
export function Skeleton({
    className,
    ...props
}: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                "animate-pulse rounded-lg bg-muted relative overflow-hidden",
                "before:absolute before:inset-0",
                "before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent",
                "before:animate-shimmer",
                className
            )}
            {...props}
        />
    );
}

// Card skeleton
export function CardSkeleton() {
    return (
        <div className="card-premium p-6 space-y-4">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="flex gap-2 pt-2">
                <Skeleton className="h-10 w-24 rounded-full" />
                <Skeleton className="h-10 w-24 rounded-full" />
            </div>
        </div>
    );
}

// Section loader
export function SectionLoader() {
    return (
        <div className="py-20 container mx-auto px-4">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="space-y-3 text-center">
                    <Skeleton className="h-8 w-64 mx-auto" />
                    <Skeleton className="h-12 w-96 mx-auto" />
                    <Skeleton className="h-5 w-full max-w-2xl mx-auto" />
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <CardSkeleton key={i} />
                    ))}
                </div>
            </div>
        </div>
    );
}

// Inline loader for buttons
export function ButtonLoader({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
    const sizeClasses = {
        sm: "w-4 h-4 border-2",
        md: "w-5 h-5 border-2",
        lg: "w-6 h-6 border-3",
    };

    return (
        <div
            className={cn(
                "rounded-full border-white/30 border-t-white animate-spin",
                sizeClasses[size]
            )}
        />
    );
}

// Shimmer effect overlay
export function ShimmerOverlay({ show }: { show: boolean }) {
    if (!show) return null;

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute inset-0 shimmer opacity-30" />
        </div>
    );
}

// Progress bar
export function ProgressBar({ progress }: { progress: number }) {
    return (
        <div className="fixed top-0 left-0 right-0 z-[150] h-1 bg-muted">
            <div
                className="h-full bg-gradient-to-r from-primary via-accent to-primary transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
            />
        </div>
    );
}
