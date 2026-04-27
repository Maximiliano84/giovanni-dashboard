import React from "react";
import { api, formatARS, formatDateAR } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Wallet, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function ExpensesHistoryCard({ expenses, onDeleted }) {
  const total = expenses.reduce((acc, e) => acc + e.amount, 0);

  const remove = async (expense) => {
    if (!window.confirm(`¿Eliminar gasto de ${formatARS(expense.amount)}?`)) return;
    await api.delete(`/expenses/${expense.id}`);
    toast.success("Gasto eliminado");
    onDeleted && onDeleted();
  };

  return (
    <Card className="lg:col-span-2" data-testid="card-historial-gastos">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="font-display text-base text-stone-800">Historial</CardTitle>
        <div className="text-xs text-stone-500">
          <span className="mr-2">{expenses.length} gastos</span>·
          <span className="ml-2 font-mono-num font-semibold text-stone-700">{formatARS(total)}</span>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {expenses.length === 0 ? (
          <EmptyState />
        ) : (
          <ExpensesTable expenses={expenses} onRemove={remove} />
        )}
      </CardContent>
    </Card>
  );
}

function ExpensesTable({ expenses, onRemove }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200 bg-stone-50/50">
            <th className="text-left p-3">Categoría</th>
            <th className="text-left p-3 hidden sm:table-cell">Descripción</th>
            <th className="text-right p-3">Monto</th>
            <th className="text-left p-3 hidden sm:table-cell">Fecha</th>
            <th className="p-3 w-10" aria-label="acciones"></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((g) => <ExpenseRow key={g.id} expense={g} onRemove={onRemove} />)}
        </tbody>
      </table>
    </div>
  );
}

function ExpenseRow({ expense, onRemove }) {
  return (
    <tr className="border-b border-stone-100 hover:bg-stone-50/50" data-testid={`fila-gasto-${expense.id}`}>
      <td className="p-3 text-stone-800 font-medium">{expense.category_name}</td>
      <td className="p-3 text-stone-600 hidden sm:table-cell">{expense.description || "—"}</td>
      <td className="p-3 text-right font-mono-num font-semibold text-rose-700">{formatARS(expense.amount)}</td>
      <td className="p-3 text-stone-500 hidden sm:table-cell">{formatDateAR(expense.date)}</td>
      <td className="p-3">
        <Button variant="ghost" size="icon" onClick={() => onRemove(expense)} data-testid={`boton-eliminar-gasto-${expense.id}`}>
          <Trash2 className="w-4 h-4 text-rose-600" />
        </Button>
      </td>
    </tr>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 px-6">
      <Wallet className="w-8 h-8 mx-auto text-stone-400" />
      <p className="text-sm text-stone-500 mt-3">No hay gastos cargados.</p>
    </div>
  );
}
