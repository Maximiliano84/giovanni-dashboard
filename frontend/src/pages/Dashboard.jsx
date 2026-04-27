import React, { useState } from "react";
import { formatARS, formatDateAR } from "../lib/api";
import { Card, CardContent } from "../components/ui/card";
import { ShoppingCart, Wallet, Coins, Pizza, Receipt } from "lucide-react";
import { Button } from "../components/ui/button";
import StatCard from "../components/StatCard";
import PeriodSummary from "../components/PeriodSummary";
import { TrendChart, TopVarietiesChart, ExpensesPieChart } from "../components/Charts";
import { RecentSalesCard } from "../components/RecentSalesList";
import CierreCaja from "../components/CierreCaja";
import { useDashboardData } from "../hooks/useApi";

export default function Dashboard() {
  const { summary, trends, topVarieties, breakdown, recentSales, loading } = useDashboardData();
  const [cierreOpen, setCierreOpen] = useState(false);

  if (loading || !summary) {
    return <div className="text-stone-500" data-testid="dashboard-loading">Cargando...</div>;
  }

  const today = summary.today;

  return (
    <div className="space-y-6 fade-up" data-testid="page-dashboard">
      <DashboardHeader
        todayDate={today.start}
        onOpenCierre={() => setCierreOpen(true)}
      />
      <CierreCaja open={cierreOpen} onOpenChange={setCierreOpen} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          testid="stat-ventas-hoy"
          label="Ventas hoy"
          value={formatARS(today.total_sales)}
          sub={`${today.sales_count} operacion${today.sales_count !== 1 ? "es" : ""}`}
          icon={ShoppingCart}
          accent="orange"
        />
        <StatCard
          testid="stat-gastos-hoy"
          label="Gastos hoy"
          value={formatARS(today.total_expenses)}
          sub={`${today.expenses_count} registrados`}
          icon={Wallet}
          accent="rose"
        />
        <StatCard
          testid="stat-ganancia-hoy"
          label="Ganancia hoy"
          value={formatARS(today.profit)}
          sub={today.profit >= 0 ? "Positivo" : "Negativo"}
          icon={Coins}
          accent={today.profit >= 0 ? "emerald" : "rose"}
          trend={today.profit >= 0 ? "up" : "down"}
        />
        <StatCard
          testid="stat-pizzas-hoy"
          label="Pizzas vendidas hoy"
          value={today.quantity_sold.toString()}
          sub="unidades"
          icon={Pizza}
          accent="amber"
        />
      </div>

      <PeriodSummary summary={summary} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TrendChart data={trends} testid="card-tendencia" />
        </div>
        <TopVarietiesChart data={topVarieties} title="Top variedades del mes" testid="card-top-variedades" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ExpensesPieChart data={breakdown} title="Gastos por categoría (mes)" testid="card-gastos-categoria" />
        <RecentSalesCard sales={recentSales} />
      </div>
    </div>
  );
}

function DashboardHeader({ todayDate, onOpenCierre }) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Panel general</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Tu pizzería de un vistazo</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-sm text-stone-500" data-testid="fecha-hoy">Hoy: {formatDateAR(todayDate)}</div>
        <Button
          onClick={onOpenCierre}
          className="bg-orange-600 hover:bg-orange-700 shadow-sm"
          data-testid="boton-cierre-caja"
        >
          <Receipt className="w-4 h-4 mr-1" /> Cierre de caja
        </Button>
      </div>
    </header>
  );
}
