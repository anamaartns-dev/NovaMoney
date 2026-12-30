import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ArrowRight, Bell, CalendarDays, Car, ChartNoAxesCombined, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CreditCard, Ellipsis, Eye, EyeOff, Gift, HeartPulse, House, LayoutDashboard, Link2, Menu, PiggyBank, Plus, Receipt, Search, Settings, ShieldCheck, ShoppingBag, Sparkles, Store, Target, Trash2, TrendingUp, Users, Utensils, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SalesDashboard } from '@/components/finance/entrepreneur';
import { AccountDialog, useFinanceAuth } from '@/components/finance/auth';
import { RealFinances } from '@/components/finance/real-finances';
import { ChargesPanel } from '@/components/finance/charges';
import { applyChargePaymentToCategories, CATEGORIES_STORAGE_KEY, CHARGES_STORAGE_KEY, DEFAULT_CATEGORIES, DEFAULT_GOALS, EXPENSES_STORAGE_KEY, GOALS_STORAGE_KEY, SALES_STORAGE_KEY, SAMPLE_BUSINESS_EXPENSES, SAMPLE_CHARGES, SAMPLE_SALES, type BudgetCategoryItem, type BusinessExpense, type ChargeItem, type GoalItem, type SaleRecord } from '@/lib/entrepreneur';

