import React, { useMemo, useState } from "react";
import { api, formatARS, todayISO } from "../lib/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "./ui/select";
import { Label } from "./ui/label";
import { Pizza, Plus, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function NewSaleCard({ varieties, onCreated }) {
  const [varietyId, setVarietyId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  const selected = useMemo(
    () => varieties.find((v) => v.id === varietyId),
    [varieties, varietyId]
  );
  const total = selected ? selected.price * Math.max(0, parseInt(quantity || 0)) : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!varietyId) return toast.error("Elegí una variedad");
    const q = parseInt(quantity);
    if (!q || q <= 0) return toast.error("Cantidad inválida");
    setSubmitting(true);
    try {
      await api.post("/sales", { variety_id: varietyId, quantity: q, date });
      toast.success("Venta registrada");
      // Reset form for the next sale
      setVarietyId("");
      setQuantity(1);
      setDate(todayISO());
      onCreated && onCreated();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="lg:col-span-1" data-testid="card-form-venta">
      <CardHeader><CardTitle className="font-display text-base text-stone-800">Nueva venta</CardTitle></CardHeader>
      <CardContent>
        {varieties.length === 0 ? (
          <NoVarieties />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <VarietyField varieties={varieties} value={varietyId} onChange={setVarietyId} />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="qty">Cantidad</Label>
                <Input id="qty" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} data-testid="input-cantidad-venta" />
              </div>
              <div>
                <Label htmlFor="date">Fecha</Label>
                <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-fecha-venta" />
              </div>
            </div>

            <TotalPreview total={total} />

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-600 hover:bg-orange-700"
              data-testid="boton-registrar-venta"
            >
              <Plus className="w-4 h-4 mr-1" /> {submitting ? "Registrando..." : "Registrar venta"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function VarietyField({ varieties, value, onChange }) {
  return (
    <div>
      <Label>Variedad</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger data-testid="select-variedad-venta">
          <SelectValue placeholder="Elegí una pizza" />
        </SelectTrigger>
        <SelectContent>
          {varieties.map((v) => (
            <SelectItem key={v.id} value={v.id} data-testid={`opcion-variedad-${v.id}`}>
              {v.name} — {formatARS(v.price)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TotalPreview({ total }) {
  return (
    <div className="rounded-lg bg-stone-50 border border-stone-200 p-3 flex items-center justify-between" data-testid="preview-total-venta">
      <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold">Total</span>
      <span className="font-mono-num text-xl font-semibold text-stone-900">{formatARS(total)}</span>
    </div>
  );
}

function NoVarieties() {
  return (
    <div className="text-center py-8">
      <Pizza className="w-8 h-8 mx-auto text-stone-400" />
      <p className="text-sm text-stone-500 mt-3">Aún no tenés variedades cargadas.</p>
      <Link to="/variedades">
        <Button className="mt-4 bg-orange-600 hover:bg-orange-700" data-testid="boton-ir-variedades">
          Ir a Variedades <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </Link>
    </div>
  );
}
