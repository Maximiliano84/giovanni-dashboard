import React, { useState } from "react";
import { api } from "../lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { toast } from "sonner";

export default function CategoryDialog({ open, onOpenChange, category, onSaved }) {
  const editing = Boolean(category);
  const [name, setName] = useState("");

  React.useEffect(() => {
    if (open) setName(category?.name ?? "");
  }, [open, category]);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("El nombre es obligatorio");
    try {
      if (editing) {
        await api.put(`/expense-categories/${category.id}`, { name });
        toast.success("Categoría actualizada");
      } else {
        await api.post("/expense-categories", { name });
        toast.success("Categoría creada");
      }
      onSaved && onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Error");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="boton-cancelar-categoria">Cancelar</Button>
            <Button type="submit" className="bg-orange-600 hover:bg-orange-700" data-testid="boton-guardar-categoria">{editing ? "Guardar" : "Crear"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
