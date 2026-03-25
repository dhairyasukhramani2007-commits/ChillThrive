import { useEffect } from "react";

// Report web vitals for performance monitoring
export function usePerformanceMonitoring() {
    useEffect(() => {
        // Only log in development
        if (process.env.NODE_ENV === "production") return;

        // First Contentful Paint (FCP)
        const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                if (entry.entryType === "paint" && entry.name === "first-contentful-paint") {
                    console.log(`FCP: ${entry.startTime}ms`);
                }
            }
        });

        try {
            observer.observe({ entryTypes: ["paint"] });
        } catch (e) {
            // Browser doesn't support
        }

        // Largest Contentful Paint (LCP)
        const lcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1];
            console.log(`LCP: ${lastEntry.startTime}ms`);
        });

        try {
            lcpObserver.observe({ entryTypes: ["largest-contentful-paint"] });
        } catch (e) {
            // Browser doesn't support
        }

        return () => {
            observer.disconnect();
            lcpObserver.disconnect();
        };
    }, []);
}

// Preload critical resources
export function preloadCriticalAssets() {
    const criticalImages = [
        "/logo.png",
        "/founder.jpg",
        "/hero-ice-bath.jpg",
    ];

    criticalImages.forEach((src) => {
        const link = document.createElement("link");
        link.rel = "preload";
        link.as = "image";
        link.href = src;
        document.head.appendChild(link);
    });
}

// Optimize fonts loading
export function optimizeFontLoading() {
    if ("fonts" in document) {
        // Preload critical fonts
        const fonts = [
            new FontFace("Poppins", "url(/fonts/poppins.woff2)", {
                weight: "400",
                style: "normal",
                display: "swap",
            }),
            new FontFace("Poppins", "url(/fonts/poppins-bold.woff2)", {
                weight: "700",
                style: "normal",
                display: "swap",
            }),
        ];

        fonts.forEach((font) => {
            font.load().then((loadedFont) => {
                (document.fonts as any).add(loadedFont);
            });
        });
    }
}
