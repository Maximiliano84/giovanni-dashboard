import React, { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import NewSaleCard from "../components/NewSaleCard";
import SalesHistoryCard from "../components/SalesHistoryCard";

export default function Ventas() {
  const [varieties, setVarieties] = useState([]);
  const [sales, setSales] = useState([]);

  const loadAll = useCallback(async () => {
    const [v, s] = await Promise.all([api.get("/varieties"), api.get("/sales?limit=200")]);
    setVarieties(v.data);
    setSales(s.data);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <div className="space-y-6 fade-up" data-testid="page-ventas">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Operaciones</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Ventas</h1>
        <p className="text-sm text-stone-500 mt-1">Registrá rápido cada pizza vendida y revisá el historial.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <NewSaleCard varieties={varieties} onCreated={loadAll} />
        <SalesHistoryCard sales={sales} onDeleted={loadAll} />
      </div>
    </div>
  );
}
