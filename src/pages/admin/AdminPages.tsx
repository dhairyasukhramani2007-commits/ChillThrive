import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, XCircle, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { callSecureAction } from "@/lib/secure-api";

interface PageSetting {
    id: string;
    path: string;
    name: string;
    is_active: boolean;
    is_maintenance_mode: boolean;
    maintenance_message: string;
    last_updated_at: string;
}

const AdminPages = () => {
    const [pages, setPages] = useState<PageSetting[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const { user } = useAuth();

    useEffect(() => {
        fetchPages();

        const channel = supabase
            .channel('admin-pages-realtime')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'page_settings'
                },
                () => {
                    fetchPages();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const fetchPages = async () => {
        setLoading(true);
        try {
            const data = await callSecureAction('manage_page_settings', {
                operation: 'fetch'
            });
            setPages(data || []);
        } catch (error: any) {
            toast({ title: "Error fetching pages", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const [dialogOpen, setDialogOpen] = useState(false);
    const [newPage, setNewPage] = useState({ path: '', name: '', maintenance_message: 'We are currently performing scheduled maintenance.' });

    const createPage = async () => {
        if (!newPage.path || !newPage.name) {
            toast({ title: "Error", description: "Path and Name are required", variant: "destructive" });
            return;
        }

        try {
            await callSecureAction('manage_page_settings', {
                operation: 'insert',
                tableData: {
                    path: newPage.path.startsWith('/') ? newPage.path : `/${newPage.path}`,
                    name: newPage.name,
                    maintenance_message: newPage.maintenance_message
                }
            });

            toast({ title: "Page added successfully" });
            setDialogOpen(false);
            setNewPage({ path: '', name: '', maintenance_message: 'We are currently performing scheduled maintenance.' });
            fetchPages();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const updatePage = async (id: string, updates: Partial<PageSetting>) => {
        try {
            await callSecureAction('manage_page_settings', {
                operation: 'update',
                tableData: updates,
                filter: { id }
            });

            setPages(pages.map(p => p.id === id ? { ...p, ...updates } : p));
            toast({ title: "Page setting updated" });
        } catch (error: any) {
            console.error("Update Page Error:", error);
            toast({ title: "Update failed", description: error.message, variant: "destructive" });
            fetchPages(); // Revert UI to match DB
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Page Management</h1>
                    <p className="text-muted-foreground">Control visibility and maintenance mode for site pages.</p>
                </div>
                <div className="flex gap-2">
                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2">
                                <span className="flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                                    <Plus className="h-4 w-4" />
                                    Add Page
                                </span>
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add New Page Configuration</DialogTitle>
                                <DialogDescription>
                                    Add a new route to manage its visibility and maintenance status.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="new-name">Page Name</Label>
                                    <Input
                                        id="new-name"
                                        placeholder="e.g., Events"
                                        value={newPage.name}
                                        onChange={(e) => setNewPage({ ...newPage, name: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="new-path">Page Path</Label>
                                    <Input
                                        id="new-path"
                                        placeholder="e.g., /events"
                                        value={newPage.path}
                                        onChange={(e) => setNewPage({ ...newPage, path: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="new-message">Default Maintenance Message</Label>
                                    <Textarea
                                        id="new-message"
                                        value={newPage.maintenance_message}
                                        onChange={(e) => setNewPage({ ...newPage, maintenance_message: e.target.value })}
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                                <Button onClick={createPage}>Add Page</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <Button variant="outline" onClick={fetchPages} disabled={loading}>
                        <span className="flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                            Refresh
                        </span>
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Site Pages</CardTitle>
                    <CardDescription>
                        Manage access to key website sections. "Active" controls 404 access. "Maintenance" shows the maintenance screen.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Page Name</TableHead>
                                    <TableHead>Path</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Active</TableHead>
                                    <TableHead>Maintenance Mode</TableHead>
                                    <TableHead>Message</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pages.map((page) => (
                                    <TableRow key={page.id}>
                                        <TableCell className="font-medium">{page.name}</TableCell>
                                        <TableCell className="font-mono text-sm text-muted-foreground">{page.path}</TableCell>
                                        <TableCell>
                                            {page.is_maintenance_mode ? (
                                                <Badge variant="destructive" className="flex w-fit items-center gap-1">
                                                    <AlertTriangle className="h-3 w-3" /> Maintenance
                                                </Badge>
                                            ) : !page.is_active ? (
                                                <Badge variant="secondary" className="flex w-fit items-center gap-1 text-muted-foreground">
                                                    <XCircle className="h-3 w-3" /> Inactive
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="flex w-fit items-center gap-1 bg-green-50 text-green-700 border-green-200">
                                                    <CheckCircle className="h-3 w-3" /> Live
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={page.is_active}
                                                onCheckedChange={(checked) => updatePage(page.id, { is_active: checked })}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={page.is_maintenance_mode}
                                                onCheckedChange={(checked) => updatePage(page.id, { is_maintenance_mode: checked })}
                                                className="data-[state=checked]:bg-amber-500"
                                            />
                                        </TableCell>
                                        <TableCell className="max-w-[200px]">
                                            <Input
                                                defaultValue={page.maintenance_message}
                                                onBlur={(e) => {
                                                    if (e.target.value !== page.maintenance_message) {
                                                        updatePage(page.id, { maintenance_message: e.target.value });
                                                    }
                                                }}
                                                className="h-8 text-xs"
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {pages.length === 0 && !loading && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No page configurations found. Run migrations.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminPages;
