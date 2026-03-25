import { useState, useEffect } from "react";

// Breakpoints matching Tailwind
export const breakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    "2xl": 1536,
} as const;

export type Breakpoint = keyof typeof breakpoints;

// Hook to detect current breakpoint
export function useBreakpoint() {
    const [breakpoint, setBreakpoint] = useState<Breakpoint>("2xl");

    useEffect(() => {
        const handleResize = () => {
            const width = window.innerWidth;

            if (width < breakpoints.sm) {
                setBreakpoint("sm");
            } else if (width < breakpoints.md) {
                setBreakpoint("md");
            } else if (width < breakpoints.lg) {
                setBreakpoint("lg");
            } else if (width < breakpoints.xl) {
                setBreakpoint("xl");
            } else {
                setBreakpoint("2xl");
            }
        };

        handleResize(); // Initial check
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const isMobile = ["sm", "md"].includes(breakpoint);
    const isTablet = breakpoint === "lg";
    const isDesktop = ["xl", "2xl"].includes(breakpoint);

    return { breakpoint, isMobile, isTablet, isDesktop };
}

// Hook to detect if device is touch-enabled
export function useTouchDevice() {
    const [isTouch, setIsTouch] = useState(false);

    useEffect(() => {
        const checkTouch = () => {
            setIsTouch(
                "ontouchstart" in window ||
                navigator.maxTouchPoints > 0 ||
                (navigator as any).msMaxTouchPoints > 0
            );
        };

        checkTouch();
        window.addEventListener("resize", checkTouch);
        return () => window.removeEventListener("resize", checkTouch);
    }, []);

    return isTouch;
}

// Hook for viewport dimensions
export function useViewport() {
    const [viewport, setViewport] = useState({
        width: typeof window !== "undefined" ? window.innerWidth : 0,
        height: typeof window !== "undefined" ? window.innerHeight : 0,
    });

    useEffect(() => {
        const handleResize = () => {
            setViewport({
                width: window.innerWidth,
                height: window.innerHeight,
            });
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return viewport;
}

// Hook to detect reduced motion preference
export function useReducedMotion() {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        setPrefersReducedMotion(mediaQuery.matches);

        const handleChange = () => {
            setPrefersReducedMotion(mediaQuery.matches);
        };

        mediaQuery.addEventListener("change", handleChange);
        return () => mediaQuery.removeEventListener("change", handleChange);
    }, []);

    return prefersReducedMotion;
}

// Utility function to get responsive value
export function getResponsiveValue<T>(
    values: Partial<Record<Breakpoint, T>>,
    breakpoint: Breakpoint,
    fallback: T
): T {
    const orderedBreakpoints: Breakpoint[] = ["sm", "md", "lg", "xl", "2xl"];
    const currentIndex = orderedBreakpoints.indexOf(breakpoint);

    // Find the closest defined value at or below current breakpoint
    for (let i = currentIndex; i >= 0; i--) {
        const bp = orderedBreakpoints[i];
        if (values[bp] !== undefined) {
            return values[bp]!;
        }
    }

    return fallback;
}
