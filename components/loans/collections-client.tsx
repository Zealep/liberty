"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Search, AlertTriangle, Wallet, Users, MessageCircle } from "lucide-react";

import type { LoanStatus } from "@/types/db";
import { formatCurrency, formatDate } from "@/lib/format";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface OverdueRow {
  installmentId: number;
  loanId: number;
  loanStatus: LoanStatus;
  number: number;
  dueDate: string;
  amount: number;
  overdueDays: number;
  customerName: string;
  phone: string | null;
}

/** Construye un enlace de WhatsApp con mensaje de recordatorio de pago. */
function whatsappLink(row: OverdueRow): string | null {
  if (!row.phone) return null;
  let digits = row.phone.replace(/\D/g, "");
  if (digits.length === 9) digits = `51${digits}`; // móvil peruano sin código país
  if (!digits) return null;
  const msg =
    `Hola ${row.customerName}, le recordamos que su cuota N° ${row.number} ` +
    `por ${formatCurrency(row.amount)} venció el ${formatDate(row.dueDate)} ` +
    `(${row.overdueDays} días de atraso). Agradecemos regularizar su pago. ¡Gracias!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function CollectionsClient({ rows }: { rows: OverdueRow[] }) {
  const [search, setSearch] = useState("");

  const stats = useMemo(() => {
    const total = rows.reduce((s, r) => s + r.amount, 0);
    const customers = new Set(rows.map((r) => r.customerName)).size;
    return { total, customers, count: rows.length };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.customerName.toLowerCase().includes(q));
  }, [rows, search]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cobranza</h1>
        <p className="text-sm text-muted-foreground">
          Cuotas vencidas pendientes de pago, ordenadas por antigüedad.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Cuotas vencidas"
          value={stats.count}
          icon={AlertTriangle}
          accent="text-red-600 bg-red-100 dark:bg-red-900/40 dark:text-red-300"
        />
        <StatCard
          label="Total por cobrar"
          value={formatCurrency(stats.total)}
          icon={Wallet}
          accent="text-amber-600 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300"
        />
        <StatCard
          label="Clientes en mora"
          value={stats.customers}
          icon={Users}
          accent="text-sky-600 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-300"
        />
      </div>

      <div className="rounded-xl border bg-card shadow-sm">
        <div className="border-b p-4">
          <div className="relative sm:max-w-xs">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente…"
              className="pl-8"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
              <AlertTriangle className="size-6 text-emerald-600 dark:text-emerald-300" />
            </div>
            <p className="text-sm text-muted-foreground">
              {rows.length === 0
                ? "¡Sin cuotas vencidas! Toda tu cartera está al día."
                : "No se encontraron clientes con ese nombre."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-center">Cuota</TableHead>
                  <TableHead>Venció</TableHead>
                  <TableHead className="text-center">Atraso</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
                  const wa = whatsappLink(r);
                  return (
                    <TableRow key={r.installmentId}>
                      <TableCell className="font-medium">
                        {r.customerName}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        N° {r.number}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(r.dueDate)}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                          {r.overdueDays} d
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(r.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          {wa && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              nativeButton={false}
                              render={
                                <a
                                  href={wa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                />
                              }
                              aria-label="Recordar por WhatsApp"
                              className="text-emerald-600"
                            >
                              <MessageCircle className="size-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            nativeButton={false}
                            render={<Link href={`/loans/${r.loanId}`} />}
                            aria-label="Ver préstamo"
                          >
                            <Eye className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
