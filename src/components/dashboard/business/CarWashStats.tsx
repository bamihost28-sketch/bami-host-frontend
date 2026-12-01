import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { useGetCarWashStatisticsQuery, VEHICLE_TYPES } from "@/services/carWashApi";

export function CarWashStats({ stationId }: { stationId: string }) {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError } = useGetCarWashStatisticsQuery({ stationId, days });
  const s = data?.data;

  return (
    <Card className="mt-4">
      <CardContent className="pt-6 space-y-6">
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <Button key={d} size="sm" variant={d === days ? "default" : "outline"} onClick={() => setDays(d)}>Last {d} days</Button>
          ))}
        </div>
        {isError ? <p className="text-sm text-destructive">Couldn't load the statistics.</p> : null}
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
        {s && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                ["Washes", s.washes.toLocaleString()],
                ["Money recorded", `₦${s.amount.toLocaleString()}`],
                ["Different cars", s.uniqueCars.toLocaleString()],
                ["Came back", s.returningCars.toLocaleString()],
                ["Below set price", s.belowPrice.toLocaleString()],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="text-xl font-bold">{value}</div>
                </div>
              ))}
            </div>
            {s.types.length > 0 && (
              <p className="text-sm">
                {s.types.map((t) => `${VEHICLE_TYPES[t.type] ?? "Type not set"}: ${t.cars}`).join(" · ")}
              </p>
            )}
            <div>
              <h3 className="font-semibold mb-2">Most frequent cars</h3>
              {s.frequent.length === 0 ? (
                <p className="text-sm text-muted-foreground">No car has come more than once in this period.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plate</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Visits</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Last visit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {s.frequent.map((c) => (
                      <TableRow key={c.plate}>
                        <TableCell className="font-mono">{c.plate}</TableCell>
                        <TableCell>{c.vehicleType ? VEHICLE_TYPES[c.vehicleType] : "—"}</TableCell>
                        <TableCell>{c.visits}</TableCell>
                        <TableCell>₦{c.amount.toLocaleString()}</TableCell>
                        <TableCell>{new Date(c.lastVisit).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos" })}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
