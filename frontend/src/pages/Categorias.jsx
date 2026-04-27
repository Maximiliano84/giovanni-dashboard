import React, { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Plus } from "lucide-react";
import CategoryDialog from "../components/CategoryDialog";
import CategoriesList from "../components/CategoriesList";

export default function Categorias() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const { data } = await api.get("/expense-categories");
    setItems(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setOpen(true); };
  const openEdit = (category) => { setEditing(category); setOpen(true); };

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

      <CategoriesList items={items} onAdd={openCreate} onEdit={openEdit} onChanged={load} />
      <CategoryDialog open={open} onOpenChange={setOpen} category={editing} onSaved={load} />
    </div>
  );
}
