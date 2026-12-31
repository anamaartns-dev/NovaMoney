import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Eye, EyeOff, Gift, PiggyBank, Plus, Receipt, Search, ShieldAlert, ShieldCheck, ShoppingBag, Sparkles, Target, TrendingUp, Wallet } from 'lucide-react';
import { addTransaction, deleteTransaction, getFinances } from '@/lib/finance.functions';
import { signedAmount } from '@/lib/finance';
import type { BudgetCategoryItem, ChargeItem, GoalItem } from '@/lib/entrepreneur';

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toLocaleDateString('en-CA');

const TONES = ['green', 'lime', 'orange', 'purple'] as const;
const TONE_HEX: Record<(typeof TONES)[number], string> = {
  green: '#16a34a',
  lime: '#84cc16',
  orange: '#f97316',
  purple: '#8b5cf6',
};

function getSixMonthWindow(year: number, month: number) {
  return Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(year, month - (5 - idx), 1);
    const raw = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      label: raw.charAt(0).toUpperCase() + raw.slice(1),
    };
  });
}

function buildDonutGradient(items: { percent: number; tone: (typeof TONES)[number] }[]) {
  let cumulative = 0;
  const stops = items.map((item) => {
    const start = cumulative;
    cumulative += item.percent;
    return `${TONE_HEX[item.tone]} ${start}% ${cumulative}%`;
  });
  return stops.length > 0
    ? `conic-gradient(${stops.join(', ')}, rgba(148,163,184,0.18) ${cumulative}% 100%)`
    : 'conic-gradient(rgba(148,163,184,0.2) 0% 100%)';
}

