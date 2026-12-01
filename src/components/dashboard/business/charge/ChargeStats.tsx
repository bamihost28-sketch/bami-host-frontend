import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useGetChargeStatisticsQuery, useGetChargeSummaryQuery, DEVICE_TYPES } from "@/services/carWashApi";
import { naira } from "./ChargeManagement";

export function ChargeStats({ stationId }: { stationId: string }) {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError } = useGetChargeStatisticsQuery({ stationId, days });
  const summary = useGetChargeSummaryQuery({ stationId, days });
  const s = data?.data;
  const text = summary.data?.data;
  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-6">
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => <Button key={d} size="sm" variant={d === days ? "default" : "outline"} onClick={() => setDays(d)}>Last {d} days</Button>)}
      </div>
      {isError && <p className="text-sm text-destructive">Couldn't load the statistics.</p>}
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {(summary.isFetching || text?.text) && (
        <div className="rounded-xl border bg-primary/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold mb-1"><Sparkles className="h-4 w-4 text-primary" />AI summary</div>
          <p className="text-sm whitespace-pre-line">{summary.isFetching ? "Reading your numbers…" : text?.text}</p>
          <p className="text-xs text-muted-foreground mt-2">Written from totals only. No customer names or numbers are shared.</p>
        </div>
      )}
      {s && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              ["Devices", s.devices.toLocaleString()],
              ["Money collected", naira(s.amount)],
              ["Average stay", s.averageMinutes != null ? `${s.averageMinutes} min` : "—"],
              ["Returning customers", s.returningCustomers.toLocaleString()],
              ["Below set price", s.belowPrice.toLocaleString()],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="text-xl font-bold">{value}</div></div>
            ))}
          </div>
          <div>
            <h3 className="font-semibold mb-2">Busy hours <span className="text-xs font-normal text-muted-foreground">(devices handed in, Nigerian time)</span></h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.busyHours}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="hour" tickFormatter={(h) => `${h}h`} interval={2} fontSize={11} />
                  <YAxis allowDecimals={false} width={28} fontSize={11} />
                  <Tooltip formatter={(v) => [v, "Devices"]} labelFormatter={(h) => `${h}:00`} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          {s.devicesByType.length > 0 && <p className="text-sm">{s.devicesByType.map((t) => `${DEVICE_TYPES[t.type] ?? t.type}: ${t.count}`).join(" · ")}</p>}
          {s.overdue.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2 text-destructive">Still here after the limit</h3>
              <Table><TableBody>
                {s.overdue.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>Tag {t.tag} · {[t.brand, t.model].filter(Boolean).join(" ") || DEVICE_TYPES[t.deviceType]}</TableCell>
                    <TableCell>{t.customerName || "—"}</TableCell>
                    <TableCell className="font-mono">{t.customerPhone}</TableCell>
                    <TableCell><Badge variant="destructive">Since {new Date(t.receivedAt).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos" })}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody></Table>
            </div>
          )}
          <div>
            <h3 className="font-semibold mb-2">Regular customers</h3>
            {s.frequent.length === 0 ? <p className="text-sm text-muted-foreground">No one has come more than once in this period.</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Phone</TableHead><TableHead>Visits</TableHead><TableHead>Paid</TableHead><TableHead>Last visit</TableHead></TableRow></TableHeader>
                <TableBody>
                  {s.frequent.map((c) => (
                    <TableRow key={c.phone}>
                      <TableCell>{c.name || "—"}</TableCell><TableCell className="font-mono">{c.phone}</TableCell>
                      <TableCell>{c.visits}</TableCell><TableCell>{naira(c.amount)}</TableCell>
                      <TableCell>{new Date(c.lastVisit).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos" })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </>
      )}
    </CardContent></Card>
  );
}
