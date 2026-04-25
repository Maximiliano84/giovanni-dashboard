import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Settings, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const STORAGE_KEY = "giovanni_whatsapp_number";

export const getSavedNumber = () => localStorage.getItem(STORAGE_KEY) || "";

export default function WhatsAppSettings({ open, onOpenChange, onSaved }) {
  const [number, setNumber] = useState("");

  useEffect(() => {
    if (open) setNumber(getSavedNumber());
  }, [open]);

  const save = () => {
    const cleaned = number.replace(/[^0-9]/g, "");
    if (cleaned && cleaned.length < 8) {
      toast.error("Número demasiado corto");
      return;
    }
    localStorage.setItem(STORAGE_KEY, cleaned);
    toast.success(cleaned ? "Número guardado" : "Número eliminado");
    onSaved && onSaved(cleaned);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="dialog-whatsapp">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" /> WhatsApp
          </DialogTitle>
          <DialogDescription>
            Guardá tu número (con código de país, sin +) para que los resúmenes vayan directo a tu celu.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="wa-number">Número con código de país</Label>
            <Input
              id="wa-number"
              type="tel"
              inputMode="numeric"
              placeholder="Ej: 5491123456789"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              data-testid="input-whatsapp-numero"
            />
            <p className="text-xs text-stone-500 mt-1.5">Argentina: <span className="font-mono">54 9 11 1234 5678</span> → escribí <span className="font-mono">5491112345678</span></p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} data-testid="boton-cancelar-whatsapp">Cancelar</Button>
          <Button onClick={save} className="bg-emerald-600 hover:bg-emerald-700" data-testid="boton-guardar-whatsapp">Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function buildWhatsAppUrl(message) {
  const num = getSavedNumber();
  const text = encodeURIComponent(message);
  return num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function WhatsAppConfigButton({ onClick }) {
  return (
    <Button variant="ghost" size="icon" onClick={onClick} title="Configurar WhatsApp" data-testid="boton-config-whatsapp">
      <Settings className="w-4 h-4" />
    </Button>
  );
}
