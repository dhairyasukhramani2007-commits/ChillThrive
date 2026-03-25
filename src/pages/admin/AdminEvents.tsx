
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { callSecureAction } from "@/lib/secure-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Plus, Pencil, Trash2, MapPin, Calendar as CalendarIcon, UploadCloud, Users, Tag, CreditCard, Eye, Mail, Phone, Clock } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface Event {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  location: string | null;
  image_url: string | null;
  is_visible: boolean | null;
  category: string;
  capacity: number;
  registered_count: number;
  status: string;
  price: number;
  benefits: string | null;
  organizer_name: string | null;
  organizer_description: string | null;
}

interface Attendee {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  payment_status: string;
  status: string;
  created_at: string;
  avatar_url?: string;
}

const categories = ["General", "Workshop", "Social", "Recovery", "Community", "Special"];
const statuses = ["upcoming", "ongoing", "completed", "cancelled"];

const AdminEvents = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Event> | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);

  // Attendee Dialog State
  const [attendeeDialogOpen, setAttendeeDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [fetchingAttendees, setFetchingAttendees] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    fetchEvents();

    // REAL-TIME: Instantly sync dashboard when any event or registration changes
    const channel = supabase
      .channel('admin:events_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events' },
        () => fetchEvents()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_registrations' },
        () => {
          fetchEvents();
          if (selectedEvent) {
            // Re-fetch attendees if registry is open
            fetchAttendeesSync(selectedEvent.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedEvent?.id]);

  // Internal helper for real-time registry updates
  const fetchAttendeesSync = async (eventId: string) => {
    try {
      const data = await callSecureAction('manage_events', {
        operation: 'fetch_attendees',
        filter: { id: eventId }
      });
      setAttendees(data || []);
    } catch (error) { console.error(error); }
  };

  const fetchEvents = async () => {
    try {
      const data = await callSecureAction('manage_events', { operation: 'fetch' });
      setEvents(data || []);
    } catch (error) {
      console.error(error);
      toast({ title: "Error fetching events", variant: "destructive" });
    }
    setLoading(false);
  };

  const fetchAttendees = async (event: Event) => {
    setSelectedEvent(event);
    setAttendeeDialogOpen(true);
    setFetchingAttendees(true);
    try {
      const data = await callSecureAction('manage_events', {
        operation: 'fetch_attendees',
        filter: { id: event.id }
      });
      setAttendees(data || []);
    } catch (error) {
      console.error(error);
      toast({ title: "Error fetching attendees", variant: "destructive" });
    } finally {
      setFetchingAttendees(false);
    }
  };

  const updateAttendeeStatus = async (attendeeId: string, status: string) => {
    try {
      await callSecureAction('manage_events', {
        operation: 'update_attendance',
        filter: { id: attendeeId },
        tableData: { status }
      });
      toast({ title: `Status updated to ${status}` });
      if (selectedEvent) fetchAttendees(selectedEvent);
      fetchEvents(); // Refresh main list to see updated count
    } catch (error) {
      console.error(error);
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const removeRegistration = async (attendeeId: string) => {
    if (!confirm("PERMANENT DELETE: This will completely wipe this registration from the database and user's profile. The user WILL be able to register again. Proceed?")) return;
    try {
      await callSecureAction('manage_events', {
        operation: 'delete_registration',
        filter: { id: attendeeId }
      });
      toast({ title: "Registration permanently removed" });
      if (selectedEvent) fetchAttendees(selectedEvent);
      fetchEvents(); // Refresh main list
    } catch (error) {
      console.error(error);
      toast({ title: "Deletion failed", variant: "destructive" });
    }
  };

  const handleSave = async () => {
    if (!editing?.title) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }

    const data = {
      title: editing.title,
      description: editing.description || null,
      event_date: selectedDate ? format(selectedDate, "yyyy-MM-dd") : null,
      location: editing.location || null,
      image_url: editing.image_url || null,
      is_visible: editing.is_visible ?? true,
      category: editing.category || "General",
      capacity: Number(editing.capacity) || 0,
      status: editing.status || "upcoming",
      price: Number(editing.price) || 0,
      benefits: editing.benefits || null,
      organizer_name: editing.organizer_name || null,
      organizer_description: editing.organizer_description || null,
    };

    try {
      if (editing.id) {
        await callSecureAction('manage_events', {
          operation: 'update',
          tableData: data,
          filter: { id: editing.id }
        });
        toast({ title: "Event updated" });
      } else {
        await callSecureAction('manage_events', {
          operation: 'insert',
          tableData: data
        });
        toast({ title: "Event created" });
      }
      setDialogOpen(false);
      fetchEvents();
    } catch (error) {
      console.error(error);
      toast({ title: "Operation failed", variant: "destructive" });
    }
  };

  const deleteEvent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this event? All registrations will be lost.")) return;
    try {
      await callSecureAction('manage_events', { operation: 'delete', filter: { id } });
      toast({ title: "Event deleted" });
      fetchEvents();
    } catch (error) {
      console.error(error);
      toast({ title: "Error deleting event", variant: "destructive" });
    }
  };

  const toggleVisibility = async (id: string, isVisible: boolean) => {
    try {
      await callSecureAction('manage_events', {
        operation: 'update',
        tableData: { is_visible: isVisible },
        filter: { id }
      });
      fetchEvents();
    } catch (error) {
      console.error(error);
      toast({ title: "Error updating visibility", variant: "destructive" });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const fileName = `event_${Date.now()}_${file.name}`;
      const { data, error } = await supabase.storage.from('gallery-uploads').upload(fileName, file);
      if (error) throw error;
      const { data: publicUrlData } = supabase.storage.from('gallery-uploads').getPublicUrl(data.path);
      setEditing(prev => ({ ...prev, image_url: publicUrlData.publicUrl }));
      toast({ title: "Image uploaded" });
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Event Hub</h1>
          <p className="text-muted-foreground text-sm">Organize sessions, track attendees, and manage revenue.</p>
        </div>
        <Button onClick={() => { setEditing({ category: "General", status: "upcoming", price: 0, capacity: 0 }); setSelectedDate(undefined); setDialogOpen(true); }}>
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {events.map((event) => (
          <Card key={event.id} className="overflow-hidden border-none shadow-lg hover:shadow-xl transition-all group">
            <div className="aspect-video relative overflow-hidden">
              <img src={event.image_url || "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b"} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
              <div className="absolute top-2 left-2 flex gap-2">
                <Badge className="bg-white/90 backdrop-blur-sm text-black font-bold border-none">{event.category}</Badge>
                <Badge className={`${event.status === 'upcoming' ? 'bg-blue-500' : 'bg-green-500'} text-white font-bold border-none`}>{event.status}</Badge>
              </div>
              <div className="absolute bottom-2 right-2">
                <Switch checked={event.is_visible ?? true} onCheckedChange={(checked) => toggleVisibility(event.id, checked)} className="bg-black/20" />
              </div>
            </div>
            <CardContent className="p-5 space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="font-black text-lg line-clamp-1">{event.title}</h3>
                <span className="text-primary font-bold">₹{event.price}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pb-4 border-b">
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                  <CalendarIcon className="h-3 w-3" />
                  {event.event_date ? format(new Date(event.event_date), "MMM d") : "TBD"}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{event.location || "Center"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Registrations</span>
                  <span className="text-sm font-bold">{event.registered_count} / {event.capacity || '∞'}</span>
                </div>
                <div className="flex gap-1">
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => fetchAttendees(event)} title="View Attendees">
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => { setEditing(event); setSelectedDate(event.event_date ? new Date(event.event_date) : undefined); setDialogOpen(true); }}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-full text-destructive" onClick={() => deleteEvent(event.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Event Editor</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={editing?.title || ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={editing?.category || "General"} onValueChange={(v) => setEditing({ ...editing, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={3} value={editing?.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-xs">
                      <span className="flex items-center gap-2">
                        <CalendarIcon className="mr-2 h-3 w-3" />{selectedDate ? format(selectedDate, "PP") : "Pick date"}
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} /></PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Price (₹)</Label>
                <Input type="number" value={editing?.price || 0} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Capacity</Label>
                <Input type="number" value={editing?.capacity || 0} onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input value={editing?.location || ""} onChange={(e) => setEditing({ ...editing, location: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Cover Image</Label>
              <div className="flex gap-4">
                <Input className="flex-1" value={editing?.image_url || ""} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })} />
                <input type="file" id="evt-img-up" className="hidden" accept="image/*" onChange={handleFileUpload} />
                <Button variant="secondary" onClick={() => document.getElementById('evt-img-up')?.click()} disabled={isUploading}>Upload</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Benefits (one per line)</Label>
              <Textarea
                rows={4}
                value={editing?.benefits || ""}
                onChange={(e) => setEditing({ ...editing, benefits: e.target.value })}
                placeholder="Enter benefits, one per line&#10;Example:&#10;Expert guidance and support&#10;Networking opportunities&#10;Certificate of participation"
              />
              <p className="text-xs text-muted-foreground">Enter each benefit on a new line. These will be shown in the "What You'll Get" section.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Organizer Name</Label>
                <Input
                  value={editing?.organizer_name || ""}
                  onChange={(e) => setEditing({ ...editing, organizer_name: e.target.value })}
                  placeholder="Chill Thrive Wellness Center"
                />
              </div>
              <div className="space-y-2">
                <Label>Organizer Description</Label>
                <Input
                  value={editing?.organizer_description || ""}
                  onChange={(e) => setEditing({ ...editing, organizer_description: e.target.value })}
                  placeholder="Trusted wellness experts"
                />
              </div>
            </div>
          </div>
          <div className="p-6 border-t flex justify-end gap-2 bg-muted/20">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Attendee Registry Dialog */}
      <Dialog open={attendeeDialogOpen} onOpenChange={setAttendeeDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-3xl border-none shadow-2xl">
          <DialogHeader className="p-8 bg-primary text-white">
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-3xl font-black">{selectedEvent?.title}</DialogTitle>
                <DialogDescription className="text-white/80 font-medium">Attendee Registry & Check-in</DialogDescription>
              </div>
              <Badge className="bg-white/20 backdrop-blur-md border-none text-white px-4 py-1">
                {attendees.length} Verified Spots
              </Badge>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-8 bg-background">
            {fetchingAttendees ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Fetching Attendees...</p>
              </div>
            ) : attendees.length === 0 ? (
              <div className="text-center py-20 space-y-4">
                <Users className="h-16 w-16 mx-auto opacity-10" />
                <p className="text-muted-foreground font-bold">No one has joined this event yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-muted hover:bg-transparent">
                    <TableHead className="font-black text-xs uppercase tracking-widest">Attendee</TableHead>
                    <TableHead className="font-black text-xs uppercase tracking-widest">Contact Info</TableHead>
                    <TableHead className="font-black text-xs uppercase tracking-widest">Payment</TableHead>
                    <TableHead className="font-black text-xs uppercase tracking-widest">Status / Action</TableHead>
                    <TableHead className="font-black text-xs uppercase tracking-widest text-right">Joined On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendees.map((at) => (
                    <TableRow key={at.id} className="border-muted transition-colors hover:bg-primary/5 group">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border border-muted ring-offset-2 ring-primary/20 transition-all group-hover:ring-2">
                            <AvatarImage src={at.avatar_url} />
                            <AvatarFallback className="bg-primary/10 text-primary font-bold">
                              {at.full_name ? at.full_name.charAt(0) : "G"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="grid gap-0.5">
                            <span className="font-bold text-sm">{at.full_name || "Guest"}</span>
                            <Badge variant="outline" className="text-[9px] w-fit px-1.5 py-0">ID: {at.id?.slice(0, 8)}</Badge>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="grid gap-1">
                          <span className="text-xs font-medium flex items-center gap-1.5"><Mail className="h-3 w-3 opacity-50" /> {at.email}</span>
                          <span className="text-xs font-medium flex items-center gap-1.5"><Phone className="h-3 w-3 opacity-50" /> {at.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${at.payment_status === 'paid' || at.payment_status === 'completed' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-orange-100 text-orange-700'} border-none font-bold text-[10px]`}>
                          {at.payment_status?.toUpperCase() || 'FREE'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Select
                            value={at.status || 'joined'}
                            onValueChange={(v) => updateAttendeeStatus(at.id, v)}
                          >
                            <SelectTrigger className={cn(
                              "h-8 text-[10px] font-bold uppercase flex-1 rounded-lg",
                              at.status === 'completed' ? "bg-green-500/10 text-green-700 border-green-200" :
                                at.status === 'cancelled' ? "bg-red-500/10 text-red-700 border-red-200" :
                                  "bg-primary/10 text-primary border-primary/20"
                            )}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="joined">Joined</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-lg"
                            onClick={() => removeRegistration(at.id)}
                            title="Permanent Remove"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="grid text-right">
                          <span className="text-xs font-bold">{format(new Date(at.created_at), "MMM d, yyyy")}</span>
                          <span className="text-[10px] text-muted-foreground flex items-center justify-end gap-1"><Clock className="h-2.5 w-2.5" />{format(new Date(at.created_at), "h:mm a")}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <div className="p-8 border-t flex justify-end">
            <Button onClick={() => setAttendeeDialogOpen(false)} className="rounded-xl px-10">Close Registry</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEvents;
