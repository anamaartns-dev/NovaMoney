import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import {
  applyChargePaymentToCategories,
  applyPaymentToLinkedCharges,
  buildSalesCsv,
  calculateGoalProgress,
  calculateProfitBreakdown,
  DEFAULT_CATEGORIES,
  parseSalesCsv,
  SAMPLE_CHARGES,
  SAMPLE_SALES,
  summarizeSales,
} from "@/lib/entrepreneur";

describe("Entrepreneur sales & routing", () => {
  it("matches /vendas route", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });
    const matches = router.matchRoutes("/vendas");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("summarizes paid, pending, and average ticket correctly", () => {
    const summary = summarizeSales(SAMPLE_SALES);

    expect(summary.count).toBe(4);
    expect(summary.paidCount).toBe(3);
    expect(summary.pendingCount).toBe(1);
    expect(summary.paidRevenue).toBe(2990.5);
    expect(summary.pendingRevenue).toBe(420);
    expect(summary.totalRevenue).toBe(3410.5);
    expect(summary.averageTicket).toBeCloseTo(852.625);
  });

  it("calculates monthly goal progress and profit reserve breakdown", () => {
    const goal = calculateGoalProgress(3000, 8000);
    expect(goal.percent).toBe(38);
    expect(goal.remaining).toBe(5000);

    const profit = calculateProfitBreakdown(2000, 15);
    expect(profit.reservedAmount).toBe(300);
    expect(profit.estimatedNet).toBe(1700);
  });

  it("parses and exports CSV sales rows cleanly", () => {
    const csv = [
      "Produto;Cliente;Pagamento;Status;Valor",
      "Mentoria Express;Ana Paula;Pix;Pago;350,00",
      "Kit Digital;Bruno;Cartão de crédito;Pendente;199.90",
    ].join("\n");

    const parsed = parseSalesCsv(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      product: "Mentoria Express",
      customer: "Ana Paula",
      channel: "Pix",
      status: "paid",
      amount: 350,
    });
    expect(parsed[1]).toMatchObject({
      product: "Kit Digital",
      channel: "Cartão de crédito",
      status: "pending",
      amount: 199.9,
    });

    const exported = buildSalesCsv(SAMPLE_SALES);
    expect(exported).toContain("Produto;Cliente;Pagamento;Status;Data;Valor");
    expect(exported).toContain("Marina Costa");
  });

  it("matches /cobrancas route and deducts linked category payments from charges", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });
    const matches = router.matchRoutes("/cobrancas");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);

    const updated = applyPaymentToLinkedCharges(SAMPLE_CHARGES, "saude", 400);
    const saudeCharge = updated.find((c) => c.categoryId === "saude");
    const anuaisCharge = updated.find((c) => c.categoryId === "anuais");

    expect(saudeCharge?.paidAmount).toBe(900);
    expect(anuaisCharge?.paidAmount).toBe(600);

    const updatedCategories = applyChargePaymentToCategories(DEFAULT_CATEGORIES, "saude", 200);
    const saudeCategory = updatedCategories.find((c) => c.id === "saude");
    expect(saudeCategory?.limit).toBe(300);
    expect(saudeCategory?.spent).toBe(510);
  });
});
