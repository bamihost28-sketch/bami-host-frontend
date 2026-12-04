import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/providers/ToastProvider";
import { useGetCarWashRecordsQuery, useVoidCarWashRecordMutation, VEHICLE_TYPES, type CarWashRecord } from "@/services/carWashApi";

const naira = (n: number) => `₦${(n ?? 0).toLocaleString()}`;
const METHOD = { cash: "Cash", transfer: "Transfer", pos: "POS", none: "Not paid" } as const;
// Today in Nigeria, whatever the viewer's own time zone is.
const lagosToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
const lagosTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });

export function CarWashRecords({ stationId, canCancel }: { stationId: string; canCancel: boolean }) {
  const { toast } = useToast();
  const [day, setDay] = useState(lagosToday);
  const { data, isFetching, isError } = useGetCarWashRecordsQuery({ stationId, day }, { pollingInterval: 30000 });
  const [voidRecord, { isLoading: cancelling }] = useVoidCarWashRecordMutation();
  const [target, setTarget] = useState<CarWashRecord | null>(null);
  const [reason, setReason] = useState("");
  const records = data?.data ?? [];
  const summary = data?.summary;

  const cancel = async () => {
    if (!target) return;
    try {
      await voidRecord({ id: target.id, reason: reason.trim() }).unwrap();
      toast({ title: "Record cancelled" });
      setTarget(null); setReason("");
    } catch (e: any) {
      toast({ title: "Couldn't cancel the record", description: e?.data?.detail, variant: "destructive" });
    }
  };

  return (
    <Card className="mt-4">
      <CardContent className="pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Input type="date" className="w-auto" value={day} max={lagosToday()}
                 onChange={(e) => setDay(e.target.value || lagosToday())} />
          {summary && (
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{summary.cars} cars · {naira(summary.amount)}</span>
              {" "}(cash {naira(summary.cash)}, transfer {naira(summary.transfer)}, POS {naira(summary.pos)})
            </p>
          )}
        </div>

        {isError ? (
          <p className="text-sm text-destructive py-8 text-center">Couldn't load the records.</p>
        ) : records.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            {isFetching ? "Loading…" : "No cars recorded on this day."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Photo</TableHead>
                <TableHead>Plate</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Worker</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r) => (
                <TableRow key={r.id} className={r.voided ? "opacity-50" : undefined}>
                  <TableCell>
                    <a href={r.photoUrl} target="_blank" rel="noreferrer">
                      <img src={r.photoUrl} alt={`Car ${r.plate}`} loading="lazy" className="h-14 w-20 rounded object-cover" />
                    </a>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono">{r.plate}</div>
                    {(r.make || r.model || r.color) && <div className="text-xs">{[r.color, r.make, r.model].filter(Boolean).join(" ")}</div>}
                    {r.customerPhone && <div className="text-xs text-muted-foreground">{r.customerName ? `${r.customerName} · ` : ""}{r.customerPhone}</div>}
                    {r.vehicleType && <div className="text-xs text-muted-foreground">{VEHICLE_TYPES[r.vehicleType] ?? r.vehicleType}</div>}
                    {r.repeatToday && <Badge variant="outline" className="mt-1">Same car twice today</Badge>}
                    {r.voided && <div className="text-xs">Cancelled: {r.voidReason}</div>}
                  </TableCell>
                  <TableCell>{lagosTime(r.washedAt)}</TableCell>
                  <TableCell>{r.workerName}</TableCell>
                  <TableCell>
                    <div>{naira(r.amount)}</div>
                    {r.belowPrice && !r.voided && <Badge variant="destructive">Price is {naira(r.listPrice ?? 0)}</Badge>}
                    <div className="text-xs text-muted-foreground">
                      {METHOD[r.paymentMethod]}{r.serviceName ? ` · ${r.serviceName}` : ""}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {canCancel && !r.voided && (
                      <Button size="sm" variant="outline" onClick={() => setTarget(r)}>Cancel record</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={!!target} onOpenChange={(o) => { if (!o) { setTarget(null); setReason(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel record for {target?.plate}</DialogTitle>
            <DialogDescription>It stays in the list, marked cancelled, and is left out of the totals.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>Keep it</Button>
            <Button variant="destructive" disabled={cancelling || reason.trim().length < 3} onClick={cancel}>
              Cancel record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
