import React from "react";
import { api } from "../lib/api";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Tags, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function CategoriesList({ items, onAdd, onEdit, onChanged }) {
  const remove = async (category) => {
    if (!window.confirm(`¿Eliminar "${category.name}"?`)) return;
    await api.delete(`/expense-categories/${category.id}`);
    toast.success("Categoría eliminada");
    onChanged && onChanged();
  };

  return (
    <Card>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <EmptyState onAdd={onAdd} />
        ) : (
          <div className="divide-y divide-stone-100">
            {items.map((c) => <CategoryRow key={c.id} category={c} onEdit={onEdit} onRemove={remove} />)}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CategoryRow({ category, onEdit, onRemove }) {
  return (
    <div className="flex items-center justify-between p-4 hover:bg-stone-50/50 transition" data-testid={`fila-categoria-${category.id}`}>
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center">
          <Tags className="w-4 h-4 text-stone-600" />
        </div>
        <div className="font-medium text-stone-900">{category.name}</div>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={() => onEdit(category)} data-testid={`boton-editar-categoria-${category.id}`}>
          <Pencil className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onRemove(category)} data-testid={`boton-eliminar-categoria-${category.id}`}>
          <Trash2 className="w-4 h-4 text-rose-600" />
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ onAdd }) {
  return (
    <div className="text-center py-16 px-6">
      <div className="w-14 h-14 rounded-2xl bg-stone-100 mx-auto flex items-center justify-center">
        <Tags className="w-6 h-6 text-stone-600" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold text-stone-900">Sin categorías aún</h3>
      <p className="mt-1 text-sm text-stone-500">Creá categorías como "Insumos", "Sueldos", "Alquiler", etc.</p>
      <Button onClick={onAdd} className="mt-5 bg-orange-600 hover:bg-orange-700" data-testid="boton-primera-categoria">
        <Plus className="w-4 h-4 mr-1" /> Crear categoría
      </Button>
    </div>
  );
}
