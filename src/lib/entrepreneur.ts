export type AccountMode = "personal" | "entrepreneur";

export type PaymentChannel =
  "Pix" | "Cartão de crédito" | "Cartão de débito" | "Dinheiro" | "Link de pagamento";
export type SaleStatus = "paid" | "pending";

export interface SaleRecord {
  id: number;
  product: string;
  customer: string;
  channel: PaymentChannel;
  status: SaleStatus;
  date: string;
  amount: number;
  isSample?: boolean;
}

export const MODE_STORAGE_KEY = "novamoney:account-mode";
export const SALES_STORAGE_KEY = "novamoney:demo-sales";
export const EXPENSES_STORAGE_KEY = "novamoney:entrepreneur-expenses";
export const CATEGORIES_STORAGE_KEY = "novamoney:categories";
export const GOALS_STORAGE_KEY = "novamoney:goals";
export const CHARGES_STORAGE_KEY = "novamoney:charges";
export const GOAL_STORAGE_KEY = "novamoney:sales-goal";
export const RESERVE_STORAGE_KEY = "novamoney:sales-reserve-pct";

export interface BusinessExpense {
  id: number;
  description: string;
  category: string;
  dueDate: string;
  status: SaleStatus;
  amount: number;
  isSample?: boolean;
}

export const SAMPLE_BUSINESS_EXPENSES: BusinessExpense[] = [
  {
    id: 201,
    description: "Fornecedor de embalagens",
    category: "Insumos",
    dueDate: "28 dez, 2026",
    status: "paid",
    amount: 320,
    isSample: true,
  },
  {
    id: 202,
    description: "Guia MEI (DAS mensal)",
    category: "Impostos",
    dueDate: "20 dez, 2026",
    status: "paid",
    amount: 75.9,
    isSample: true,
  },
  {
    id: 203,
    description: "Internet e ferramentas digitais",
    category: "Operação",
    dueDate: "30 dez, 2026",
    status: "pending",
    amount: 149.9,
    isSample: true,
  },
  {
    id: 204,
    description: "Anúncios e divulgação",
    category: "Marketing",
    dueDate: "29 dez, 2026",
    status: "pending",
    amount: 250,
    isSample: true,
  },
];

export interface BudgetCategoryItem {
  id: string;
  name: string;
  spent: number;
  limit: number;
  tone: "green" | "lime" | "orange" | "purple";
}

export const DEFAULT_CATEGORIES: BudgetCategoryItem[] = [
  { id: "moradia", name: "Moradia", spent: 1850, limit: 2200, tone: "green" },
  { id: "alimentacao", name: "Alimentação", spent: 1260, limit: 1500, tone: "lime" },
  { id: "transporte", name: "Transporte", spent: 420, limit: 600, tone: "orange" },
  { id: "saude", name: "Saúde", spent: 310, limit: 500, tone: "purple" },
  { id: "lazer", name: "Lazer e compras", spent: 580, limit: 800, tone: "orange" },
  { id: "anuais", name: "Despesas anuais", spent: 250, limit: 400, tone: "green" },
  { id: "reserva", name: "Reserva e metas", spent: 600, limit: 1000, tone: "purple" },
];

export interface GoalItem {
  id: string;
  name: string;
  saved: number;
  total: number;
  tone: "green" | "lime" | "orange" | "purple";
}

export const DEFAULT_GOALS: GoalItem[] = [
  {
    id: "emergencia",
    name: "Reserva de emergência",
    saved: 6500,
    total: 10000,
    tone: "green",
  },
  {
    id: "viagem",
    name: "Viagem dos sonhos",
    saved: 2800,
    total: 8000,
    tone: "purple",
  },
];

export interface ChargeItem {
  id: string;
  title: string;
  totalAmount: number;
  paidAmount: number;
  categoryId: string | null;
  dueDate: string;
}

