import { useState, useRef, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { X, ZoomIn, ZoomOut, RotateCcw, Share2, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useHapticFeedback } from "@/hooks/useHapticFeedback";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";

interface SwipeableGalleryProps {
  images: {
    id: string;
    url: string;
    title?: string | null;
    description?: string | null;
    category?: string;
  }[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}

export function SwipeableGallery({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
  onIndexChange,
}: SwipeableGalleryProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Ref for zoom image tracking
  const zoomImageRef = useRef<HTMLImageElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Refs for gesture handling
  const touchStartRef = useRef({ x: 0, y: 0 });
  const lastTouchRef = useRef({ x: 0, y: 0 });
  const initialScaleRef = useRef(1);
  const initialPinchDistanceRef = useRef(0);

  const haptic = useHapticFeedback();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // Sync external index with internal carousel state
  useEffect(() => {
    if (isOpen && api) {
      api.scrollTo(initialIndex, true);
    }
  }, [isOpen, initialIndex, api]);

  // Sync internal carousel change with state and callback
  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      const idx = api.selectedScrollSnap();
      setCurrentIndex(idx);
      onIndexChange?.(idx);
      // Reset zoom on slide change
      resetZoom();
    };

    api.on("select", onSelect);
    // api.on("reInit", onSelect); // Removing reInit listener to prevent zoom reset loop

    return () => {
      api.off("select", onSelect);
      // api.off("reInit", onSelect);
    };
  }, [api, onIndexChange]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        api?.scrollPrev();
        haptic.selection();
      }
      if (e.key === "ArrowRight") {
        api?.scrollNext();
        haptic.selection();
      }
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") zoomIn();
      if (e.key === "-") zoomOut();
      if (e.key === "0") resetZoom();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, api, haptic, onClose]);

  // Disable carousel swiping when zoomed in
  // Removed reInit approach as it causes resets. We will handle this via event propagation stopping.

  // Prevent background scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const resetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const zoomIn = () => {
    setScale((prev) => Math.min(prev * 1.5, 4));
    haptic.light();
  };

  const zoomOut = () => {
    setScale((prev) => {
      const newScale = prev / 1.5;
      if (newScale <= 1.1) {
        return 1;
      }
      return newScale;
    });
    haptic.light();
  };

  // Reset position when scale goes back to 1
  useEffect(() => {
    if (scale === 1) {
      setPosition({ x: 0, y: 0 });
    }
  }, [scale]);

  // Helper for touch distance
  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    // If not multi-touch and scale is normal, let Embla handle it.
    // If multi-touch OR zoom active, we handle it and stop propagation.
    if (e.touches.length === 2 || (e.touches.length === 1 && scale > 1)) {
      e.stopPropagation();
    }

    if (e.touches.length === 2) {
      // Pinch start
      initialPinchDistanceRef.current = getTouchDistance(e.touches);
      initialScaleRef.current = scale;
    } else if (e.touches.length === 1 && scale > 1) {
      // Pan start
      setIsDragging(true);
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 || (e.touches.length === 1 && scale > 1)) {
      e.stopPropagation();
    }

    if (e.touches.length === 2) {
      // Pinch move
      const currentDistance = getTouchDistance(e.touches);
      if (initialPinchDistanceRef.current > 0) {
        const scaleChange = currentDistance / initialPinchDistanceRef.current;
        const newScale = Math.min(Math.max(initialScaleRef.current * scaleChange, 1), 4);
        setScale(newScale);
      }
    } else if (e.touches.length === 1 && scale > 1 && isDragging) {
      // Pan move
      e.preventDefault(); // Prevent default scroll
      const dx = e.touches[0].clientX - lastTouchRef.current.x;
      const dy = e.touches[0].clientY - lastTouchRef.current.y;

      setPosition(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    // Also stop propagation on end to prevent random clicks/swipes
    if (scale > 1) e.stopPropagation();

    setIsDragging(false);
    initialPinchDistanceRef.current = 0;
    if (scale < 1.1) resetZoom();
  };

  // Double tap to zoom
  const lastTapRef = useRef(0);
  const handleDoubleTap = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;
    lastTapRef.current = now;

    // We only want to handle double tap on the image wrapper
    if (timeSinceLastTap < 300) {
      if (scale > 1) {
        resetZoom();
      } else {
        setScale(2.5);
        haptic.medium();
      }
    }
  }, [scale, haptic]);

  const currentImage = images[currentIndex] || images[0];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md animate-in fade-in duration-300"
    >
      {/* Ambient Background Effect */}
      <div
        className="absolute inset-0 opacity-30 transition-opacity duration-1000 z-0 overflow-hidden"
        style={{
          backgroundImage: `url(${currentImage.url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(100px) saturate(1.5)',
          transform: 'scale(1.2)'
        }}
      />
      <div className="absolute inset-0 bg-black/40 z-0" />

      {/* Background dismiss click area */}
      <div className="absolute inset-0" onClick={() => { if (scale === 1) onClose(); }} />

      {/* Top Bar Controls */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent">
        {/* Counter */}
        <div className="text-white/90 font-medium text-sm bg-black/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
          {currentIndex + 1} / {images.length}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-white hover:bg-white/20"
            onClick={() => {
              const link = document.createElement('a');
              link.href = currentImage.url;
              link.download = currentImage.title || `gallery-image-${currentIndex}.jpg`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
          >
            <Download className="w-5 h-5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-white hover:bg-white/20"
            onClick={async () => {
              if (currentImage && navigator.share) {
                try {
                  await navigator.share({
                    title: currentImage.title || 'Gallery Image',
                    text: currentImage.description || 'Chill Thrive Hub',
                    url: currentImage.url
                  });
                } catch (e) { }
              }
            }}
          >
            <Share2 className="w-5 h-5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-white hover:bg-white/20 bg-white/10"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Main Carousel Area */}
      <div className="absolute inset-0 flex items-center justify-center p-0 sm:p-4 h-full pointer-events-none">
        <Carousel
          setApi={setApi}
          className="w-full h-full pointer-events-auto"
          opts={{
            loop: true,
            duration: 25
          }}
        >
          <CarouselContent className="h-full ml-0">
            {images.map((img, index) => (
              <CarouselItem key={img.id} className="h-full pl-0 flex items-center justify-center relative">
                {/* Image Container */}
                <div
                  className={cn(
                    "relative w-full h-full flex items-center justify-center touch-none", // Removed overflow-hidden to allow zoom expansion
                    index === currentIndex ? "z-10" : "z-0"
                  )}
                  style={{ touchAction: "none" }} // Force touch action none
                  onTouchStart={index === currentIndex ? handleTouchStart : undefined}
                  onTouchMove={index === currentIndex ? handleTouchMove : undefined}
                  onTouchEnd={index === currentIndex ? handleTouchEnd : undefined}
                  onClick={index === currentIndex ? handleDoubleTap : undefined}
                >
                  <div
                    style={{
                      transform: index === currentIndex
                        ? `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`
                        : 'scale(1) translate(0px, 0px)',
                      transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0, 0.2, 1)',
                      willChange: 'transform',
                      height: '100%',
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.title || ''}
                      className="max-h-[85vh] sm:max-h-[90vh] w-auto max-w-[100vw] object-contain select-none shadow-2xl"
                      draggable={false}
                      loading={Math.abs(currentIndex - index) <= 1 ? "eager" : "lazy"}
                    />
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          {/* Navigation Arrows (Visible on all screens now) */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 text-white backdrop-blur-sm border border-white/10 hover:bg-black/60 pointer-events-auto"
              onClick={() => {
                api?.scrollPrev();
                haptic.selection();
              }}
              disabled={!api?.canScrollPrev() && !api?.scrollSnapList().length} // Embla loop handles this
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 text-white backdrop-blur-sm border border-white/10 hover:bg-black/60 pointer-events-auto"
              onClick={() => {
                api?.scrollNext();
                haptic.selection();
              }}
            >
              <ChevronRight className="w-6 h-6" />
            </Button>
          </div>
        </Carousel>
      </div>

      {/* Bottom Controls / Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent z-50">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-end sm:items-center justify-between gap-4">
          <div className="text-white flex-1 animate-slide-up w-full sm:w-auto">
            {currentImage.title && <h3 className="text-lg sm:text-2xl font-bold mb-1">{currentImage.title}</h3>}
            {currentImage.description && <p className="text-white/80 text-sm max-w-xl line-clamp-2">{currentImage.description}</p>}
          </div>

          <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="text-white hover:bg-white/10 rounded-full h-10 w-10 sm:h-12 sm:w-12"
                onClick={(e) => {
                  e.stopPropagation();
                  zoomOut();
                }}
                disabled={scale <= 1}
              >
                <ZoomOut className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>
              <span className="text-white/60 text-xs w-10 text-center hidden xs:block">{Math.round(scale * 100)}%</span>
              <Button
                size="icon"
                variant="ghost"
                className="text-white hover:bg-white/10 rounded-full h-10 w-10 sm:h-12 sm:w-12"
                onClick={(e) => {
                  e.stopPropagation();
                  zoomIn();
                }}
                disabled={scale >= 4}
              >
                <ZoomIn className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>
            </div>

            {scale > 1 && (
              <Button
                size="icon"
                variant="ghost"
                className="text-white hover:bg-white/10 rounded-full h-10 w-10 sm:h-12 sm:w-12"
                onClick={(e) => {
                  e.stopPropagation();
                  resetZoom();
                }}
              >
                <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
