import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, ScanLine, Send, Sparkles } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import {
  useGetBusinessCustomersQuery, useDraftCustomerMessageMutation, useSendCustomerMessageMutation,
  useGetStationActivityQuery, useGetAiStatusQuery,
} from "@/services/carWashApi";

const lagosToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
const lagos = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", ...opts });
const detail = (e: any) => (typeof e?.data?.detail === "string" ? e.data.detail : undefined);

export function AiStatusBanner() {
  const { data } = useGetAiStatusQuery();
  if (!data) return null;
  const on = data.data.imageRecognition;
  return (
    <div className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${on ? "border-emerald-500/40 bg-emerald-500/10" : "border-amber-500/40 bg-amber-500/10"}`}>
      <ScanLine className="h-4 w-4 shrink-0" />
      {on ? "AI photo recognition is on: photos fill in the details, and staff can correct them."
          : "AI photo recognition is off, so staff type the details by hand. Add the OpenRouter settings on the server to switch it on."}
    </div>
  );
}

export function ActivityLog({ stationId }: { stationId: string }) {
  const [day, setDay] = useState(lagosToday);
  const { data, isFetching, isError } = useGetStationActivityQuery({ stationId, day }, { pollingInterval: 30000, refetchOnMountOrArgChange: true });
  const rows = data?.data ?? [];
  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input type="date" className="w-auto" value={day} max={lagosToday()} onChange={(e) => setDay(e.target.value || lagosToday())} />
        <span className="text-sm text-muted-foreground">{rows.length} entries</span>
      </div>
      {isError ? <p className="text-sm text-destructive">Couldn't load the activity.</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">{isFetching ? "Loading…" : "Nothing recorded on this day."}</p>
      ) : (
        <Table>
          <TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Who</TableHead><TableHead>What happened</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="whitespace-nowrap">{lagos(a.at, { hour: "2-digit", minute: "2-digit" })}</TableCell>
                <TableCell>{a.actorName || "—"}</TableCell>
                <TableCell>{a.summary}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </CardContent></Card>
  );
}

export function Customers() {
  const { toast } = useToast();
  const { data, isLoading, isError } = useGetBusinessCustomersQuery(undefined, { refetchOnMountOrArgChange: true });
  const [draft, { isLoading: drafting }] = useDraftCustomerMessageMutation();
  const [send, { isLoading: sending }] = useSendCustomerMessageMutation();
  const [search, setSearch] = useState("");
  const [about, setAbout] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const all = data?.data ?? [];
  const agreed = all.filter((c) => c.marketingOk).slice(0, 100);
  const term = search.trim().toLowerCase();
  const rows = all.filter((c) => !term || [c.name, c.phone, ...c.items, ...c.businesses].join(" ").toLowerCase().includes(term));

  const write = async () => {
    try { setMessage((await draft({ about: about.trim() }).unwrap()).data.message); }
    catch (e) { toast({ title: "Couldn't write it", description: detail(e), variant: "destructive" }); }
  };
  const deliver = async () => {
    try {
      const r = (await send({ message: message.trim(), keys: agreed.map((c) => c.key) }).unwrap()).data;
      toast({ title: `Sent to ${r.sent} of ${r.chosen} customers` });
      setMessage(""); setAbout("");
    } catch (e) {
      toast({ title: "Not sent", description: detail(e), variant: "destructive" });
    }
    setConfirm(false);
  };

  return (
    <Card className="mt-4"><CardContent className="pt-6 space-y-6">
      <div className="rounded-xl border bg-primary/5 p-4 space-y-3">
        <div className="font-semibold">Tell your customers something</div>
        <p className="text-xs text-muted-foreground">Only the {agreed.length} customers who agreed to offers receive it. "Reply STOP to opt out." is added.</p>
        <div className="flex gap-2">
          <Input value={about} onChange={(e) => setAbout(e.target.value)} placeholder="What is it about? e.g. we now charge phones too" maxLength={300} />
          <Button variant="outline" onClick={write} disabled={drafting || about.trim().length < 3}>
            {drafting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1.5" />}Write with AI
          </Button>
        </div>
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Your message" maxLength={300} />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{message.length}/300 · each text is charged by your SMS provider</span>
          <Button onClick={() => setConfirm(true)} disabled={message.trim().length < 10 || agreed.length === 0}><Send className="h-4 w-4 mr-1.5" />Send</Button>
        </div>
      </div>

      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone, car or device" />
      {isError ? <p className="text-sm text-destructive">Couldn't load customers.</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">{isLoading ? "Loading…" : "No customers with a phone number yet."}</p>
      ) : (
        <Table>
          <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Cars / devices</TableHead><TableHead>Visits</TableHead><TableHead>Paid</TableHead><TableHead>Last visit</TableHead><TableHead>Offers</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.slice(0, 200).map((c) => (
              <TableRow key={c.key}>
                <TableCell><div>{c.name || "—"}</div><div className="text-xs font-mono text-muted-foreground">{c.phone}</div></TableCell>
                <TableCell><div className="text-sm">{c.items.join(", ")}</div><div className="text-xs text-muted-foreground">{c.businesses.join(", ")}</div></TableCell>
                <TableCell>{c.visits}</TableCell>
                <TableCell>₦{c.amount.toLocaleString()}</TableCell>
                <TableCell>{lagos(c.lastVisit, { dateStyle: "medium" })}</TableCell>
                <TableCell><Badge variant={c.marketingOk ? "default" : "outline"}>{c.marketingOk ? "Agreed" : "No"}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Send to {agreed.length} customers?</DialogTitle><DialogDescription>{message} Reply STOP to opt out.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button onClick={deliver} disabled={sending}>{sending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}Send now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  );
}
