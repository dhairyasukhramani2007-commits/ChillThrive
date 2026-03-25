import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { callSecureAction } from "@/lib/secure-api";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatPhoneNumber, cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { Search, Eye, Check, X, Trash2, CheckCircle2, Star, ShieldCheck } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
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

const GOOGLE_MAPS_REVIEW_URL = "https://search.google.com/local/writereview?placeid=ChIJO6yo9nFN4DsRvgsZ7f_GELY";

interface Booking {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  booking_date: string;
  time_slot: string;
  status: string;
  payment_status: string | null;
  payment_amount: number | null;
  notes: string | null;
  user_id: string;
  created_at: string;
  services: { name: string; price: number } | null;
}

const AdminBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const targetBookingId = searchParams.get("booking");
  const { toast } = useToast();

  useEffect(() => {
    fetchBookings();

    // Subscribe to Realtime Bookings
    const channel = supabase
      .channel("admin-bookings-all")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        (payload) => {
          fetchBookings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchBookings = async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select(`
        *,
        services (name, price)
      `)
      .order("booking_date", { ascending: false });

    if (error) {
      toast({ title: "Error fetching bookings", variant: "destructive" });
    } else {
      setBookings(data as Booking[]);
    }
    setLoading(false);
  };

  const sendStatusNotification = async (booking: Booking, status: "confirmed" | "completed" | "cancelled") => {
    try {
      // 1. In-App Notification (Database Insert)
      if (booking.user_id) {
        const isCompleted = status === "completed";
        const isCancelled = status === "cancelled";

        const { error } = await (supabase as any).from("notifications").insert({
          user_id: booking.user_id,
          title: isCancelled
            ? "Booking Cancelled ❌"
            : (isCompleted ? "How was your experience? ⭐" : `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}! ✅`),
          message: isCancelled
            ? `Your booking for ${booking.services?.name || "Service"} on ${format(new Date(booking.booking_date), "MMM d")} has been cancelled.`
            : (isCompleted
              ? "We hope you enjoyed your session! Click here to leave a review locally or on Google Maps."
              : `Your booking for ${booking.services?.name || "Service"} on ${format(new Date(booking.booking_date), "MMM d")} at ${booking.time_slot} is ${status}.`),
          link: isCancelled ? `/profile?tab=bookings&booking=${booking.id}` : (isCompleted ? GOOGLE_MAPS_REVIEW_URL : `/profile?tab=bookings&booking=${booking.id}`),
          read: false,
          type: status
        });

        if (error) {
          console.warn("In-App Notification failed:", error);
          toast({
            title: "In-App Notification Failed",
            description: "Booking updated, but user alert could not be created.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "User Alerted",
            description: `Real-time notification sent to ${booking.customer_name}.`
          });
        }
      } else {
        // Guest booking - no in-app notification.
      }

      // 2. Email Notification (Real-time via Edge Function)
      try {
        const { error: funcError } = await supabase.functions.invoke("send-status-notification", {
          body: {
            customerName: booking.customer_name,
            customerEmail: booking.customer_email,
            serviceName: booking.services?.name || "Service",
            bookingDate: format(new Date(booking.booking_date), "MMM d, yyyy"),
            timeSlot: booking.time_slot,
            status: status,
            userId: booking.user_id,
            googleMapsUrl: GOOGLE_MAPS_REVIEW_URL
          }
        });

        if (funcError) {
          console.warn("Edge Function Notification failed:", funcError);
        }
      } catch (err) {
        console.warn("Edge Function Invocation error:", err);
      }

    } catch (error) {
      console.error("Notification logic error:", error);
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    setProcessingId(id);
    const booking = bookings.find(b => b.id === id);

    try {
      await callSecureAction('update_booking_status', { bookingId: id, status });

      if (booking && (status === "confirmed" || status === "completed" || status === "cancelled")) {
        await sendStatusNotification(booking, status as any);

        toast({
          title: `Booking ${status}`,
          description: status === "completed"
            ? "Customer notified & payment marked as Paid."
            : `Customer notified via email.`
        });
      } else {
        toast({ title: `Booking ${status}` });
      }
      fetchBookings();
    } catch (error: any) {
      toast({ title: "Error updating booking", description: error.message, variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const deleteBooking = async (id: string) => {
    const { error } = await supabase.from("bookings").delete().eq("id", id);

    if (error) {
      toast({ title: "Error deleting booking", variant: "destructive" });
    } else {
      toast({ title: "Booking deleted" });
      fetchBookings();
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      booking.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.customer_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.customer_phone.includes(searchQuery) ||
      booking.id === searchQuery;

    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;

    const matchesDate = !dateFilter || booking.booking_date === format(dateFilter, "yyyy-MM-dd");

    const matchesTarget = !targetBookingId || booking.id === targetBookingId;

    return (matchesSearch || (targetBookingId && booking.id === targetBookingId)) && matchesStatus && matchesDate && matchesTarget;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge className="bg-green-500">Confirmed</Badge>;
      case "pending":
        return <Badge className="bg-yellow-500">Pending</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>;
      case "completed":
        return <Badge className="bg-blue-500">Completed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bookings</h1>
        <p className="text-muted-foreground">Manage all customer bookings</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full md:w-auto">
                  <span className="flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFilter ? format(dateFilter, "MMM d, yyyy") : "Pick date"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={dateFilter}
                  onSelect={setDateFilter}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {dateFilter && (
              <Button variant="ghost" onClick={() => setDateFilter(undefined)}>
                Clear date
              </Button>
            )}
            {targetBookingId && (
              <Button
                variant="outline"
                className="w-full md:w-auto bg-primary/5 border-primary/20 text-primary"
                onClick={() => {
                  setSearchParams({});
                }}
              >
                <X className="mr-2 h-4 w-4" />
                Clear Selection
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Bookings Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Bookings ({filteredBookings.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-10 w-full bg-muted animate-pulse rounded" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No bookings found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBookings.map((booking) => (
                    <TableRow
                      key={booking.id}
                      className={cn(
                        "transition-colors",
                        targetBookingId === booking.id && "bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary"
                      )}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium">{booking.customer_name}</p>
                          <p className="text-sm text-muted-foreground">{booking.customer_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{booking.services?.name || "N/A"}</TableCell>
                      <TableCell>
                        <div>
                          <p>{format(new Date(booking.booking_date), "MMM d, yyyy")}</p>
                          <p className="text-sm text-muted-foreground">{booking.time_slot}</p>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(booking.status)}</TableCell>
                      <TableCell>
                        {booking.payment_status?.toLowerCase() === "paid" ? (
                          <Badge className="bg-green-500">Paid</Badge>
                        ) : (
                          <Badge variant="outline">Unpaid</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedBooking(booking)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                              <DialogHeader>
                                <DialogTitle>Booking Details</DialogTitle>
                                <DialogDescription>
                                  View detailed information for this booking.
                                </DialogDescription>
                              </DialogHeader>
                              {selectedBooking && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <p className="text-sm text-muted-foreground">Customer</p>
                                      <p className="font-medium">{selectedBooking.customer_name}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Email</p>
                                      <p className="font-medium">{selectedBooking.customer_email}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Phone</p>
                                      <p className="font-medium">{formatPhoneNumber(selectedBooking.customer_phone)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Service</p>
                                      <p className="font-medium">{selectedBooking.services?.name}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Date</p>
                                      <p className="font-medium">
                                        {format(new Date(selectedBooking.booking_date), "MMMM d, yyyy")}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Time</p>
                                      <p className="font-medium">{selectedBooking.time_slot}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Amount</p>
                                      <p className="font-medium">
                                        ₹{selectedBooking.services?.price || 0}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Status</p>
                                      {getStatusBadge(selectedBooking.status)}
                                    </div>
                                  </div>
                                  {selectedBooking.notes && (
                                    <div>
                                      <p className="text-sm text-muted-foreground">Notes</p>
                                      <p>{selectedBooking.notes}</p>
                                    </div>
                                  )}
                                  {(selectedBooking as any).cancellation_reason && (

                                    <div className="space-y-3 mt-4 pt-4 border-t border-border">
                                      <div className={cn(
                                        "p-3 rounded-lg border",
                                        (selectedBooking as any).cancelled_by === selectedBooking.user_id
                                          ? "bg-red-50 border-red-100"
                                          : "bg-orange-50 border-orange-100"
                                      )}>
                                        <div className="flex justify-between items-start mb-1">
                                          <p className={cn(
                                            "text-sm font-bold flex items-center gap-2",
                                            (selectedBooking as any).cancelled_by === selectedBooking.user_id
                                              ? "text-red-800"
                                              : "text-orange-800"
                                          )}>
                                            {(selectedBooking as any).cancelled_by === selectedBooking.user_id
                                              ? <><X className="w-4 h-4" /> Customer Cancellation</>
                                              : <><ShieldCheck className="w-4 h-4" /> Admin Cancellation</>
                                            }
                                          </p>
                                          {(selectedBooking as any).cancelled_at && (
                                            <span className={cn(
                                              "text-[10px] uppercase font-bold px-1.5 py-0.5 rounded",
                                              (selectedBooking as any).cancelled_by === selectedBooking.user_id
                                                ? "bg-red-200 text-red-700"
                                                : "bg-orange-200 text-orange-700"
                                            )}>
                                              {(selectedBooking as any).cancelled_by === selectedBooking.user_id ? "User" : "Staff"}
                                            </span>
                                          )}
                                        </div>

                                        <p className={cn("text-justify",
                                          (selectedBooking as any).cancelled_by === selectedBooking.user_id ? "text-red-700" : "text-orange-700"
                                        )}>
                                          <span className="font-semibold">Reason:</span> {(selectedBooking as any).cancellation_reason}
                                        </p>

                                        {(selectedBooking as any).cancelled_at && (
                                          <p className={cn(
                                            "text-xs mt-2 pt-2 border-t",
                                            (selectedBooking as any).cancelled_by === selectedBooking.user_id ? "border-red-200 text-red-500" : "border-orange-200 text-orange-500"
                                          )}>
                                            Processed {formatDistanceToNow(new Date((selectedBooking as any).cancelled_at), { addSuffix: true })}
                                          </p>
                                        )}
                                      </div>

                                      {/* Advanced Admin Audit */}
                                      <div className="mt-4 bg-[#1e1e1e] rounded-md border border-gray-800 shadow-inner overflow-hidden">
                                        <div className="bg-gray-900 px-3 py-1.5 border-b border-gray-800 flex justify-between items-center">
                                          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                            <ShieldCheck className="w-3 h-3 text-emerald-500" /> Security Audit Log
                                          </p>
                                          <div className="flex gap-1.5">
                                            <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
                                            <div className="w-2 h-2 rounded-full bg-yellow-500/50"></div>
                                            <div className="w-2 h-2 rounded-full bg-green-500/50"></div>
                                          </div>
                                        </div>
                                        <div className="p-3 grid grid-cols-1 gap-1.5 font-mono text-[11px]">
                                          <div className="flex justify-between items-center group">
                                            <span className="text-gray-500">CLIENT_IP</span>
                                            <span className="text-emerald-400 max-w-[180px] truncate select-all">
                                              {(selectedBooking as any).cancellation_ip || "NULL_REF"}
                                            </span>
                                          </div>
                                          <div className="flex justify-between items-center border-t border-gray-800/50 pt-1.5">
                                            <span className="text-gray-500">USER_AGENT</span>
                                          </div>
                                          <div className="text-gray-300 break-all bg-black/20 p-1.5 rounded border border-white/5">
                                            {(selectedBooking as any).cancellation_user_agent || "N/A"}
                                          </div>
                                          <div className="flex justify-between items-center border-t border-gray-800/50 pt-1.5 mt-0.5">
                                            <span className="text-gray-500">TIMESTAMP</span>
                                            <span className="text-amber-400">
                                              {(selectedBooking as any).cancelled_at ? format(new Date((selectedBooking as any).cancelled_at), "yyyy-MM-dd HH:mm:ss 'UTC'") : "N/A"}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                          {/* Pending -> Confirm or Cancel */}
                          {booking.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-green-500 hover:text-green-600"
                                disabled={processingId === booking.id}
                                onClick={() => updateBookingStatus(booking.id, "confirmed")}
                                title="Confirm booking"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-600"
                                disabled={processingId === booking.id}
                                onClick={() => updateBookingStatus(booking.id, "cancelled")}
                                title="Cancel booking"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}

                          {/* Confirmed -> Mark Complete */}
                          {booking.status === "confirmed" && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-blue-500 hover:text-blue-600"
                                  disabled={processingId === booking.id}
                                  title="Mark as completed"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Complete Booking?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will mark the booking as completed and send a feedback request
                                    with a Google Maps review link to the customer.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => updateBookingStatus(booking.id, "completed")}
                                    className="bg-blue-500 hover:bg-blue-600"
                                  >
                                    <Star className="mr-2 h-4 w-4" />
                                    Complete & Request Feedback
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}

                          {/* Allow cancelling confirmed bookings too */}
                          {booking.status === "confirmed" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-500 hover:text-red-600"
                              disabled={processingId === booking.id}
                              onClick={() => updateBookingStatus(booking.id, "cancelled")}
                              title="Cancel confirmed booking"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteBooking(booking.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminBookings;
