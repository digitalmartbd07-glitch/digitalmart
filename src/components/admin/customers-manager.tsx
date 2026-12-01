"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Search, ShieldCheck, ShieldOff, Trash2, UserRound } from "lucide-react";
import { AdminCard } from "./ui";
import { useAuth } from "@/components/auth-provider";
import { MembershipBadge } from "@/components/membership-badge";
import { apiFetch } from "@/lib/api-client";
import { formatBDT } from "@/lib/data";
import { membershipFor } from "@/lib/tiers";
import { cn } from "@/lib/utils";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  points?: number;
  status: "active" | "blocked";
  createdAt: string;
  orderCount: number;
  spent: number;
  lastOrderAt: string | null;
};

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

export function CustomersManager() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const deleteCustomer = async (customer: Customer) => {
    if (
      !window.confirm(
        `Delete “${customer.name}” permanently? Their account and sessions will be removed. Orders stay in the order list.`
      )
    ) {
      return;
    }
    setDeleting(customer.id);
    setError("");
    try {
      await apiFetch(`/api/admin/customers/${encodeURIComponent(customer.id)}`, { method: "DELETE" });
      setCustomers((entries) => entries.filter((entry) => entry.id !== customer.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the customer.");
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const body = await apiFetch<{ customers: Customer[] }>("/api/admin/customers");
        setCustomers(body.customers);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load customers.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.includes(term)
    );
  }, [customers, query]);

  const totals = useMemo(
    () => ({
      count: customers.length,
      spend: customers.reduce((sum, customer) => sum + (customer.spent ?? 0), 0),
      repeat: customers.filter((customer) => customer.orderCount > 1).length,
      upgraded: customers.filter((customer) => membershipFor({ spend: customer.spent, points: customer.points }).tier.id !== "silver")
        .length,
    }),
    [customers]
  );

  const toggleStatus = async (customer: Customer) => {
    const next = customer.status === "blocked" ? "active" : "blocked";
    if (next === "blocked" && !window.confirm(`Block “${customer.name}”? They will be signed out and cannot log in.`)) {
      return;
    }
    setUpdating(customer.id);
    setError("");
    try {
      await apiFetch(`/api/admin/customers/${encodeURIComponent(customer.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setCustomers((entries) =>
        entries.map((entry) => (entry.id === customer.id ? { ...entry, status: next } : entry))
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the customer.");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">People</p>
          <h1 className="mt-1 font-display text-[24px] font-extrabold tracking-tight text-ink-900">Customers</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-ink-500">
            Everyone who registered on the storefront, with lifetime spend, reward points and the membership tier they
            qualify for automatically. Blocking an account signs the customer out immediately and prevents further logins.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Registered customers", value: String(totals.count) },
          { label: "Repeat buyers", value: String(totals.repeat) },
          { label: "Gold tier or above", value: String(totals.upgraded) },
          { label: "Lifetime order value", value: formatBDT(totals.spend) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-ink-100 bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{stat.label}</p>
            <p className="mt-1 font-display text-[22px] font-extrabold tracking-tight text-ink-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <AdminCard
        title="Customer accounts"
        description="Search by name, email or mobile. Order counts and spend come from live orders."
        action={
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search customers"
              className="field h-9 w-56 py-0 pl-8 text-[12px]"
            />
          </div>
        }
      >
        {error && (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-semibold text-red-700">
            {error}
          </p>
        )}
        {loading ? (
          <p className="flex items-center gap-2 py-8 text-[12px] text-ink-400">
            <Loader2 size={14} className="animate-spin" /> Loading customers…
          </p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <UserRound size={26} className="text-ink-300" />
            <p className="text-[12.5px] font-semibold text-ink-600">No customers yet.</p>
            <p className="text-[11px] text-ink-400">New registrations from the storefront will show up here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-ink-100 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  <th className="pb-2 pr-3">Customer</th>
                  <th className="pb-2 pr-3">Contact</th>
                  <th className="pb-2 pr-3">Orders</th>
                  <th className="pb-2 pr-3">Lifetime spend</th>
                  <th className="pb-2 pr-3">Tier</th>
                  <th className="pb-2 pr-3">Last order</th>
                  <th className="pb-2 pr-3">Joined</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => {
                  const member = membershipFor({ spend: customer.spent, points: customer.points });
                  return (
                  <tr key={customer.id} className="border-b border-ink-50 text-[12px] text-ink-700">
                    <td className="py-2.5 pr-3">
                      <span className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-900 text-[10.5px] font-extrabold text-white">
                          {customer.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-semibold text-ink-900">{customer.name}</span>
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="block text-[11.5px]">{customer.phone}</span>
                      <span className="block text-[10.5px] text-ink-400">{customer.email}</span>
                    </td>
                    <td className="py-2.5 pr-3">{customer.orderCount}</td>
                    <td className="py-2.5 pr-3 font-semibold">{formatBDT(customer.spent ?? 0)}</td>
                    <td className="py-2.5 pr-3">
                      <MembershipBadge tier={member.tier.id} />
                      <span className="mt-0.5 block text-[9.5px] text-ink-400">
                        {(customer.points ?? 0).toLocaleString("en-US")} pts
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[11.5px] text-ink-500">{formatDate(customer.lastOrderAt)}</td>
                    <td className="py-2.5 pr-3 text-[11.5px] text-ink-500">{formatDate(customer.createdAt)}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold ring-1",
                            customer.status === "blocked"
                              ? "bg-red-50 text-red-700 ring-red-200"
                              : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          )}
                        >
                          {customer.status === "blocked" ? "Blocked" : "Active"}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={updating === customer.id}
                            onClick={() => void toggleStatus(customer)}
                            aria-label={customer.status === "blocked" ? `Activate ${customer.name}` : `Deactivate ${customer.name}`}
                            className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 disabled:opacity-40"
                          >
                            {updating === customer.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : customer.status === "blocked" ? (
                              <ShieldCheck size={14} />
                            ) : (
                              <ShieldOff size={14} />
                            )}
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={deleting === customer.id}
                            onClick={() => void deleteCustomer(customer)}
                            aria-label={`Delete ${customer.name}`}
                            className="grid h-7 w-7 place-items-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          >
                            {deleting === customer.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!isAdmin && !loading && (
          <p className="mt-3 text-[11px] text-ink-400">Only administrators can block or reactivate customer accounts.</p>
        )}
      </AdminCard>
    </div>
  );
}
