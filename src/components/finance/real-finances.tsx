import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addTransaction, deleteTransaction, getFinances } from '@/lib/finance.functions';
import { signedAmount } from '@/lib/finance';

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD no fuso do usuário

export function RealFinances({ userId }: { userId: string }) {
  const [period, setPeriod] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(true);
  const client = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['finances', userId, period.year, period.month, query],
    queryFn: () => getFinances({ data: { ...period, query } }),
  });
  const show = (v: number) => (!visible ? 'R$ •••••' : data ? money(v) : '—');
  const move = (step: number) =>
    setPeriod((p) => {
      const d = new Date(p.year, p.month + step, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const label = new Date(period.year, period.month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      await client.invalidateQueries({ queryKey: ['finances', userId] });
      return true;
    } catch {
      setMessage('Não foi possível concluir. Tente novamente.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const occurredOn = String(f.get('date'));
    const ok = await run(() =>
      addTransaction({
        data: {
          description: String(f.get('description')),
          amount: Number(f.get('amount')),
          kind: f.get('kind') === 'income' ? 'income' : 'expense',
          occurredOn,
        },
      }),
    );
    if (!ok) return;
    form.reset();
    setPeriod({ year: Number(occurredOn.slice(0, 4)), month: Number(occurredOn.slice(5, 7)) - 1 });
  }

  return (
    <>
      <div className="period-row">
        <div className="period-switch">
          <button aria-label="Mês anterior" onClick={() => move(-1)}>‹</button>
          <span>{label}</span>
          <button aria-label="Próximo mês" onClick={() => move(1)}>›</button>
        </div>
        <button className="hide-values" onClick={() => setVisible((v) => !v)}>
          {visible ? 'Ocultar valores' : 'Mostrar valores'}
        </button>
      </div>
      <div className="stats-grid">
        <article className="stat-card"><div className="stat-label">Saldo do mês</div><strong className="stat-value">{show((data?.income ?? 0) - (data?.expense ?? 0))}</strong></article>
        <article className="stat-card"><div className="stat-label">Receitas do mês</div><strong className="stat-value">{show(data?.income ?? 0)}</strong></article>
        <article className="stat-card"><div className="stat-label">Despesas do mês</div><strong className="stat-value">{show(data?.expense ?? 0)}</strong></article>
      </div>
      <article className="panel">
        <div className="panel-heading"><div><h2>Nova transação</h2></div></div>
        <form className="transaction-form" onSubmit={submit}>
          <label>Descrição<input name="description" required maxLength={80} /></label>
          <label>Tipo<select name="kind"><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
          <label>Valor (R$)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
          <label>Data<input name="date" type="date" required defaultValue={today()} /></label>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar'}</button>
        </form>
        {message && <p role="status" className="info-box">{message}</p>}
      </article>
      <article className="panel transactions-panel">
        <div className="panel-heading"><div><h2>Transações do mês</h2></div></div>
        <label className="search-field">
          <input value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar transações" aria-label="Buscar transações" />
        </label>
        {isPending && <p className="empty-state">Carregando…</p>}
        {isError && <p className="empty-state">Não foi possível carregar. <button onClick={() => void refetch()}>Tentar de novo</button></p>}
        {data?.rows.length === 0 && <p className="empty-state">Nenhuma transação encontrada.</p>}
        <div className="transaction-table">
          {data?.rows.map((t) => {
            const value = signedAmount(Number(t.amount_cents), t.kind);
            return (
              <div className="transaction-row" key={t.id}>
                <div className="transaction-name"><div><strong>{t.description}</strong><small>{t.category}</small></div></div>
                <span className="transaction-date">{t.occurred_on.split('-').reverse().join('/')}</span>
                <span>
                  <strong className={value > 0 ? 'positive' : ''}>{visible ? money(value) : 'R$ •••••'}</strong>{' '}
                  <button
                    disabled={busy}
                    aria-label={`Excluir ${t.description}`}
                    onClick={() => {
                      if (window.confirm(`Excluir "${t.description}"?`)) void run(() => deleteTransaction({ data: { id: t.id } }));
                    }}
                  >
                    ✕
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      </article>
    </>
  );
}
