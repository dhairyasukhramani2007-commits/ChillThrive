import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    src: string;
    alt: string;
    className?: string;
    priority?: boolean; // Load immediately, don't lazy load
    blurDataURL?: string; // Placeholder for blur effect
    aspectRatio?: string; // e.g., "16/9", "4/3", "1/1"
}

export function OptimizedImage({
    src,
    alt,
    className,
    priority = false,
    blurDataURL,
    aspectRatio,
    ...props
}: OptimizedImageProps) {
    const [isLoaded, setIsLoaded] = useState(false);
    const [isInView, setIsInView] = useState(priority);
    const imgRef = useRef<HTMLImageElement>(null);
    const placeholderRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (priority) {
            // Priority images load immediately
            return;
        }

        if (!imgRef.current) return;

        // Intersection Observer for lazy loading
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setIsInView(true);
                        observer.disconnect();
                    }
                });
            },
            {
                rootMargin: "50px", // Start loading 50px before image enters viewport
            }
        );

        if (placeholderRef.current) {
            observer.observe(placeholderRef.current);
        }

        return () => observer.disconnect();
    }, [priority]);

    const handleLoad = () => {
        setIsLoaded(true);
    };

    return (
        <div
            ref={placeholderRef}
            className={cn("relative overflow-hidden", className)}
            style={aspectRatio ? { aspectRatio } : undefined}
        >
            {/* Blur placeholder */}
            {blurDataURL && !isLoaded && (
                <div
                    className="absolute inset-0 transition-opacity duration-500"
                    style={{
                        backgroundImage: `url("${blurDataURL}")`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        filter: "blur(20px)",
                        transform: "scale(1.1)",
                    }}
                />
            )}

            {/* Loading skeleton */}
            {!isLoaded && !blurDataURL && (
                <div className="absolute inset-0 bg-muted animate-pulse" />
            )}

            {/* Actual image */}
            {isInView && (
                <img
                    ref={imgRef}
                    src={src}
                    alt={alt}
                    onLoad={handleLoad}
                    loading={priority ? "eager" : "lazy"}
                    decoding="async"
                    className={cn(
                        "w-full h-full object-cover transition-opacity duration-500",
                        isLoaded ? "opacity-100" : "opacity-0",
                        className
                    )}
                    {...props}
                />
            )}

            {/* Shimmer effect while loading */}
            {!isLoaded && (
                <div className="absolute inset-0 shimmer" />
            )}
        </div>
    );
}
