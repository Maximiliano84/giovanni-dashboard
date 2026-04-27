import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api, formatARS, formatDateAR, todayISO } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Pizza, Plus, Trash2, Receipt, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function Ventas() {
  const [varieties, setVarieties] = useState([]);
  const [sales, setSales] = useState([]);
  const [varietyId, setVarietyId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    const [v, s] = await Promise.all([api.get("/varieties"), api.get("/sales?limit=200")]);
    setVarieties(v.data);
    setSales(s.data);
  }, []);
  useEffect(() => { loadAll(); }, [loadAll]);

  const selected = useMemo(() => varieties.find((v) => v.id === varietyId), [varieties, varietyId]);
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
      setQuantity(1);
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`¿Eliminar venta de ${s.variety_name}?`)) return;
    await api.delete(`/sales/${s.id}`);
    toast.success("Venta eliminada");
    loadAll();
  };

  const totalShown = sales.reduce((a, s) => a + s.total, 0);

  return (
    <div className="space-y-6 fade-up" data-testid="page-ventas">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Operaciones</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Ventas</h1>
        <p className="text-sm text-stone-500 mt-1">Registrá rápido cada pizza vendida y revisá el historial.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Form */}
        <Card className="lg:col-span-1" data-testid="card-form-venta">
          <CardHeader><CardTitle className="font-display text-base text-stone-800">Nueva venta</CardTitle></CardHeader>
          <CardContent>
            {varieties.length === 0 ? (
              <div className="text-center py-8">
                <Pizza className="w-8 h-8 mx-auto text-stone-400" />
                <p className="text-sm text-stone-500 mt-3">Aún no tenés variedades cargadas.</p>
                <Link to="/variedades">
                  <Button className="mt-4 bg-orange-600 hover:bg-orange-700" data-testid="boton-ir-variedades">
                    Ir a Variedades <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label>Variedad</Label>
                  <Select value={varietyId} onValueChange={setVarietyId}>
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

                <div className="rounded-lg bg-stone-50 border border-stone-200 p-3 flex items-center justify-between" data-testid="preview-total-venta">
                  <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold">Total</span>
                  <span className="font-mono-num text-xl font-semibold text-stone-900">{formatARS(total)}</span>
                </div>

                <Button type="submit" disabled={submitting} className="w-full bg-orange-600 hover:bg-orange-700" data-testid="boton-registrar-venta">
                  <Plus className="w-4 h-4 mr-1" /> {submitting ? "Registrando..." : "Registrar venta"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* List */}
        <Card className="lg:col-span-2" data-testid="card-historial-ventas">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-display text-base text-stone-800">Historial</CardTitle>
            <div className="text-xs text-stone-500">
              <span className="mr-2">{sales.length} ventas</span>·
              <span className="ml-2 font-mono-num font-semibold text-stone-700">{formatARS(totalShown)}</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {sales.length === 0 ? (
              <div className="text-center py-16 px-6">
                <Receipt className="w-8 h-8 mx-auto text-stone-400" />
                <p className="text-sm text-stone-500 mt-3">Sin ventas registradas todavía.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200 bg-stone-50/50">
                      <th className="text-left p-3">Variedad</th>
                      <th className="text-right p-3">Precio</th>
                      <th className="text-right p-3">Cant.</th>
                      <th className="text-right p-3">Total</th>
                      <th className="text-left p-3 hidden sm:table-cell">Fecha</th>
                      <th className="p-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => (
                      <tr key={s.id} className="border-b border-stone-100 hover:bg-stone-50/50" data-testid={`fila-venta-${s.id}`}>
                        <td className="p-3 text-stone-800 font-medium">{s.variety_name}</td>
                        <td className="p-3 text-right font-mono-num text-stone-700">{formatARS(s.unit_price)}</td>
                        <td className="p-3 text-right font-mono-num text-stone-700">{s.quantity}</td>
                        <td className="p-3 text-right font-mono-num font-semibold text-stone-900">{formatARS(s.total)}</td>
                        <td className="p-3 text-stone-500 hidden sm:table-cell">{formatDateAR(s.date)}</td>
                        <td className="p-3">
                          <Button variant="ghost" size="icon" onClick={() => remove(s)} data-testid={`boton-eliminar-venta-${s.id}`}>
                            <Trash2 className="w-4 h-4 text-rose-600" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
