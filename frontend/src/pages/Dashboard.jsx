import React, { useEffect, useState } from "react";
import { api, formatARS, formatDateAR } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import {
  ArrowUpRight, ArrowDownRight, TrendingUp, ShoppingCart, Wallet, Coins, Pizza, Receipt,
} from "lucide-react";
import { Button } from "../components/ui/button";
import CierreCaja from "../components/CierreCaja";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, CartesianGrid, PieChart, Pie, Legend,
} from "recharts";

const COLORS = ["#ea580c", "#16a34a", "#f59e0b", "#0ea5e9", "#9333ea", "#dc2626", "#0891b2"];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [topVarieties, setTopVarieties] = useState([]);
  const [breakdown, setBreakdown] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cierreOpen, setCierreOpen] = useState(false);

  const fetchAll = async () => {
    try {
      const [s, t, tv, b, rs] = await Promise.all([
        api.get("/stats/summary"),
        api.get("/stats/trends?days=30"),
        api.get("/stats/top-varieties?limit=5&period=month"),
        api.get("/stats/expenses-breakdown?period=month"),
        api.get("/sales?limit=8"),
      ]);
      setSummary(s.data);
      setTrends(t.data);
      setTopVarieties(tv.data);
      setBreakdown(b.data);
      setRecentSales(rs.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  if (loading || !summary) {
    return <div className="text-stone-500" data-testid="dashboard-loading">Cargando...</div>;
  }

  const today = summary.today;
  const month = summary.month;

  return (
    <div className="space-y-6 fade-up" data-testid="page-dashboard">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Panel general</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Tu pizzería de un vistazo</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-stone-500" data-testid="fecha-hoy">Hoy: {formatDateAR(today.start)}</div>
          <Button
            onClick={() => setCierreOpen(true)}
            className="bg-orange-600 hover:bg-orange-700 shadow-sm"
            data-testid="boton-cierre-caja"
          >
            <Receipt className="w-4 h-4 mr-1" /> Cierre de caja
          </Button>
        </div>
      </header>

      <CierreCaja open={cierreOpen} onOpenChange={setCierreOpen} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          testid="stat-ventas-hoy"
          label="Ventas hoy"
          value={formatARS(today.total_sales)}
          sub={`${today.sales_count} operacion${today.sales_count !== 1 ? "es" : ""}`}
          icon={ShoppingCart} accent="orange"
        />
        <StatCard
          testid="stat-gastos-hoy"
          label="Gastos hoy"
          value={formatARS(today.total_expenses)}
          sub={`${today.expenses_count} registrados`}
          icon={Wallet} accent="rose"
        />
        <StatCard
          testid="stat-ganancia-hoy"
          label="Ganancia hoy"
          value={formatARS(today.profit)}
          sub={today.profit >= 0 ? "Positivo" : "Negativo"}
          icon={Coins} accent={today.profit >= 0 ? "emerald" : "rose"}
          trend={today.profit >= 0 ? "up" : "down"}
        />
        <StatCard
          testid="stat-pizzas-hoy"
          label="Pizzas vendidas hoy"
          value={today.quantity_sold.toString()}
          sub="unidades"
          icon={Pizza} accent="amber"
        />
      </div>

      {/* Period summary */}
      <Tabs defaultValue="month" className="w-full" data-testid="tabs-resumen-periodo">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-display text-xl font-semibold text-stone-800">Resumen por periodo</h2>
          <TabsList className="bg-stone-100">
            <TabsTrigger value="today" data-testid="tab-resumen-hoy">Hoy</TabsTrigger>
            <TabsTrigger value="week" data-testid="tab-resumen-semana">Semana</TabsTrigger>
            <TabsTrigger value="month" data-testid="tab-resumen-mes">Mes</TabsTrigger>
            <TabsTrigger value="year" data-testid="tab-resumen-anio">Año</TabsTrigger>
          </TabsList>
        </div>
        {["today", "week", "month", "year"].map((k) => (
          <TabsContent key={k} value={k} className="mt-4">
            <PeriodSummary p={summary[k]} />
          </TabsContent>
        ))}
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend chart */}
        <Card className="lg:col-span-2" data-testid="card-tendencia">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-display text-base text-stone-800">Tendencia últimos 30 días</CardTitle>
            <TrendingUp className="w-4 h-4 text-stone-400" />
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ea580c" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#ea580c" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="cExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#dc2626" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#dc2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#f5f5f4" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => v.slice(8, 10) + "/" + v.slice(5, 7)}
                    tick={{ fontSize: 11, fill: "#78716c" }}
                    axisLine={{ stroke: "#e7e5e4" }}
                    tickLine={false}
                    minTickGap={20}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#78716c" }} axisLine={false} tickLine={false} width={50}
                    tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", fontSize: 12 }}
                    formatter={(v, n) => [formatARS(v), n === "sales" ? "Ventas" : n === "expenses" ? "Gastos" : "Ganancia"]}
                    labelFormatter={(l) => formatDateAR(l)}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#ea580c" strokeWidth={2} fill="url(#cSales)" />
                  <Area type="monotone" dataKey="expenses" stroke="#dc2626" strokeWidth={2} fill="url(#cExp)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top varieties */}
        <Card data-testid="card-top-variedades">
          <CardHeader><CardTitle className="font-display text-base text-stone-800">Top variedades del mes</CardTitle></CardHeader>
          <CardContent>
            {topVarieties.length === 0 ? (
              <EmptyHint text="Aún no hay ventas este mes." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topVarieties} layout="vertical" margin={{ left: 8, right: 8 }}>
                    <CartesianGrid stroke="#f5f5f4" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#78716c" }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="variety_name" tick={{ fontSize: 12, fill: "#44403c" }} axisLine={false} tickLine={false} width={90} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", fontSize: 12 }}
                      formatter={(v, n, p) => [`${v} unidades · ${formatARS(p.payload.revenue)}`, p.payload.variety_name]}
                      labelFormatter={() => ""}
                    />
                    <Bar dataKey="quantity" radius={[0, 6, 6, 0]}>
                      {topVarieties.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Expenses pie */}
        <Card data-testid="card-gastos-categoria">
          <CardHeader><CardTitle className="font-display text-base text-stone-800">Gastos por categoría (mes)</CardTitle></CardHeader>
          <CardContent>
            {breakdown.length === 0 ? (
              <EmptyHint text="Sin gastos cargados este mes." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={breakdown} dataKey="amount" nameKey="category_name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatARS(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent sales */}
        <Card className="lg:col-span-2" data-testid="card-ventas-recientes">
          <CardHeader><CardTitle className="font-display text-base text-stone-800">Ventas recientes</CardTitle></CardHeader>
          <CardContent>
            {recentSales.length === 0 ? (
              <EmptyHint text="Todavía no registraste ventas." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {recentSales.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm" data-testid={`venta-reciente-${s.id}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                        <Pizza className="w-4 h-4 text-orange-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-stone-800 truncate">{s.variety_name}</div>
                        <div className="text-xs text-stone-500">{formatDateAR(s.date)} · {s.quantity} u. × {formatARS(s.unit_price)}</div>
                      </div>
                    </div>
                    <div className="font-mono-num font-semibold text-stone-900">{formatARS(s.total)}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, accent = "orange", trend, testid }) {
  const accents = {
    orange: "bg-orange-50 text-orange-600",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <Card className="hover:shadow-md hover:-translate-y-[2px] transition-all" data-testid={testid}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accents[accent]}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 font-mono-num text-2xl font-semibold text-stone-900">{value}</div>
        <div className="mt-1 flex items-center gap-1 text-xs text-stone-500">
          {trend === "up" && <ArrowUpRight className="w-3 h-3 text-emerald-600" />}
          {trend === "down" && <ArrowDownRight className="w-3 h-3 text-rose-600" />}
          <span>{sub}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function PeriodSummary({ p }) {
  const profit = p.profit;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" data-testid={`resumen-${p.period}`}>
      <SummaryRow label="Ventas" value={formatARS(p.total_sales)} sub={`${p.sales_count} operaciones · ${p.quantity_sold} pizzas`} color="text-orange-700" bg="bg-orange-50" />
      <SummaryRow label="Gastos" value={formatARS(p.total_expenses)} sub={`${p.expenses_count} registrados`} color="text-rose-700" bg="bg-rose-50" />
      <SummaryRow label="Ganancia neta" value={formatARS(profit)} sub={p.start === p.end ? formatDateAR(p.start) : `${formatDateAR(p.start)} → ${formatDateAR(p.end)}`} color={profit >= 0 ? "text-emerald-700" : "text-rose-700"} bg={profit >= 0 ? "bg-emerald-50" : "bg-rose-50"} />
    </div>
  );
}

function SummaryRow({ label, value, sub, color, bg }) {
  return (
    <div className={`rounded-xl border border-stone-200 p-4 ${bg}`}>
      <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</div>
      <div className={`mt-2 font-mono-num text-2xl font-semibold ${color}`}>{value}</div>
      <div className="mt-1 text-xs text-stone-500">{sub}</div>
    </div>
  );
}

function EmptyHint({ text }) {
  return <div className="h-64 flex items-center justify-center text-sm text-stone-400">{text}</div>;
}
