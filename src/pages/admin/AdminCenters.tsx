import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, RefreshCw, Plus, MapPin, Edit, Trash2, Upload, Image as ImageIcon, X, Info, Users, Building2, Star, Calendar, Phone, Instagram, Globe, AlertCircle } from "lucide-react";
import { callSecureAction } from "@/lib/secure-api";
import { cn } from "@/lib/utils";
import { extractCoordinatesFromMapsUrl, isShortMapsUrl } from "@/lib/maps-utils";

interface Profile {
    id: string;
    full_name: string;
    email: string;
}

interface Center {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    latitude: number | null;
    longitude: number | null;
    phone: string;
    email: string;
    description: string;
    facilities: string[] | null;
    opening_time: string;
    closing_time: string;
    is_active: boolean;
    display_order: number;
    image_url: string | null;
    google_maps_link: string | null;
    // Advanced fields
    owner_id: string | null;
    manager_id: string | null;
    capacity: number;
    total_rooms: number;
    parking_slots: number;
    amenities_rating: number;
    established_date: string | null;
    license_number: string | null;
    emergency_contact: string | null;
    whatsapp_number: string | null;
    instagram_handle: string | null;
    website_url: string | null;
    operating_days: string[] | null;
    special_features: string[] | null;
    booking_notes: string | null;
    owner_name?: string;
    manager_name?: string;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const AdminCenters = () => {
    const [centers, setCenters] = useState<Center[]>([]);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCenter, setEditingCenter] = useState<Center | null>(null);
    const [uploading, setUploading] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [viewDialogOpen, setViewDialogOpen] = useState(false);
    const [viewingCenter, setViewingCenter] = useState<Center | null>(null);
    const [selectedDays, setSelectedDays] = useState<string[]>(DAYS_OF_WEEK);

    const [formData, setFormData] = useState({
        name: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        latitude: "",
        longitude: "",
        phone: "",
        email: "",
        description: "",
        facilities: "",
        opening_time: "09:00",
        closing_time: "20:00",
        is_active: true,
        display_order: 0,
        image_url: "",
        google_maps_link: "",
        // Advanced fields
        owner_id: "",
        manager_id: "",
        capacity: 10,
        total_rooms: 1,
        parking_slots: 0,
        amenities_rating: 4.0,
        established_date: "",
        license_number: "",
        emergency_contact: "",
        whatsapp_number: "",
        instagram_handle: "",
        website_url: "",
        special_features: "",
        booking_notes: "",
    });

