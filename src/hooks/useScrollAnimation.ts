import { useState, useEffect, useRef, RefObject } from "react";

interface UseScrollAnimationOptions {
    threshold?: number;
    rootMargin?: string;
    triggerOnce?: boolean;
}

export function useScrollAnimation(
    ref: RefObject<Element>,
    options: UseScrollAnimationOptions = {}
) {
    const { threshold = 0.1, rootMargin = "0px", triggerOnce = true } = options;
    const [isVisible, setIsVisible] = useState(false);
    const [hasBeenVisible, setHasBeenVisible] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                const inView = entry.isIntersecting;
                setIsVisible(inView);

                if (inView && !hasBeenVisible) {
                    setHasBeenVisible(true);
                    if (triggerOnce) {
                        observer.disconnect();
                    }
                }
            },
            { threshold, rootMargin }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [ref, threshold, rootMargin, triggerOnce, hasBeenVisible]);

    return { isVisible, hasBeenVisible };
}

// Hook for staggered animations
export function useStaggerAnimation(
    count: number,
    options: UseScrollAnimationOptions = {}
) {
    const refs = useRef<(HTMLElement | null)[]>([]);
    const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set());

    useEffect(() => {
        const observers = refs.current.map((element, index) => {
            if (!element) return null;

            const observer = new IntersectionObserver(
                ([entry]) => {
                    if (entry.isIntersecting) {
                        setVisibleItems((prev) => new Set([...prev, index]));
                        if (options.triggerOnce !== false) {
                            observer.disconnect();
                        }
                    }
                },
                {
                    threshold: options.threshold || 0.1,
                    rootMargin: options.rootMargin || "0px",
                }
            );

            observer.observe(element);
            return observer;
        });

        return () => {
            observers.forEach((observer) => observer?.disconnect());
        };
    }, [count, options.threshold, options.rootMargin, options.triggerOnce]);

    const setRef = (index: number) => (el: HTMLElement | null) => {
        refs.current[index] = el;
    };

    return { setRef, visibleItems };
}

// Hook for scroll progress
export function useScrollProgress() {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const handleScroll = () => {
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;
            const scrollTop = window.scrollY;
            const maxScroll = documentHeight - windowHeight;
            const currentProgress = (scrollTop / maxScroll) * 100;
            setProgress(Math.min(100, Math.max(0, currentProgress)));
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        handleScroll(); // Initial calculation

        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return progress;
}

// Hook for parallax scrolling
export function useParallax(speed: number = 0.5) {
    const [offset, setOffset] = useState(0);

    useEffect(() => {
        const handleScroll = () => {
            requestAnimationFrame(() => {
                setOffset(window.scrollY * speed);
            });
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [speed]);

    return offset;
}
