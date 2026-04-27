import React, { useCallback, useEffect, useState } from "react";
import { api, formatARS, formatDateAR, todayISO } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Wallet, Plus, Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function Gastos() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    const [c, e] = await Promise.all([api.get("/expense-categories"), api.get("/expenses?limit=200")]);
    setCategories(c.data);
    setExpenses(e.data);
  }, []);
  useEffect(() => { loadAll(); }, [loadAll]);

  const submit = async (e) => {
    e.preventDefault();
    if (!categoryId) return toast.error("Elegí una categoría");
    const a = parseFloat(amount);
    if (!a || a <= 0) return toast.error("Monto inválido");
    setSubmitting(true);
    try {
      await api.post("/expenses", { category_id: categoryId, amount: a, description, date });
      toast.success("Gasto registrado");
      setAmount(""); setDescription("");
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (g) => {
    if (!window.confirm(`¿Eliminar gasto de ${formatARS(g.amount)}?`)) return;
    await api.delete(`/expenses/${g.id}`);
    toast.success("Gasto eliminado");
    loadAll();
  };

  const totalShown = expenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-6 fade-up" data-testid="page-gastos">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Operaciones</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Gastos</h1>
        <p className="text-sm text-stone-500 mt-1">Cargá los costos de tu negocio para conocer la rentabilidad real.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1" data-testid="card-form-gasto">
          <CardHeader><CardTitle className="font-display text-base text-stone-800">Nuevo gasto</CardTitle></CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <div className="text-center py-8">
                <Wallet className="w-8 h-8 mx-auto text-stone-400" />
                <p className="text-sm text-stone-500 mt-3">Necesitás crear categorías primero.</p>
                <Link to="/categorias">
                  <Button className="mt-4 bg-orange-600 hover:bg-orange-700" data-testid="boton-ir-categorias">
                    Ir a Categorías <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label>Categoría</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger data-testid="select-categoria-gasto">
                      <SelectValue placeholder="Elegí categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id} data-testid={`opcion-categoria-${c.id}`}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="amount">Monto (ARS)</Label>
                    <Input id="amount" type="number" min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" data-testid="input-monto-gasto" />
                  </div>
                  <div>
                    <Label htmlFor="g-date">Fecha</Label>
                    <Input id="g-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-fecha-gasto" />
                  </div>
                </div>

                <div>
                  <Label htmlFor="desc">Descripción (opcional)</Label>
                  <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Notas..." rows={2} data-testid="input-descripcion-gasto" />
                </div>

                <Button type="submit" disabled={submitting} className="w-full bg-orange-600 hover:bg-orange-700" data-testid="boton-registrar-gasto">
                  <Plus className="w-4 h-4 mr-1" /> {submitting ? "Registrando..." : "Registrar gasto"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2" data-testid="card-historial-gastos">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-display text-base text-stone-800">Historial</CardTitle>
            <div className="text-xs text-stone-500">
              <span className="mr-2">{expenses.length} gastos</span>·
              <span className="ml-2 font-mono-num font-semibold text-stone-700">{formatARS(totalShown)}</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {expenses.length === 0 ? (
              <div className="text-center py-16 px-6">
                <Wallet className="w-8 h-8 mx-auto text-stone-400" />
                <p className="text-sm text-stone-500 mt-3">No hay gastos cargados.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200 bg-stone-50/50">
                      <th className="text-left p-3">Categoría</th>
                      <th className="text-left p-3 hidden sm:table-cell">Descripción</th>
                      <th className="text-right p-3">Monto</th>
                      <th className="text-left p-3 hidden sm:table-cell">Fecha</th>
                      <th className="p-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((g) => (
                      <tr key={g.id} className="border-b border-stone-100 hover:bg-stone-50/50" data-testid={`fila-gasto-${g.id}`}>
                        <td className="p-3 text-stone-800 font-medium">{g.category_name}</td>
                        <td className="p-3 text-stone-600 hidden sm:table-cell">{g.description || "—"}</td>
                        <td className="p-3 text-right font-mono-num font-semibold text-rose-700">{formatARS(g.amount)}</td>
                        <td className="p-3 text-stone-500 hidden sm:table-cell">{formatDateAR(g.date)}</td>
                        <td className="p-3">
                          <Button variant="ghost" size="icon" onClick={() => remove(g)} data-testid={`boton-eliminar-gasto-${g.id}`}>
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
