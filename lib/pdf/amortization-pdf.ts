import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ScheduledInstallment } from "@/lib/amortization";

export interface PdfLoanInfo {
  customerName: string;
  principal: number;
  monthlyInterestRate: number;
  termMonths: number;
  interestType: "SIMPLE" | "FRENCH";
  disbursementDate: string;
}

/** Genera y descarga el PDF de la tabla de amortización. */
export function exportAmortizationPdf(
  info: PdfLoanInfo,
  installments: ScheduledInstallment[]
) {
  const doc = new jsPDF();
  const primary: [number, number, number] = [3, 57, 166];

  doc.setFontSize(18);
  doc.setTextColor(...primary);
  doc.text("Liberty — Tabla de Amortización", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(60);
  const meta = [
    `Cliente: ${info.customerName}`,
    `Monto: ${formatCurrency(info.principal)}`,
    `Tasa mensual: ${info.monthlyInterestRate}%`,
    `Plazo: ${info.termMonths} meses`,
    `Tipo: ${info.interestType === "SIMPLE" ? "Interés simple" : "Sistema francés"}`,
    `Desembolso: ${formatDate(info.disbursementDate)}`,
  ];
  meta.forEach((line, i) => doc.text(line, 14, 28 + i * 5));

  autoTable(doc, {
    startY: 28 + meta.length * 5 + 4,
    head: [["N°", "Vencimiento", "Cuota", "Interés", "Capital", "Saldo"]],
    body: installments.map((it) => [
      String(it.number),
      formatDate(it.dueDate),
      formatCurrency(it.amount),
      formatCurrency(it.interest),
      formatCurrency(it.principalPart),
      formatCurrency(it.remainingBalance),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: primary, halign: "center" },
    columnStyles: {
      0: { halign: "center" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });

  doc.save(`amortizacion-${info.customerName.replace(/\s+/g, "_")}.pdf`);
}