export function RealFinances({
  userId,
  mode = 'overview',
  categories = [],
  goals = [],
  charges = [],
}: {
  userId: string;
  mode?: 'overview' | 'transactions';
  categories?: BudgetCategoryItem[];
  goals?: GoalItem[];
  charges?: ChargeItem[];
}) {
  const [period, setPeriod] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const [query, setQuery] = useState('');
  const [txKind, setTxKind] = useState<'income' | 'expense'>('income');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(true);
  const client = useQueryClient();

  const effectiveQuery = mode === 'transactions' ? query : '';
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['finances', userId, period.year, period.month, effectiveQuery],
    queryFn: () => getFinances({ data: { ...period, query: effectiveQuery } }),
  });

  const { data: historyData } = useQuery({
    queryKey: ['finances-history', userId, period.year, period.month],
    enabled: mode === 'overview',
    queryFn: async () => {
      const months = getSixMonthWindow(period.year, period.month);
      const results = await Promise.all(
        months.map(async (m) => {
          const res = await getFinances({ data: { year: m.year, month: m.month, query: '' } });
          return {
            year: m.year,
            month: m.month,
            label: m.label,
            income: res?.income ?? 0,
            expense: res?.expense ?? 0,
          };
        }),
      );
      return results;
    },
  });

  const show = (v: number) => (!visible ? 'R$ •••••' : data ? money(v) : '—');
  const move = (step: number) =>
    setPeriod((p) => {
      const d = new Date(p.year, p.month + step, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const rawLabel = new Date(period.year, period.month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      await client.invalidateQueries({ queryKey: ['finances', userId] });
      await client.invalidateQueries({ queryKey: ['finances-history', userId] });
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
          kind: txKind,
          occurredOn,
        },
      }),
    );
    if (!ok) return;
    form.reset();
    setPeriod({ year: Number(occurredOn.slice(0, 4)), month: Number(occurredOn.slice(5, 7)) - 1 });
  }

  const income = data?.income ?? 0;
  const txExpense = data?.expense ?? 0;

  const categoriesSpent = categories.reduce((acc, c) => acc + c.spent, 0);
  const chargesPaid = charges.reduce((acc, ch) => acc + ch.paidAmount, 0);
  const totalOverviewExpense = txExpense + categoriesSpent + chargesPaid;

  const netMonthBalance = income - txExpense;
  const totalSavedInCategories = categories.reduce((acc, c) => acc + c.limit, 0);
  const totalSavedInGoals = goals.reduce((acc, g) => acc + g.saved, 0);
  const totalReserved = totalSavedInCategories + totalSavedInGoals;
  const freeBalance = netMonthBalance - totalReserved;
  const rows = data?.rows ?? [];

  // =========================================================================
  // TELA 1: VISÃO GERAL (GRÁFICOS UNIFICADOS + GUARDADO POR CATEGORIA)
  // =========================================================================
  if (mode === 'overview') {
    const rawSeries =
      historyData ??
      getSixMonthWindow(period.year, period.month).map((m) => {
        const isSelectedMonth = m.year === period.year && m.month === period.month;
        return {
          ...m,
          income: isSelectedMonth ? income : 0,
          expense: isSelectedMonth ? txExpense : 0,
        };
      });
    const series = rawSeries.map((item) => {
      const isSelectedMonth = item.year === period.year && item.month === period.month;
      return {
        ...item,
        expense: isSelectedMonth ? item.expense + categoriesSpent + chargesPaid : item.expense,
      };
    });

    const peakValue = Math.max(...series.map((s) => Math.max(s.income, s.expense)), 1);

    const expenseMap = new Map<string, number>();
    for (const r of rows) {
      if (r.kind === 'expense') {
        const cat = r.category?.trim() || 'Outros';
        const val = Math.abs(signedAmount(Number(r.amount_cents), r.kind));
        expenseMap.set(cat, (expenseMap.get(cat) ?? 0) + val);
      }
    }
    for (const c of categories) {
      if (c.spent > 0) {
        expenseMap.set(c.name, (expenseMap.get(c.name) ?? 0) + c.spent);
      }
    }
    for (const ch of charges) {
      if (ch.paidAmount > 0) {
        const linkedCat = categories.find((c) => c.id === ch.categoryId);
        const labelName = linkedCat ? linkedCat.name : ch.title;
        expenseMap.set(labelName, (expenseMap.get(labelName) ?? 0) + ch.paidAmount);
      }
    }

    const totalCategorizedExpense = Array.from(expenseMap.values()).reduce((a, b) => a + b, 0);
    const expenseBreakdown = Array.from(expenseMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, amount], idx) => ({
        name,
        amount,
        percent: totalCategorizedExpense > 0 ? Math.round((amount / totalCategorizedExpense) * 100) : 0,
        tone: TONES[idx % TONES.length] ?? 'green',
      }));

    const savedBreakdown = categories
      .filter((c) => c.limit > 0)
      .sort((a, b) => b.limit - a.limit)
      .slice(0, 5)
      .map((c, idx) => ({
        name: c.name,
        amount: c.limit,
        percent: totalSavedInCategories > 0 ? Math.round((c.limit / totalSavedInCategories) * 100) : 0,
        tone: c.tone ?? (TONES[idx % TONES.length] ?? 'green'),
      }));

    const openCharges = charges.filter((ch) => ch.totalAmount > ch.paidAmount);
    const openChargesTotal = openCharges.reduce((acc, ch) => acc + (ch.totalAmount - ch.paidAmount), 0);

    return (
      <>
        <div className="period-row">
          <div className="period-switch">
            <button aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft size={17} /></button>
            <CalendarDays size={16} />
            <span>{label}</span>
            <button aria-label="Próximo mês" onClick={() => move(1)}><ChevronRight size={17} /></button>
          </div>
          <span className="period-hint">Histórico mensal automático</span>
          <button className="hide-values" onClick={() => setVisible((v) => !v)}>
            {visible ? <Eye size={16} /> : <EyeOff size={16} />}
            <span>{visible ? 'Ocultar valores' : 'Mostrar valores'}</span>
          </button>
        </div>

        <div className="charts-grid">
          <article className="panel flow-panel">
            <div className="panel-heading">
              <div>
                <h2>Fluxo de caixa (6 meses)</h2>
                <p>Receitas vs. todas as despesas (transações, categorias e cobranças pagas).</p>
              </div>
              <span className="subtle-pill">Saldo livre: {show(freeBalance)}</span>
            </div>

            <div className="chart-legend">
              <span><i className="dot green" />Receitas ({show(income)})</span>
              <span><i className="dot lime" />Despesas ({show(totalOverviewExpense)})</span>
            </div>

            <div className="flow-chart" role="img" aria-label="Gráfico de receitas e despesas dos últimos 6 meses">
              <div className="chart-y">
                <span>100%</span>
                <span>50%</span>
                <span>0%</span>
              </div>
              <div className="bars-area" style={!historyData ? { opacity: 0.45 } : undefined}>
                {series.map((item, idx) => {
                  const incHeight = item.income > 0 ? Math.max(8, Math.round((item.income / peakValue) * 100)) : 3;
                  const expHeight = item.expense > 0 ? Math.max(8, Math.round((item.expense / peakValue) * 100)) : 3;
                  return (
                    <div className={`bar-group ${idx === series.length - 1 ? 'last' : ''}`} key={`${item.label}-${idx}`}>
                      <div className="bar-pair">
                        <div className="bar green" style={{ height: `${incHeight}%` }} title={`Receitas: ${money(item.income)}`} />
                        <div className="bar lime" style={{ height: `${expHeight}%` }} title={`Despesas: ${money(item.expense)}`} />
                      </div>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="chart-bottom">
              <span className="small-icon"><TrendingUp size={15} /></span>
              <p>
                {income === 0 && totalOverviewExpense === 0
                  ? 'Nenhum lançamento neste mês. Use o calendário acima para consultar meses anteriores.'
                  : freeBalance >= 0
                    ? <>Após separar <strong>{show(totalReserved)}</strong> (categorias + metas), você tem <strong>{show(freeBalance)}</strong> livres.</>
                    : <>Atenção: o valor guardado (categorias + metas) e despesas excederam seu saldo em <strong>{show(Math.abs(freeBalance))}</strong>.</>}
              </p>
            </div>
          </article>

          <article className="panel category-panel">
            <div className="panel-heading">
              <div>
                <h2>Despesas por categoria</h2>
                <p>Inclui transações, gastos nas categorias e cobranças quitadas.</p>
              </div>
            </div>

            <div className="donut-wrap">
              <div className="donut" style={{ background: buildDonutGradient(expenseBreakdown) }}>
                <div>
                  <small>Total de despesas</small>
                  <strong>{show(totalOverviewExpense)}</strong>
                </div>
              </div>
            </div>

            {expenseBreakdown.length > 0 ? (
              <div className="category-legend">
                {expenseBreakdown.map((c) => (
                  <div key={c.name}>
                    <span><i className={`dot ${c.tone}`} />{c.name}</span>
                    <strong>{c.percent}%</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state" style={{ marginTop: '8px' }}>Sem despesas ou cobranças pagas neste mês.</p>
            )}
          </article>
        </div>

        <div className="charts-grid" style={{ marginTop: '18px' }}>
          <article className="panel category-panel">
            <div className="panel-heading">
              <div>
                <h2>Valor guardado por categoria</h2>
                <p>Como o seu dinheiro está distribuído nos envelopes.</p>
              </div>
              <Link to="/orcamentos" className="icon-button" aria-label="Ver categorias"><ArrowRight size={17} /></Link>
            </div>

            <div className="donut-wrap">
              <div className="donut" style={{ background: buildDonutGradient(savedBreakdown) }}>
                <div>
                  <small>Total guardado</small>
                  <strong>{show(totalSavedInCategories)}</strong>
                </div>
              </div>
            </div>

            {savedBreakdown.length > 0 ? (
              <div className="category-legend">
                {savedBreakdown.map((c) => (
                  <div key={c.name}>
                    <span><i className={`dot ${c.tone}`} />{c.name} ({show(c.amount)})</span>
                    <strong>{c.percent}%</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state" style={{ marginTop: '8px' }}>Nenhum valor guardado nas categorias ainda.</p>
            )}

            {freeBalance < 0 && (
              <div className="info-box" style={{ marginTop: '12px' }}>
                <ShieldAlert size={18} />
                <span>
                  Aviso: o valor reservado ultrapassou suas receitas disponíveis em <strong>{show(Math.abs(freeBalance))}</strong>.
                </span>
              </div>
            )}
          </article>

          <article className="panel goals-panel">
            <div className="panel-heading">
              <div>
                <h2>Seus sonhos, mais perto</h2>
                <p>Total acumulado em metas: <strong>{show(totalSavedInGoals)}</strong></p>
              </div>
              <Link to="/metas" className="icon-button" aria-label="Ver metas financeiras"><ArrowRight size={17} /></Link>
            </div>

            {goals.length > 0 ? (
              goals.slice(0, 3).map((g) => {
                const Icon = g.id === 'emergencia' ? ShieldCheck : g.id === 'viagem' ? Gift : Target;
                const percent = g.total > 0 ? Math.min(100, Math.round((g.saved / g.total) * 100)) : 0;
                return (
                  <div className="goal-item" key={g.id}>
                    <div className="goal-heading">
                      <span className={`category-icon ${g.tone}`}><Icon size={18} /></span>
                      <strong>{g.name}</strong>
                      <span>{percent}%</span>
                    </div>
                    <div className={`progress-track ${g.tone}`}><i style={{ width: `${percent}%` }} /></div>
                    <div className="goal-amounts">
                      <strong>{show(g.saved)}</strong>
                      <span>de {show(g.total)}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-state">
                <p>Você ainda não criou nenhuma meta financeira.</p>
                <Link to="/metas" className="text-link" style={{ display: 'inline-flex', marginTop: '8px' }}>
                  Criar primeira meta <ArrowRight size={14} />
                </Link>
              </div>
            )}

            <div className="stat-card" style={{ marginTop: '14px' }}>
              <div className="stat-label">Em aberto nas cobranças<span className="stat-icon expense"><Receipt size={19} /></span></div>
              <strong className="stat-value">{show(openChargesTotal)}</strong>
              <div className="stat-foot">
                <span>{openCharges.length} {openCharges.length === 1 ? 'cobrança pendente' : 'cobranças pendentes'}</span>
                <Link to="/cobrancas" className="text-link">Ver cobranças →</Link>
              </div>
            </div>
          </article>
        </div>
      </>
    );
  }

  // =========================================================================
  // TELA 2: TRANSAÇÕES (SALDO LIVRE + RESERVADO + LANÇAMENTO + EXTRATO)
  // =========================================================================
  return (
    <>
      <div className="period-row">
        <div className="period-switch">
          <button aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft size={17} /></button>
          <CalendarDays size={16} />
          <span>{label}</span>
          <button aria-label="Próximo mês" onClick={() => move(1)}><ChevronRight size={17} /></button>
        </div>
        <span className="period-hint">{rows.length} {rows.length === 1 ? 'transação no mês' : 'transações no mês'}</span>
        <button className="hide-values" onClick={() => setVisible((v) => !v)}>
          {visible ? <Eye size={16} /> : <EyeOff size={16} />}
          <span>{visible ? 'Ocultar valores' : 'Mostrar valores'}</span>
        </button>
      </div>

      <div className="stats-grid">
        <article className="stat-card balance-card">
          <div className="stat-label">Saldo livre do mês<span className="stat-icon"><Wallet size={19} /></span></div>
          <strong className="stat-value">{show(freeBalance)}</strong>
          <div className="stat-foot">
            <span className="balance-chip"><PiggyBank size={13} />Guardado: {show(totalReserved)}</span>
            <span>total bruto: {show(netMonthBalance)}</span>
          </div>
          <div className="balance-art" />
        </article>
        <article className="stat-card">
          <div className="stat-label">Receitas do mês<span className="stat-icon income"><ArrowDownLeft size={20} /></span></div>
          <strong className="stat-value">{show(income)}</strong>
          <div className="stat-foot"><span className="positive"><ArrowUpRight size={14} />Entradas</span><span>lançadas no mês</span></div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Despesas do mês<span className="stat-icon expense"><ArrowUpRight size={20} /></span></div>
          <strong className="stat-value">{show(txExpense)}</strong>
          <div className="stat-foot"><span className="positive"><ArrowDownLeft size={14} />Saídas</span><span>lançadas no mês</span></div>
        </article>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Nova transação</h2>
            <p>Defina seu saldo lançando suas entradas de dinheiro (ex.: Salário, Saldo inicial) ou registre saídas.</p>
          </div>
        </div>
        <form className="transaction-form" onSubmit={submit}>
          <div>
            <span style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-muted, #475569)' }}>
              Tipo de movimentação
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setTxKind('income')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  border: txKind === 'income' ? '1.5px solid #16a34a' : '1px solid rgba(148,163,184,0.35)',
                  background: txKind === 'income' ? 'rgba(22, 163, 74, 0.12)' : 'transparent',
                  color: txKind === 'income' ? '#15803d' : 'inherit',
                }}
              >
                <ArrowDownLeft size={17} />
                Receita (Entrada +)
              </button>
              <button
                type="button"
                onClick={() => setTxKind('expense')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  border: txKind === 'expense' ? '1.5px solid #ea580c' : '1px solid rgba(148,163,184,0.35)',
                  background: txKind === 'expense' ? 'rgba(234, 88, 12, 0.12)' : 'transparent',
                  color: txKind === 'expense' ? '#c2410c' : 'inherit',
                }}
              >
                <ArrowUpRight size={17} />
                Despesa (Saída −)
              </button>
            </div>
          </div>
          <label>Descrição<input name="description" required maxLength={80} placeholder="Ex.: Salário, Saldo inicial, Mercado" /></label>
          <label>Valor (R$)<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00" /></label>
          <label>Data<input name="date" type="date" required defaultValue={today()} /></label>
          <button className="primary-button" type="submit" disabled={busy}><Plus size={16} />{busy ? 'Aguarde…' : 'Salvar'}</button>
        </form>
        {message && <p role="status" className="info-box">{message}</p>}
      </article>

      <article className="panel transactions-panel">
        <div className="panel-heading">
          <div>
            <h2>Extrato de transações</h2>
            <p>Histórico completo do mês selecionado (navegue no calendário acima para ver outros meses).</p>
          </div>
        </div>
        <label className="search-field">
          <Search size={17} />
          <input value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar transações" aria-label="Buscar transações" />
        </label>
        {isPending && <p className="empty-state">Carregando…</p>}
        {isError && <p className="empty-state">Não foi possível carregar. <button onClick={() => void refetch()}>Tentar de novo</button></p>}
        {!isPending && rows.length === 0 && <p className="empty-state">Nenhuma transação encontrada neste mês.</p>}
        <div className="transaction-table">
          {rows.map((t) => {
            const value = signedAmount(Number(t.amount_cents), t.kind);
            return (
              <div className="transaction-row" key={t.id}>
                <div className="transaction-name">
                  <span className={`category-icon ${value > 0 ? 'green' : 'orange'}`}>
                    {value > 0 ? <Wallet size={18} /> : <ShoppingBag size={18} />}
                  </span>
                  <div><strong>{t.description}</strong><small>{t.category}</small></div>
                </div>
                <span className="transaction-date">{t.occurred_on.split('-').reverse().join('/')}</span>
                <span>
                  <strong className={value > 0 ? 'positive' : ''}>
                    {visible ? `${value > 0 ? '+ ' : '− '}${money(Math.abs(value))}` : 'R$ •••••'}
                  </strong>{' '}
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
