import { useState } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
    MapPin, Building2, Star, Navigation, ArrowRight, Search,
    Map, Info, Phone, Mail, Instagram, Globe, Calendar, Car,
    Users, CheckCircle2, X, RefreshCw
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface Center {
    id: string;
    name: string;
    address: string;
    city?: string;
    state?: string;
    description?: string;
    image_url?: string;
    distance_km?: number;
    opening_time: string;
    closing_time: string;
    amenities_rating?: number;
    facilities?: string[];
    latitude?: number;
    longitude?: number;
    google_maps_link?: string | null;
    phone?: string;
    email?: string;
    whatsapp_number?: string;
    instagram_handle?: string;
    website_url?: string;
    capacity?: number;
    parking_slots?: number;
    special_features?: string[] | string;
    booking_notes?: string;
}

interface CenterSelectionProps {
    centers: Center[];
    selectedCenter: string | null;
    loadingCenters: boolean;
    onSelectCenter: (id: string) => void;
    loadingCenters: boolean;
    onSelectCenter: (id: string) => void;
}

export const CenterSelection = ({
    centers,
    selectedCenter,
    loadingCenters,
    onSelectCenter,
}: CenterSelectionProps) => {

    const [viewingCenter, setViewingCenter] = useState<Center | null>(null);

    const openDirections = (center: Center, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent card selection when clicking button
        if (center.google_maps_link) {
            window.open(center.google_maps_link, '_blank');
        } else if (center.latitude && center.longitude) {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${center.latitude},${center.longitude}`, '_blank');
        }
    };

    const handleViewDetails = (center: Center, e: React.MouseEvent) => {
        e.stopPropagation();
        setViewingCenter(center);
    };

    if (loadingCenters) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(2)].map((_, i) => (
                    <div key={i} className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
                        <div className="h-40 bg-muted rounded-lg animate-pulse" />
                        <div className="h-6 w-3/4 bg-muted rounded animate-pulse" />
                        <div className="h-4 w-full bg-muted rounded animate-pulse" />
                        <div className="flex gap-2">
                            <div className="h-8 w-20 bg-muted rounded animate-pulse" />
                            <div className="h-8 w-20 bg-muted rounded animate-pulse" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (centers.length === 0) {
        return (
            <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
                <Building2 className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-50" />
                <p className="text-lg font-medium text-foreground">No centers available</p>
                <p className="text-sm text-muted-foreground">Please try again later or contact support.</p>
            </div>
        );
    }

    // Sort centers: specific selected center first, then default order
    const sortedCenters = [...centers].sort((a, b) => {
        if (a.id === selectedCenter) return -1;
        if (b.id === selectedCenter) return 1;
        return 0;
    });

    return (
        <div className="space-y-4">
            {/* Search or GPS Location */}
            {/* Center List */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {sortedCenters.map((center, index) => {
                    const isSelected = selectedCenter === center.id;

                    return (
                        <motion.div
                            key={center.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <div
                                onClick={() => onSelectCenter(center.id)}
                                className={cn(
                                    "relative overflow-hidden rounded-xl border-2 transition-all duration-300 cursor-pointer group bg-card hover:shadow-lg",
                                    isSelected
                                        ? "border-primary shadow-primary/20 scale-[1.01]"
                                        : "border-border/50 hover:border-primary/50"
                                )}
                            >
                                {/* Image / Header Section */}
                                <div className="relative h-32 bg-gradient-to-br from-primary/5 to-primary/10 overflow-hidden">
                                    {center.image_url ? (
                                        <img
                                            src={center.image_url}
                                            alt={center.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center opacity-10">
                                            <Building2 className="w-16 h-16" />
                                        </div>
                                    )}

                                    {/* Badges */}
                                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                                    </div>

                                    {center.amenities_rating && (
                                        <div className="absolute top-2 right-2 bg-white/90 dark:bg-black/70 backdrop-blur-md px-2 py-1 rounded-full flex items-center gap-1 text-xs font-bold shadow-sm">
                                            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                            {center.amenities_rating.toFixed(1)}
                                        </div>
                                    )}
                                </div>

                                {/* Content Section */}
                                <div className="p-4 space-y-3">
                                    <div>
                                        <div className="flex justify-between items-start gap-2">
                                            <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">
                                                {center.name}
                                            </h3>
                                            <div className={cn(
                                                "w-5 h-5 rounded-full border border-primary flex items-center justify-center flex-shrink-0 transition-colors mt-1",
                                                isSelected ? "bg-primary" : "bg-transparent"
                                            )}>
                                                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-1.5 text-sm text-muted-foreground mt-1">
                                            <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                            <span className="line-clamp-2">{center.address}, {center.city}</span>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-col gap-2 pt-1 border-t border-border/50">
                                        <div className="flex items-center justify-between gap-3">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 text-xs flex-1 gap-1.5 hover:bg-muted/50 font-semibold"
                                                onClick={(e) => handleViewDetails(center, e)}
                                            >
                                                <Info className="w-3.5 h-3.5" />
                                                View Details
                                            </Button>

                                            {(center.google_maps_link || (center.latitude && center.longitude)) && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-9 text-xs flex-1 gap-1.5 group/btn hover:border-primary/50 hover:bg-primary/5 font-medium"
                                                    onClick={(e) => openDirections(center, e)}
                                                >
                                                    <Navigation className="w-3.5 h-3.5 group-hover/btn:text-primary transition-colors" />
                                                    Directions
                                                </Button>
                                            )}
                                        </div>

                                        {isSelected && (
                                            <div className="flex items-center justify-center gap-1.5 py-1.5 bg-primary/10 rounded-lg text-[10px] font-bold text-primary animate-in fade-in zoom-in-95">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                SELECTED CENTER
                                            </div>
                                        )}
                                    </div>

                                    {/* Info Footer */}
                                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/50">
                                        <span>{center.opening_time.slice(0, 5)} - {center.closing_time.slice(0, 5)}</span>
                                        {center.facilities && (
                                            <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold">
                                                {center.facilities.length} Facilities
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>


            {/* Center Details Dialog */}
            <Dialog open={!!viewingCenter} onOpenChange={(open) => !open && setViewingCenter(null)}>
                <DialogContent className="sm:max-w-[750px] max-h-[90vh] overflow-y-auto p-0 border-none bg-background shadow-2xl rounded-2xl">
                    {viewingCenter && (
                        <div className="flex flex-col">
                            {/* Hero Image */}
                            <div className="relative h-48 sm:h-64 bg-muted">
                                {viewingCenter.image_url ? (
                                    <img
                                        src={viewingCenter.image_url}
                                        alt={viewingCenter.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/20">
                                        <Building2 className="w-20 h-20 text-primary/20" />
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <div className="absolute bottom-6 left-6 right-6">
                                    <div className="flex items-center gap-2 mb-2">
                                        {viewingCenter.amenities_rating && (
                                            <Badge className="bg-yellow-400 text-black border-none font-bold">
                                                <Star className="w-3 h-3 mr-1 fill-black" />
                                                {viewingCenter.amenities_rating.toFixed(1)}
                                            </Badge>
                                        )}
                                        <Badge variant="outline" className="text-white border-white/30 backdrop-blur-md">
                                            Center ID: {viewingCenter.id.slice(0, 8).toUpperCase()}
                                        </Badge>
                                    </div>
                                    <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                                        {viewingCenter.name}
                                    </h2>
                                    <p className="text-white/80 text-sm flex items-center gap-1.5 mt-1">
                                        <MapPin className="w-3.5 h-3.5" />
                                        {viewingCenter.address}, {viewingCenter.city}
                                    </p>
                                    {(viewingCenter.google_maps_link || (viewingCenter.latitude && viewingCenter.longitude)) && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="mt-4 bg-white/20 hover:bg-white/30 border-white/30 text-white backdrop-blur-md font-bold gap-2"
                                            onClick={(e) => openDirections(viewingCenter, e)}
                                        >
                                            <Navigation className="w-4 h-4" />
                                            Get Directions
                                        </Button>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 text-white rounded-full backdrop-blur-md"
                                    onClick={() => setViewingCenter(null)}
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <div className="p-6 sm:p-8 space-y-8">
                                {/* Description Section */}
                                <div className="space-y-3">
                                    <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
                                        <Info className="w-5 h-5 text-primary" />
                                        About this Center
                                    </h3>
                                    <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                                        {viewingCenter.description || "No description provided for this center."}
                                    </p>
                                </div>

                                {/* Key Info Grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <div className="flex items-center gap-2 text-primary mb-1">
                                            <Calendar className="w-4 h-4" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Hours</span>
                                        </div>
                                        <p className="text-sm font-semibold">{viewingCenter.opening_time.slice(0, 5)} - {viewingCenter.closing_time.slice(0, 5)}</p>
                                    </div>
                                    <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <div className="flex items-center gap-2 text-primary mb-1">
                                            <Users className="w-4 h-4" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Capacity</span>
                                        </div>
                                        <p className="text-sm font-semibold">{viewingCenter.capacity || "--"} People</p>
                                    </div>
                                    <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <div className="flex items-center gap-2 text-primary mb-1">
                                            <Car className="w-4 h-4" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Parking</span>
                                        </div>
                                        <p className="text-sm font-semibold">{viewingCenter.parking_slots || "0"} Slots</p>
                                    </div>
                                    <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <div className="flex items-center gap-2 text-primary mb-1">
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Status</span>
                                        </div>
                                        <p className="text-sm font-semibold text-green-500">Operating</p>
                                    </div>
                                </div>

                                {/* Features & Amenities */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-4">
                                        <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Main Facilities</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {viewingCenter.facilities && viewingCenter.facilities.length > 0 ? (
                                                viewingCenter.facilities.map((f, i) => (
                                                    <span key={i} className="px-3 py-1 bg-primary/5 border border-primary/20 text-primary text-xs font-medium rounded-full">
                                                        {f}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-xs text-muted-foreground italic">Standard wellness facilities</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Special Features</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {viewingCenter.special_features ? (
                                                (Array.isArray(viewingCenter.special_features)
                                                    ? viewingCenter.special_features
                                                    : viewingCenter.special_features.split(',')).map((s, i) => (
                                                        <span key={i} className="px-3 py-1 bg-accent/5 border border-accent/20 text-accent-foreground text-xs font-medium rounded-full">
                                                            {s.trim()}
                                                        </span>
                                                    ))
                                            ) : (
                                                <span className="text-xs text-muted-foreground italic">Premium recovery equipment</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Contact & Social */}
                                <div className="pt-6 border-t border-border/50">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Contact Info</h4>
                                            <div className="space-y-2">
                                                {viewingCenter.phone && (
                                                    <div className="flex items-center gap-3 text-sm">
                                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                                            <Phone className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <a href={`tel:${viewingCenter.phone}`} className="hover:text-primary transition-colors">{viewingCenter.phone}</a>
                                                    </div>
                                                )}
                                                {viewingCenter.email && (
                                                    <div className="flex items-center gap-3 text-sm">
                                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                                            <Mail className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <a href={`mailto:${viewingCenter.email}`} className="hover:text-primary transition-colors underline-offset-4 hover:underline">{viewingCenter.email}</a>
                                                    </div>
                                                )}
                                                {viewingCenter.whatsapp_number && (
                                                    <div className="flex items-center gap-3 text-sm">
                                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                                            <Phone className="w-4 h-4 text-green-500" />
                                                        </div>
                                                        <span className="text-muted-foreground">WhatsApp: </span>
                                                        <span className="font-medium text-foreground">{viewingCenter.whatsapp_number}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Connect Online</h4>
                                            <div className="flex gap-3">
                                                {viewingCenter.instagram_handle && (
                                                    <a href={`https://instagram.com/${viewingCenter.instagram_handle.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 rounded-xl bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white shadow-lg hover:scale-105 transition-transform">
                                                        <Instagram className="w-5 h-5" />
                                                        <span className="text-xs font-bold uppercase">Instagram</span>
                                                    </a>
                                                )}
                                                {viewingCenter.website_url && (
                                                    <a href={viewingCenter.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 rounded-xl bg-primary text-white shadow-lg hover:scale-105 transition-transform">
                                                        <Globe className="w-5 h-5" />
                                                        <span className="text-xs font-bold uppercase">Website</span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Booking Notes */}
                                {viewingCenter.booking_notes && (
                                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-900/20 rounded-xl">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-yellow-700 dark:text-yellow-400 mb-1 flex items-center gap-1.5">
                                            <Info className="w-3.5 h-3.5" />
                                            Important Booking Notes
                                        </h4>
                                        <p className="text-sm text-yellow-800 dark:text-yellow-200/80">
                                            {viewingCenter.booking_notes}
                                        </p>
                                    </div>
                                )}

                                <div className="pt-4 flex justify-between items-center bg-muted/20 p-6 -mx-8 sm:-mx-8 border-t border-border/50 sticky bottom-0 z-30 backdrop-blur-md">
                                    <div className="hidden sm:block">
                                        <p className="text-xs text-muted-foreground">Ready to start your recovery?</p>
                                        <p className="text-sm font-bold">Secure your session now.</p>
                                    </div>
                                    <Button
                                        className="h-12 px-8 gap-2 shadow-xl hover:shadow-primary/20 w-full sm:w-auto"
                                        onClick={() => {
                                            onSelectCenter(viewingCenter.id);
                                            setViewingCenter(null);
                                        }}
                                    >
                                        {selectedCenter === viewingCenter.id ? "Continue Booking" : "Select this Center"}
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};