export const SAMPLE_CHARGES: ChargeItem[] = [
  {
    id: "cobranca-saude",
    title: "Plano de saúde",
    totalAmount: 1500,
    paidAmount: 500,
    categoryId: "saude",
    dueDate: "10 jan, 2027",
  },
  {
    id: "cobranca-anuais",
    title: "IPTU / Despesas anuais",
    totalAmount: 2400,
    paidAmount: 600,
    categoryId: "anuais",
    dueDate: "15 jan, 2027",
  },
];

/**
 * Deducts a paid amount from any charges linked to the given categoryId
 * by incrementing their paidAmount (capped at totalAmount).
 */
export function applyPaymentToLinkedCharges(
  charges: ChargeItem[],
  categoryId: string,
  paymentAmount: number,
): ChargeItem[] {
  if (!categoryId || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return charges;
  }
  return charges.map((charge) => {
    if (charge.categoryId !== categoryId) return charge;
    const nextPaid = Math.min(charge.totalAmount, charge.paidAmount + paymentAmount);
    return { ...charge, paidAmount: nextPaid };
  });
}

/**
 * Deducts a charge payment solely from the linked category's saved amount (limit).
 */
export function applyChargePaymentToCategories(
  categories: BudgetCategoryItem[],
  categoryId: string | null,
  paymentAmount: number,
): BudgetCategoryItem[] {
  if (!categoryId || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return categories;
  }
  return categories.map((cat) => {
    if (cat.id !== categoryId) return cat;
    return {
      ...cat,
      limit: Math.max(0, cat.limit - paymentAmount),
    };
  });
}

export const DEFAULT_SALES_GOAL = 8000;
export const DEFAULT_RESERVE_PCT = 15;

export const SAMPLE_SALES: SaleRecord[] = [
  {
    id: 101,
    product: "Consultoria financeira (pacote mensal)",
    customer: "Marina Costa",
    channel: "Pix",
    status: "paid",
    date: "28 dez, 2026",
    amount: 1450,
    isSample: true,
  },
  {
    id: 102,
    product: "Kit Produtos Artesanais",
    customer: "Loja Bela Vista",
    channel: "Cartão de crédito",
    status: "paid",
    date: "27 dez, 2026",
    amount: 890.5,
    isSample: true,
  },
  {
    id: 103,
    product: "Assinatura Plano Pro",
    customer: "Carlos Eduardo",
    channel: "Link de pagamento",
    status: "pending",
    date: "26 dez, 2026",
    amount: 420,
    isSample: true,
  },
  {
    id: 104,
    product: "Mentoria individual 1h",
    customer: "Fernanda Lima",
    channel: "Pix",
    status: "paid",
    date: "24 dez, 2026",
    amount: 650,
    isSample: true,
  },
];

export const PAYMENT_CHANNELS: PaymentChannel[] = [
  "Pix",
  "Cartão de crédito",
  "Cartão de débito",
  "Link de pagamento",
  "Dinheiro",
];

export interface PaymentProviderInfo {
  id: string;
  name: string;
  feeNote: string;
  syncType: string;
}

export const FREE_API_PROVIDERS: PaymentProviderInfo[] = [
  {
    id: "mercadopago",
    name: "Mercado Pago",
    feeNote: "API e Webhook gratuitos (sem mensalidade)",
    syncType: "OAuth + Webhook automático",
  },
  {
    id: "asaas",
    name: "Asaas",
    feeNote: "API gratuita para Pix, boleto e link",
    syncType: "Chave de API + Webhook",
  },
  {
    id: "pagbank",
    name: "PagBank",
    feeNote: "Sem mensalidade para leitura de vendas",
    syncType: "OAuth + Notificações",
  },
  {
    id: "efi",
    name: "Efí Bank",
    feeNote: "API Pix gratuita com webhook em tempo real",
    syncType: "Certificado + Webhook Pix",
  },
];

