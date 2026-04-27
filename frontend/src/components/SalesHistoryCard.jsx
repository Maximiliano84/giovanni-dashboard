import React from "react";
import { api, formatARS, formatDateAR } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function SalesHistoryCard({ sales, onDeleted }) {
  const total = sales.reduce((acc, s) => acc + s.total, 0);

  const remove = async (sale) => {
    if (!window.confirm(`¿Eliminar venta de ${sale.variety_name}?`)) return;
    await api.delete(`/sales/${sale.id}`);
    toast.success("Venta eliminada");
    onDeleted && onDeleted();
  };

  return (
    <Card className="lg:col-span-2" data-testid="card-historial-ventas">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="font-display text-base text-stone-800">Historial</CardTitle>
        <div className="text-xs text-stone-500">
          <span className="mr-2">{sales.length} ventas</span>·
          <span className="ml-2 font-mono-num font-semibold text-stone-700">{formatARS(total)}</span>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {sales.length === 0 ? (
          <EmptyState />
        ) : (
          <SalesTable sales={sales} onRemove={remove} />
        )}
      </CardContent>
    </Card>
  );
}

function SalesTable({ sales, onRemove }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200 bg-stone-50/50">
            <th className="text-left p-3">Variedad</th>
            <th className="text-right p-3">Precio</th>
            <th className="text-right p-3">Cant.</th>
            <th className="text-right p-3">Total</th>
            <th className="text-left p-3 hidden sm:table-cell">Fecha</th>
            <th className="p-3 w-10" aria-label="acciones"></th>
          </tr>
        </thead>
        <tbody>
          {sales.map((s) => <SaleRow key={s.id} sale={s} onRemove={onRemove} />)}
        </tbody>
      </table>
    </div>
  );
}

function SaleRow({ sale, onRemove }) {
  return (
    <tr className="border-b border-stone-100 hover:bg-stone-50/50" data-testid={`fila-venta-${sale.id}`}>
      <td className="p-3 text-stone-800 font-medium">{sale.variety_name}</td>
      <td className="p-3 text-right font-mono-num text-stone-700">{formatARS(sale.unit_price)}</td>
      <td className="p-3 text-right font-mono-num text-stone-700">{sale.quantity}</td>
      <td className="p-3 text-right font-mono-num font-semibold text-stone-900">{formatARS(sale.total)}</td>
      <td className="p-3 text-stone-500 hidden sm:table-cell">{formatDateAR(sale.date)}</td>
      <td className="p-3">
        <Button variant="ghost" size="icon" onClick={() => onRemove(sale)} data-testid={`boton-eliminar-venta-${sale.id}`}>
          <Trash2 className="w-4 h-4 text-rose-600" />
        </Button>
      </td>
    </tr>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 px-6">
      <Receipt className="w-8 h-8 mx-auto text-stone-400" />
      <p className="text-sm text-stone-500 mt-3">Sin ventas registradas todavía.</p>
    </div>
  );
}
