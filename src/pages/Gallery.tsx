import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Camera, ZoomIn, Share2, Download, ArrowUpRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { SwipeableGallery } from "@/components/ui/SwipeableGallery";
import { useHapticFeedback } from "@/hooks/useHapticFeedback";
import { toast } from "sonner";

import gallery1 from "@/assets/gallery/gallery1.jpg";
import gallery2 from "@/assets/gallery/gallery2.jpg";
import gallery3 from "@/assets/gallery/gallery3.jpg";
import gallery4 from "@/assets/gallery/gallery4.jpg";
import gallery5 from "@/assets/gallery/gallery5.jpg";
import gallery6 from "@/assets/gallery/gallery6.jpg";
import gallery7 from "@/assets/gallery/gallery7.jpg";
import gallery8 from "@/assets/gallery/gallery8.jpg";
import gallery9 from "@/assets/gallery/gallery9.jpg";
import gallery10 from "@/assets/gallery/gallery10.jpg";


interface GalleryImage {
  id: string;
  image_url: string;
  title: string | null;
  description: string | null;
  category: string;
}


const localImages: GalleryImage[] = [
  {
    id: "local-1",
    image_url: gallery1,
    title: "Chill Thrive Experience",
    description: "Experience the ultimate rejuvenation.",
    category: "Sessions"
  },
  {
    id: "local-2",
    image_url: gallery2,
    title: "Ice Bath Therapy",
    description: "Recovery and wellness focused.",
    category: "Therapy"
  },
  {
    id: "local-3",
    image_url: gallery3,
    title: "Community Events",
    description: "Join our thriving community.",
    category: "Events"
  },
  {
    id: "local-4",
    image_url: gallery4,
    title: "Premium Facilities",
    description: "State of the art ice baths.",
    category: "Facility"
  },
  {
    id: "local-5",
    image_url: gallery5,
    title: "Wellness Journey",
    description: "Start your journey today.",
    category: "Sessions"
  },
  {
    id: "local-6",
    image_url: gallery6,
    title: "Group Sessions",
    description: "Challenge yourself with friends.",
    category: "Events"
  },
  {
    id: "local-7",
    image_url: gallery7,
    title: "Our Center",
    description: "Peaceful environment for recovery.",
    category: "Facility"
  },
  {
    id: "local-8",
    image_url: gallery8,
    title: "Chill Thrive Experience",
    description: "Experience the ultimate rejuvenation.",
    category: "Sessions"
  },
  {
    id: "local-9",
    image_url: gallery9,
    title: "Chill Thrive Experience",
    description: "Experience the ultimate rejuvenation.",
    category: "Sessions"
  },
  {
    id: "local-10",
    image_url: gallery10,
    title: "Chill Thrive Experience",
    description: "Experience the ultimate rejuvenation.",
    category: "Sessions"
  },
];

