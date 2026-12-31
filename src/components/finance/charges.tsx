import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Link2,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BudgetCategoryItem, ChargeItem } from "@/lib/entrepreneur";

const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function isRecurringCharge(dueDate: string): boolean {
  return dueDate.trim().toLowerCase().startsWith("todo dia");
}

export function ChargesPanel({
  charges,
  categories,
  visible,
  onAddCharge,
  onPayCharge,
  onUpdateChargeAmount,
  onDeleteCharge,
}: {
  charges: ChargeItem[];
  categories: BudgetCategoryItem[];
  visible: boolean;
  onAddCharge: (charge: Omit<ChargeItem, "id">) => void;
  onPayCharge: (chargeId: string, amount: number) => void;
  onUpdateChargeAmount?: (chargeId: string, newTotal: number) => void;
  onDeleteCharge: (chargeId: string) => void;
}) {
  const [newOpen, setNewOpen] = useState(false);
  const [chargeType, setChargeType] = useState<"once" | "monthly">("monthly");
  const [dueDay, setDueDay] = useState("10");
  const [payingCharge, setPayingCharge] = useState<ChargeItem | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [editingCharge, setEditingCharge] = useState<ChargeItem | null>(null);
  const [editTotalAmount, setEditTotalAmount] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("none");

  const mask = (v: number) => (visible ? money(v) : "R$ •••••");

  const totals = useMemo(() => {
    const total = charges.reduce((acc, c) => acc + c.totalAmount, 0);
    const paid = charges.reduce((acc, c) => acc + c.paidAmount, 0);
    const remaining = Math.max(0, total - paid);
    return { total, paid, remaining };
  }, [charges]);

  const categoryMap = useMemo(() => new Map(categories.map((cat) => [cat.id, cat])), [categories]);

  const openPayDialog = (charge: ChargeItem) => {
    const remaining = Math.max(0, charge.totalAmount - charge.paidAmount);
    const linkedCat = charge.categoryId ? categoryMap.get(charge.categoryId) : null;
    const suggested =
      linkedCat && linkedCat.limit > 0 ? Math.min(remaining, linkedCat.limit) : remaining;
    setPayAmount(suggested > 0 ? String(suggested) : "");
    setPayingCharge(charge);
  };

  return (
    <>
      <div className="sales-toolbar">
        <div className="sales-mode-pill">
          <Receipt size={15} />
          <span>Cobranças fixas mensais ou únicas vinculadas às categorias</span>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setSelectedCategoryId("none");
            setChargeType("monthly");
            setDueDay("10");
            setNewOpen(true);
          }}
        >
          <Plus size={18} />
          Nova cobrança
        </button>
      </div>

      <div className="stats-grid">
        <article className="stat-card balance-card">
          <div className="stat-label">
            Restante a pagar
            <span className="stat-icon">
              <Receipt size={19} />
            </span>
          </div>
          <strong className="stat-value">{mask(totals.remaining)}</strong>
          <div className="stat-foot">
            <span>saldo em aberto nas cobranças</span>
          </div>
          <div className="balance-art" />
        </article>

        <article className="stat-card">
          <div className="stat-label">
            Já pago / descontado
            <span className="stat-icon income">
              <CheckCircle2 size={20} />
            </span>
          </div>
          <strong className="stat-value">{mask(totals.paid)}</strong>
          <div className="stat-foot">
            <span className="positive">descontado</span>
            <span>do total das cobranças</span>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-label">
            Total em cobranças
            <span className="stat-icon expense">
              <Clock3 size={20} />
            </span>
          </div>
          <strong className="stat-value">{mask(totals.total)}</strong>
          <div className="stat-foot">
            <span>
              {charges.length}{" "}
              {charges.length === 1 ? "cobrança cadastrada" : "cobranças cadastradas"}
            </span>
          </div>
        </article>
      </div>

      <article className="panel sales-list-panel">
        <div className="panel-heading">
          <div>
            <h2>Minhas cobranças</h2>
            <p>
              Cobranças recorrentes todo mês renovam automaticamente após o pagamento, e você pode
              ajustar o valor a qualquer momento (ideal para água, luz e faturas variáveis).
            </p>
          </div>
        </div>

        <div className="budget-list">
          {charges.length > 0 ? (
            charges.map((charge) => {
              const remaining = Math.max(0, charge.totalAmount - charge.paidAmount);
              const percent =
                charge.totalAmount > 0
                  ? Math.min(100, Math.round((charge.paidAmount / charge.totalAmount) * 100))
                  : 0;
              const isPaidOff = remaining <= 0;
              const recurring = isRecurringCharge(charge.dueDate);
              const linkedCategory = charge.categoryId
                ? categoryMap.get(charge.categoryId)
                : undefined;

              return (
                <div className="budget-row category-budget-row" key={charge.id}>
                  <span className={`category-icon ${isPaidOff ? "green" : "orange"}`}>
                    {recurring ? <Repeat size={20} /> : <Receipt size={20} />}
                  </span>

                  <div className="category-budget-main">
                    <div className="charge-title-row">
                      <strong>{charge.title}</strong>
                      {recurring && (
                        <span className="charge-link-badge">
                          <Repeat size={11} />
                          Mensal
                        </span>
                      )}
                      {linkedCategory && (
                        <span className="charge-link-badge">
                          <Link2 size={11} />
                          Categoria: {linkedCategory.name}
                        </span>
                      )}
                    </div>
                    <div className={`progress-track ${isPaidOff ? "green" : "orange"}`}>
                      <i style={{ width: `${percent}%` }} />
                    </div>
                    <small>
                      Pago: {mask(charge.paidAmount)} de {mask(charge.totalAmount)} ({percent}%) •
                      Restam <strong>{mask(remaining)}</strong>
                      {charge.dueDate ? ` • Venc.: ${charge.dueDate}` : ""}
                    </small>
                  </div>

                  <div className="charge-actions">
                    <span className={`status-pill ${isPaidOff ? "paid" : "pending"}`}>
                      {isPaidOff ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}
                      {isPaidOff ? "Quitada" : "Em aberto"}
                    </span>

                    {onUpdateChargeAmount && (
                      <button
                        type="button"
                        className="icon-button"
                        title="Atualizar valor da fatura do mês"
                        aria-label={`Editar valor de ${charge.title}`}
                        onClick={() => {
                          setEditingCharge(charge);
                          setEditTotalAmount(String(charge.totalAmount));
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                    )}

                    {!isPaidOff && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => openPayDialog(charge)}
                      >
                        Descontar pagamento
                      </button>
                    )}

                    <button
                      type="button"
                      className="icon-button category-delete-btn"
                      aria-label={`Excluir cobrança ${charge.title}`}
                      onClick={() => onDeleteCharge(charge.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="empty-state">Nenhuma cobrança cadastrada ainda.</p>
          )}
        </div>

        <div className="table-footer">
          <ShieldCheck size={13} />
          Ao quitar uma cobrança recorrente todo mês, ela já fica pronta para o próximo ciclo com
          alerta automático perto do vencimento.
        </div>
      </article>

      {/* Modal: Nova cobrança */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogTitle>Nova cobrança</DialogTitle>
          <DialogDescription>
            Defina se a conta se repete todo mês (ex.: Água, Aluguel) ou se é uma cobrança única.
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const title = String(data.get("title") ?? "").trim();
              const totalAmount = Number(data.get("totalAmount"));
              const rawDate = String(data.get("dueDate") ?? "").trim();
              if (!title || !Number.isFinite(totalAmount) || totalAmount <= 0) return;

              const safeDay = Math.min(31, Math.max(1, Number(dueDay) || 10));
              const formattedDue =
                chargeType === "monthly"
                  ? `Todo dia ${String(safeDay).padStart(2, "0")}`
                  : rawDate
                    ? rawDate.split("-").reverse().join("/")
                    : "Única";

              onAddCharge({
                title,
                totalAmount,
                paidAmount: 0,
                categoryId: selectedCategoryId === "none" ? null : selectedCategoryId,
                dueDate: formattedDue,
              });
              setNewOpen(false);
            }}
          >
            <label>
              Nome da cobrança
              <input
                name="title"
                required
                maxLength={80}
                placeholder="Ex.: Conta de água, Aluguel, Internet"
              />
            </label>

            <label>
              Frequência / Prazo
              <Select
                value={chargeType}
                onValueChange={(v) => setChargeType(v as "once" | "monthly")}
              >
                <SelectTrigger aria-label="Frequência da cobrança">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Recorrente todo mês (fatura fixa/variável)</SelectItem>
                  <SelectItem value="once">Cobrança única / Data específica</SelectItem>
                </SelectContent>
              </Select>
            </label>

            {chargeType === "monthly" ? (
              <label>
                Dia do vencimento todo mês (1 a 31)
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                />
              </label>
            ) : (
              <label>
                Data de vencimento
                <input name="dueDate" type="date" />
              </label>
            )}

            <label>
              Vincular à categoria (opcional)
              <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                <SelectTrigger aria-label="Vincular à categoria">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem vínculo com categoria</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <label>
              Valor da cobrança (R$)
              <input
                name="totalAmount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0,00"
              />
            </label>

            <button className="primary-button" type="submit">
              <Check size={17} />
              Salvar cobrança
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Descontar pagamento */}
      <Dialog open={payingCharge !== null} onOpenChange={(open) => !open && setPayingCharge(null)}>
        <DialogContent>
          <DialogTitle>Descontar pagamento</DialogTitle>
          <DialogDescription>
            {payingCharge
              ? `Informe o valor pago para descontar de “${payingCharge.title}”.${payingCharge.categoryId && categoryMap.get(payingCharge.categoryId)
                ? ` Também será descontado de “${categoryMap.get(payingCharge.categoryId)?.name}” (guardado: ${mask(categoryMap.get(payingCharge.categoryId)?.limit ?? 0)}).`
                : ""
              }${isRecurringCharge(payingCharge.dueDate)
                ? " Como esta é uma cobrança recorrente mensal, ao quitar o valor total ela já será preparada para o próximo mês."
                : ""
              }`
              : ""}
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!payingCharge) return;
              const amount = Number(payAmount);
              if (!Number.isFinite(amount) || amount <= 0) return;
              onPayCharge(payingCharge.id, amount);
              setPayingCharge(null);
            }}
          >
            <label>
              Valor pago (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </label>
            <button className="primary-button" type="submit">
              <Check size={17} />
              Confirmar desconto
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Atualizar valor da fatura (ex.: Água/Luz do mês) */}
      <Dialog
        open={editingCharge !== null}
        onOpenChange={(open) => !open && setEditingCharge(null)}
      >
        <DialogContent>
          <DialogTitle>Atualizar valor da fatura</DialogTitle>
          <DialogDescription>
            {editingCharge
              ? `Defina o novo valor de “${editingCharge.title}” para este mês (ex.: conta de água ou energia variável).`
              : ""}
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingCharge || !onUpdateChargeAmount) return;
              const val = Number(editTotalAmount);
              if (!Number.isFinite(val) || val <= 0) return;
              onUpdateChargeAmount(editingCharge.id, val);
              setEditingCharge(null);
            }}
          >
            <label>
              Novo valor do mês (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={editTotalAmount}
                onChange={(e) => setEditTotalAmount(e.target.value)}
              />
            </label>
            <button className="primary-button" type="submit">
              <Check size={17} />
              Salvar novo valor
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
