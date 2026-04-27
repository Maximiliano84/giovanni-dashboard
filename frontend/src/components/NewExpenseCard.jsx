import React, { useState } from "react";
import { api, todayISO } from "../lib/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "./ui/select";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Wallet, Plus, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function NewExpenseCard({ categories, onCreated }) {
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!categoryId) return toast.error("Elegí una categoría");
    const a = parseFloat(amount);
    if (!a || a <= 0) return toast.error("Monto inválido");
    setSubmitting(true);
    try {
      await api.post("/expenses", { category_id: categoryId, amount: a, description, date });
      toast.success("Gasto registrado");
      // Reset form for the next expense
      setCategoryId("");
      setAmount("");
      setDescription("");
      setDate(todayISO());
      onCreated && onCreated();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="lg:col-span-1" data-testid="card-form-gasto">
      <CardHeader><CardTitle className="font-display text-base text-stone-800">Nuevo gasto</CardTitle></CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <NoCategories />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <CategoryField categories={categories} value={categoryId} onChange={setCategoryId} />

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

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-600 hover:bg-orange-700"
              data-testid="boton-registrar-gasto"
            >
              <Plus className="w-4 h-4 mr-1" /> {submitting ? "Registrando..." : "Registrar gasto"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function CategoryField({ categories, value, onChange }) {
  return (
    <div>
      <Label>Categoría</Label>
      <Select value={value} onValueChange={onChange}>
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
  );
}

function NoCategories() {
  return (
    <div className="text-center py-8">
      <Wallet className="w-8 h-8 mx-auto text-stone-400" />
      <p className="text-sm text-stone-500 mt-3">Necesitás crear categorías primero.</p>
      <Link to="/categorias">
        <Button className="mt-4 bg-orange-600 hover:bg-orange-700" data-testid="boton-ir-categorias">
          Ir a Categorías <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </Link>
    </div>
  );
}