const Gallery = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [isVisible, setIsVisible] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const haptic = useHapticFeedback();

  useEffect(() => {
    fetchImages();

    // REAL-TIME: Optimized with debouncing
    let debounceTimer: NodeJS.Timeout;
    const debouncedFetch = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fetchImages(), 300);
    };

    const channel = supabase
      .channel('gallery_realtime_optimized')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery_images' },
        () => debouncedFetch())
      .subscribe();

    return () => {
      clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (gridRef.current) {
      observer.observe(gridRef.current);
    }

    return () => observer.disconnect();
  }, [loading]);

  const fetchImages = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("gallery_images")
        .select("id, image_url, title, description, category")
        .eq("is_visible", true)
        .order("display_order", { ascending: true });

      if (error) {
        console.error("Error fetching gallery images:", error);
        // Fallback to local images if DB fetch fails (optional, helps development)
        setImages([...localImages]);
      } else if (data && data.length > 0) {
        setImages(data as GalleryImage[]);
      } else {
        // Database is working but empty, so show default local images
        // This ensures the site doesn't look empty initially
        setImages([...localImages]);
      }
    } catch (e) {
      console.error("Exception fetching gallery images:", e);
      setImages([...localImages]);
    } finally {
      setLoading(false);
    }
  };


  const categories = ["all", ...new Set(images.map((img) => img.category))];
  const filteredImages = activeCategory === "all"
    ? images
    : images.filter((img) => img.category === activeCategory);

  // Transform images for SwipeableGallery
  const galleryImages = filteredImages.map((img) => ({
    id: img.id,
    url: img.image_url,
    title: img.title,
    description: img.description,
    category: img.category,
  }));

  const openLightbox = (index: number) => {
    setSelectedIndex(index);
    setIsGalleryOpen(true);
    haptic.light();
  };

  const closeLightbox = () => {
    setIsGalleryOpen(false);
  };

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    haptic.selection();
  };

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold text-xs uppercase tracking-wider mb-6 animate-fade-in">
            <Camera className="w-4 h-4" />
            Visual Stories
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 animate-slide-up">
            Our <span className="text-primary">Gallery</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Explore moments from our ice bath sessions, community events, and behind-the-scenes content
          </p>
        </div>
      </section>

      {/* Category Filter */}
      <section className="py-6 sticky top-16 md:top-20 z-30 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center p-1.5 rounded-full bg-muted/30 backdrop-blur-md border border-white/5 w-fit mx-auto">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => handleCategoryChange(category)}
                className={cn(
                  "relative px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 capitalize z-10",
                  activeCategory === category
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {activeCategory === category && (
                  <div className="absolute inset-0 bg-primary rounded-full shadow-md -z-10 animate-fade-in" />
                )}
                {category === "all" ? "All Photos" : category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="py-12 sm:py-16 md:py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8" ref={gridRef}>
          {loading ? (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="break-inside-avoid rounded-2xl overflow-hidden mb-6">
                  <Skeleton className="w-full h-80" />
                </div>
              ))}
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
                <Camera className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No images available yet</h3>
              <p className="text-muted-foreground">
                Check back soon for photos from our sessions and events!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 auto-rows-[300px]" ref={gridRef}>
              {filteredImages.map((image, index) => {
                // Bento Grid Logic: Calculate spans based on index (repetitive pattern)
                const isFeatured = index % 12 === 0 || index % 12 === 7; // Large square
                const isTall = index % 12 === 3 || index % 12 === 10;   // Vertical tall
                const isWide = index % 12 === 5;                        // Horizontal wide

                return (
                  <div
                    key={image.id}
                    className={cn(
                      "group relative rounded-3xl overflow-hidden cursor-pointer bg-muted border border-border/50 shadow-lg hover:shadow-primary/20 transition-all duration-500",
                      isFeatured ? "md:col-span-2 md:row-span-2" : "",
                      isTall ? "md:row-span-2" : "",
                      isWide ? "md:col-span-2" : "",
                      isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                    )}
                    style={{ transitionDelay: `${index * 50}ms` }}
                    onClick={() => openLightbox(index)}
                  >
                    <div className="absolute inset-0 w-full h-full">
                      <img
                        src={image.image_url}
                        alt={image.title || "Gallery image"}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-40 group-hover:opacity-100 transition-opacity duration-500" />
                    </div>

                    {/* Top Actions */}
                    <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-[-10px] group-hover:translate-y-0">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 text-white border-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (navigator.share) {
                            navigator.share({
                              title: image.title || "Chill Thrive Hub",
                              url: window.location.href
                            }).catch(() => {
                              navigator.clipboard.writeText(window.location.href);
                              toast.success("Link copied!");
                            });
                          }
                        }}
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <div className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                        <ZoomIn className="h-4 w-4" />
                      </div>
                    </div>

                    {/* Category Badge */}
                    <div className="absolute top-6 left-6 opacity-100 transition-opacity duration-300">
                      <span className="px-4 py-1.5 rounded-full bg-primary/20 backdrop-blur-md border border-white/10 text-[10px] font-black uppercase tracking-widest text-white">
                        {image.category}
                      </span>
                    </div>

                    {/* Content on hover */}
                    <div className="absolute bottom-0 left-0 right-0 p-8 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500">
                      {image.title && (
                        <h3 className="font-black text-2xl text-white mb-2 leading-tight tracking-tight">{image.title}</h3>
                      )}
                      {image.description && (
                        <p className="text-sm text-white/70 line-clamp-2 mb-4 font-medium">{image.description}</p>
                      )}
                      <div className="flex items-center text-[10px] font-black text-primary uppercase tracking-[0.2em]">
                        <span>View Experience</span>
                        <ArrowUpRight className="ml-2 w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Swipeable Gallery Lightbox */}
      <SwipeableGallery
        images={galleryImages}
        initialIndex={selectedIndex}
        isOpen={isGalleryOpen}
        onClose={closeLightbox}
        onIndexChange={setSelectedIndex}
      />
    </Layout>
  );
};

export default Gallery;
