import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Link2,
  Plus,
  Receipt,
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

export function ChargesPanel({
  charges,
  categories,
  visible,
  onAddCharge,
  onPayCharge,
  onDeleteCharge,
}: {
  charges: ChargeItem[];
  categories: BudgetCategoryItem[];
  visible: boolean;
  onAddCharge: (charge: Omit<ChargeItem, "id">) => void;
  onPayCharge: (chargeId: string, amount: number) => void;
  onDeleteCharge: (chargeId: string) => void;
}) {
  const [newOpen, setNewOpen] = useState(false);
  const [payingCharge, setPayingCharge] = useState<ChargeItem | null>(null);
  const [payAmount, setPayAmount] = useState("");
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
          <span>Cobranças vinculadas às suas categorias</span>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setSelectedCategoryId("none");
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
              Vincule uma cobrança a uma categoria. Ao descontar um pagamento aqui, o valor é
              abatido automaticamente do valor guardado na categoria vinculada.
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
              const linkedCategory = charge.categoryId
                ? categoryMap.get(charge.categoryId)
                : undefined;

              return (
                <div className="budget-row category-budget-row" key={charge.id}>
                  <span className={`category-icon ${isPaidOff ? "green" : "orange"}`}>
                    <Receipt size={20} />
                  </span>

                  <div className="category-budget-main">
                    <div className="charge-title-row">
                      <strong>{charge.title}</strong>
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
          Ao descontar um pagamento em uma cobrança vinculada, o valor guardado na categoria
          correspondente é atualizado automaticamente.
        </div>
      </article>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogTitle>Nova cobrança</DialogTitle>
          <DialogDescription>
            Cadastre uma cobrança e vincule a uma categoria para descontar automaticamente quando
            ela for paga.
          </DialogDescription>
          <form
            className="transaction-form"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const title = String(data.get("title") ?? "").trim();
              const totalAmount = Number(data.get("totalAmount"));
              const dueDate = String(data.get("dueDate") ?? "").trim();
              if (!title || !Number.isFinite(totalAmount) || totalAmount <= 0) return;

              onAddCharge({
                title,
                totalAmount,
                paidAmount: 0,
                categoryId: selectedCategoryId === "none" ? null : selectedCategoryId,
                dueDate: dueDate || "Mensal",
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
                placeholder="Ex.: Curso de Design, Parcela Notebook"
              />
            </label>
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
              Valor total da cobrança (R$)
              <input
                name="totalAmount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0,00"
              />
            </label>
            <label>
              Vencimento / Prazo (opcional)
              <input name="dueDate" maxLength={30} placeholder="Ex.: 10 jan, 2027" />
            </label>
            <button className="primary-button" type="submit">
              <Check size={17} />
              Salvar cobrança
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={payingCharge !== null} onOpenChange={(open) => !open && setPayingCharge(null)}>
        <DialogContent>
          <DialogTitle>Descontar pagamento</DialogTitle>
          <DialogDescription>
            {payingCharge
              ? `Informe o valor pago para descontar de “${payingCharge.title}”.${
                  payingCharge.categoryId && categoryMap.get(payingCharge.categoryId)
                    ? ` Também será descontado de “${categoryMap.get(payingCharge.categoryId)?.name}” (guardado: ${mask(categoryMap.get(payingCharge.categoryId)?.limit ?? 0)}).`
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
    </>
  );
}
