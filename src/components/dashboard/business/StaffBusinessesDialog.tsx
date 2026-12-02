import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { useGetTeamMemberQuery, useSetTeamMemberMutation } from "@/services/carWashApi";

const KIND = { car_wash: "Car wash", charging: "Phone charging" } as const;

export function StaffBusinessesDialog({ person, onClose }: { person: { userId: string; name: string } | null; onClose: () => void }) {
  const { toast } = useToast();
  const { data, isFetching, isError } = useGetTeamMemberQuery(person?.userId ?? "", { skip: !person, refetchOnMountOrArgChange: true });
  const [save, { isLoading }] = useSetTeamMemberMutation();
  const [picked, setPicked] = useState<string[]>([]);
  const list = data?.data ?? [];

  useEffect(() => { setPicked((data?.data ?? []).filter((s) => s.assigned).map((s) => s.id)); }, [data]);

  const submit = async () => {
    if (!person) return;
    try {
      await save({ userId: person.userId, stationIds: picked }).unwrap();
      toast({ title: "Businesses updated" });
      onClose();
    } catch (e: any) {
      toast({ title: "Couldn't save", description: typeof e?.data?.detail === "string" ? e.data.detail : undefined, variant: "destructive" });
    }
  };

  return (
    <Dialog open={!!person} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Where does {person?.name} work?</DialogTitle>
          <DialogDescription>Tick every business they handle. They use one login for all of them.</DialogDescription>
        </DialogHeader>
        {isError && <p className="text-sm text-destructive">Couldn't load your businesses.</p>}
        {isFetching ? <p className="text-sm text-muted-foreground">Loading…</p> : (
          <div className="space-y-2">
            {list.map((s) => (
              <label key={s.id} className="flex items-center gap-3 rounded-md border p-3 text-sm">
                <input type="checkbox" checked={s.isOwner || picked.includes(s.id)} disabled={s.isOwner}
                       onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))} />
                <span className="flex-1 font-medium">{s.name}</span>
                <span className="text-xs text-muted-foreground">{s.isOwner ? "Owner" : KIND[s.kind]}</span>
              </label>
            ))}
          </div>
        )}
        {!isFetching && list.length > 0 && picked.length === 0 && (
          <p className="text-xs text-destructive">Nothing ticked: they will be removed from all your businesses.</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={isLoading || isFetching || isError}>
            {isLoading && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
