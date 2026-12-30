import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Link2,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Store,
  Target,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildSalesCsv,
  calculateGoalProgress,
  calculateProfitBreakdown,
  DEFAULT_RESERVE_PCT,
  DEFAULT_SALES_GOAL,
  FREE_API_PROVIDERS,
  GOAL_STORAGE_KEY,
  parseSalesCsv,
  PAYMENT_CHANNELS,
  RESERVE_STORAGE_KEY,
  summarizeSales,
  type BusinessExpense,
  type PaymentChannel,
  type SaleRecord,
  type SaleStatus,
} from "@/lib/entrepreneur";

const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function SalesDashboard({
  sales,
  expenses,
  month,
  visible,
  onAddSale,
  onImportSales,
  onAddExpense,
  onToggleExpenseStatus,
  onDeleteExpense,
}: {
  sales: SaleRecord[];
  expenses: BusinessExpense[];
  month: number;
  visible: boolean;
  onAddSale: (sale: Omit<SaleRecord, "id" | "date">) => void;
  onImportSales: (sales: Omit<SaleRecord, "id" | "date">[]) => void;
  onAddExpense: (expense: Omit<BusinessExpense, "id" | "dueDate">) => void;
  onToggleExpenseStatus: (id: number) => void;
  onDeleteExpense: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SaleStatus>("all");
  const [newSaleOpen, setNewSaleOpen] = useState(false);
  const [newExpenseOpen, setNewExpenseOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);

  const [monthlyGoal, setMonthlyGoal] = useState(DEFAULT_SALES_GOAL);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(DEFAULT_SALES_GOAL));

  const [reservePct, setReservePct] = useState(DEFAULT_RESERVE_PCT);
  const [csvFeedback, setCsvFeedback] = useState("");

  const [channel, setChannel] = useState<PaymentChannel>("Pix");
  const [status, setStatus] = useState<SaleStatus>("paid");
  const [expenseStatus, setExpenseStatus] = useState<SaleStatus>("pending");

  useEffect(() => {
    try {
      const savedGoal = Number(window.localStorage.getItem(GOAL_STORAGE_KEY));
      if (Number.isFinite(savedGoal) && savedGoal > 0) {
        setMonthlyGoal(savedGoal);
        setGoalDraft(String(savedGoal));
      }
      const savedReserve = Number(window.localStorage.getItem(RESERVE_STORAGE_KEY));
      if (Number.isFinite(savedReserve) && savedReserve >= 0 && savedReserve <= 80) {
        setReservePct(savedReserve);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const mask = (v: number) => (visible ? money(v) : "R$ •••••");
  const activeSales = useMemo(() => (month === 11 ? sales : []), [month, sales]);
  const summary = useMemo(() => summarizeSales(activeSales), [activeSales]);
  const goalProgress = useMemo(
    () => calculateGoalProgress(summary.paidRevenue, monthlyGoal),
    [summary.paidRevenue, monthlyGoal],
  );
  const profit = useMemo(
    () => calculateProfitBreakdown(summary.paidRevenue, reservePct),
    [summary.paidRevenue, reservePct],
  );

  const activeExpenses = useMemo(() => (month === 11 ? expenses : []), [month, expenses]);

  const filteredExpenses = useMemo(() => {
    return activeExpenses.filter((expense) => {
      const matchesStatus = statusFilter === "all" || expense.status === statusFilter;
      const matchesQuery = `${expense.description} ${expense.category}`
        .toLowerCase()
        .includes(query.toLowerCase());
      return matchesStatus && matchesQuery;
    });
  }, [activeExpenses, query, statusFilter]);

  const channelTotals = useMemo(() => {
    const map = new Map<PaymentChannel, number>();
    for (const sale of activeSales) {
      map.set(sale.channel, (map.get(sale.channel) ?? 0) + sale.amount);
    }
    const total = Array.from(map.values()).reduce((acc, v) => acc + v, 0);
    return Array.from(map.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [activeSales]);

  const handleSaveGoal = () => {
    const parsed = Number(goalDraft);
    if (Number.isFinite(parsed) && parsed > 0) {
      setMonthlyGoal(parsed);
      try {
        window.localStorage.setItem(GOAL_STORAGE_KEY, String(parsed));
      } catch {
        // Ignore storage errors
      }
    }
    setEditingGoal(false);
  };

  const handleReserveChange = (pct: number) => {
    setReservePct(pct);
    try {
      window.localStorage.setItem(RESERVE_STORAGE_KEY, String(pct));
    } catch {
      // Ignore storage errors
    }
  };

  const handleExportCsv = () => {
    const csvContent = "\uFEFF" + buildSalesCsv(activeSales);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vendas-novamoney.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseSalesCsv(text);
    if (parsed.length === 0) {
      setCsvFeedback(
        "Nenhuma venda válida encontrada. Use colunas: Produto; Cliente; Pagamento; Status; Valor.",
      );
      return;
    }
    onImportSales(parsed);
    setCsvFeedback(`${parsed.length} venda(s) importada(s) com sucesso!`);
    setTimeout(() => {
      setImportOpen(false);
      setCsvFeedback("");
    }, 900);
  };

  return (
    <>
      <div className="sales-toolbar">
        <div className="sales-mode-pill">
          <Briefcase size={15} />
          <span>Controle de Receita de Vendas &amp; Despesas</span>
        </div>
        <div className="sales-toolbar-actions">
          <button className="secondary-button" type="button" onClick={() => setConnectOpen(true)}>
            <Link2 size={15} />
            Conectar app
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setCsvFeedback("");
              setImportOpen(true);
            }}
          >
            <Upload size={15} />
            Importar CSV
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={handleExportCsv}
            disabled={activeSales.length === 0}
          >
            <Download size={15} />
            Exportar
          </button>
          <button className="primary-button" type="button" onClick={() => setNewSaleOpen(true)}>
            <Plus size={18} />
            Registrar venda
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <article className="stat-card balance-card">
          <div className="stat-label">
            Receita recebida no mês
            <span className="stat-icon">
              <Store size={19} />
            </span>
          </div>
          <strong className="stat-value">{mask(summary.paidRevenue)}</strong>
          <div className="stat-foot">
            <span className="balance-chip">
              <TrendingUp size={13} />
              {summary.paidCount} {summary.paidCount === 1 ? "venda paga" : "vendas pagas"}
            </span>
            <span>faturamento confirmado</span>
          </div>
          <div className="balance-art" />
        </article>

        <article className="stat-card">
          <div className="stat-label">
            Vendas a receber
            <span className="stat-icon expense">
              <Clock3 size={20} />
            </span>
          </div>
          <strong className="stat-value">{mask(summary.pendingRevenue)}</strong>
          <div className="stat-foot">
            <span>
              {summary.pendingCount}{" "}
              {summary.pendingCount === 1 ? "venda pendente" : "vendas pendentes"}
            </span>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-label">
            Ticket médio
            <span className="stat-icon income">
              <Receipt size={20} />
            </span>
          </div>
          <strong className="stat-value">{mask(summary.averageTicket)}</strong>
          <div className="stat-foot">
            <span className="positive">{summary.count}</span>
            <span>
              {summary.count === 1 ? "venda registrada no mês" : "vendas registradas no mês"}
            </span>
          </div>
        </article>
      </div>

      <div className="entrepreneur-insights-grid">
        <article className="panel entrepreneur-card">
          <div className="panel-heading">
            <div>
              <h2>Meta de faturamento mensal</h2>
              <p>Acompanhe quanto falta para bater seu objetivo do mês.</p>
            </div>
            <button type="button" className="filter-chip" onClick={() => setEditingGoal((v) => !v)}>
              <Target size={13} /> {editingGoal ? "Cancelar" : "Ajustar meta"}
            </button>
          </div>
          <div className="entrepreneur-card-body">
            {editingGoal ? (
              <div className="goal-edit-row">
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  aria-label="Valor da meta mensal"
                />
                <button type="button" className="primary-button" onClick={handleSaveGoal}>
                  Salvar
                </button>
              </div>
            ) : (
              <>
                <div className="goal-headline">
                  <strong>{goalProgress.percent}% atingido</strong>
                  <span>Meta: {mask(monthlyGoal)}</span>
                </div>
                <div className="progress-track green">
                  <i style={{ width: `${goalProgress.percent}%` }} />
                </div>
                <p className="entrepreneur-hint">
                  {goalProgress.remaining > 0
                    ? `Faltam ${mask(goalProgress.remaining)} em vendas pagas para atingir sua meta.`
                    : "Parabéns! Você atingiu sua meta de faturamento deste mês."}
                </p>
              </>
            )}
          </div>
        </article>

        <article className="panel entrepreneur-card">
          <div className="panel-heading">
            <div>
              <h2>Lucro líquido e reserva</h2>
              <p>Separe impostos/custos do que pode virar seu pró-labore.</p>
            </div>
            <span className="subtle-pill">
              <PiggyBank size={13} /> {profit.reservePercent}% reserva
            </span>
          </div>
          <div className="entrepreneur-card-body">
            <div className="profit-split">
              <div>
                <small>Disponível estimado (Pró-labore)</small>
                <strong className="positive">{mask(profit.estimatedNet)}</strong>
              </div>
              <div>
                <small>Reserva (impostos / custos)</small>
                <strong>{mask(profit.reservedAmount)}</strong>
              </div>
            </div>
            <div className="reserve-presets" role="group" aria-label="Percentual de reserva">
              {[5, 10, 15, 25].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className={`filter-chip ${reservePct === pct ? "active" : ""}`}
                  onClick={() => handleReserveChange(pct)}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </article>
      </div>

      <div className="charts-grid">
        <article className="panel flow-panel">
          <div className="panel-heading">
            <div>
              <h2>Evolução do faturamento</h2>
              <p>Acompanhe o ritmo das suas vendas ao longo dos meses.</p>
            </div>
            <span className="subtle-pill">Mensal</span>
          </div>
          <div className="chart-legend">
            <span>
              <i className="dot green" />
              Receita de vendas
            </span>
          </div>
          <div
            className="flow-chart"
            role="img"
            aria-label="Gráfico de receita de vendas de julho a dezembro"
          >
            <div className="chart-y">
              <span>5 mil</span>
              <span>3,5 mil</span>
              <span>2 mil</span>
              <span>0</span>
            </div>
            <div className="bars-area">
              {[
                ["Jul", 42],
                ["Ago", 56],
                ["Set", 49],
                ["Out", 68],
                ["Nov", 64],
                [
                  "Dez",
                  Math.min(100, Math.max(25, Math.round((summary.totalRevenue / 5000) * 100))),
                ],
              ].map(([label, height]) => (
                <div className={`bar-group ${label === "Dez" ? "last" : ""}`} key={String(label)}>
                  <div className="bar-pair">
                    <div className="bar green" style={{ height: `${height}%` }} />
                  </div>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-bottom">
            <span className="small-icon">
              <TrendingUp size={15} />
            </span>
            <p>
              Total bruto no mês: <strong>{mask(summary.totalRevenue)}</strong>.
            </p>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Receita por forma de pagamento</h2>
              <p>De onde vêm as entradas do seu negócio.</p>
            </div>
          </div>
          <div className="budget-list">
            {channelTotals.length > 0 ? (
              channelTotals.map((item) => (
                <div className="budget-row" key={item.name}>
                  <span className="category-icon green">
                    <Receipt size={18} />
                  </span>
                  <div>
                    <strong>{item.name}</strong>
                    <div className="progress-track green">
                      <i style={{ width: `${Math.max(8, item.percent)}%` }} />
                    </div>
                  </div>
                  <span>
                    {mask(item.amount)}
                    <small>{item.percent}% do total</small>
                  </span>
                </div>
              ))
            ) : (
              <p className="empty-state">Nenhuma venda registrada neste mês.</p>
            )}
          </div>
        </article>
      </div>

      <article className="panel sales-list-panel">
        <div className="panel-heading">
          <div>
            <h2>Despesas</h2>
            <p>Controle os gastos do negócio e marque o que já foi pago.</p>
          </div>
          <div className="sales-toolbar-actions">
            <div
              className="sales-filter-tabs"
              role="group"
              aria-label="Filtrar despesas por status"
            >
              {(
                [
                  ["all", "Todas"],
                  ["paid", "Pagas"],
                  ["pending", "Pendentes"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-chip ${statusFilter === key ? "active" : ""}`}
                  onClick={() => setStatusFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setNewExpenseOpen(true)}
            >
              <Plus size={15} />
              Nova despesa
            </button>
          </div>
        </div>

        <label className="search-field">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar despesa ou categoria"
            aria-label="Buscar despesas"
          />
        </label>

        <div className="sales-table">
          <div className="sales-header">
            <span>Despesa</span>
            <span>Categoria</span>
            <span>Vencimento</span>
            <span>Status</span>
            <span>Valor</span>
          </div>
          {filteredExpenses.length > 0 ? (
            filteredExpenses.map((expense) => (
              <div className="sales-row" key={expense.id}>
                <div className="transaction-name">
                  <span
                    className={`category-icon ${expense.status === "paid" ? "green" : "orange"}`}
                  >
                    <Receipt size={17} />
                  </span>
                  <div>
                    <strong>{expense.description}</strong>
                    <small>{expense.isSample ? "Exemplo" : "Registrada"}</small>
                  </div>
                </div>
                <span className="sale-channel">{expense.category}</span>
                <span className="transaction-date">{expense.dueDate}</span>
                <div>
                  <button
                    type="button"
                    className={`status-pill ${expense.status}`}
                    onClick={() => onToggleExpenseStatus(expense.id)}
                    title="Clique para marcar como Pago ou Pendente"
                  >
                    {expense.status === "paid" ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}
                    {expense.status === "paid" ? "Pago" : "Pendente"}
                  </button>
                </div>
                <div className="sale-amount-cell">
                  <strong>{visible ? `− ${money(expense.amount)}` : "R$ •••••"}</strong>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remover despesa ${expense.description}`}
                    onClick={() => onDeleteExpense(expense.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">Nenhuma despesa encontrada para este filtro.</p>
          )}
        </div>

        <div className="table-footer">
          <ShieldCheck size={13} />
          Clique no status (Pago / Pendente) para atualizar rapidamente o que já foi pago.
        </div>
      </article>

      <Dialog open={newExpenseOpen} onOpenChange={setNewExpenseOpen}>
        <DialogContent>
          <DialogTitle>Nova despesa do negócio</DialogTitle>
          <DialogDescription>
            Registre uma despesa e acompanhe se já foi paga ou está pendente.
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const description = String(data.get("description") ?? "").trim();
              const category = String(data.get("category") ?? "").trim();
              const amount = Number(data.get("amount"));
              if (!description || !Number.isFinite(amount) || amount <= 0) return;

              onAddExpense({
                description,
                category: category || "Operação",
                status: expenseStatus,
                amount,
              });
              setNewExpenseOpen(false);
            }}
          >
            <label>
              Descrição da despesa
              <input
                name="description"
                required
                maxLength={80}
                placeholder="Ex.: Fornecedor, Aluguel, Guia MEI"
              />
            </label>
            <label>
              Categoria
              <input
                name="category"
                maxLength={40}
                placeholder="Ex.: Insumos, Impostos, Marketing"
              />
            </label>
            <label>
              Status
              <Select
                value={expenseStatus}
                onValueChange={(v) => setExpenseStatus(v as SaleStatus)}
              >
                <SelectTrigger aria-label="Status da despesa">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente (a pagar)</SelectItem>
                  <SelectItem value="paid">Pago</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label>
              Valor (R$)
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0,00"
              />
            </label>
            <button className="primary-button" type="submit">
              <Check size={17} />
              Salvar despesa
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={newSaleOpen} onOpenChange={setNewSaleOpen}>
        <DialogContent>
          <DialogTitle>Registrar nova venda</DialogTitle>
          <DialogDescription>
            Adicione uma venda para controlar a receita do seu negócio no espaço empreendedor.
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const product = String(data.get("product") ?? "").trim();
              const customer = String(data.get("customer") ?? "").trim();
              const amount = Number(data.get("amount"));
              if (!product || !Number.isFinite(amount) || amount <= 0) return;

              onAddSale({
                product,
                customer: customer || "Cliente avulso",
                channel,
                status,
                amount,
              });
              setNewSaleOpen(false);
            }}
          >
            <label>
              Produto ou serviço
              <input
                name="product"
                required
                maxLength={80}
                placeholder="Ex.: Consultoria, Produto X"
              />
            </label>
            <label>
              Cliente (opcional)
              <input name="customer" maxLength={60} placeholder="Ex.: João Silva" />
            </label>
            <label>
              Forma de pagamento
              <Select value={channel} onValueChange={(v) => setChannel(v as PaymentChannel)}>
                <SelectTrigger aria-label="Forma de pagamento">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_CHANNELS.map((ch) => (
                    <SelectItem key={ch} value={ch}>
                      {ch}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label>
              Status do pagamento
              <Select value={status} onValueChange={(v) => setStatus(v as SaleStatus)}>
                <SelectTrigger aria-label="Status do pagamento">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Pago (recebido)</SelectItem>
                  <SelectItem value="pending">Pendente (a receber)</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label>
              Valor da venda (R$)
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0,00"
              />
            </label>
            <button className="primary-button" type="submit">
              <Check size={17} />
              Salvar venda
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent>
          <DialogTitle>Importar vendas por CSV</DialogTitle>
          <DialogDescription>
            Suba o relatório exportado da sua maquininha ou banco (custo zero). Formato esperado:
            Produto; Cliente; Pagamento; Status; Valor.
          </DialogDescription>
          <div className="csv-import-box">
            <label className="csv-upload-area">
              <Upload size={22} />
              <strong>Selecionar arquivo .csv</strong>
              <span>Separado por ponto e vírgula (;) ou vírgula (,)</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvFile(e.target.files?.[0])}
              />
            </label>
            {csvFeedback && (
              <p role="status" className="info-box">
                {csvFeedback}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="mode-dialog-content">
          <DialogTitle>Conectar app de pagamento</DialogTitle>
          <DialogDescription>
            Provedores que oferecem API e Webhook gratuitos (sem mensalidade) para puxar suas vendas
            automaticamente assim que a integração de servidor for ativada.
          </DialogDescription>
          <div className="provider-list">
            {FREE_API_PROVIDERS.map((provider) => (
              <div className="provider-row" key={provider.id}>
                <div>
                  <strong>{provider.name}</strong>
                  <small>{provider.feeNote}</small>
                </div>
                <span className="subtle-pill">{provider.syncType}</span>
              </div>
            ))}
          </div>
          <div className="info-box">
            <ShieldCheck size={19} />
            <span>
              Enquanto a conexão automática aguarda configuração de chaves no servidor, você já pode
              usar o botão <strong>Importar CSV</strong> para trazer todas as vendas de qualquer
              maquininha ou banco.
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
