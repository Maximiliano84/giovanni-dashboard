import React, { useEffect, useState } from "react";
import { api, formatARS, formatDateAR, todayISO } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import { History, ShoppingCart, Wallet, Coins, Pizza, Receipt, Share2 } from "lucide-react";
import { buildWhatsAppUrl } from "../components/WhatsAppSettings";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, CartesianGrid, PieChart, Pie, Legend,
} from "recharts";

const COLORS = ["#ea580c", "#16a34a", "#f59e0b", "#0ea5e9", "#9333ea", "#dc2626", "#0891b2"];

const PERIOD_LABELS = { day: "Día", week: "Semana", month: "Mes" };

export default function Historial() {
  const [date, setDate] = useState(todayISO());
  const [period, setPeriod] = useState("day");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/stats/historical?date=${date}&period=${period}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [date, period]);

  const shareWhatsApp = () => {
    if (!data) return;
    const periodLabel = PERIOD_LABELS[data.period];
    const range = data.start === data.end ? formatDateAR(data.start) : `${formatDateAR(data.start)} → ${formatDateAR(data.end)}`;
    const top = data.top_varieties[0];
    const lines = [
      `🍕 *Giovanni · Resumen ${periodLabel.toLowerCase()}*`,
      `📅 ${range}`,
      "",
      `💰 Ventas: ${formatARS(data.total_sales)}  (${data.sales_count} op.)`,
      `🧾 Gastos: ${formatARS(data.total_expenses)}  (${data.expenses_count} reg.)`,
      `📈 Ganancia: ${formatARS(data.profit)}`,
      `🍕 Pizzas vendidas: ${data.quantity_sold}`,
    ];
    if (top) lines.push(`⭐ Más vendida: ${top.variety_name} (${top.quantity} u.)`);
    window.open(buildWhatsAppUrl(lines.join("\n")), "_blank");
  };

  return (
    <div className="space-y-6 fade-up" data-testid="page-historial">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-stone-500">Reportes</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1">Historial</h1>
          <p className="text-sm text-stone-500 mt-1">Elegí una fecha y un periodo para ver los datos exactos.</p>
        </div>
        <Button
          onClick={shareWhatsApp}
          disabled={!data}
          className="bg-emerald-600 hover:bg-emerald-700"
          data-testid="boton-compartir-whatsapp"
        >
          <Share2 className="w-4 h-4 mr-1" /> Compartir por WhatsApp
        </Button>
      </header>

      <Card>
        <CardContent className="p-4 md:p-5">
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="md:w-56">
              <Label htmlFor="hist-date">Fecha</Label>
              <Input
                id="hist-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-testid="input-fecha-historial"
              />
            </div>
            <div className="flex-1">
              <Label className="block">Periodo</Label>
              <Tabs value={period} onValueChange={setPeriod} className="mt-1.5" data-testid="tabs-periodo-historial">
                <TabsList className="bg-stone-100">
                  <TabsTrigger value="day" data-testid="tab-historial-dia">Día</TabsTrigger>
                  <TabsTrigger value="week" data-testid="tab-historial-semana">Semana</TabsTrigger>
                  <TabsTrigger value="month" data-testid="tab-historial-mes">Mes</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            {data && (
              <div className="text-sm text-stone-600 md:text-right" data-testid="rango-historial">
                <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold block">Rango</span>
                <span className="font-mono-num">
                  {formatDateAR(data.start)}
                  {data.start !== data.end && ` → ${formatDateAR(data.end)}`}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {loading || !data ? (
        <div className="text-stone-500" data-testid="historial-loading">Cargando...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi testid="hist-stat-ventas" label="Ventas" value={formatARS(data.total_sales)} sub={`${data.sales_count} operaciones`} icon={ShoppingCart} accent="orange" />
            <Kpi testid="hist-stat-gastos" label="Gastos" value={formatARS(data.total_expenses)} sub={`${data.expenses_count} registrados`} icon={Wallet} accent="rose" />
            <Kpi testid="hist-stat-ganancia" label="Ganancia neta" value={formatARS(data.profit)} sub={data.profit >= 0 ? "Positivo" : "Negativo"} icon={Coins} accent={data.profit >= 0 ? "emerald" : "rose"} />
            <Kpi testid="hist-stat-pizzas" label="Pizzas vendidas" value={data.quantity_sold.toString()} sub="unidades" icon={Pizza} accent="amber" />
          </div>

          {/* Daily breakdown if range > 1 day */}
          {data.daily.length > 1 && (
            <Card data-testid="card-historial-tendencia">
              <CardHeader>
                <CardTitle className="font-display text-base text-stone-800">
                  Detalle por día — {PERIOD_LABELS[data.period]}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.daily} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="hSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ea580c" stopOpacity={0.5} />
                          <stop offset="100%" stopColor="#ea580c" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="hExp" x1="0" y1="0" x2="0" y2="1">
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
                      <Area type="monotone" dataKey="sales" stroke="#ea580c" strokeWidth={2} fill="url(#hSales)" />
                      <Area type="monotone" dataKey="expenses" stroke="#dc2626" strokeWidth={2} fill="url(#hExp)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card data-testid="card-historial-top-variedades">
              <CardHeader><CardTitle className="font-display text-base text-stone-800">Top variedades</CardTitle></CardHeader>
              <CardContent>
                {data.top_varieties.length === 0 ? (
                  <Empty text="No hubo ventas en este periodo." />
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.top_varieties} layout="vertical" margin={{ left: 8, right: 8 }}>
                        <CartesianGrid stroke="#f5f5f4" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: "#78716c" }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="variety_name" tick={{ fontSize: 12, fill: "#44403c" }} axisLine={false} tickLine={false} width={90} />
                        <Tooltip formatter={(v, n, p) => [`${v} unidades · ${formatARS(p.payload.revenue)}`, p.payload.variety_name]}
                          labelFormatter={() => ""}
                          contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", fontSize: 12 }}
                        />
                        <Bar dataKey="quantity" radius={[0, 6, 6, 0]}>
                          {data.top_varieties.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-historial-gastos-categoria">
              <CardHeader><CardTitle className="font-display text-base text-stone-800">Gastos por categoría</CardTitle></CardHeader>
              <CardContent>
                {data.expenses_breakdown.length === 0 ? (
                  <Empty text="Sin gastos en este periodo." />
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.expenses_breakdown} dataKey="amount" nameKey="category_name" innerRadius={40} outerRadius={70} paddingAngle={2}>
                          {data.expenses_breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatARS(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card data-testid="card-historial-ventas-lista">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="font-display text-base text-stone-800">Ventas del periodo</CardTitle>
                <span className="text-xs text-stone-500">{data.sales.length} registros</span>
              </CardHeader>
              <CardContent className="p-0">
                {data.sales.length === 0 ? (
                  <div className="text-center py-10">
                    <Receipt className="w-7 h-7 mx-auto text-stone-400" />
                    <p className="text-sm text-stone-500 mt-2">Sin ventas.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-stone-100 max-h-96 overflow-auto">
                    {data.sales.map((s) => (
                      <li key={s.id} className="flex items-center justify-between p-3 text-sm" data-testid={`historial-venta-${s.id}`}>
                        <div className="min-w-0">
                          <div className="font-medium text-stone-800 truncate">{s.variety_name}</div>
                          <div className="text-xs text-stone-500">{formatDateAR(s.date)} · {s.quantity} u. × {formatARS(s.unit_price)}</div>
                        </div>
                        <div className="font-mono-num font-semibold text-stone-900 ml-2">{formatARS(s.total)}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-historial-gastos-lista">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="font-display text-base text-stone-800">Gastos del periodo</CardTitle>
                <span className="text-xs text-stone-500">{data.expenses.length} registros</span>
              </CardHeader>
              <CardContent className="p-0">
                {data.expenses.length === 0 ? (
                  <div className="text-center py-10">
                    <Wallet className="w-7 h-7 mx-auto text-stone-400" />
                    <p className="text-sm text-stone-500 mt-2">Sin gastos.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-stone-100 max-h-96 overflow-auto">
                    {data.expenses.map((g) => (
                      <li key={g.id} className="flex items-start justify-between p-3 text-sm gap-3" data-testid={`historial-gasto-${g.id}`}>
                        <div className="min-w-0">
                          <div className="font-medium text-stone-800 truncate">{g.category_name}</div>
                          <div className="text-xs text-stone-500">{formatDateAR(g.date)}{g.description ? ` · ${g.description}` : ""}</div>
                        </div>
                        <div className="font-mono-num font-semibold text-rose-700 whitespace-nowrap">{formatARS(g.amount)}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, sub, icon: Icon, accent, testid }) {
  const accents = {
    orange: "bg-orange-50 text-orange-600",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <Card className="hover:shadow-md transition-all" data-testid={testid}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accents[accent]}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 font-mono-num text-2xl font-semibold text-stone-900">{value}</div>
        <div className="mt-1 text-xs text-stone-500">{sub}</div>
      </CardContent>
    </Card>
  );
}

function Empty({ text }) {
  return <div className="h-56 flex items-center justify-center text-sm text-stone-400">{text}</div>;
}
