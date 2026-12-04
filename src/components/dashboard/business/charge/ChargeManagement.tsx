import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BatteryCharging, CheckCircle2, Clock, Loader2, Plus, Smartphone, TriangleAlert } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import {
  useGetCarWashStationsQuery, useCreateCarWashStationMutation, useGetChargeTicketsQuery, useVoidChargeTicketMutation,
  DEVICE_TYPES, CHARGE_TYPES, type ChargeTicket,
} from "@/services/carWashApi";
import { StaffTab } from "../CarWashManagement";
import { ChargeStats } from "./ChargeStats";
import { ActivityLog, AiStatusBanner, Customers } from "../BusinessInsights";
import { ChargeSettings } from "./ChargeSettings";

export const naira = (n: number) => `₦${(n ?? 0).toLocaleString()}`;
const lagosToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
const lagosTime = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });
const since = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};
const device = (t: ChargeTicket) => [t.brand, t.model].filter(Boolean).join(" ") || DEVICE_TYPES[t.deviceType] || t.deviceType;

export function ChargeManagement() {
  const { data, isLoading } = useGetCarWashStationsQuery({ kind: "charging" });
  const stations = data?.data ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const station = stations.find((s) => s.id === selected) ?? stations[0];

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading…</div>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3"><BatteryCharging className="h-6 w-6 text-primary" /></div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{station?.name ?? "Phone Charging"}</h1>
            <p className="text-muted-foreground">Every device in, charged and handed back safely</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {stations.length > 1 && (
            <select aria-label="Charging point" className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={station?.id} onChange={(e) => setSelected(e.target.value)}>
              {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <Button size="sm" variant={station ? "outline" : "default"} onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" />{station ? "Add charging point" : "Set up charging"}
          </Button>
        </div>
      </div>
      {!station ? (
        <Card><CardContent className="py-16 text-center text-sm text-muted-foreground">
          No charging point yet. Create one, set your prices, then add attendants under Staff.
        </CardContent></Card>
      ) : (
        <StationView key={station.id} stationId={station.id} isAdmin={station.myRole === "admin"} station={station} />
      )}
      <CreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function CreateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { toast } = useToast();
  const [create, { isLoading }] = useCreateCarWashStationMutation();
  const [name, setName] = useState("Bami Charge");
  const [address, setAddress] = useState("");
  const save = async () => {
    try {
      await create({ name: name.trim(), address: address.trim() || undefined, kind: "charging" }).unwrap();
      toast({ title: "Charging point created" });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: "Couldn't create it", description: typeof e?.data?.detail === "string" ? e.data.detail : undefined, variant: "destructive" });
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>New charging point</DialogTitle><DialogDescription>One per shop, market or stand.</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid gap-2"><Label>Address</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Optional" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={isLoading || !name.trim()}>{isLoading && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StationView({ stationId, isAdmin, station }: { stationId: string; isAdmin: boolean; station: any }) {
  const { data } = useGetChargeTicketsQuery({ stationId, scope: "active" }, { pollingInterval: 15000 });
  const active = data?.data ?? [];
  const overdue = active.filter((t) => t.overdue).length;
  const ready = active.filter((t) => t.status === "ready").length;
  const slots = data?.slots || station.settings?.slots || 0;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Charging now", value: active.filter((t) => t.status === "charging").length, icon: BatteryCharging },
          { label: "Ready to collect", value: ready, icon: CheckCircle2 },
          { label: "Free slots", value: slots ? Math.max(0, slots - active.filter((t) => t.slot).length) : "—", icon: Smartphone },
          { label: "Overdue", value: overdue, icon: TriangleAlert, alert: overdue > 0 },
        ].map(({ label, value, icon: Icon, alert }) => (
          <Card key={label} className={alert ? "border-destructive/50" : undefined}>
            <CardContent className="pt-6 flex items-center justify-between">
              <div><div className="text-sm text-muted-foreground">{label}</div><div className="text-3xl font-bold">{value}</div></div>
              <Icon className={`h-6 w-6 ${alert ? "text-destructive" : "text-muted-foreground"}`} />
            </CardContent>
          </Card>
        ))}
      </div>
      <AiStatusBanner />
      <Tabs defaultValue="board">
        <TabsList>
          <TabsTrigger value="board">Live board</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          {isAdmin && <TabsTrigger value="stats">Statistics</TabsTrigger>}
          {isAdmin && <TabsTrigger value="settings">Prices & slots</TabsTrigger>}
          {isAdmin && <TabsTrigger value="customers">Customers</TabsTrigger>}
          {isAdmin && <TabsTrigger value="activity">Activity</TabsTrigger>}
          <TabsTrigger value="staff">Staff</TabsTrigger>
        </TabsList>
        <TabsContent value="board"><Board tickets={active} slots={slots} /></TabsContent>
        <TabsContent value="history"><History stationId={stationId} isAdmin={isAdmin} /></TabsContent>
        {isAdmin && <TabsContent value="stats"><ChargeStats stationId={stationId} /></TabsContent>}
        {isAdmin && <TabsContent value="settings"><ChargeSettings stationId={stationId} settings={station.settings} /></TabsContent>}
        {isAdmin && <TabsContent value="customers"><Customers /></TabsContent>}
        {isAdmin && <TabsContent value="activity"><ActivityLog stationId={stationId} /></TabsContent>}
        <TabsContent value="staff"><StaffTab stationId={stationId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function Board({ tickets, slots }: { tickets: ChargeTicket[]; slots: number }) {
  const bySlot = new Map(tickets.filter((t) => t.slot).map((t) => [t.slot as string, t]));
  const loose = tickets.filter((t) => !t.slot);
  const tone = (t: ChargeTicket) =>
    t.overdue ? "border-destructive bg-destructive/10" : t.status === "ready" ? "border-emerald-500 bg-emerald-500/10" : "border-amber-500 bg-amber-500/10";
  const Cell = ({ t, label }: { t?: ChargeTicket; label: string }) => t ? (
    <div className={`rounded-xl border-2 p-3 ${tone(t)}`}>
      <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">Slot {label}</span><Badge variant="outline">Tag {t.tag}</Badge></div>
      <div className="mt-1 font-semibold truncate">{device(t)}</div>
      <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{since(t.receivedAt)}</div>
      <div className="text-xs mt-1 font-medium">{t.overdue ? "Overdue" : t.status === "ready" ? "Ready to collect" : "Charging"}</div>
    </div>
  ) : (
    <div className="rounded-xl border-2 border-dashed p-3 text-center text-xs text-muted-foreground flex items-center justify-center min-h-[92px]">Slot {label} · free</div>
  );
  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-4">
      {slots === 0 && tickets.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nothing is charging right now.</p>}
      {slots > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: slots }, (_, i) => String(i + 1)).map((n) => <Cell key={n} t={bySlot.get(n)} label={n} />)}
        </div>
      )}
      {loose.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-2">Without a slot</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">{loose.map((t) => <Cell key={t.id} t={t} label="–" />)}</div>
        </div>
      )}
    </CardContent></Card>
  );
}

