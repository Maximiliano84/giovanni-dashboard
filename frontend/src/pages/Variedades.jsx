import React, { useCallback, useEffect, useState } from "react";
import { api, formatARS } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../components/ui/dialog";
import { Pizza, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Label } from "../components/ui/label";

export default function Variedades() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  const load = useCallback(async () => {
    const { data } = await api.get("/varieties");
    setItems(data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setName(""); setPrice(""); setOpen(true); };
  const openEdit = (v) => { setEditing(v); setName(v.name); setPrice(v.price.toString()); setOpen(true); };

  const submit = async (e) => {
    e.preventDefault();
    const p = parseFloat(price);
    if (!name.trim()) return toast.error("El nombre es obligatorio");
    if (isNaN(p) || p < 0) return toast.error("Precio inválido");
    try {
      if (editing) {
        await api.put(`/varieties/${editing.id}`, { name, price: p });
        toast.success("Variedad actualizada");
      } else {
        await api.post("/varieties", { name, price: p });
        toast.success("Variedad agregada");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    }
  };

  const remove = async (v) => {
    if (!window.confirm(`¿Eliminar "${v.name}"?`)) return;
    await api.delete(`/varieties/${v.id}`);
    toast.success("Variedad eliminada");
    load();
  };

  return (
    <div className="space-y-6 fade-up" data-testid="page-variedades">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Catálogo</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Variedades</h1>
          <p className="text-sm text-stone-500 mt-1">Gestioná las pizzas y precios disponibles para registrar ventas.</p>
        </div>
        <Button onClick={openCreate} data-testid="boton-nueva-variedad" className="bg-orange-600 hover:bg-orange-700">
          <Plus className="w-4 h-4 mr-1" /> Nueva variedad
        </Button>
      </header>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 mx-auto flex items-center justify-center">
                <Pizza className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-stone-900">Empezá tu carta</h3>
              <p className="mt-1 text-sm text-stone-500">Agregá tu primera variedad para comenzar a registrar ventas.</p>
              <Button onClick={openCreate} className="mt-5 bg-orange-600 hover:bg-orange-700" data-testid="boton-primera-variedad">
                <Plus className="w-4 h-4 mr-1" /> Agregar variedad
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {items.map((v) => (
                <div key={v.id} className="flex items-center justify-between p-4 hover:bg-stone-50/50 transition" data-testid={`fila-variedad-${v.id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                      <Pizza className="w-5 h-5 text-orange-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-stone-900 truncate">{v.name}</div>
                      <div className="text-xs text-stone-500">Precio unitario</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="font-mono-num font-semibold text-stone-900 mr-2">{formatARS(v.price)}</div>
                    <Button variant="ghost" size="icon" onClick={() => openEdit(v)} data-testid={`boton-editar-variedad-${v.id}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => remove(v)} data-testid={`boton-eliminar-variedad-${v.id}`}>
                      <Trash2 className="w-4 h-4 text-rose-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="dialog-variedad">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Editar variedad" : "Nueva variedad"}</DialogTitle>
            <DialogDescription>Definí el nombre y precio unitario en pesos argentinos.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="v-name">Nombre</Label>
              <Input id="v-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Muzzarella" data-testid="input-nombre-variedad" autoFocus />
            </div>
            <div>
              <Label htmlFor="v-price">Precio (ARS)</Label>
              <Input id="v-price" type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" data-testid="input-precio-variedad" />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} data-testid="boton-cancelar-variedad">Cancelar</Button>
              <Button type="submit" className="bg-orange-600 hover:bg-orange-700" data-testid="boton-guardar-variedad">{editing ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