const nav = [
  { label: 'Visão geral', to: '/', icon: LayoutDashboard },
  { label: 'Transações', to: '/transacoes', icon: ArrowDownLeft },
  { label: 'Receita de vendas', to: '/vendas', icon: Store },
  { label: 'Cobranças', to: '/cobrancas', icon: Receipt },
  { label: 'Categorias', to: '/orcamentos', icon: Wallet },
  { label: 'Metas financeiras', to: '/metas', icon: Target },
  { label: 'Meus cartões', to: '/cartoes', icon: CreditCard },
] as const;
const sample = [
  { id: 1, name: 'Supermercado', category: 'Alimentação', date: '28 dez, 2026', amount: -348.90, icon: ShoppingBag, tone: 'orange' },
  { id: 2, name: 'Salário', category: 'Salário', date: '27 dez, 2026', amount: 6500, icon: Wallet, tone: 'green' },
  { id: 3, name: 'Netflix', category: 'Assinaturas', date: '27 dez, 2026', amount: -39.90, icon: CreditCard, tone: 'purple' },
  { id: 4, name: 'Restaurante', category: 'Alimentação', date: '26 dez, 2026', amount: -128, icon: Utensils, tone: 'orange' },
];
const categories = [ { name: 'Moradia', amount: 1850, percent: 38, tone: 'green', icon: House }, { name: 'Alimentação', amount: 1260, percent: 26, tone: 'lime', icon: Utensils }, { name: 'Compras', amount: 875, percent: 18, tone: 'orange', icon: ShoppingBag }, { name: 'Outros', amount: 889.50, percent: 18, tone: 'purple', icon: Ellipsis } ];
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
type Screen = 'overview' | 'transactions' | 'budgets' | 'goals' | 'cards' | 'affiliates' | 'settings' | 'sales' | 'charges';
export function Platform({ screen = 'overview' }: { screen?: Screen }) {
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const { user } = useFinanceAuth();
  const real = Boolean(user) && (screen === 'overview' || screen === 'transactions');
  const [visible, setVisible] = useState(true);
  const [modal, setModal] = useState<'transaction' | 'notice' | 'help' | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>(SAMPLE_SALES);
  const [expenses, setExpenses] = useState<BusinessExpense[]>(SAMPLE_BUSINESS_EXPENSES);
  const [budgetCategories, setBudgetCategories] = useState<BudgetCategoryItem[]>(DEFAULT_CATEGORIES);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryLimit, setNewCategoryLimit] = useState('');
  const [charges, setCharges] = useState<ChargeItem[]>(SAMPLE_CHARGES);
  const [goals, setGoals] = useState<GoalItem[]>(DEFAULT_GOALS);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTotal, setNewGoalTotal] = useState('');
  const [transactions, setTransactions] = useState(sample);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('expense');
  const [month, setMonth] = useState(11);
  useEffect(() => {
    setReady(true);
    try {
      const savedSales = window.localStorage.getItem(SALES_STORAGE_KEY);
      if (savedSales) {
        const parsed = JSON.parse(savedSales) as SaleRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSales(parsed);
        }
      }
      const savedExpenses = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
      if (savedExpenses) {
        const parsed = JSON.parse(savedExpenses) as BusinessExpense[];
        if (Array.isArray(parsed)) {
          setExpenses(parsed);
        }
      }
      const savedCategories = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (savedCategories) {
        const parsed = JSON.parse(savedCategories) as BudgetCategoryItem[];
        if (Array.isArray(parsed)) {
          setBudgetCategories(parsed);
        }
      }
      const savedGoals = window.localStorage.getItem(GOALS_STORAGE_KEY);
      if (savedGoals) {
        const parsed = JSON.parse(savedGoals) as GoalItem[];
        if (Array.isArray(parsed)) {
          setGoals(parsed);
        }
      }
      const savedCharges = window.localStorage.getItem(CHARGES_STORAGE_KEY);
      if (savedCharges) {
        const parsed = JSON.parse(savedCharges) as ChargeItem[];
        if (Array.isArray(parsed)) {
          setCharges(parsed);
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);
  const updateSales = (updater: (prev: SaleRecord[]) => SaleRecord[]) => {
    setSales((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const updateExpenses = (updater: (prev: BusinessExpense[]) => BusinessExpense[]) => {
    setExpenses((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const updateBudgetCategories = (updater: (prev: BudgetCategoryItem[]) => BudgetCategoryItem[]) => {
    setBudgetCategories((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const updateGoals = (updater: (prev: GoalItem[]) => GoalItem[]) => {
    setGoals((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const updateCharges = (updater: (prev: ChargeItem[]) => ChargeItem[]) => {
    setCharges((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(CHARGES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const currentMonth = monthNames[month] ?? 'Dezembro';
  const title = ({ overview: 'Visão geral', transactions: 'Transações', budgets: 'Categorias', goals: 'Metas financeiras', cards: 'Meus cartões', affiliates: 'Programa de afiliados', settings: 'Configurações', sales: 'Receita de vendas', charges: 'Cobranças' })[screen];
  const mask = (v: number) => visible ? money(v) : 'R$ •••••';
  const newTotal = transactions.filter(t => t.id > 4).reduce((a, t) => a + t.amount, 0);
  const filtered = transactions.filter(t => `${t.name} ${t.category}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell" data-testid={ready ? 'platform-ready' : 'platform-loading'}>
    {menu && <button className="mobile-overlay" aria-label="Fechar menu" onClick={() => setMenu(false)} />}
    <aside className={`sidebar ${menu ? 'is-open' : ''}`}>
      <Link to="/" className="brand"><span className="brand-mark"><ChartNoAxesCombined size={23}/></span>nova money<span className="brand-dot">.</span></Link>
      <div className="workspace"><span className="workspace-icon"><House size={17}/></span><div><strong>Minhas finanças</strong><small>Espaço pessoal</small></div><ChevronDown size={15}/></div>
      <p className="nav-caption">PRINCIPAL</p>
      <nav aria-label="Navegação principal">
        {nav.map(item => <Link key={item.to} to={item.to} onClick={() => setMenu(false)} className={`nav-item ${(screen === 'overview' && item.to === '/') || title === item.label ? 'active' : ''}`}><item.icon size={19}/>{item.label}</Link>)}
      </nav>
      
      <div className="sidebar-bottom"><div className="upgrade-box"><span className="sparkle-box"><Sparkles size={19}/></span><strong>Mais clareza. Mais conquistas.</strong><p>Um novo jeito de cuidar do seu dinheiro começa aqui.</p><button onClick={() => setModal('help')}>Conheça a Nova Money <ArrowRight size={15}/></button></div><Link to="/configuracoes" className="nav-item"><Settings size={19}/>Configurações</Link><button className="nav-item" onClick={() => setModal('help')}><CircleHelp size={19}/>Central de ajuda</button><div className="sidebar-footer"><ShieldCheck size={14}/><span>Seu dinheiro, sob seu controle.</span></div></div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu icon-button" aria-label="Abrir menu" onClick={() => setMenu(true)}><Menu size={22}/></button><span>Meu espaço</span><ChevronRight size={14}/><strong>{title}</strong></div><div className="topbar-right"><span className="demo-badge"><span/>{user ? 'Conta conectada' : 'Modo demonstração'}</span><button className="notification icon-button" aria-label="Notificações" onClick={() => setModal('notice')}><Bell size={19}/><i/></button><span className="topbar-divider"/><button className="profile" onClick={() => setAccount(true)} aria-label="Acessar minha conta"><span className="avatar">{user ? (user.email ?? '?').slice(0, 2).toUpperCase() : 'BM'}</span><div><strong>{user ? 'Minha conta' : 'Entrar'}</strong><small>{user ? user.email : 'Modo demonstração'}</small></div><ChevronDown size={14}/></button></div></header>
      <main><div className="welcome-row"><div><div className="eyebrow">SEU DINHEIRO, COM MAIS PROPÓSITO</div><h1>{screen === 'overview' ? <>{user ? 'Olá' : 'Olá, Beatriz'} <span className="wave">✦</span></> : title}</h1><p>{screen === 'sales' ? 'Acompanhe seu faturamento, ticket médio, receitas de vendas e despesas.' : screen === 'overview' ? 'Vamos cuidar do seu presente e planejar o seu futuro.' : 'Organização simples para uma vida financeira mais tranquila.'}</p></div>{!user && screen !== 'sales' && <button className="primary-button" onClick={() => setModal('transaction')}><Plus size={18}/>Nova transação</button>}</div>
      {real && user && <RealFinances key={user.id} userId={user.id}/>}
      {user && !real && <div className="info-box">Esta área ainda não é salva na sua conta: mostra exemplos ou dados guardados só neste navegador.</div>}
      {!real && <div className="period-row"><div className="period-switch"><button aria-label="Mês anterior" onClick={() => setMonth(m => Math.max(0, m - 1))}><ChevronLeft size={17}/></button><CalendarDays size={16}/><span>{currentMonth} de 2026</span><button aria-label="Próximo mês" onClick={() => setMonth(m => Math.min(11, m + 1))} disabled={month === 11}><ChevronRight size={17}/></button></div><span className="period-hint">{month === 11 ? 'Uma visão clara do seu mês' : 'Sem lançamentos neste mês de demonstração'}</span><button className="hide-values" onClick={() => setVisible(v => !v)}>{visible ? <Eye size={16}/> : <EyeOff size={16}/>}<span>{visible ? 'Ocultar valores' : 'Mostrar valores'}</span></button></div>}
      {!user && screen === 'overview' && <><div className="stats-grid"><article className="stat-card balance-card"><div className="stat-label">Saldo disponível<span className="stat-icon"><Wallet size={19}/></span></div><strong className="stat-value">{mask(month === 11 ? 8425.50 + newTotal : 0)}</strong><div className="stat-foot"><span className="balance-chip"><TrendingUp size={13}/>+12,8%</span><span>em relação ao mês anterior</span></div><div className="balance-art"/></article><article className="stat-card"><div className="stat-label">Receitas do mês<span className="stat-icon income"><ArrowDownLeft size={20}/></span></div><strong className="stat-value">{mask(month === 11 ? 13200 + transactions.filter(t => t.id > 4 && t.amount > 0).reduce((a,t) => a+t.amount,0) : 0)}</strong><div className="stat-foot"><span className="positive"><ArrowUpRight size={14}/>8,2%</span><span>em relação ao mês anterior</span></div></article><article className="stat-card"><div className="stat-label">Despesas do mês<span className="stat-icon expense"><ArrowUpRight size={20}/></span></div><strong className="stat-value">{mask(month === 11 ? 4874.50 - transactions.filter(t => t.id > 4 && t.amount < 0).reduce((a,t) => a+t.amount,0) : 0)}</strong><div className="stat-foot"><span className="positive"><ArrowDownLeft size={14}/>4,1%</span><span>menos que no mês anterior</span></div></article></div>
      <div className="charts-grid"><article className="panel flow-panel"><div className="panel-heading"><div><h2>Fluxo de caixa</h2><p>O equilíbrio entre o que entra e o que sai.</p></div><span className="subtle-pill">Mensal <ChevronDown size={13}/></span></div><div className="chart-legend"><span><i className="dot green"/>Receitas</span><span><i className="dot lime"/>Despesas</span></div><div className="flow-chart" role="img" aria-label="Gráfico demonstrativo de receitas e despesas de julho a dezembro"><div className="chart-y"><span>15 mil</span><span>10 mil</span><span>5 mil</span><span>0</span></div><div className="bars-area">{[['Jul',53,33],['Ago',66,39],['Set',59,30],['Out',76,43],['Nov',71,39],['Dez',88,33]].map(([label,a,b]) => <div className={`bar-group ${label === 'Dez' ? 'last' : ''}`} key={label}><div className="bar-pair"><div className="bar green" style={{height:`${a}%`}}/><div className="bar lime" style={{height:`${b}%`}}/></div><span>{label}</span></div>)}</div></div><div className="chart-bottom"><span className="small-icon"><TrendingUp size={15}/></span><p>Você gastou menos do que ganhou. <strong>Continue assim!</strong></p></div></article>
      <article className="panel category-panel"><div className="panel-heading"><div><h2>Despesas por categoria</h2><p>Entenda para onde vai seu dinheiro.</p></div></div><div className="donut-wrap"><div className="donut"><div><small>Total de despesas</small><strong>{mask(4874.50)}</strong></div></div></div><div className="category-legend">{categories.map(c => <div key={c.name}><span><i className={`dot ${c.tone}`}/>{c.name}</span><strong>{c.percent}%</strong></div>)}</div></article></div></>}
      {!user && (screen === 'overview' || screen === 'transactions') && <div className={screen === 'overview' ? 'details-grid' : ''}><article className="panel transactions-panel"><div className="panel-heading"><div><h2>Últimas transações</h2><p>Seus movimentos, em um só lugar.</p></div>{screen === 'overview' && <Link to="/transacoes" className="text-link">Ver todas <ArrowRight size={14}/></Link>}</div>{screen === 'transactions' && <label className="search-field"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar transações" aria-label="Buscar transações"/></label>}<div className="transaction-table"><div className="transaction-header"><span>Descrição</span><span>Data</span><span>Valor</span></div>{month === 11 ? filtered.map(t => <div className="transaction-row" key={t.id}><div className="transaction-name"><span className={`category-icon ${t.tone}`}><t.icon size={18}/></span><div><strong>{t.name}</strong><small>{t.category}</small></div></div><span className="transaction-date">{t.date}</span><strong className={t.amount > 0 ? 'positive' : ''}>{visible ? `${t.amount > 0 ? '+ ' : '− '}${money(Math.abs(t.amount))}` : 'R$ •••••'}</strong></div>) : <p className="empty-state">Nenhuma transação neste mês.</p>}{month === 11 && filtered.length === 0 && <p className="empty-state">Nenhuma transação encontrada.</p>}</div><div className="table-footer"><ShieldCheck size={13}/>Dados ilustrativos. Novos lançamentos duram apenas nesta visita.</div></article>{screen === 'overview' && <Goals compact goals={goals}/>}</div>}
      {screen === 'goals' && <article className="panel"><div className="panel-heading"><div><h2>Metas financeiras</h2><p>Defina os valores das suas metas, acompanhe o progresso e remova quando quiser.</p></div><span className="subtle-pill">Total guardado: {mask(goals.reduce((acc, g) => acc + g.saved, 0))}</span></div><form className="category-add-bar" onSubmit={e => {e.preventDefault();const name = newGoalName.trim();const total = Number(newGoalTotal) || 0;if (!name) return;updateGoals(prev => [...prev, { id: `${Date.now()}`, name, saved: 0, total: Math.max(0, total), tone: 'green' }]);setNewGoalName('');setNewGoalTotal('');}}><input value={newGoalName} onChange={e => setNewGoalName(e.target.value)} placeholder="Nova meta (ex.: Reserva, Carro, Viagem)" maxLength={40} aria-label="Nome da nova meta"/><input type="number" min="0" step="50" value={newGoalTotal} onChange={e => setNewGoalTotal(e.target.value)} placeholder="Valor da meta (R$)" aria-label="Valor da nova meta"/><button type="submit" className="primary-button"><Plus size={16}/>Adicionar</button></form><div className="budget-list">{goals.length > 0 ? goals.map(g => {const Icon = g.id === 'emergencia' ? ShieldCheck : g.id === 'viagem' ? Gift : Target;const pct = g.total > 0 ? Math.min(100, Math.round((g.saved / g.total) * 100)) : 0;return <div className="budget-row category-budget-row" key={g.id}><span className={`category-icon ${g.tone}`}><Icon size={20}/></span><div className="category-budget-main"><strong>{g.name}</strong><div className={`progress-track ${g.tone}`}><i style={{width:`${pct}%`}}/></div><small>{pct}% concluído</small></div><div className="category-value-inputs"><label><span>Guardado (R$)</span><input type="number" min="0" step="50" value={g.saved} onChange={e => {const val = Math.max(0, Number(e.target.value) || 0);updateGoals(prev => prev.map(item => item.id === g.id ? { ...item, saved: val } : item));}}/></label><label><span>Valor da meta (R$)</span><input type="number" min="0" step="50" value={g.total} onChange={e => {const val = Math.max(0, Number(e.target.value) || 0);updateGoals(prev => prev.map(item => item.id === g.id ? { ...item, total: val } : item));}}/></label></div><button type="button" className="icon-button category-delete-btn" aria-label={`Excluir meta ${g.name}`} onClick={() => updateGoals(prev => prev.filter(item => item.id !== g.id))}><Trash2 size={17}/></button></div>;}) : <div className="empty-state"><p>Nenhuma meta cadastrada.</p><button type="button" className="secondary-button" onClick={() => updateGoals(() => DEFAULT_GOALS)}>Restaurar metas padrão</button></div>}</div></article>}
      {screen === 'budgets' && <article className="panel"><div className="panel-heading"><div><h2>Categorias de gastos</h2><p>Defina o valor guardado em cada categoria e vincule com suas cobranças quando precisar.</p></div><span className="subtle-pill">Total guardado: {mask(budgetCategories.reduce((acc, c) => acc + c.limit, 0))}</span></div><form className="category-add-bar" onSubmit={e => {e.preventDefault();const name = newCategoryName.trim();const limit = Number(newCategoryLimit) || 0;if (!name) return;updateBudgetCategories(prev => [...prev, { id: `${Date.now()}`, name, spent: 0, limit: Math.max(0, limit), tone: 'green' }]);setNewCategoryName('');setNewCategoryLimit('');}}><input value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="Nova categoria (ex.: Curso, Educação)" maxLength={40} aria-label="Nome da nova categoria"/><input type="number" min="0" step="10" value={newCategoryLimit} onChange={e => setNewCategoryLimit(e.target.value)} placeholder="Valor guardado (R$)" aria-label="Valor guardado da nova categoria"/><button type="submit" className="primary-button"><Plus size={16}/>Adicionar</button></form><div className="budget-list">{budgetCategories.length > 0 ? budgetCategories.map(c => {const Icon = c.id === 'moradia' ? House : c.id === 'alimentacao' ? Utensils : c.id === 'transporte' ? Car : c.id === 'saude' ? HeartPulse : c.id === 'lazer' ? ShoppingBag : c.id === 'anuais' ? CalendarDays : c.id === 'reserva' ? PiggyBank : Wallet;const pct = c.limit > 0 ? Math.min(100, Math.round((c.spent / c.limit) * 100)) : 0;const linkedCharges = charges.filter(ch => ch.categoryId === c.id && ch.totalAmount > ch.paidAmount);return <div className="budget-row category-budget-row" key={c.id}><span className={`category-icon ${c.tone}`}><Icon size={20}/></span><div className="category-budget-main"><div className="charge-title-row"><strong>{c.name}</strong>{linkedCharges.length > 0 && <span className="charge-link-badge"><Link2 size={11}/>Cobrança: {linkedCharges[0].title}</span>}</div><div className={`progress-track ${c.tone}`}><i style={{width:`${pct}%`}}/></div><small>{pct}% utilizado</small></div><div className="category-value-inputs"><label><span>Gasto (R$)</span><input type="number" min="0" step="10" value={c.spent} onChange={e => {const val = Math.max(0, Number(e.target.value) || 0);updateBudgetCategories(prev => prev.map(item => item.id === c.id ? { ...item, spent: val } : item));}}/></label><label><span>Valor guardado (R$)</span><input type="number" min="0" step="10" value={c.limit} onChange={e => {const val = Math.max(0, Number(e.target.value) || 0);updateBudgetCategories(prev => prev.map(item => item.id === c.id ? { ...item, limit: val } : item));}}/></label></div><button type="button" className="icon-button category-delete-btn" aria-label={`Excluir categoria ${c.name}`} onClick={() => updateBudgetCategories(prev => prev.filter(item => item.id !== c.id))}><Trash2 size={17}/></button></div>;}) : <div className="empty-state"><p>Nenhuma categoria cadastrada.</p><button type="button" className="secondary-button" onClick={() => updateBudgetCategories(() => DEFAULT_CATEGORIES)}>Restaurar categorias padrão</button></div>}</div></article>}
      {screen === 'charges' && (
        <ChargesPanel
          charges={charges}
          categories={budgetCategories}
          visible={visible}
          onAddCharge={(newCharge) => {
            updateCharges((prev) => [{ ...newCharge, id: `${Date.now()}` }, ...prev]);
          }}
          onPayCharge={(chargeId, amount) => {
            const target = charges.find((ch) => ch.id === chargeId);
            updateCharges((prev) =>
              prev.map((ch) =>
                ch.id === chargeId
                  ? { ...ch, paidAmount: Math.min(ch.totalAmount, ch.paidAmount + amount) }
                  : ch,
              ),
            );
            if (target?.categoryId) {
              updateBudgetCategories((prev) =>
                applyChargePaymentToCategories(prev, target.categoryId, amount),
              );
            }
          }}
          onDeleteCharge={(chargeId) => {
            updateCharges((prev) => prev.filter((ch) => ch.id !== chargeId));
          }}
        />
      )}
      {screen === 'cards' && <article className="panel"><div className="panel-heading"><div><h2>Seus cartões, organizados</h2><p>Acompanhe suas faturas sem perder de vista seus objetivos.</p></div></div><div className="card-showcase"><div className="bank-card"><span>nova money <CreditCard size={24}/></span><strong>•••• &nbsp; •••• &nbsp; •••• &nbsp; 4829</strong><small>CARTÃO ILUSTRATIVO</small><span>BEATRIZ MARTINS</span></div><div><span className="subtle-pill">Exemplo de fatura</span><h2>{mask(1248.90)}</h2><p>Vencimento em 10 de janeiro</p><p className="muted-copy">O cadastro de cartões reais estará disponível após configurar sua conta.</p></div></div></article>}
      {screen === 'affiliates' && <article className="panel affiliate-panel"><span className="affiliate-symbol"><Users size={32}/></span><span className="subtle-pill">CRESÇA COM A NOVA MONEY</span><h2>Uma boa indicação pode<br/>transformar uma vida financeira.</h2><p>Indique uma forma mais simples de organizar o dinheiro.<br/>A área de afiliados será configurada de acordo com seu modelo de vendas.</p><div className="affiliate-steps">{['Divulgue a plataforma','Acompanhe suas indicações','Receba por suas vendas'].map((s,i) => <div key={s}><span>0{i+1}</span><strong>{s}</strong></div>)}</div><div className="info-box"><ShieldCheck size={20}/><span>Vendas, links e comissões reais ainda não estão ativados. As condições serão definidas pela proprietária.</span></div></article>}
      {screen === 'sales' && (
        <SalesDashboard
          sales={sales}
          expenses={expenses}
          month={month}
          visible={visible}
          onAddSale={(newSale) => {
            updateSales((prev) => [
              {
                ...newSale,
                id: Date.now(),
                date: '29 dez, 2026',
                isSample: false,
              },
              ...prev,
            ]);
          }}
          onImportSales={(imported) => {
            const baseId = Date.now();
            updateSales((prev) => [
              ...imported.map((item, idx) => ({
                ...item,
                id: baseId + idx,
                date: '29 dez, 2026',
                isSample: false,
              })),
              ...prev,
            ]);
          }}
          onAddExpense={(newExpense) => {
            updateExpenses((prev) => [
              {
                ...newExpense,
                id: Date.now(),
                dueDate: '29 dez, 2026',
                isSample: false,
              },
              ...prev,
            ]);
          }}
          onToggleExpenseStatus={(id) => {
            updateExpenses((prev) =>
              prev.map((exp) =>
                exp.id === id ? { ...exp, status: exp.status === 'paid' ? 'pending' : 'paid' } : exp,
              ),
            );
          }}
          onDeleteExpense={(id) => {
            updateExpenses((prev) => prev.filter((exp) => exp.id !== id));
          }}
        />
      )}
      {screen === 'settings' && <article className="panel settings-panel"><h2>Seu espaço pessoal</h2><p>Esta é uma prévia da plataforma. As contas privadas serão configuradas na próxima etapa.</p><label>Nome da plataforma<input value="Nova Money (nome provisório)" readOnly/></label><label>Moeda<input value="Real brasileiro — BRL" readOnly/></label><div className="info-box"><ShieldCheck size={20}/><span>Não insira informações financeiras sensíveis na demonstração.</span></div></article>}
      {screen === 'overview' && <div className="insight-banner"><span className="insight-icon"><Sparkles size={21}/></span><div><strong>Pequenos passos hoje. Grandes conquistas amanhã.</strong><p>Organizar suas finanças é o primeiro passo para realizar seus sonhos.</p></div><Link to="/metas">Explore suas metas <ArrowRight size={16}/></Link></div>}
      <footer className="main-footer"><span>Feito para uma vida financeira mais leve.</span><span>nova money<span className="brand-dot">.</span> <span className="footer-year">© 2026</span></span></footer>
      </main></div>
    <AccountDialog open={account} onClose={() => setAccount(false)}/>
    <Dialog open={modal !== null} onOpenChange={open => { if(!open) setModal(null); }}><DialogContent><DialogTitle>{modal === 'transaction' ? 'Nova transação' : modal === 'notice' ? 'Suas notificações' : 'Bem-vinda à Nova Money'}</DialogTitle><DialogDescription>{modal === 'transaction' ? 'Experimente organizar uma receita ou despesa. Este lançamento não será salvo ao sair.' : modal === 'notice' ? 'Você está explorando uma conta de demonstração.' : 'Uma plataforma para trazer clareza às finanças de pessoas e famílias. Nome e dados desta prévia são ilustrativos.'}</DialogDescription>{modal === 'transaction' ? <form className="transaction-form" onSubmit={e => {e.preventDefault();const data = new FormData(e.currentTarget);const amount = Number(data.get('amount'));const name = String(data.get('name') ?? '').trim();if(!Number.isFinite(amount) || amount <= 0 || !name) return;setTransactions(ts => [{id:Date.now(),name,amount:type === 'income' ? amount : -amount,category:type === 'income' ? 'Receita' : 'Outros',date:'30 dez, 2026',icon:type === 'income' ? Wallet : ShoppingBag,tone:type === 'income' ? 'green' : 'purple'},...ts]);setModal(null);}}><label>Descrição<input name="name" required placeholder="Ex.: Compras do mês" maxLength={80}/></label><label>Tipo<Select value={type} onValueChange={setType}><SelectTrigger aria-label="Tipo de transação"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="expense">Despesa</SelectItem><SelectItem value="income">Receita</SelectItem></SelectContent></Select></label><label>Valor (R$)<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0,00"/></label><button className="primary-button" type="submit"><Check size={17}/>Adicionar à demonstração</button></form> : <div className="info-box"><ShieldCheck size={21}/><span>{modal === 'notice' ? 'Tudo em dia por aqui! Quando sua conta estiver ativa, você verá seus avisos neste espaço.' : 'Explore o painel, as transações, os orçamentos e as metas. Contas privadas e vendas serão ativadas após as definições da proprietária.'}</span></div>}</DialogContent></Dialog>
  </div>;
}
function Goals({compact = false, goals}: {compact?: boolean; goals: GoalItem[]}) {
 return <article className={`panel goals-panel ${compact ? '' : 'full-goals'}`}><div className="panel-heading"><div><h2>Seus sonhos, mais perto</h2><p>Um passo de cada vez.</p></div>{compact && <Link to="/metas" className="icon-button" aria-label="Ver metas financeiras"><ArrowRight size={17}/></Link>}</div>{goals.slice(0, 3).map(g => {const Icon = g.id === 'emergencia' ? ShieldCheck : g.id === 'viagem' ? Gift : Target;const percent = g.total > 0 ? Math.min(100, Math.round((g.saved / g.total) * 100)) : 0;return <div className="goal-item" key={g.id}><div className="goal-heading"><span className={`category-icon ${g.tone}`}><Icon size={18}/></span><strong>{g.name}</strong><span>{percent}%</span></div><div className={`progress-track ${g.tone}`}><i style={{width:`${percent}%`}}/></div><div className="goal-amounts"><strong>{money(g.saved)}</strong><span>de {money(g.total)}</span></div></div>;})}<div className="goal-note"><Target size={15}/><span>Cada conquista começa com um plano.</span></div></article>;
}
