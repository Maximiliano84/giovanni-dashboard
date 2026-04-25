import React, { useEffect, useState } from "react";
import { api, formatARS, formatDateAR, todayISO } from "../lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Share2, Printer, Receipt, TrendingUp, TrendingDown, Pizza, Settings } from "lucide-react";
import WhatsAppSettings, { buildWhatsAppUrl, getSavedNumber } from "./WhatsAppSettings";

export default function CierreCaja({ open, onOpenChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [waSettingsOpen, setWaSettingsOpen] = useState(false);
  const [savedNumber, setSavedNumber] = useState(getSavedNumber());
  const today = todayISO();

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get(`/stats/historical?date=${today}&period=day`)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [open, today]);

  const shareWhatsApp = () => {
    if (!data) return;
    const top = data.top_varieties[0];
    const lines = [
      `🍕 *Giovanni · Cierre de caja*`,
      `📅 ${formatDateAR(data.start)}`,
      "",
      `💰 Ventas: ${formatARS(data.total_sales)}  (${data.sales_count} op.)`,
      `🧾 Gastos: ${formatARS(data.total_expenses)}  (${data.expenses_count} reg.)`,
      `📈 Ganancia: ${formatARS(data.profit)}`,
      `🍕 Pizzas vendidas: ${data.quantity_sold}`,
    ];
    if (top) lines.push(`⭐ Más vendida: ${top.variety_name} (${top.quantity} u.)`);
    window.open(buildWhatsAppUrl(lines.join("\n")), "_blank");
  };

  const printTicket = () => window.print();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto print:shadow-none print:max-w-none" data-testid="dialog-cierre-caja">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            <Receipt className="w-6 h-6 text-orange-600" /> Cierre de caja
          </DialogTitle>
          <DialogDescription>Resumen completo del día. Compartilo o imprimilo al final del turno.</DialogDescription>
        </DialogHeader>

        {loading || !data ? (
          <div className="py-10 text-center text-stone-500" data-testid="cierre-loading">Calculando...</div>
        ) : (
          <div id="ticket-cierre" className="space-y-5">
            {/* Date header */}
            <div className="text-center border-b border-dashed border-stone-300 pb-4">
              <div className="font-display text-2xl font-bold text-stone-900">Giovanni</div>
              <div className="text-xs uppercase tracking-[0.18em] text-stone-500 mt-1">Pizza e Passione</div>
              <div className="font-mono-num text-sm text-stone-600 mt-2" data-testid="cierre-fecha">{formatDateAR(data.start)}</div>
            </div>

            {/* Big totals */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <Box label="Ventas" value={formatARS(data.total_sales)} color="text-orange-700" bg="bg-orange-50" testid="cierre-ventas" />
              <Box label="Gastos" value={formatARS(data.total_expenses)} color="text-rose-700" bg="bg-rose-50" testid="cierre-gastos" />
              <Box label="Ganancia" value={formatARS(data.profit)} color={data.profit >= 0 ? "text-emerald-700" : "text-rose-700"} bg={data.profit >= 0 ? "bg-emerald-50" : "bg-rose-50"} testid="cierre-ganancia" />
            </div>

            {/* Stats */}
            <div className="space-y-2 text-sm" data-testid="cierre-detalle">
              <Row label="Operaciones de venta" value={`${data.sales_count}`} />
              <Row label="Pizzas vendidas" value={`${data.quantity_sold} u.`} icon={Pizza} />
              <Row label="Gastos registrados" value={`${data.expenses_count}`} />
              {data.top_varieties[0] && (
                <Row
                  label="Pizza más vendida"
                  value={`${data.top_varieties[0].variety_name} · ${data.top_varieties[0].quantity} u.`}
                  icon={TrendingUp}
                  highlight
                />
              )}
              <Row
                label={data.profit >= 0 ? "Resultado del día" : "Resultado del día"}
                value={data.profit >= 0 ? "Positivo ✓" : "Negativo"}
                icon={data.profit >= 0 ? TrendingUp : TrendingDown}
                highlight
              />
            </div>

            {/* Sales detail */}
            {data.sales.length > 0 && (
              <div className="border-t border-dashed border-stone-300 pt-4">
                <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold mb-2">Ventas del día</div>
                <ul className="space-y-1 text-sm font-mono-num">
                  {data.sales.map((s) => (
                    <li key={s.id} className="flex justify-between gap-2" data-testid={`cierre-venta-${s.id}`}>
                      <span className="text-stone-700 truncate">{s.variety_name} × {s.quantity}</span>
                      <span className="text-stone-900 font-semibold whitespace-nowrap">{formatARS(s.total)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between mt-2 pt-2 border-t border-stone-200 text-sm">
                  <span className="font-semibold text-stone-700">Total ventas</span>
                  <span className="font-mono-num font-bold text-stone-900">{formatARS(data.total_sales)}</span>
                </div>
              </div>
            )}

            {/* Expenses detail */}
            {data.expenses.length > 0 && (
              <div className="border-t border-dashed border-stone-300 pt-4">
                <div className="text-xs uppercase tracking-wider text-stone-500 font-semibold mb-2">Gastos del día</div>
                <ul className="space-y-1 text-sm font-mono-num">
                  {data.expenses.map((g) => (
                    <li key={g.id} className="flex justify-between gap-2" data-testid={`cierre-gasto-${g.id}`}>
                      <span className="text-stone-700 truncate">{g.category_name}{g.description ? ` · ${g.description}` : ""}</span>
                      <span className="text-rose-700 font-semibold whitespace-nowrap">{formatARS(g.amount)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between mt-2 pt-2 border-t border-stone-200 text-sm">
                  <span className="font-semibold text-stone-700">Total gastos</span>
                  <span className="font-mono-num font-bold text-rose-700">{formatARS(data.total_expenses)}</span>
                </div>
              </div>
            )}

            {data.sales.length === 0 && data.expenses.length === 0 && (
              <div className="text-center py-6 text-sm text-stone-500 border-t border-dashed border-stone-300">
                No hay movimientos cargados hoy.
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 print:hidden flex-row sm:justify-between">
          <Button variant="ghost" size="sm" onClick={() => setWaSettingsOpen(true)} data-testid="boton-config-whatsapp" title="Configurar mi WhatsApp">
            <Settings className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">{savedNumber ? `+${savedNumber}` : "Configurar Nº"}</span>
            <span className="sm:hidden">⚙️</span>
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={printTicket} disabled={!data} data-testid="boton-imprimir-cierre">
              <Printer className="w-4 h-4 mr-1" /> Imprimir
            </Button>
            <Button onClick={shareWhatsApp} disabled={!data} className="bg-emerald-600 hover:bg-emerald-700" data-testid="boton-whatsapp-cierre">
              <Share2 className="w-4 h-4 mr-1" /> WhatsApp
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      <WhatsAppSettings open={waSettingsOpen} onOpenChange={setWaSettingsOpen} onSaved={setSavedNumber} />
    </Dialog>
  );
}

function Box({ label, value, color, bg, testid }) {
  return (
    <div className={`rounded-xl p-3 ${bg}`} data-testid={testid}>
      <div className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold">{label}</div>
      <div className={`font-mono-num text-base font-bold mt-1 ${color}`}>{value}</div>
    </div>
  );
}

function Row({ label, value, icon: Icon, highlight }) {
  return (
    <div className={`flex items-center justify-between py-1.5 ${highlight ? "border-y border-stone-100" : ""}`}>
      <span className="text-stone-600 flex items-center gap-2">
        {Icon && <Icon className="w-3.5 h-3.5 text-stone-400" />}
        {label}
      </span>
      <span className="font-mono-num font-medium text-stone-900">{value}</span>
    </div>
  );
}
