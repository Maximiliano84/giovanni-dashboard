import React, { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../components/ui/dialog";
import { Tags, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Label } from "../components/ui/label";

export default function Categorias() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    const { data } = await api.get("/expense-categories");
    setItems(data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setName(""); setOpen(true); };
  const openEdit = (c) => { setEditing(c); setName(c.name); setOpen(true); };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("El nombre es obligatorio");
    try {
      if (editing) {
        await api.put(`/expense-categories/${editing.id}`, { name });
        toast.success("Categoría actualizada");
      } else {
        await api.post("/expense-categories", { name });
        toast.success("Categoría creada");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`¿Eliminar "${c.name}"?`)) return;
    await api.delete(`/expense-categories/${c.id}`);
    toast.success("Categoría eliminada");
    load();
  };

  return (
    <div className="space-y-6 fade-up" data-testid="page-categorias">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Configuración</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Categorías de gasto</h1>
          <p className="text-sm text-stone-500 mt-1">Definí las categorías que vas a usar al cargar gastos.</p>
        </div>
        <Button onClick={openCreate} data-testid="boton-nueva-categoria" className="bg-orange-600 hover:bg-orange-700">
          <Plus className="w-4 h-4 mr-1" /> Nueva categoría
        </Button>
      </header>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-14 h-14 rounded-2xl bg-stone-100 mx-auto flex items-center justify-center">
                <Tags className="w-6 h-6 text-stone-600" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-stone-900">Sin categorías aún</h3>
              <p className="mt-1 text-sm text-stone-500">Creá categorías como "Insumos", "Sueldos", "Alquiler", etc.</p>
              <Button onClick={openCreate} className="mt-5 bg-orange-600 hover:bg-orange-700" data-testid="boton-primera-categoria">
                <Plus className="w-4 h-4 mr-1" /> Crear categoría
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {items.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-4 hover:bg-stone-50/50 transition" data-testid={`fila-categoria-${c.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center">
                      <Tags className="w-4 h-4 text-stone-600" />
                    </div>
                    <div className="font-medium text-stone-900">{c.name}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(c)} data-testid={`boton-editar-categoria-${c.id}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => remove(c)} data-testid={`boton-eliminar-categoria-${c.id}`}>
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
        <DialogContent data-testid="dialog-categoria">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Editar categoría" : "Nueva categoría"}</DialogTitle>
            <DialogDescription>Nombre con el que clasificarás los gastos.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="c-name">Nombre</Label>
              <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Insumos" data-testid="input-nombre-categoria" autoFocus />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} data-testid="boton-cancelar-categoria">Cancelar</Button>
              <Button type="submit" className="bg-orange-600 hover:bg-orange-700" data-testid="boton-guardar-categoria">{editing ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