export function summarizeSales(sales: SaleRecord[]) {
  const paidSales = sales.filter((s) => s.status === "paid");
  const pendingSales = sales.filter((s) => s.status === "pending");

  const paidRevenue = paidSales.reduce((sum, s) => sum + s.amount, 0);
  const pendingRevenue = pendingSales.reduce((sum, s) => sum + s.amount, 0);
  const totalRevenue = paidRevenue + pendingRevenue;
  const averageTicket = sales.length > 0 ? totalRevenue / sales.length : 0;

  return {
    totalRevenue,
    paidRevenue,
    pendingRevenue,
    count: sales.length,
    paidCount: paidSales.length,
    pendingCount: pendingSales.length,
    averageTicket,
  };
}

export function calculateGoalProgress(paidRevenue: number, goal: number) {
  if (goal <= 0) {
    return { percent: 0, remaining: 0 };
  }
  const percent = Math.min(100, Math.round((paidRevenue / goal) * 100));
  const remaining = Math.max(0, goal - paidRevenue);
  return { percent, remaining };
}

export function calculateProfitBreakdown(paidRevenue: number, reservePercent: number) {
  const safePct = Math.min(80, Math.max(0, reservePercent));
  const reservedAmount = (paidRevenue * safePct) / 100;
  const estimatedNet = Math.max(0, paidRevenue - reservedAmount);
  return {
    reservePercent: safePct,
    reservedAmount,
    estimatedNet,
  };
}

function normalizeChannel(raw: string): PaymentChannel {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("pix")) return "Pix";
  if (lower.includes("crédito") || lower.includes("credito")) return "Cartão de crédito";
  if (lower.includes("débito") || lower.includes("debito")) return "Cartão de débito";
  if (lower.includes("dinheiro")) return "Dinheiro";
  if (lower.includes("link")) return "Link de pagamento";
  return "Pix";
}

function normalizeStatus(raw: string): SaleStatus {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("pend") || lower.includes("aguard") || lower.includes("abert")) {
    return "pending";
  }
  return "paid";
}

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, "").trim();
  if (!cleaned) return NaN;
  const normalized = cleaned.includes(",") ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned;
  return Number(normalized);
}

/**
 * Parses a simple CSV (comma or semicolon separated) into SaleRecord drafts.
 * Expected columns: produto, cliente, pagamento, status, valor (header optional).
 */
export function parseSalesCsv(csvText: string): Omit<SaleRecord, "id" | "date">[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const delimiter = lines[0]?.includes(";") ? ";" : ",";
  const results: Omit<SaleRecord, "id" | "date">[] = [];

  for (let i = 0; i < lines.length; i++) {
    const cols = (lines[i] ?? "").split(delimiter).map((c) => c.replace(/^"|"$/g, "").trim());
    if (cols.length < 2) continue;

    const firstCol = cols[0] ?? "";
    const lastCol = cols[cols.length - 1] ?? "";

    if (
      i === 0 &&
      (firstCol.toLowerCase().includes("produto") ||
        firstCol.toLowerCase().includes("descri") ||
        lastCol.toLowerCase().includes("valor"))
    ) {
      continue;
    }

    const amount = parseAmount(lastCol);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const product = firstCol || "Venda importada";
    const customer = cols.length >= 3 ? cols[1] || "Cliente avulso" : "Cliente avulso";
    const channel = cols.length >= 4 ? normalizeChannel(cols[2] ?? "") : "Pix";
    const status = cols.length >= 5 ? normalizeStatus(cols[3] ?? "") : "paid";

    results.push({
      product: product.slice(0, 80),
      customer: customer.slice(0, 60),
      channel,
      status,
      amount,
    });
  }

  return results;
}

export function buildSalesCsv(sales: SaleRecord[]): string {
  const header = ["Produto", "Cliente", "Pagamento", "Status", "Data", "Valor"];
  const rows = sales.map((s) => [
    `"${s.product.replace(/"/g, '""')}"`,
    `"${s.customer.replace(/"/g, '""')}"`,
    `"${s.channel}"`,
    s.status === "paid" ? "Pago" : "Pendente",
    `"${s.date}"`,
    s.amount.toFixed(2).replace(".", ","),
  ]);
  return [header.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
}
