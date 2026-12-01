import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Copy, MessageCircle } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

export interface StaffLogin {
  name: string;
  phone: string;
  password: string;
  /** True when the server managed to send it by SMS or email too. */
  sent: boolean;
}

/** 0801… → 234801…, the form WhatsApp links need. */
const whatsappNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
};

const message = (l: StaffLogin) =>
  `Hello ${l.name}, here is your Bami Host login.\n` +
  `Phone number: ${l.phone}\n` +
  `Temporary password: ${l.password}\n` +
  `Open the Bami Host app, sign in, then change your password.`;

export function StaffLoginDialog({ login, onClose }: { login: StaffLogin | null; onClose: () => void }) {
  const { toast } = useToast();

  const copy = async () => {
    if (!login) return;
    try {
      await navigator.clipboard.writeText(message(login));
      toast({ title: "Login details copied" });
    } catch {
      toast({ title: "Couldn't copy. Select the text and copy it.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={!!login} onOpenChange={(o) => !o && onClose()}>
      {/* Clicking outside must not lose a password that is shown only once. */}
      <DialogContent className="max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Login details for {login?.name}</DialogTitle>
          <DialogDescription>
            {login?.sent ? "Also sent to them, in case it arrives." : "It could not be sent to them, so please pass it on."}
            {" "}The password is shown only now. Ask them to change it after signing in.
          </DialogDescription>
        </DialogHeader>
        {login && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md border p-4 text-sm">
            <dt className="text-muted-foreground">Name</dt><dd className="select-all">{login.name}</dd>
            <dt className="text-muted-foreground">Phone number</dt><dd className="select-all font-mono">{login.phone}</dd>
            <dt className="text-muted-foreground">Temporary password</dt><dd className="select-all font-mono">{login.password}</dd>
          </dl>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={copy}><Copy className="h-4 w-4 mr-1.5" />Copy</Button>
          {login && (
            <Button variant="outline" asChild>
              <a href={`https://wa.me/${whatsappNumber(login.phone)}?text=${encodeURIComponent(message(login))}`}
                 target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4 mr-1.5" />Send on WhatsApp
              </a>
            </Button>
          )}
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