    useEffect(() => {
        fetchCenters();
        fetchProfiles();

        const channel = supabase
            .channel('admin-centers-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'centers' }, () => {
                fetchCenters();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const fetchProfiles = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, email')
                .order('full_name');

            if (error) throw error;
            setProfiles(data || []);
        } catch (error: any) {
            console.error('Error fetching profiles:', error);
        }
    };

    const fetchCenters = async () => {
        setLoading(true);
        try {
            const data = await callSecureAction('manage_centers', {
                operation: 'fetch'
            });
            setCenters(data || []);
        } catch (error: any) {
            toast({ title: "Error fetching centers", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            name: "",
            address: "",
            city: "",
            state: "",
            pincode: "",
            latitude: "",
            longitude: "",
            phone: "",
            email: "",
            description: "",
            facilities: "",
            opening_time: "09:00",
            closing_time: "20:00",
            is_active: true,
            display_order: 0,
            image_url: "",
            google_maps_link: "",
            owner_id: "",
            manager_id: "",
            capacity: 10,
            total_rooms: 1,
            parking_slots: 0,
            amenities_rating: 4.0,
            established_date: "",
            license_number: "",
            emergency_contact: "",
            whatsapp_number: "",
            instagram_handle: "",
            website_url: "",
            special_features: "",
            booking_notes: "",
        });
        setEditingCenter(null);
        setImagePreview(null);
        setSelectedFile(null);
        setSelectedDays(DAYS_OF_WEEK);
    };

    const handleImageUpload = async (file: File) => {
        try {
            setUploading(true);
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
            const filePath = `centers/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('images')
                .upload(filePath, file, { cacheControl: '3600', upsert: false });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('images')
                .getPublicUrl(filePath);

            setFormData({ ...formData, image_url: publicUrl });
            setImagePreview(publicUrl);
            toast({ title: "Image uploaded successfully" });
        } catch (error: any) {
            toast({ title: "Upload failed", description: error.message, variant: "destructive" });
        } finally {
            setUploading(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast({ title: "File too large", description: "Maximum file size is 5MB", variant: "destructive" });
                return;
            }
            if (!file.type.startsWith('image/')) {
                toast({ title: "Invalid file type", description: "Please upload an image file", variant: "destructive" });
                return;
            }
            setSelectedFile(file);
            handleImageUpload(file);
        }
    };

    const handleEdit = (center: Center) => {
        setEditingCenter(center);
        setFormData({
            name: center.name,
            address: center.address,
            city: center.city,
            state: center.state,
            pincode: center.pincode,
            latitude: center.latitude?.toString() || "",
            longitude: center.longitude?.toString() || "",
            phone: center.phone,
            email: center.email,
            description: center.description,
            facilities: center.facilities ? center.facilities.join(", ") : "",
            opening_time: center.opening_time,
            closing_time: center.closing_time,
            is_active: center.is_active,
            display_order: center.display_order,
            image_url: center.image_url || "",
            google_maps_link: center.google_maps_link || "",
            owner_id: center.owner_id || "",
            manager_id: center.manager_id || "",
            capacity: center.capacity || 10,
            total_rooms: center.total_rooms || 1,
            parking_slots: center.parking_slots || 0,
            amenities_rating: center.amenities_rating || 4.0,
            established_date: center.established_date || "",
            license_number: center.license_number || "",
            emergency_contact: center.emergency_contact || "",
            whatsapp_number: center.whatsapp_number || "",
            instagram_handle: center.instagram_handle || "",
            website_url: center.website_url || "",
            special_features: center.special_features ? center.special_features.join(", ") : "",
            booking_notes: center.booking_notes || "",
        });
        setSelectedDays(center.operating_days || DAYS_OF_WEEK);
        setImagePreview(center.image_url);
        setDialogOpen(true);
    };

    const handleView = (center: Center) => {
        setViewingCenter(center);
        setViewDialogOpen(true);
    };

    const toggleDay = (day: string) => {
        setSelectedDays(prev =>
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
        );
    };

    const handleSubmit = async () => {
        if (!formData.name || !formData.address || !formData.city) {
            toast({ title: "Error", description: "Name, Address, and City are required", variant: "destructive" });
            return;
        }

        try {
            const centerData: any = {
                name: formData.name,
                address: formData.address,
                city: formData.city,
                state: formData.state,
                pincode: formData.pincode,
                latitude: formData.latitude || null,
                longitude: formData.longitude || null,
                phone: formData.phone,
                email: formData.email,
                description: formData.description,
                facilities: formData.facilities.split(",").map(f => f.trim()).filter(f => f),
                opening_time: formData.opening_time,
                closing_time: formData.closing_time,
                is_active: formData.is_active,
                display_order: formData.display_order,
                image_url: formData.image_url || null,
                google_maps_link: formData.google_maps_link || null,
                owner_id: formData.owner_id || null,
                manager_id: formData.manager_id || null,
                capacity: formData.capacity,
                total_rooms: formData.total_rooms,
                parking_slots: formData.parking_slots,
                amenities_rating: formData.amenities_rating,
                established_date: formData.established_date || null,
                license_number: formData.license_number,
                emergency_contact: formData.emergency_contact,
                whatsapp_number: formData.whatsapp_number,
                instagram_handle: formData.instagram_handle,
                website_url: formData.website_url,
                operating_days: selectedDays,
                special_features: formData.special_features.split(",").map(f => f.trim()).filter(f => f),
                booking_notes: formData.booking_notes,
            };

            if (editingCenter) {
                await callSecureAction('manage_centers', {
                    operation: 'update',
                    tableData: centerData,
                    filter: { id: editingCenter.id }
                });
                toast({ title: "Center updated successfully" });
            } else {
                await callSecureAction('manage_centers', {
                    operation: 'insert',
                    tableData: centerData
                });
                toast({ title: "Center added successfully" });
            }

            setDialogOpen(false);
            resetForm();
            fetchCenters();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this center? This will affect existing bookings.")) {
            return;
        }

        try {
            await callSecureAction('manage_centers', {
                operation: 'delete',
                filter: { id }
            });
            toast({ title: "Center deleted successfully" });
            fetchCenters();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const updateCenterStatus = async (id: string, is_active: boolean) => {
        try {
            await callSecureAction('manage_centers', {
                operation: 'update',
                tableData: { is_active },
                filter: { id }
            });
            setCenters(centers.map(c => c.id === id ? { ...c, is_active } : c));
            toast({ title: "Center status updated" });
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
            fetchCenters();
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Advanced Center Management</h1>
                    <p className="text-muted-foreground">Manage locations with staff, capacity, and detailed information</p>
                </div>
                <div className="flex gap-2">
                    <Dialog open={dialogOpen} onOpenChange={(open) => {
                        setDialogOpen(open);
                        if (!open) resetForm();
                    }}>
                        <DialogTrigger asChild>
                            <Button className="gap-2">
                                <Plus className="h-4 w-4" />
                                Add Center
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>{editingCenter ? "Edit Center" : "Add New Center"}</DialogTitle>
                                <DialogDescription>
                                    Complete center details with management, capacity, and contact information
                                </DialogDescription>
                            </DialogHeader>

                            <Tabs defaultValue="basic" className="w-full">
                                <TabsList className="grid w-full grid-cols-5">
                                    <TabsTrigger value="basic">Basic Info</TabsTrigger>
                                    <TabsTrigger value="details">Details</TabsTrigger>
                                    <TabsTrigger value="media">Media</TabsTrigger>
                                    <TabsTrigger value="management">Management</TabsTrigger>
                                    <TabsTrigger value="contact">Contact</TabsTrigger>
                                </TabsList>

                                {/* Tab 1: Basic Info */}
                                <TabsContent value="basic" className="space-y-4 mt-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Center Name *</Label>
                                            <Input
                                                id="name"
                                                placeholder="ChillThrive Downtown"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="phone">Phone *</Label>
                                            <Input
                                                id="phone"
                                                placeholder="+91 9428833210"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="address">Address *</Label>
                                        <Input
                                            id="address"
                                            placeholder="Plot no - 3, SD jain school lane"
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="city">City *</Label>
                                            <Input
                                                id="city"
                                                placeholder="Surat"
                                                value={formData.city}
                                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="state">State</Label>
                                            <Input
                                                id="state"
                                                placeholder="Gujarat"
                                                value={formData.state}
                                                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="pincode">Pincode</Label>
                                            <Input
                                                id="pincode"
                                                placeholder="395007"
                                                value={formData.pincode}
                                                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    {/* Google Maps Link Parser - Priority Location Method */}
                                    <div className="space-y-3 p-4 border rounded-xl bg-primary/5 border-primary/20 shadow-sm">
                                        <div className="flex justify-between items-center">
                                            <Label htmlFor="maps_link" className="flex items-center gap-2 text-primary font-bold">
                                                <MapPin className="h-4 w-4" />
                                                Center Location (Google Maps Link) *
                                            </Label>
                                            {formData.latitude && formData.longitude && (
                                                <Badge variant="outline" className="bg-background text-[10px] py-0 h-5 border-primary/30">
                                                    GPS Sync: {parseFloat(formData.latitude).toFixed(4)}, {parseFloat(formData.longitude).toFixed(4)}
                                                </Badge>
                                            )}
                                        </div>
                                        <Input
                                            id="maps_link"
                                            className={cn(
                                                "bg-background border-primary/20",
                                                !formData.latitude && formData.google_maps_link && isShortMapsUrl(formData.google_maps_link) && "border-yellow-500 shadow-[0_0_0_1px_rgba(245,158,11,0.2)]"
                                            )}
                                            placeholder="Paste Google Maps URL here (e.g., https://maps.app.goo.gl/...)"
                                            value={formData.google_maps_link}
                                            onChange={(e) => {
                                                const url = e.target.value;
                                                const coords = extractCoordinatesFromMapsUrl(url);
                                                const isShort = isShortMapsUrl(url);

                                                const updateData: any = {
                                                    ...formData,
                                                    google_maps_link: url
                                                };

                                                if (coords) {
                                                    updateData.latitude = coords.lat.toString();
                                                    updateData.longitude = coords.lng.toString();
                                                }

                                                setFormData(updateData);

                                                if (coords) {
                                                    toast({
                                                        title: "Location Verified",
                                                        description: `Coordinates extracted successfully: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                                                    });
                                                } else if (isShort && url.length > 10) {
                                                    toast({
                                                        title: "Short URL Detected",
                                                        description: "Short URLs don't always contain GPS data. If distance calculation issues occur, please use the full URL from your browser's address bar.",
                                                        variant: "default"
                                                    });
                                                }
                                            }}
                                        />
                                        <div className="space-y-1.5">
                                            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 px-1 font-medium">
                                                <Info className="h-3.5 w-3.5 text-primary" />
                                                This link will be used for patient directions and distance calculation.
                                            </p>
                                            {!formData.latitude && formData.google_maps_link && isShortMapsUrl(formData.google_maps_link) && (
                                                <p className="text-[10px] text-yellow-600 dark:text-yellow-400 flex items-center gap-1.5 px-1 font-semibold animate-pulse">
                                                    <AlertCircle className="h-3 w-3" />
                                                    Warning: No GPS data found in this short link. Distance sorting might be inaccurate.
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="support@chillthrive.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="opening_time">Opening Time</Label>
                                            <Input
                                                id="opening_time"
                                                type="time"
                                                value={formData.opening_time}
                                                onChange={(e) => setFormData({ ...formData, opening_time: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="closing_time">Closing Time</Label>
                                            <Input
                                                id="closing_time"
                                                type="time"
                                                value={formData.closing_time}
                                                onChange={(e) => setFormData({ ...formData, closing_time: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="display_order">Display Order</Label>
                                            <Input
                                                id="display_order"
                                                type="number"
                                                value={formData.display_order}
                                                onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>

                                {/* Tab 2: Details & Facilities */}
                                <TabsContent value="details" className="space-y-4 mt-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="description">Description</Label>
                                        <Textarea
                                            id="description"
                                            placeholder="Brief description of this center and its unique features..."
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            rows={4}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="facilities">Facilities (comma-separated)</Label>
                                        <Textarea
                                            id="facilities"
                                            placeholder="Ice Bath, Jacuzzi, Steam Room, Parking, WiFi, Changing Rooms"
                                            value={formData.facilities}
                                            onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                                            rows={3}
                                        />
                                        <p className="text-xs text-muted-foreground">Separate each facility with a comma</p>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="special_features">Special Features (comma-separated)</Label>
                                        <Textarea
                                            id="special_features"
                                            placeholder="Himalayan Salt Therapy, Oxygen Bar, Chromotherapy Lights"
                                            value={formData.special_features}
                                            onChange={(e) => setFormData({ ...formData, special_features: e.target.value })}
                                            rows={2}
                                        />
                                    </div>





                                    <div className="space-y-2">
                                        <Label>Operating Days</Label>
                                        <div className="flex flex-wrap gap-2">
                                            {DAYS_OF_WEEK.map(day => (
                                                <Badge
                                                    key={day}
                                                    variant={selectedDays.includes(day) ? "default" : "outline"}
                                                    className="cursor-pointer"
                                                    onClick={() => toggleDay(day)}
                                                >
                                                    {day}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2 p-4 border rounded-lg bg-muted/50">
                                        <Switch
                                            id="is_active"
                                            checked={formData.is_active}
                                            onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                                        />
                                        <div className="flex-1">
                                            <Label htmlFor="is_active" className="cursor-pointer">Active Status</Label>
                                            <p className="text-xs text-muted-foreground">Center will be visible to users when booking</p>
                                        </div>
                                    </div>
                                </TabsContent>

                                {/* Tab 3: Media & Images */}
                                <TabsContent value="media" className="space-y-4 mt-4">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Center Image</Label>
                                            <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors">
                                                {imagePreview ? (
                                                    <div className="space-y-4">
                                                        <div className="relative inline-block">
                                                            <img
                                                                src={imagePreview}
                                                                alt="Preview"
                                                                className="max-h-64 rounded-lg mx-auto shadow-lg"
                                                            />
                                                            <Button
                                                                variant="destructive"
                                                                size="icon"
                                                                className="absolute top-2 right-2"
                                                                onClick={() => {
                                                                    setImagePreview(null);
                                                                    setFormData({ ...formData, image_url: "" });
                                                                    setSelectedFile(null);
                                                                }}
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                        <Button
                                                            variant="outline"
                                                            onClick={() => document.getElementById('image-upload')?.click()}
                                                            disabled={uploading}
                                                        >
                                                            <Upload className="h-4 w-4 mr-2" />
                                                            Change Image
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-2">
                                                        <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground" />
                                                        <div>
                                                            <p className="text-sm text-muted-foreground mb-2">
                                                                Upload an image for this center
                                                            </p>
                                                            <Button
                                                                variant="outline"
                                                                onClick={() => document.getElementById('image-upload')?.click()}
                                                                disabled={uploading}
                                                            >
                                                                {uploading ? (
                                                                    <>
                                                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                                        Uploading...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Upload className="h-4 w-4 mr-2" />
                                                                        Choose Image
                                                                    </>
                                                                )}
                                                            </Button>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            Supports: JPG, PNG, WebP (Max 5MB)
                                                        </p>
                                                    </div>
                                                )}
                                                <input
                                                    id="image-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={handleFileSelect}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="image_url">Or Enter Image URL</Label>
                                            <Input
                                                id="image_url"
                                                placeholder="https://example.com/image.jpg"
                                                value={formData.image_url}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, image_url: e.target.value });
                                                    setImagePreview(e.target.value);
                                                }}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>

                                {/* Tab 4: Advanced Management */}
                                <TabsContent value="management" className="space-y-4 mt-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="owner_id" className="flex items-center gap-2">
                                                <Users className="h-4 w-4" />
                                                Center Owner
                                            </Label>
                                            <Select value={formData.owner_id || 'none'} onValueChange={(value) => setFormData({ ...formData, owner_id: value === 'none' ? '' : value })}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select owner" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">None</SelectItem>
                                                    {profiles.map(profile => (
                                                        <SelectItem key={profile.id} value={profile.id}>
                                                            {profile.full_name} ({profile.email})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="manager_id" className="flex items-center gap-2">
                                                <Building2 className="h-4 w-4" />
                                                Center Manager
                                            </Label>
                                            <Select value={formData.manager_id || 'none'} onValueChange={(value) => setFormData({ ...formData, manager_id: value === 'none' ? '' : value })}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select manager" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">None</SelectItem>
                                                    {profiles.map(profile => (
                                                        <SelectItem key={profile.id} value={profile.id}>
                                                            {profile.full_name} ({profile.email})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="capacity">Capacity (simultaneous clients)</Label>
                                            <Input
                                                id="capacity"
                                                type="number"
                                                min="1"
                                                value={formData.capacity}
                                                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="total_rooms">Total Rooms</Label>
                                            <Input
                                                id="total_rooms"
                                                type="number"
                                                min="1"
                                                value={formData.total_rooms}
                                                onChange={(e) => setFormData({ ...formData, total_rooms: parseInt(e.target.value) || 1 })}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="parking_slots">Parking Slots</Label>
                                            <Input
                                                id="parking_slots"
                                                type="number"
                                                min="0"
                                                value={formData.parking_slots}
                                                onChange={(e) => setFormData({ ...formData, parking_slots: parseInt(e.target.value) || 0 })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="amenities_rating" className="flex items-center gap-2">
                                                <Star className="h-4 w-4 text-yellow-500" />
                                                Amenities Rating (0-5)
                                            </Label>
                                            <Input
                                                id="amenities_rating"
                                                type="number"
                                                step="0.1"
                                                min="0"
                                                max="5"
                                                value={formData.amenities_rating}
                                                onChange={(e) => setFormData({ ...formData, amenities_rating: parseFloat(e.target.value) || 0 })}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="established_date" className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4" />
                                                Established Date
                                            </Label>
                                            <Input
                                                id="established_date"
                                                type="date"
                                                value={formData.established_date}
                                                onChange={(e) => setFormData({ ...formData, established_date: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="license_number">License Number</Label>
                                            <Input
                                                id="license_number"
                                                placeholder="GJ-SUR-2024-001"
                                                value={formData.license_number}
                                                onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="booking_notes">Booking Notes</Label>
                                        <Textarea
                                            id="booking_notes"
                                            placeholder="Special instructions or requirements for bookings at this center..."
                                            value={formData.booking_notes}
                                            onChange={(e) => setFormData({ ...formData, booking_notes: e.target.value })}
                                            rows={3}
                                        />
                                    </div>
                                </TabsContent>

                                {/* Tab 5: Contact & Social */}
                                <TabsContent value="contact" className="space-y-4 mt-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="emergency_contact" className="flex items-center gap-2">
                                                <AlertCircle className="h-4 w-4 text-red-500" />
                                                Emergency Contact
                                            </Label>
                                            <Input
                                                id="emergency_contact"
                                                placeholder="+91 9876543210"
                                                value={formData.emergency_contact}
                                                onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="whatsapp_number" className="flex items-center gap-2">
                                                <Phone className="h-4 w-4 text-green-500" />
                                                WhatsApp Number
                                            </Label>
                                            <Input
                                                id="whatsapp_number"
                                                placeholder="+91 9428833210"
                                                value={formData.whatsapp_number}
                                                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="instagram_handle" className="flex items-center gap-2">
                                                <Instagram className="h-4 w-4 text-pink-500" />
                                                Instagram Handle
                                            </Label>
                                            <Input
                                                id="instagram_handle"
                                                placeholder="chillthrive_surat (without @)"
                                                value={formData.instagram_handle}
                                                onChange={(e) => setFormData({ ...formData, instagram_handle: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="website_url" className="flex items-center gap-2">
                                                <Globe className="h-4 w-4 text-blue-500" />
                                                Website URL
                                            </Label>
                                            <Input
                                                id="website_url"
                                                placeholder="https://surat.chillthrive.com"
                                                value={formData.website_url}
                                                onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                                            <Info className="h-4 w-4" />
                                            Contact Tips
                                        </h4>
                                        <ul className="text-xs text-muted-foreground space-y-1">
                                            <li>• Emergency contact for urgent situations (24/7)</li>
                                            <li>• WhatsApp for quick customer queries</li>
                                            <li>• Instagram for social media marketing</li>
                                            <li>• Website for detailed information</li>
                                        </ul>
                                    </div>
                                </TabsContent>
                            </Tabs>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => {
                                    setDialogOpen(false);
                                    resetForm();
                                }}>
                                    Cancel
                                </Button>
                                <Button onClick={handleSubmit} disabled={uploading}>
                                    {editingCenter ? "Update Center" : "Add Center"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    <Button variant="outline" onClick={fetchCenters} disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Centers</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{centers.length}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Active Centers</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {centers.filter(c => c.is_active).length}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Capacity</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {centers.reduce((sum, c) => sum + (c.capacity || 0), 0)}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Avg Rating</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold flex items-center gap-1">
                            {centers.length > 0
                                ? (centers.reduce((sum, c) => sum + (c.amenities_rating || 0), 0) / centers.length).toFixed(1)
                                : "0.0"
                            }
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Centers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {centers.map((center) => (
                    <Card key={center.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                        {center.image_url && (
                            <div className="relative h-48 bg-muted">
                                <img
                                    src={center.image_url}
                                    alt={center.name}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute top-2 right-2">
                                    {center.is_active ? (
                                        <Badge className="bg-green-500">Active</Badge>
                                    ) : (
                                        <Badge variant="secondary">Inactive</Badge>
                                    )}
                                </div>
                                <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 text-white px-2 py-1 rounded-full text-xs">
                                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                    {center.amenities_rating?.toFixed(1) || "4.0"}
                                </div>
                            </div>
                        )}
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <CardTitle className="text-lg">{center.name}</CardTitle>
                                    <CardDescription className="flex items-center gap-1 mt-1">
                                        <MapPin className="h-3 w-3" />
                                        {center.city}, {center.state}
                                    </CardDescription>
                                </div>
                                {!center.image_url && (
                                    <Badge variant={center.is_active ? "default" : "secondary"}>
                                        {center.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="text-sm space-y-1">
                                <p className="text-muted-foreground">📞 {center.phone}</p>
                                <p className="text-muted-foreground">🕒 {center.opening_time} - {center.closing_time}</p>
                                {center.capacity && (
                                    <p className="text-muted-foreground">👥 Capacity: {center.capacity} clients</p>
                                )}
                                {center.manager_name && (
                                    <p className="text-muted-foreground text-xs">Manager: {center.manager_name}</p>
                                )}
                            </div>

                            {center.facilities && center.facilities.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {center.facilities.slice(0, 3).map((facility, idx) => (
                                        <Badge key={idx} variant="outline" className="text-xs">
                                            {facility}
                                        </Badge>
                                    ))}
                                    {center.facilities.length > 3 && (
                                        <Badge variant="outline" className="text-xs">
                                            +{center.facilities.length - 3}
                                        </Badge>
                                    )}
                                </div>
                            )}

                            {/* Coordinate Validation Badge */}
                            <div className="pt-2 border-t">
                                {!center.latitude || !center.longitude ? (
                                    <Badge variant="destructive" className="text-xs gap-1">
                                        <AlertCircle className="h-3 w-3" />
                                        Missing GPS Coordinates
                                    </Badge>
                                ) : !center.google_maps_link ? (
                                    <Badge variant="default" className="text-xs gap-1 bg-yellow-500">
                                        <AlertCircle className="h-3 w-3" />
                                        Add Google Maps Link
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-xs gap-1 text-green-600 border-green-600">
                                        <CheckCircle2 className="h-3 w-3" />
                                        GPS Verified
                                    </Badge>
                                )}
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t">
                                <Switch
                                    checked={center.is_active}
                                    onCheckedChange={(checked) => updateCenterStatus(center.id, checked)}
                                />
                                <span className="text-xs text-muted-foreground">Active</span>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => handleView(center)}
                                >
                                    <Info className="h-4 w-4 mr-1" />
                                    View
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEdit(center)}
                                >
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDelete(center.id)}
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}

                {centers.length === 0 && !loading && (
                    <Card className="col-span-full p-12 text-center">
                        <div className="mx-auto max-w-md space-y-4">
                            <MapPin className="h-12 w-12 mx-auto text-muted-foreground" />
                            <div>
                                <h3 className="font-semibold text-lg">No Centers Yet</h3>
                                <p className="text-muted-foreground">
                                    Get started by adding your first center location
                                </p>
                            </div>
                            <Button onClick={() => setDialogOpen(true)}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add Your First Center
                            </Button>
                        </div>
                    </Card>
                )}
            </div>

            {/* View Details Dialog */}
            <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    {viewingCenter && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    {viewingCenter.name}
                                    {viewingCenter.amenities_rating && (
                                        <div className="flex items-center gap-1 text-sm font-normal">
                                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                            {viewingCenter.amenities_rating.toFixed(1)}
                                        </div>
                                    )}
                                </DialogTitle>
                                <DialogDescription>Complete center details and information</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6">
                                {viewingCenter.image_url && (
                                    <img
                                        src={viewingCenter.image_url}
                                        alt={viewingCenter.name}
                                        className="w-full h-64 object-cover rounded-lg"
                                    />
                                )}

                                {/* Basic Information */}
                                <div>
                                    <h3 className="font-semibold text-sm mb-3 text-primary">Basic Information</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Address</Label>
                                            <p className="font-medium text-sm">{viewingCenter.address}</p>
                                            <p className="text-xs text-muted-foreground">{viewingCenter.city}, {viewingCenter.state} {viewingCenter.pincode}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Contact</Label>
                                            <p className="font-medium text-sm">{viewingCenter.phone}</p>
                                            <p className="text-xs text-muted-foreground">{viewingCenter.email}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Operating Hours</Label>
                                            <p className="font-medium text-sm">{viewingCenter.opening_time} - {viewingCenter.closing_time}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Google Maps Link</Label>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                {viewingCenter.google_maps_link ? (
                                                    <a
                                                        href={viewingCenter.google_maps_link}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
                                                    >
                                                        <Globe className="h-3 w-3" />
                                                        Verified Link
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground italic">Not provided</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Management */}
                                {(viewingCenter.owner_name || viewingCenter.manager_name) && (
                                    <div>
                                        <h3 className="font-semibold text-sm mb-3 text-primary">Management</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            {viewingCenter.owner_name && (
                                                <div>
                                                    <Label className="text-muted-foreground text-xs">Owner</Label>
                                                    <p className="font-medium text-sm">{viewingCenter.owner_name}</p>
                                                </div>
                                            )}
                                            {viewingCenter.manager_name && (
                                                <div>
                                                    <Label className="text-muted-foreground text-xs">Manager</Label>
                                                    <p className="font-medium text-sm">{viewingCenter.manager_name}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Operational Details */}
                                <div>
                                    <h3 className="font-semibold text-sm mb-3 text-primary">Operational Details</h3>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Capacity</Label>
                                            <p className="font-medium text-sm">{viewingCenter.capacity || 10} clients</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Total Rooms</Label>
                                            <p className="font-medium text-sm">{viewingCenter.total_rooms || 1}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground text-xs">Parking Slots</Label>
                                            <p className="font-medium text-sm">{viewingCenter.parking_slots || 0}</p>
                                        </div>
                                        {viewingCenter.established_date && (
                                            <div>
                                                <Label className="text-muted-foreground text-xs">Established</Label>
                                                <p className="font-medium text-sm">{new Date(viewingCenter.established_date).toLocaleDateString()}</p>
                                            </div>
                                        )}
                                        {viewingCenter.license_number && (
                                            <div className="col-span-2">
                                                <Label className="text-muted-foreground text-xs">License Number</Label>
                                                <p className="font-medium text-sm">{viewingCenter.license_number}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Contact & Social */}
                                <div>
                                    <h3 className="font-semibold text-sm mb-3 text-primary">Additional Contact</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        {viewingCenter.emergency_contact && (
                                            <div>
                                                <Label className="text-muted-foreground text-xs">Emergency</Label>
                                                <p className="font-medium text-sm">{viewingCenter.emergency_contact}</p>
                                            </div>
                                        )}
                                        {viewingCenter.whatsapp_number && (
                                            <div>
                                                <Label className="text-muted-foreground text-xs">WhatsApp</Label>
                                                <p className="font-medium text-sm">{viewingCenter.whatsapp_number}</p>
                                            </div>
                                        )}
                                        {viewingCenter.instagram_handle && (
                                            <div>
                                                <Label className="text-muted-foreground text-xs">Instagram</Label>
                                                <p className="font-medium text-sm">@{viewingCenter.instagram_handle}</p>
                                            </div>
                                        )}
                                        {viewingCenter.website_url && (
                                            <div>
                                                <Label className="text-muted-foreground text-xs">Website</Label>
                                                <a href={viewingCenter.website_url} target="_blank" rel="noopener noreferrer" className="font-medium text-sm text-blue-600 hover:underline">
                                                    {viewingCenter.website_url}
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {viewingCenter.description && (
                                    <div>
                                        <Label className="text-muted-foreground text-xs">Description</Label>
                                        <p className="text-sm mt-1">{viewingCenter.description}</p>
                                    </div>
                                )}

                                {viewingCenter.facilities && viewingCenter.facilities.length > 0 && (
                                    <div>
                                        <Label className="text-muted-foreground text-xs">Facilities</Label>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {viewingCenter.facilities.map((facility, idx) => (
                                                <Badge key={idx} variant="outline">{facility}</Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {viewingCenter.special_features && viewingCenter.special_features.length > 0 && (
                                    <div>
                                        <Label className="text-muted-foreground text-xs">Special Features</Label>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {viewingCenter.special_features.map((feature, idx) => (
                                                <Badge key={idx} className="bg-gradient-to-r from-purple-500 to-pink-500">{feature}</Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {viewingCenter.operating_days && viewingCenter.operating_days.length > 0 && (
                                    <div>
                                        <Label className="text-muted-foreground text-xs">Operating Days</Label>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {viewingCenter.operating_days.map((day, idx) => (
                                                <Badge key={idx} variant="secondary">{day}</Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {viewingCenter.booking_notes && (
                                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                                        <Label className="text-muted-foreground text-xs flex items-center gap-1">
                                            <AlertCircle className="h-3 w-3" />
                                            Booking Notes
                                        </Label>
                                        <p className="text-sm mt-1">{viewingCenter.booking_notes}</p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default AdminCenters;
