import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { callSecureAction } from "@/lib/secure-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useToast } from "@/hooks/use-toast";
import {
  Plus, Pencil, Trash2, Eye, EyeOff, UploadCloud, Search,
  ArrowLeft, ArrowRight, Grid, List as ListIcon, MoreHorizontal,
  CheckSquare, XSquare, ArrowUp, ArrowDown
} from "lucide-react";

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
  is_visible: boolean | null;
  display_order: number | null;
}

const categories = ["general", "ice-bath", "events", "behind-the-scenes", "community"];

const localImages = [
  { image_url: gallery1, title: "Chill Thrive Experience", description: "Experience the ultimate rejuvenation.", category: "ice-bath" },
  { image_url: gallery2, title: "Ice Bath Therapy", description: "Recovery and wellness focused.", category: "ice-bath" },
  { image_url: gallery3, title: "Community Events", description: "Join our thriving community.", category: "events" },
  { image_url: gallery4, title: "Premium Facilities", description: "State of the art ice baths.", category: "general" },
  { image_url: gallery5, title: "Wellness Journey", description: "Start your journey today.", category: "ice-bath" },
  { image_url: gallery6, title: "Group Sessions", description: "Challenge yourself with friends.", category: "events" },
  { image_url: gallery7, title: "Our Center", description: "Peaceful environment for recovery.", category: "general" },
  { image_url: gallery8, title: "Chill Thrive Experience", description: "Experience the ultimate rejuvenation.", category: "ice-bath" },
  { image_url: gallery9, title: "Chill Thrive Experience", description: "Experience the ultimate rejuvenation.", category: "ice-bath" },
  { image_url: gallery10, title: "Chill Thrive Experience", description: "Experience the ultimate rejuvenation.", category: "ice-bath" },
];

const defaultImage: Partial<GalleryImage> = {
  image_url: "",
  title: "",
  description: "",
  category: "general",
  is_visible: true,
};

