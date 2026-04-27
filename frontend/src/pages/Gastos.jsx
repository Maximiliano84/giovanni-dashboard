import React, { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import NewExpenseCard from "../components/NewExpenseCard";
import ExpensesHistoryCard from "../components/ExpensesHistoryCard";

export default function Gastos() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);

  const loadAll = useCallback(async () => {
    const [c, e] = await Promise.all([api.get("/expense-categories"), api.get("/expenses?limit=200")]);
    setCategories(c.data);
    setExpenses(e.data);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <div className="space-y-6 fade-up" data-testid="page-gastos">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Operaciones</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Gastos</h1>
        <p className="text-sm text-stone-500 mt-1">Cargá los costos de tu negocio para conocer la rentabilidad real.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <NewExpenseCard categories={categories} onCreated={loadAll} />
        <ExpensesHistoryCard expenses={expenses} onDeleted={loadAll} />
      </div>
    </div>
  );
}
