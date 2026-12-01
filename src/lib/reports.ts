export type ReportGranularity = "day" | "week" | "month";

export type ReportSeriesPoint = { key: string; label: string; orders: number; revenue: number; points: number };

export type ReportsPayload = {
  range: { from: string; to: string; granularity: ReportGranularity };
  orders: {
    count: number;
    revenue: number;
    items: number;
    avg: number;
    cancelled: number;
    series: ReportSeriesPoint[];
    statuses: { status: string; count: number }[];
    topProducts: { name: string; slug: string; qty: number; revenue: number }[];
    topCustomers: { name: string; city: string; orders: number; spend: number }[];
  };
  payments: {
    methods: { key: string; label: string; count: number; total: number }[];
    statuses: { key: string; count: number; total: number }[];
    recent: {
      orderNumber: string;
      total: number;
      method: string;
      label: string;
      trxId: string | null;
      status: string;
      at: string;
    }[];
  };
  coupons: { code: string; uses: number; discount: number; revenue: number }[];
  points: {
    issued: number;
    orders: number;
    series: { key: string; label: string; points: number }[];
    top: { orderNumber: string; customer: string; points: number; at: string }[];
  };
  customers: number;
};