const AdminGallery = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<GalleryImage> | null>(null);

  // Advanced filters & View state
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { toast } = useToast();

  useEffect(() => {
    fetchImages();
  }, []);

  const fetchImages = async () => {
    try {
      const data = await callSecureAction('manage_gallery', { operation: 'fetch' });
      setImages(data || []);
      // Clear selection on refresh
      setSelectedIds(new Set());
    } catch (error) {
      console.error(error);
      toast({ title: "Error fetching images", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleImportDefaults = async () => {
    setLoading(true);
    const imagesToInsert = localImages.map((img, index) => ({
      ...img,
      is_visible: true,
      display_order: index,
    }));

    try {
      await callSecureAction('manage_gallery', { operation: 'insert', tableData: imagesToInsert });
      toast({ title: "Success", description: "Default images imported successfully!" });
      fetchImages();
    } catch (error: any) {
      console.error(error);
      toast({ title: "Error importing images", description: error.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const openDialog = (image?: GalleryImage) => {
    setEditing(image || { ...defaultImage });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!editing?.image_url) {
      toast({ title: "Image URL is required", variant: "destructive" });
      return;
    }

    const data = {
      image_url: editing.image_url,
      title: editing.title || null,
      description: editing.description || null,
      category: editing.category || "general",
      is_visible: editing.is_visible ?? true,
    };

    try {
      if (editing.id) {
        await callSecureAction('manage_gallery', {
          operation: 'update',
          tableData: data,
          filter: { id: editing.id }
        });
        toast({ title: "Image updated" });
      } else {
        await callSecureAction('manage_gallery', {
          operation: 'insert',
          tableData: data
        });
        toast({ title: "Image added" });
      }
      setDialogOpen(false);
      fetchImages();
    } catch (error) {
      console.error(error);
      toast({ title: "Error saving image", variant: "destructive" });
    }
  };

  const deleteImage = async (id: string | string[]) => {
    const ids = Array.isArray(id) ? id : [id];
    try {
      await callSecureAction('manage_gallery', { operation: 'delete', ids });
      toast({ title: `Deleted ${ids.length} image(s)` });
      fetchImages();
    } catch (error) {
      console.error(error);
      toast({ title: "Error deleting image(s)", variant: "destructive" });
    }
  };

  const toggleVisibility = async (id: string | string[], isVisible: boolean) => {
    const ids = Array.isArray(id) ? id : [id];
    try {
      await callSecureAction('manage_gallery', {
        operation: 'update',
        tableData: { is_visible: isVisible },
        ids: ids
      });
      fetchImages();
    } catch (error) {
      console.error("Visibility toggle failed", error);
      toast({ title: "Error updating visibility", variant: "destructive" });
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (filterCategory !== 'all' || searchQuery) {
      toast({ title: "Clear filters to reorder", variant: "destructive" });
      return;
    }

    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newImages.length) return;

    // Local swap
    const temp = newImages[index];
    newImages[index] = newImages[targetIndex];
    newImages[targetIndex] = temp;

    setImages(newImages);

    // DB Swap
    const order1 = images[index].display_order ?? index;
    const order2 = images[targetIndex].display_order ?? targetIndex;

    try {
      await Promise.all([
        callSecureAction('manage_gallery', {
          operation: 'update',
          tableData: { display_order: order2 },
          filter: { id: images[index].id }
        }),
        callSecureAction('manage_gallery', {
          operation: 'update',
          tableData: { display_order: order1 },
          filter: { id: images[targetIndex].id }
        })
      ]);
      fetchImages();
    } catch (error) {
      console.error("Reorder failed", error);
      toast({ title: "Error saving order", variant: "destructive" });
    }
  };

  // Selection Logic
  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredImages.length && filteredImages.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredImages.map(img => img.id)));
    }
  };

  const filteredImages = images.filter((img) => {
    const matchesCategory = filterCategory === "all" || img.category === filterCategory;
    const matchesSearch = (img.title?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (img.description?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const selectedCount = selectedIds.size;

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold">Gallery Management</h1>
          <p className="text-muted-foreground mt-1">
            {images.length} Total Images • {images.filter(i => i.is_visible).length} Visible • {images.filter(i => !i.is_visible).length} Hidden
          </p>
        </div>

        <div className="flex gap-2">
          {images.length === 0 && (
            <Button variant="outline" onClick={handleImportDefaults} disabled={loading}>
              <UploadCloud className="h-4 w-4 mr-2" />
              Defaults
            </Button>
          )}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => openDialog()}>
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Image
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
              <DialogHeader>
                <DialogTitle>{editing?.id ? "Edit Image" : "Add New Image"}</DialogTitle>
                <DialogDescription>
                  {editing?.id ? "Update the details of the gallery image." : "Add a new image to the gallery."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4 overflow-y-auto flex-1 pr-2">
                <div className="space-y-2">
                  <Label htmlFor="image_url">Image URL *</Label>
                  <div className="flex gap-2">
                    <Input
                      id="image_url"
                      placeholder="https://..."
                      value={editing?.image_url || ""}
                      onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                      className="flex-1"
                    />
                    <div className="relative">
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          // Basic validation
                          if (file.size > 5 * 1024 * 1024) {
                            toast({ title: "File too large", description: "Max 5MB allowed", variant: "destructive" });
                            return;
                          }

                          try {
                            const fileName = `${Date.now()}_${file.name}`;
                            // Direct upload (works because we relaxed Storage RLS in migration)
                            const { data, error } = await supabase.storage
                              .from('gallery-uploads')
                              .upload(fileName, file);

                            if (error) {
                              throw error;
                            }

                            // Get Public URL
                            const { data: publicUrlData } = supabase.storage
                              .from('gallery-uploads')
                              .getPublicUrl(data.path);

                            setEditing(prev => ({ ...prev, image_url: publicUrlData.publicUrl }));
                            toast({ title: "Image uploaded successfully" });
                          } catch (error: any) {
                            console.error("Upload failed:", error);
                            toast({ title: "Upload failed", description: error.message || "Storage error", variant: "destructive" });
                          }
                        }}
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => document.getElementById('file-upload')?.click()}
                        title="Upload from device"
                      >
                        <UploadCloud className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                {editing?.image_url && (
                  <div className="rounded-lg overflow-hidden border">
                    <img
                      src={editing.image_url}
                      alt="Preview"
                      className="w-full h-48 object-cover"
                      onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={editing?.title || ""}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    rows={2}
                    value={editing?.description || ""}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={editing?.category || "general"}
                    onValueChange={(value) => setEditing({ ...editing, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat} className="capitalize">
                          {cat.replace("-", " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="is_visible"
                    checked={editing?.is_visible ?? true}
                    onCheckedChange={(checked) => setEditing({ ...editing, is_visible: checked })}
                  />
                  <Label htmlFor="is_visible">Visible</Label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t mt-auto">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleSave}>Save</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex flex-1 gap-4 w-full">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="capitalize">
                    {cat.replace("-", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            {selectedCount > 0 && (
              <div className="flex items-center gap-2 mr-2 animate-in fade-in slide-in-from-right-4">
                <span className="text-sm text-muted-foreground font-medium">{selectedCount} selected</span>
                <Button size="sm" variant="secondary" onClick={() => toggleVisibility(Array.from(selectedIds), true)}><Eye className="h-4 w-4 mr-1" /> Show</Button>
                <Button size="sm" variant="secondary" onClick={() => toggleVisibility(Array.from(selectedIds), false)}><EyeOff className="h-4 w-4 mr-1" /> Hide</Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive"><Trash2 className="h-4 w-4 mr-1" /> Delete</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {selectedCount} images?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteImage(Array.from(selectedIds))} className="bg-destructive hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}

            <div className="border rounded-md flex p-1 bg-muted/20">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode('grid')}>
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode('list')}>
                <ListIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Area */}
      {filteredImages.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 flex flex-col justify-center items-center text-center">
            <p className="text-muted-foreground mb-4">No images match your search.</p>
            {images.length === 0 && <Button variant="outline" onClick={handleImportDefaults}>Import Demo Data</Button>}
          </CardContent>
        </Card>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredImages.map((image, index) => (
                <div key={image.id}
                  className={`relative group rounded-lg overflow-hidden border bg-background shadow-sm hover:shadow-md transition-all ${selectedIds.has(image.id) ? 'ring-2 ring-primary border-primary' : ''}`}>

                  {/* Selection Checkbox (Grid Mode) */}
                  <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity data-[state=checked]:opacity-100">
                    <Checkbox
                      checked={selectedIds.has(image.id)}
                      onCheckedChange={() => toggleSelection(image.id)}
                      className="bg-white/90 border-gray-400 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                  </div>

                  <div className="aspect-square relative cursor-pointer" onClick={() => openDialog(image)}>
                    <img
                      src={image.image_url}
                      alt={image.title || "Gallery"}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    {!image.is_visible && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <EyeOff className="text-white h-8 w-8 opacity-50" />
                      </div>
                    )}
                  </div>

                  <div className="p-3">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-medium text-sm truncate pr-2">{image.title || "Untitled"}</h3>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openDialog(image)}><Pencil className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleVisibility(image.id, !image.is_visible)}>
                            {image.is_visible ? <><EyeOff className="h-4 w-4 mr-2" /> Hide</> : <><Eye className="h-4 w-4 mr-2" /> Show</>}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteImage(image.id)}><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="text-xs text-muted-foreground capitalize">{image.category.replace("-", " ")}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox
                          checked={selectedIds.size === filteredImages.length && filteredImages.length > 0}
                          onCheckedChange={toggleSelectAll}
                        />
                      </TableHead>
                      <TableHead className="w-[80px]">Image</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead className="hidden md:table-cell">Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredImages.map((image, index) => (
                      <TableRow key={image.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(image.id)}
                            onCheckedChange={() => toggleSelection(image.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <img src={image.image_url} alt="Thumbnail" className="h-10 w-10 rounded object-cover bg-muted" />
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="truncate max-w-[200px]">{image.title || "Untitled"}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[200px] md:hidden">{image.category}</div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell capitalize">
                          {image.category.replace("-", " ")}
                        </TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${image.is_visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {image.is_visible ? 'Visible' : 'Hidden'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === 0} onClick={() => handleMove(index, 'up')}>
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === filteredImages.length - 1} onClick={() => handleMove(index, 'down')}>
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDialog(image)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default AdminGallery;
