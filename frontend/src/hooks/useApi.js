import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

/** Generic data-fetching hook with stable refresh callback */
function useResource(path, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(path);
      setData(res);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, loading, refresh };
}

export function useDashboardData() {
  const [state, setState] = useState({ summary: null, trends: [], topVarieties: [], breakdown: [], recentSales: [] });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, tv, b, rs] = await Promise.all([
        api.get("/stats/summary"),
        api.get("/stats/trends?days=30"),
        api.get("/stats/top-varieties?limit=5&period=month"),
        api.get("/stats/expenses-breakdown?period=month"),
        api.get("/sales?limit=8"),
      ]);
      setState({
        summary: s.data,
        trends: t.data,
        topVarieties: tv.data,
        breakdown: b.data,
        recentSales: rs.data,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { ...state, loading, refresh };
}

export function useHistoricalData(date, period) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/stats/historical?date=${date}&period=${period}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [date, period]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, loading, refresh };
}

export function useVarieties() {
  return useResource("/varieties");
}

export function useExpenseCategories() {
  return useResource("/expense-categories");
}

export function useSalesList(limit = 200) {
  return useResource(`/sales?limit=${limit}`, [limit]);
}

export function useExpensesList(limit = 200) {
  return useResource(`/expenses?limit=${limit}`, [limit]);
}

export function useSettings() {
  const [data, setData] = useState({ whatsapp_number: "" });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get("/settings");
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  const save = useCallback(async (whatsapp_number) => {
    const { data: res } = await api.put("/settings", { whatsapp_number });
    setData(res);
    return res;
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { settings: data, loading, refresh, save };
}
