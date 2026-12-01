import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { useSaveChargeSettingsMutation, DEVICE_TYPES, CHARGE_TYPES } from "@/services/carWashApi";

type Settings = { prices?: Record<string, Record<string, number>>; slots?: number; overdueHours?: number } | undefined;

export function ChargeSettings({ stationId, settings }: { stationId: string; settings: Settings }) {
  const { toast } = useToast();
  const [save, { isLoading }] = useSaveChargeSettingsMutation();
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(settings?.prices ?? {}).flatMap(([d, by]) => Object.entries(by).map(([c, p]) => [`${d}.${c}`, String(p)]))));
  const [slots, setSlots] = useState(String(settings?.slots ?? 20));
  const [hours, setHours] = useState(String(settings?.overdueHours ?? 12));

  const submit = async () => {
    const out: Record<string, Record<string, number>> = {};
    for (const [key, v] of Object.entries(prices)) {
      if (v.trim() === "") continue;
      const [d, c] = key.split(".");
      (out[d] ??= {})[c] = Number(v);
    }
    try {
      await save({ stationId, data: { prices: out, slots: Number(slots), overdueHours: Number(hours) } }).unwrap();
      toast({ title: "Saved" });
    } catch (e: any) {
      toast({ title: "Couldn't save", description: typeof e?.data?.detail === "string" ? e.data.detail : undefined, variant: "destructive" });
    }
  };

  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-6 max-w-2xl">
      <div>
        <h3 className="font-semibold">Price per charge (₦)</h3>
        <p className="text-xs text-muted-foreground mb-3">The attendant sees this price when a device comes in. Leave a box empty if you don't charge that device.</p>
        <div className="grid grid-cols-[1fr_1fr_1fr] gap-3 items-center text-sm">
          <span />{Object.values(CHARGE_TYPES).map((l) => <span key={l} className="font-medium">{l}</span>)}
          {Object.entries(DEVICE_TYPES).map(([d, label]) => (
            <div key={d} className="contents">
              <span>{label}</span>
              {Object.keys(CHARGE_TYPES).map((c) => (
                <Input key={c} type="number" min={0} aria-label={`${label} ${c}`} value={prices[`${d}.${c}`] ?? ""}
                       onChange={(e) => setPrices({ ...prices, [`${d}.${c}`]: e.target.value })} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2"><Label>Number of slots</Label><Input type="number" min={1} max={500} value={slots} onChange={(e) => setSlots(e.target.value)} /></div>
        <div className="grid gap-2"><Label>Flag a device as overdue after (hours)</Label><Input type="number" min={1} max={240} value={hours} onChange={(e) => setHours(e.target.value)} /></div>
      </div>
      <Button onClick={submit} disabled={isLoading}>{isLoading && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}Save</Button>
    </CardContent></Card>
  );
}