function History({ stationId, isAdmin }: { stationId: string; isAdmin: boolean }) {
  const { toast } = useToast();
  const [day, setDay] = useState(lagosToday);
  const { data, isFetching } = useGetChargeTicketsQuery({ stationId, scope: "day", day });
  const [voidTicket, { isLoading: cancelling }] = useVoidChargeTicketMutation();
  const [target, setTarget] = useState<ChargeTicket | null>(null);
  const [reason, setReason] = useState("");
  const rows = data?.data ?? [];
  const cancel = async () => {
    if (!target) return;
    try { await voidTicket({ id: target.id, reason: reason.trim() }).unwrap(); toast({ title: "Ticket cancelled" }); setTarget(null); setReason(""); }
    catch (e: any) { toast({ title: "Couldn't cancel", description: typeof e?.data?.detail === "string" ? e.data.detail : undefined, variant: "destructive" }); }
  };
  const status = (t: ChargeTicket) => t.status === "collected" ? "Collected" : t.status === "void" ? "Cancelled" : t.status === "ready" ? "Ready" : "Charging";
  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input type="date" className="w-auto" value={day} max={lagosToday()} onChange={(e) => setDay(e.target.value || lagosToday())} />
        {data && <p className="text-sm"><span className="font-semibold">{data.summary.devices} devices · {naira(data.summary.amount)}</span></p>}
      </div>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground py-8 text-center">{isFetching ? "Loading…" : "No devices on this day."}</p> : (
        <Table>
          <TableHeader><TableRow>
            <TableHead>Photo</TableHead><TableHead>Device</TableHead><TableHead>Customer</TableHead><TableHead>Time</TableHead><TableHead>Paid</TableHead><TableHead className="text-right">Action</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.map((t) => (
              <TableRow key={t.id} className={t.status === "void" ? "opacity-50" : undefined}>
                <TableCell><a href={t.photoUrl} target="_blank" rel="noreferrer"><img src={t.photoUrl} alt={device(t)} loading="lazy" className="h-14 w-14 rounded object-cover" /></a></TableCell>
                <TableCell>
                  <div className="font-medium">Tag {t.tag} · {device(t)}</div>
                  <div className="text-xs text-muted-foreground">{t.color ? `${t.color} · ` : ""}{CHARGE_TYPES[t.chargeType]}{t.slot ? ` · slot ${t.slot}` : ""}</div>
                  {t.condition && <div className="text-xs">{t.condition}</div>}
                  <Badge variant="outline" className="mt-1">{status(t)}</Badge>{t.overdue && <Badge variant="destructive" className="mt-1 ml-1">Overdue</Badge>}
                  {t.collectedNote && <div className="text-xs text-destructive">{t.collectedNote}</div>}
                  {t.voidReason && <div className="text-xs">Cancelled: {t.voidReason}</div>}
                </TableCell>
                <TableCell><div>{t.customerName || "—"}</div><div className="text-xs text-muted-foreground font-mono">{t.customerPhone}</div></TableCell>
                <TableCell><div>{lagosTime(t.receivedAt)}</div>{t.collectedAt && <div className="text-xs text-muted-foreground">out {lagosTime(t.collectedAt)}</div>}<div className="text-xs text-muted-foreground">{t.workerName}</div></TableCell>
                <TableCell>
                  {t.amountPaid != null ? <div>{naira(t.amountPaid)}</div> : <div className="text-muted-foreground">—</div>}
                  <div className="text-xs text-muted-foreground">Price {naira(t.price)}</div>
                  {t.belowPrice && <Badge variant="destructive">Below price</Badge>}
                </TableCell>
                <TableCell className="text-right">{isAdmin && t.status !== "void" && <Button size="sm" variant="outline" onClick={() => setTarget(t)}>Cancel</Button>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Dialog open={!!target} onOpenChange={(o) => { if (!o) { setTarget(null); setReason(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Cancel ticket {target?.tag}</DialogTitle><DialogDescription>It stays in the list, marked cancelled, and is left out of the totals.</DialogDescription></DialogHeader>
          <Input placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>Keep it</Button>
            <Button variant="destructive" disabled={cancelling || reason.trim().length < 3} onClick={cancel}>Cancel ticket</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  );
}
