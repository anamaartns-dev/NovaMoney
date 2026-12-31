import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowRight, Bell, CalendarDays, Car, ChartNoAxesCombined, CheckCircle2, ChevronRight, CircleHelp, Crown, Eye, EyeOff, Gift, HeartPulse, House, LayoutDashboard, Link2, Lock, Menu, Moon, PiggyBank, Plus, Receipt, RefreshCw, Search, Settings, ShieldAlert, ShieldCheck, ShoppingBag, Sparkles, Sun, Target, Trash2, UserPlus, Users, Utensils, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AccountDialog, useFinanceAuth } from '@/components/finance/auth';
import { RealFinances } from '@/components/finance/real-finances';
import { ChargesPanel, isRecurringCharge } from '@/components/finance/charges';
import { supabase } from '@/integrations/supabase/client';
import { addTransaction } from '@/lib/finance.functions';
import { applyChargePaymentToCategories, type BudgetCategoryItem, type ChargeItem, type GoalItem } from '@/lib/entrepreneur';
import { adminCreateUser, adminGetLastSeen, adminListUsers, adminSetSubscription, dbAddCategory, dbAddCharge, dbAddGoal, dbDeleteCategory, dbDeleteCharge, dbDeleteGoal, dbPayCharge, dbUpdateCategory, dbUpdateChargeAmount, dbUpdateGoal, fetchUserModules, getCachedAccess, getCachedModules, seedDefaultCategoriesIfEmpty, setCachedAccess, setCachedModules, touchLastSeen, type AdminUserRow } from '@/lib/supabase-modules';

const CHECKOUT_URL = 'https://atomopay.com.br';

const nav = [
  { label: 'Visão geral', to: '/', icon: LayoutDashboard },
  { label: 'Transações', to: '/transacoes', icon: ArrowDownLeft },
  { label: 'Cobranças', to: '/cobrancas', icon: Receipt },
  { label: 'Categorias', to: '/orcamentos', icon: Wallet },
  { label: 'Metas financeiras', to: '/metas', icon: Target },
] as const;

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
type Screen = 'overview' | 'transactions' | 'budgets' | 'goals' | 'cards' | 'affiliates' | 'settings' | 'charges';

function applyDocumentTheme(nextTheme: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', nextTheme);
  if (nextTheme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function Platform({ screen = 'overview' }: { screen?: Screen }) {
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { user, loading: authLoading } = useFinanceAuth();
  const queryClient = useQueryClient();

  const initialAccess = user ? getCachedAccess(user.id) : null;
  const initialModules = user ? getCachedModules(user.id) : null;

  const [subLoading, setSubLoading] = useState(!initialAccess);
  const [hasAccess, setHasAccess] = useState(initialAccess?.hasAccess ?? false);
  const [expiredDate, setExpiredDate] = useState<string | null>(initialAccess?.expiredDate ?? null);
  const [validUntilDate, setValidUntilDate] = useState<string | null>(null);
  const [planLabel, setPlanLabel] = useState<string>('anual');
  const [isAdmin, setIsAdmin] = useState(Boolean(initialAccess?.isAdmin));
  const [adminView, setAdminView] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserDuration, setNewUserDuration] = useState<'7' | '365' | 'lifetime'>('365');
  const [creatingUser, setCreatingUser] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState('');
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [lastSeenMap, setLastSeenMap] = useState<Record<string, string>>({});

  // Estados da alteração de senha nas Configurações
  const [nextPassword, setNextPassword] = useState('');
  const [showNextPassword, setShowNextPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState('');

  const real = !adminView && Boolean(user) && (screen === 'overview' || screen === 'transactions');
  const [visible, setVisible] = useState(true);
  const [modal, setModal] = useState<'transaction' | 'notice' | 'help' | null>(null);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialSeen, setTutorialSeen] = useState(true);
  const [budgetCategories, setBudgetCategories] = useState<BudgetCategoryItem[]>(initialModules?.categories ?? []);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryLimit, setNewCategoryLimit] = useState('');
  const [charges, setCharges] = useState<ChargeItem[]>(initialModules?.charges ?? []);
  const [goals, setGoals] = useState<GoalItem[]>(initialModules?.goals ?? []);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTotal, setNewGoalTotal] = useState('');

  useEffect(() => {
    setReady(true);
    try {
      window.localStorage.removeItem('novamoney_sales_enabled');
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('novamoney:saved-credential:')) {
          window.localStorage.removeItem(key);
        }
      }
      const savedTheme = window.localStorage.getItem('novamoney:theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
        applyDocumentTheme(savedTheme);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    applyDocumentTheme(next);
    try {
      window.localStorage.setItem('novamoney:theme', next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!user?.id || !hasAccess) return;
    try {
      const seen = window.localStorage.getItem(`novamoney:tutorial-seen:${user.id}`) === 'true';
      setTutorialSeen(seen);
      if (!seen) {
        setTutorialStep(0);
        setModal('help');
      }
    } catch {
      // Ignore storage errors
    }
  }, [user?.id, hasAccess]);

  const markTutorialSeen = () => {
    setTutorialSeen(true);
    if (!user?.id) return;
    try {
      window.localStorage.setItem(`novamoney:tutorial-seen:${user.id}`, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const checkSubscription = async (uid: string, silent = false) => {
    if (!silent) setSubLoading(true);
    const { data, error } = await (supabase as any)
      .from('user_subscriptions')
.select('status, plan, expires_at')      .eq('user_id', uid)
      .maybeSingle();

    if (error || !data || data.status !== 'active') {
      setHasAccess(false);
      setIsAdmin(false);
      setExpiredDate(null);
      setValidUntilDate(null);
      setCachedAccess(uid, { hasAccess: false, isAdmin: false, expiredDate: null });
      setSubLoading(false);
      return;
    }

 

    if (data.expires_at) {
      const exp = new Date(data.expires_at);
      const formatted = exp.toLocaleDateString('pt-BR');
      if (exp.getTime() < Date.now()) {
        setHasAccess(false);
        setIsAdmin(false);
        setExpiredDate(formatted);
        setValidUntilDate(null);
        setCachedAccess(uid, { hasAccess: false, isAdmin: false, expiredDate: formatted });
        setSubLoading(false);
        return;
      }
      setValidUntilDate(formatted);
    } else {
      setValidUntilDate(null);
    }

    const adminFlag = data.plan === 'admin';
    setPlanLabel(String(data.plan ?? 'anual'));
    setHasAccess(true);
    setIsAdmin(adminFlag);
    setExpiredDate(null);
    setCachedAccess(uid, { hasAccess: true, isAdmin: adminFlag, expiredDate: null });
    setSubLoading(false);
  };

  useEffect(() => {
    if (!user?.id) {
      setHasAccess(false);
      setIsAdmin(false);
      setValidUntilDate(null);
      setSubLoading(false);
      return;
    }
    const cached = getCachedAccess(user.id);
    if (cached) {
      setHasAccess(cached.hasAccess);
      setIsAdmin(Boolean(cached.isAdmin));
      setExpiredDate(cached.expiredDate);
      setSubLoading(false);
      void checkSubscription(user.id, true);
    } else {
      void checkSubscription(user.id, false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !hasAccess) return;
    const cached = getCachedModules(user.id);
    if (cached && (cached.categories?.length ?? 0) > 0) {
      setBudgetCategories(cached.categories ?? []);
      setGoals(cached.goals ?? []);
      setCharges(cached.charges ?? []);
      return;
    }
    let active = true;
    void fetchUserModules(user.id).then(async (res) => {
      if (!active) return;
      let cats = res.categories;
      if (cats.length === 0) {
        const seeded = await seedDefaultCategoriesIfEmpty(user.id);
        if (seeded.length > 0) cats = seeded;
      }
      setBudgetCategories(cats);
      setGoals(res.goals);
      setCharges(res.charges);
    });
    return () => {
      active = false;
    };
  }, [user?.id, hasAccess]);

  useEffect(() => {
    if (!user?.id || !hasAccess) return;
    setCachedModules(user.id, {
      categories: budgetCategories,
      goals,
      charges,
      sales: [],
      expenses: [],
    });
  }, [user?.id, hasAccess, budgetCategories, goals, charges]);

  const loadAdminUsers = async () => {
    setAdminLoading(true);
    const [list, seenMap] = await Promise.all([adminListUsers(), adminGetLastSeen()]);
    setAdminUsers(list);
    if (Object.keys(seenMap).length > 0) {
      setLastSeenMap((prev) => ({ ...seenMap, ...prev }));
    }
    setAdminLoading(false);
  };

  useEffect(() => {
    if (!user?.id || !hasAccess) return;
    void touchLastSeen();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void touchLastSeen();
      }
    }, 60_000);

    const channel = supabase.channel('novamoney:presence', {
      config: { presence: { key: user.id } },
    });

    const syncPresence = () => {
      const state = channel.presenceState();
      setOnlineUserIds(Object.keys(state));
    };

    channel
      .on('presence', { event: 'sync' }, syncPresence)
      .on('presence', { event: 'leave' }, ({ key }) => {
        if (!key) return;
        setLastSeenMap((prev) => ({ ...prev, [key]: new Date().toISOString() }));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      window.clearInterval(intervalId);
      void supabase.removeChannel(channel);
    };
  }, [user?.id, hasAccess]);

  useEffect(() => {
    if (adminView && isAdmin) {
      void loadAdminUsers();
    }
  }, [adminView, isAdmin]);

  if (!authLoading && !user) {
    return (
      <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="panel" style={{ maxWidth: '440px', width: '100%', textAlign: 'center', padding: '36px 28px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '1.4rem', fontWeight: 700, marginBottom: '12px' }}>
            <span className="brand-mark"><ChartNoAxesCombined size={23} /></span>
            nova money<span className="brand-dot">.</span>
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Acesse sua conta</h1>
          <p style={{ opacity: 0.75, marginBottom: '24px' }}>
            Entre com seu e-mail e senha para acessar seu painel financeiro ou crie sua conta para começar.
          </p>
          <button className="primary-button" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setAccount(true)}>
            Entrar ou criar conta
          </button>
        </div>
        <AccountDialog open={true} onClose={() => { }} />
      </div>
    );
  }

  if (authLoading || subLoading) {
    return (
      <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ opacity: 0.7 }}>Verificando acesso da sua conta...</p>
      </div>
    );
  }

  if (user && !hasAccess) {
    const checkoutLink = `${CHECKOUT_URL}?email=${encodeURIComponent(user.email ?? '')}`;
    return (
      <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="panel" style={{ maxWidth: '480px', width: '100%', textAlign: 'center', padding: '36px 28px' }}>
          <div style={{ display: 'inline-flex', padding: '12px', borderRadius: '14px', background: 'rgba(22, 163, 74, 0.12)', color: '#16a34a', marginBottom: '16px' }}>
            <Lock size={28} />
          </div>
          <h1 style={{ fontSize: '1.55rem', marginBottom: '8px' }}>
            {expiredDate ? 'Sua assinatura anual venceu' : 'Ative seu acesso ao NovaMoney'}
          </h1>
          <p style={{ opacity: 0.78, marginBottom: '20px', lineHeight: 1.5 }}>
            {expiredDate
              ? `Seu período de 12 meses encerrou em ${expiredDate}. Todos os seus dados estão salvos e voltam exatamente de onde você parou assim que renovar.`
              : `Sua conta (${user.email}) foi criada, mas ainda não possui uma assinatura ativa.`}
          </p>

          <div style={{ padding: '16px', borderRadius: '12px', border: '1px solid rgba(128,128,128,0.2)', marginBottom: '20px' }}>
            <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>Plano Anual • Acesso completo por 12 meses</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, margin: '4px 0' }}>12x de R$ 20,00</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.65 }}>ou R$ 240,00 à vista no cartão de crédito</div>
          </div>

          <a
            href={checkoutLink}
            target="_blank"
            rel="noreferrer"
            className="primary-button"
            style={{ width: '100%', justifyContent: 'center', textDecoration: 'none', marginBottom: '12px' }}
          >
            Liberar acesso agora <ArrowRight size={17} />
          </a>

          <button
            type="button"
            className="nav-item"
            style={{ width: '100%', justifyContent: 'center', marginBottom: '8px' }}
            onClick={() => void checkSubscription(user.id, false)}
          >
            <RefreshCw size={16} /> Já paguei ou fui liberado — Atualizar acesso
          </button>

          <button
            type="button"
            className="text-link"
            style={{ fontSize: '0.85rem', opacity: 0.7 }}
            onClick={() => setAccount(true)}
          >
            Trocar de conta ({user.email})
          </button>
        </div>
        <AccountDialog open={account} onClose={() => setAccount(false)} />
      </div>
    );
  }

  const baseTitle = ({ overview: 'Visão geral', transactions: 'Transações', budgets: 'Categorias', goals: 'Metas financeiras', cards: 'Meus cartões', affiliates: 'Programa de afiliados', settings: 'Configurações', sales: 'Visão geral', charges: 'Cobranças' })[screen];
  const title = adminView ? 'Administrar acessos' : baseTitle;
  const mask = (v: number) => (visible ? money(v) : 'R$ •••••');

  const todayDay = new Date().getDate();
  const dueAlerts = charges.filter((ch) => {
    if (ch.paidAmount >= ch.totalAmount) return false;
    if (isRecurringCharge(ch.dueDate)) {
      const dayNum = Number(ch.dueDate.replace(/\D/g, '')) || 0;
      const diff = dayNum - todayDay;
      return diff <= 5;
    }
    return true;
  });

  const filteredAdminUsers = adminUsers.filter((u) =>
    `${u.email} ${u.plan} ${u.status}`.toLowerCase().includes(adminSearch.toLowerCase()),
  );

  const accessBadgeLabel = isAdmin
    ? 'Admin • Vitalício'
    : validUntilDate
      ? `Acesso até ${validUntilDate}`
      : 'Acesso vitalício';

  return (
    <div className="app-shell" data-testid={ready ? 'platform-ready' : 'platform-loading'}>
      {menu && <button className="mobile-overlay" aria-label="Fechar menu" onClick={() => setMenu(false)} />}
      <aside className={`sidebar ${menu ? 'is-open' : ''}`}>
        <Link to="/" onClick={() => setAdminView(false)} activeProps={{ className: 'route-current' }} className="brand">
          <span className="brand-mark"><ChartNoAxesCombined size={23} /></span>
          nova money<span className="brand-dot">.</span>
        </Link>
        <div className="workspace">
          <span className="workspace-icon"><House size={17} /></span>
          <div><strong>Minhas finanças</strong><small>{isAdmin ? 'Conta Administradora' : 'Espaço pessoal'}</small></div>
        </div>
        <p className="nav-caption">PRINCIPAL</p>
        <nav aria-label="Navegação principal">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: 'route-current' }}
              onClick={() => {
                setAdminView(false);
                setMenu(false);
              }}
              className={`nav-item ${!adminView && ((screen === 'overview' && item.to === '/') || baseTitle === item.label) ? 'active' : ''}`}
            >
              <item.icon size={19} />
              {item.label}
            </Link>
          ))}

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdminView(true);
                setMenu(false);
              }}
              className={`nav-item ${adminView ? 'active' : ''}`}
              style={{ marginTop: '8px', borderTop: '1px solid rgba(128,128,128,0.15)', paddingTop: '12px' }}
            >
              <Crown size={19} />
              Administrar acessos
            </button>
          )}
        </nav>

        <div className="sidebar-bottom">
          {!tutorialSeen && (
            <div className="upgrade-box">
              <span className="sparkle-box"><Sparkles size={19} /></span>
              <strong>Mais clareza. Mais conquistas.</strong>
              <p>Um novo jeito de cuidar do seu dinheiro começa aqui.</p>
              <button onClick={() => { setTutorialStep(0); setModal('help'); }}>Conheça a Nova Money <ArrowRight size={15} /></button>
            </div>
          )}
          <Link
            to="/configuracoes"
            activeProps={{ className: 'route-current' }}
            onClick={() => setAdminView(false)}
            className={`nav-item ${!adminView && screen === 'settings' ? 'active' : ''}`}
          >
            <Settings size={19} />Configurações
          </Link>
          <button className="nav-item" onClick={() => { setTutorialStep(0); setModal('help'); }}><CircleHelp size={19} />Central de ajuda</button>
          <div className="sidebar-footer"><ShieldCheck size={14} /><span>Seu dinheiro, sob seu controle.</span></div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button className="mobile-menu icon-button" aria-label="Abrir menu" onClick={() => setMenu(true)}><Menu size={22} /></button>
            <span>Meu espaço</span>
            <ChevronRight size={14} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="demo-badge">
              <span />
              {accessBadgeLabel}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button className="notification icon-button" aria-label="Notificações" onClick={() => setModal('notice')}>
              <Bell size={19} />
              {dueAlerts.length > 0 && <i />}
            </button>
            <span className="topbar-divider" />
            <button className="profile" onClick={() => setAccount(true)} aria-label="Acessar minha conta">
              <span className="avatar">{(user?.email ?? '?').slice(0, 2).toUpperCase()}</span>
              <div>
                <strong>{isAdmin ? 'Administradora' : 'Minha conta'}</strong>
                <small>{user?.email}</small>
              </div>
            </button>
          </div>
        </header>

        <main>
          <div className="welcome-row">
            <div>
              <div className="eyebrow">{adminView ? 'PAINEL DE CONTROLE DA DONA' : 'SEU DINHEIRO, COM MAIS PROPÓSITO'}</div>
              <h1>{adminView ? 'Gerenciar assinantes e acessos' : screen === 'overview' ? <>Olá <span className="wave">✦</span></> : title}</h1>
              <p>
                {adminView
                  ? 'Crie novos acessos com e-mail e senha, libere testes ou bloqueie qualquer usuário com 1 clique.'
                  : screen === 'overview'
                    ? 'Vamos cuidar do seu presente e planejar o seu futuro.'
                    : 'Organização simples para uma vida financeira mais tranquila.'}
              </p>
            </div>
            {adminView && (
              <button type="button" className="secondary-button" onClick={() => void loadAdminUsers()}>
                <RefreshCw size={16} /> Atualizar lista
              </button>
            )}
          </div>

          {adminView && isAdmin ? (
            <>
              <article className="panel" style={{ marginBottom: '18px' }}>
                <div className="panel-heading">
                  <div>
                    <h2>Adicionar novo acesso</h2>
                    <p>Crie a conta do cliente ou convidado com e-mail, senha inicial e prazo de acesso já liberado.</p>
                  </div>
                </div>

                <form
                  className="transaction-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setCreatingUser(true);
                    setAdminFeedback('');
                    const days = newUserDuration === 'lifetime' ? null : Number(newUserDuration);
                    const planName =
                      newUserDuration === '7' ? 'teste' : newUserDuration === '365' ? 'anual' : 'cortesia';
                    const res = await adminCreateUser(newUserEmail, newUserPassword, planName, days);
                    setCreatingUser(false);
                    if (!res.ok) {
                      setAdminFeedback(res.error ?? 'Erro ao criar usuário.');
                      return;
                    }
                    setAdminFeedback(`Acesso criado e liberado para ${newUserEmail}!`);
                    setNewUserEmail('');
                    setNewUserPassword('');
                    await loadAdminUsers();
                  }}
                >
                  <label>
                    E-mail do cliente
                    <input
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="cliente@email.com"
                    />
                  </label>
                  <label>
                    Senha inicial (mín. 6 caracteres)
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="Ex.: NovaMoney123"
                    />
                  </label>
                  <label>
                    Tempo de acesso
                    <select
                      value={newUserDuration}
                      onChange={(e) => setNewUserDuration(e.target.value as '7' | '365' | 'lifetime')}
                    >
                      <option value="365">1 Ano (365 dias)</option>
                      <option value="7">Teste (7 dias)</option>
                      <option value="lifetime">Vitalício (Sem vencimento)</option>
                    </select>
                  </label>
                  <button type="submit" className="primary-button" disabled={creatingUser}>
                    <UserPlus size={16} />
                    {creatingUser ? 'Criando...' : 'Criar e liberar'}
                  </button>
                </form>

                {adminFeedback && (
                  <div className="info-box" style={{ marginTop: '12px' }}>
                    <ShieldCheck size={18} />
                    <span>{adminFeedback}</span>
                  </div>
                )}
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Usuários cadastrados ({adminUsers.length})</h2>
                    <p>Ativos agora: {adminUsers.filter((u) => u.status === 'active').length} • Bloqueados/Inativos: {adminUsers.filter((u) => u.status !== 'active').length}</p>
                  </div>
                </div>

                <label className="search-field" style={{ marginBottom: '16px' }}>
                  <Search size={17} />
                  <input
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Buscar por e-mail, plano ou status..."
                    aria-label="Buscar usuários"
                  />
                </label>

                {adminLoading ? (
                  <p className="empty-state">Carregando lista de usuários...</p>
                ) : filteredAdminUsers.length > 0 ? (
                  <div className="budget-list">
                    {filteredAdminUsers.map((u) => {
                      const isSelf = u.user_id === user?.id;
                      const isExpired = u.expires_at ? new Date(u.expires_at).getTime() < Date.now() : false;
                      const isCurrentlyActive = u.status === 'active' && !isExpired;
                      const isOnline = isSelf || onlineUserIds.includes(u.user_id);
                      const lastSeenIso = lastSeenMap[u.user_id] ?? u.last_sign_in_at ?? null;
                      const lastSeenText = lastSeenIso
                        ? new Date(lastSeenIso).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : null;

                      return (
                        <div className="budget-row category-budget-row" key={u.user_id}>
                          <span className={`category-icon ${isCurrentlyActive ? 'green' : 'orange'}`}>
                            <Users size={20} />
                          </span>
                          <div className="category-budget-main">
                            <div className="charge-title-row">
                              <strong>{u.email}</strong>
                              {isSelf && <span className="charge-link-badge">Você (Admin)</span>}
                              {isOnline ? (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    fontSize: '0.75rem',
                                    color: '#16a34a',
                                    fontWeight: 500,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: '7px',
                                      height: '7px',
                                      borderRadius: '50%',
                                      background: '#16a34a',
                                      display: 'inline-block',
                                    }}
                                  />
                                  Online agora
                                </span>
                              ) : lastSeenText ? (
                                <span style={{ fontSize: '0.74rem', opacity: 0.65 }}>
                                  Online pela última vez em {lastSeenText}
                                </span>
                              ) : null}
                            </div>
                            <small>
                              Plano: <strong>{u.plan}</strong> • Cadastro: {new Date(u.created_at).toLocaleDateString('pt-BR')} •{' '}
                              {u.expires_at
                                ? `Vence em: ${new Date(u.expires_at).toLocaleDateString('pt-BR')}`
                                : isCurrentlyActive
                                  ? 'Sem vencimento (Vitalício)'
                                  : 'Sem acesso ativo'}
                            </small>
                          </div>

                          <div className="charge-actions" style={{ flexWrap: 'wrap', gap: '8px' }}>
                            <span className={`status-pill ${isCurrentlyActive ? 'paid' : 'pending'}`}>
                              {isCurrentlyActive ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}
                              {isCurrentlyActive ? 'Liberado' : isExpired ? 'Vencido' : 'Bloqueado'}
                            </span>

                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  className="secondary-button"
                                  onClick={async () => {
                                    await adminSetSubscription(u.user_id, 'active', 'teste', 7);
                                    await loadAdminUsers();
                                  }}
                                >
                                  +7 dias (Teste)
                                </button>
                                <button
                                  type="button"
                                  className="secondary-button"
                                  onClick={async () => {
                                    await adminSetSubscription(u.user_id, 'active', 'anual', 365);
                                    await loadAdminUsers();
                                  }}
                                >
                                  +1 ano
                                </button>
                                <button
                                  type="button"
                                  className="secondary-button"
                                  onClick={async () => {
                                    await adminSetSubscription(u.user_id, 'active', 'cortesia', null);
                                    await loadAdminUsers();
                                  }}
                                >
                                  Vitalício
                                </button>
                                {isCurrentlyActive && (
                                  <button
                                    type="button"
                                    className="icon-button category-delete-btn"
                                    title="Bloquear acesso desta pessoa"
                                    aria-label={`Bloquear ${u.email}`}
                                    onClick={async () => {
                                      await adminSetSubscription(u.user_id, 'inactive', u.plan, null);
                                      await loadAdminUsers();
                                    }}
                                  >
                                    <Lock size={17} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="empty-state">Nenhum usuário encontrado.</p>
                )}
              </article>
            </>
          ) : (
            <>
              {real && user && (
                <RealFinances
                  key={user.id}
                  userId={user.id}
                  mode={screen === 'transactions' ? 'transactions' : 'overview'}
                  categories={budgetCategories}
                  goals={goals}
                  charges={charges}
                />
              )}

              {!real && screen !== 'settings' && (
                <div className="period-row">
                  <span className="period-hint">Saldos contínuos salvos na sua conta</span>
                  <button className="hide-values" onClick={() => setVisible((v) => !v)}>
                    {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                    <span>{visible ? 'Ocultar valores' : 'Mostrar valores'}</span>
                  </button>
                </div>
              )}

              {screen === 'goals' && (
                <article className="panel">
                  <div className="panel-heading">
                    <div><h2>Metas financeiras</h2><p>Defina os valores das suas metas, acompanhe o progresso e remova quando quiser.</p></div>
                    <span className="subtle-pill">Total guardado: {mask(goals.reduce((acc, g) => acc + g.saved, 0))}</span>
                  </div>
                  <form
                    className="category-add-bar"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const name = newGoalName.trim();
                      const total = Math.max(0, Number(newGoalTotal) || 0);
                      if (!name) return;
                      setNewGoalName('');
                      setNewGoalTotal('');
                      const created = await dbAddGoal(name, total);
                      if (created) setGoals((prev) => [...prev, created]);
                    }}
                  >
                    <input value={newGoalName} onChange={(e) => setNewGoalName(e.target.value)} placeholder="Nova meta (ex.: Reserva, Carro, Viagem)" maxLength={40} aria-label="Nome da nova meta" />
                    <input type="number" min="0" step="50" value={newGoalTotal} onChange={(e) => setNewGoalTotal(e.target.value)} placeholder="Valor da meta (R$)" aria-label="Valor da nova meta" />
                    <button type="submit" className="primary-button"><Plus size={16} />Adicionar</button>
                  </form>
                  <div className="budget-list">
                    {goals.length > 0 ? (
                      goals.map((g) => {
                        const Icon = g.id === 'emergencia' ? ShieldCheck : g.id === 'viagem' ? Gift : Target;
                        const pct = g.total > 0 ? Math.min(100, Math.round((g.saved / g.total) * 100)) : 0;
                        return (
                          <div className="budget-row category-budget-row" key={g.id}>
                            <span className={`category-icon ${g.tone}`}><Icon size={20} /></span>
                            <div className="category-budget-main">
                              <strong>{g.name}</strong>
                              <div className={`progress-track ${g.tone}`}><i style={{ width: `${pct}%` }} /></div>
                              <small>{pct}% concluído</small>
                            </div>
                            <div className="category-value-inputs">
                              <label>
                                <span>Guardado (R$)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="50"
                                  value={g.saved}
                                  onChange={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    setGoals((prev) => prev.map((item) => (item.id === g.id ? { ...item, saved: val } : item)));
                                    void dbUpdateGoal(g.id, val, g.total);
                                  }}
                                />
                              </label>
                              <label>
                                <span>Valor da meta (R$)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="50"
                                  value={g.total}
                                  onChange={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    setGoals((prev) => prev.map((item) => (item.id === g.id ? { ...item, total: val } : item)));
                                    void dbUpdateGoal(g.id, g.saved, val);
                                  }}
                                />
                              </label>
                            </div>
                            <button
                              type="button"
                              className="icon-button category-delete-btn"
                              aria-label={`Excluir meta ${g.name}`}
                              onClick={() => {
                                setGoals((prev) => prev.filter((item) => item.id !== g.id));
                                void dbDeleteGoal(g.id);
                              }}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state">
                        <p>Nenhuma meta cadastrada ainda. Crie sua primeira meta acima!</p>
                      </div>
                    )}
                  </div>
                </article>
              )}

              {screen === 'budgets' && (
                <article className="panel">
                  <div className="panel-heading">
                    <div><h2>Categorias de gastos</h2><p>Defina o valor guardado em cada categoria e vincule com suas cobranças quando precisar.</p></div>
                    <span className="subtle-pill">Total guardado: {mask(budgetCategories.reduce((acc, c) => acc + c.limit, 0))}</span>
                  </div>
                  <form
                    className="category-add-bar"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const name = newCategoryName.trim();
                      const limit = Math.max(0, Number(newCategoryLimit) || 0);
                      if (!name) return;
                      setNewCategoryName('');
                      setNewCategoryLimit('');
                      const created = await dbAddCategory(name, limit);
                      if (created) setBudgetCategories((prev) => [...prev, created]);
                    }}
                  >
                    <input value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Nova categoria (ex.: Curso, Educação)" maxLength={40} aria-label="Nome da nova categoria" />
                    <input type="number" min="0" step="10" value={newCategoryLimit} onChange={(e) => setNewCategoryLimit(e.target.value)} placeholder="Valor guardado (R$)" aria-label="Valor guardado da nova categoria" />
                    <button type="submit" className="primary-button"><Plus size={16} />Adicionar</button>
                  </form>
                  <div className="budget-list">
                    {budgetCategories.length > 0 ? (
                      budgetCategories.map((c) => {
                        const lower = c.name.toLowerCase();
                        const Icon = lower.includes('moradia') ? House : lower.includes('aliment') ? Utensils : lower.includes('transport') ? Car : lower.includes('saúde') || lower.includes('saude') ? HeartPulse : lower.includes('lazer') ? ShoppingBag : lower.includes('anua') ? CalendarDays : lower.includes('reserv') ? PiggyBank : Wallet;
                        const pct = c.limit > 0 ? Math.min(100, Math.round((c.spent / c.limit) * 100)) : 0;
                        const linkedCharges = charges.filter((ch) => ch.categoryId === c.id && ch.totalAmount > ch.paidAmount);
                        return (
                          <div className="budget-row category-budget-row" key={c.id}>
                            <span className={`category-icon ${c.tone}`}><Icon size={20} /></span>
                            <div className="category-budget-main">
                              <div className="charge-title-row">
                                <strong>{c.name}</strong>
                                {linkedCharges.length > 0 && <span className="charge-link-badge"><Link2 size={11} />Cobrança: {linkedCharges[0]?.title}</span>}
                              </div>
                              <div className={`progress-track ${c.tone}`}><i style={{ width: `${pct}%` }} /></div>
                              <small>{pct}% utilizado</small>
                            </div>
                            <div className="category-value-inputs">
                              <label>
                                <span>Gasto (R$)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="10"
                                  value={c.spent}
                                  onChange={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    setBudgetCategories((prev) => prev.map((item) => (item.id === c.id ? { ...item, spent: val } : item)));
                                    void dbUpdateCategory(c.id, val, c.limit);
                                  }}
                                />
                              </label>
                              <label>
                                <span>Valor guardado (R$)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="10"
                                  value={c.limit}
                                  onChange={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    setBudgetCategories((prev) => prev.map((item) => (item.id === c.id ? { ...item, limit: val } : item)));
                                    void dbUpdateCategory(c.id, c.spent, val);
                                  }}
                                />
                              </label>
                            </div>
                            <button
                              type="button"
                              className="icon-button category-delete-btn"
                              aria-label={`Excluir categoria ${c.name}`}
                              onClick={() => {
                                setBudgetCategories((prev) => prev.filter((item) => item.id !== c.id));
                                void dbDeleteCategory(c.id);
                              }}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state">
                        <p>Nenhuma categoria cadastrada ainda. Adicione acima ou crie as sugeridas:</p>
                        <button
                          type="button"
                          className="secondary-button"
                          style={{ marginTop: '10px' }}
                          onClick={async () => {
                            if (!user?.id) return;
                            window.localStorage.removeItem(`novamoney:seeded-cats:${user.id}`);
                            const seeded = await seedDefaultCategoriesIfEmpty(user.id);
                            if (seeded.length > 0) setBudgetCategories(seeded);
                          }}
                        >
                          <Plus size={15} /> Criar categorias padrão (Moradia, Saúde, Educação...)
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )}

              {screen === 'charges' && (
                <ChargesPanel
                  charges={charges}
                  categories={budgetCategories}
                  visible={visible}
                  onAddCharge={async (newCharge) => {
                    const created = await dbAddCharge(newCharge);
                    if (created) setCharges((prev) => [created, ...prev]);
                  }}
                  onUpdateChargeAmount={(chargeId, newTotal) => {
                    setCharges((prev) =>
                      prev.map((ch) =>
                        ch.id === chargeId ? { ...ch, totalAmount: newTotal, paidAmount: 0 } : ch,
                      ),
                    );
                    void dbUpdateChargeAmount(chargeId, newTotal);
                  }}
                  onPayCharge={async (chargeId, amount) => {
                    const target = charges.find((ch) => ch.id === chargeId);
                    if (!target) return;
                    const nextPaid = Math.min(target.totalAmount, target.paidAmount + amount);
                    const finished = nextPaid >= target.totalAmount;
                    const recurring = isRecurringCharge(target.dueDate);

                    if (finished && recurring) {
                      setCharges((prev) =>
                        prev.map((ch) => (ch.id === chargeId ? { ...ch, paidAmount: 0 } : ch)),
                      );
                      void dbPayCharge(chargeId, 0);
                    } else {
                      setCharges((prev) =>
                        prev.map((ch) => (ch.id === chargeId ? { ...ch, paidAmount: nextPaid } : ch)),
                      );
                      void dbPayCharge(chargeId, nextPaid);
                    }

                    try {
                      await addTransaction({
                        data: {
                          description: `Pagamento: ${target.title}`,
                          amount,
                          kind: 'expense',
                          occurredOn: new Date().toLocaleDateString('en-CA'),
                        },
                      });
                      if (user?.id) {
                        void queryClient.invalidateQueries({ queryKey: ['finances', user.id] });
                        void queryClient.invalidateQueries({ queryKey: ['finances-history', user.id] });
                      }
                    } catch {
                      // Ignore transaction log failure
                    }

                    if (target.categoryId) {
                      const updatedCats = applyChargePaymentToCategories(budgetCategories, target.categoryId, amount);
                      setBudgetCategories(updatedCats);
                      const changedCat = updatedCats.find((c) => c.id === target.categoryId);
                      if (changedCat) void dbUpdateCategory(changedCat.id, changedCat.spent, changedCat.limit);
                    }
                  }}
                  onDeleteCharge={(chargeId) => {
                    setCharges((prev) => prev.filter((ch) => ch.id !== chargeId));
                    void dbDeleteCharge(chargeId);
                  }}
                />
              )}

              {screen === 'settings' && (
                <div style={{ display: 'grid', gap: '18px' }}>
                  <article className="panel settings-panel">
                    <h2>Suas credenciais e assinatura</h2>
                    <p>Consulte seu e-mail, senha de acesso e o prazo da sua assinatura Nova Money.</p>

                    <label>
                      E-mail de acesso
                      <input value={user?.email ?? ''} readOnly />
                    </label>

                    <label>
                      Plano atual
                      <input
                        value={
                          isAdmin
                            ? 'Administradora'
                            : planLabel === 'teste'
                              ? 'Período de teste'
                              : planLabel === 'cortesia'
                                ? 'Acesso Cortesia'
                                : 'Plano Anual'
                        }
                        readOnly
                      />
                    </label>

                    <label>
                      Status e vencimento do acesso
                      <input value={accessBadgeLabel} readOnly />
                    </label>
                  </article>

                  <article className="panel settings-panel">
                    <h2>Alterar senha</h2>
                    <p>Defina uma nova senha de acesso quando quiser (mínimo de 6 caracteres).</p>
                    <form
                      className="transaction-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (nextPassword.length < 6) return;
                        setSavingPassword(true);
                        setPasswordFeedback('');
                        const { error } = await supabase.auth.updateUser({ password: nextPassword });
                        setSavingPassword(false);
                        if (error) {
                          setPasswordFeedback(error.message || 'Não foi possível atualizar a senha.');
                          return;
                        }
                        setNextPassword('');
                        setPasswordFeedback('Senha atualizada com sucesso!');
                      }}
                    >
                      <label>
                        Nova senha
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                          <input
                            type={showNextPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={nextPassword}
                            onChange={(e) => setNextPassword(e.target.value)}
                            placeholder="Digite a nova senha"
                            style={{ width: '100%', paddingRight: '42px' }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowNextPassword((v) => !v)}
                            aria-label={showNextPassword ? 'Ocultar senha' : 'Ver senha'}
                            title={showNextPassword ? 'Ocultar senha' : 'Ver senha'}
                            style={{
                              position: 'absolute',
                              right: '10px',
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              color: 'inherit',
                              opacity: 0.7,
                            }}
                          >
                            {showNextPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </label>
                      <button type="submit" className="primary-button" disabled={savingPassword}>
                        <Lock size={16} />
                        {savingPassword ? 'Salvando...' : 'Atualizar senha'}
                      </button>
                    </form>
                    {passwordFeedback && (
                      <div className="info-box" style={{ marginTop: '12px' }}>
                        <ShieldCheck size={18} />
                        <span>{passwordFeedback}</span>
                      </div>
                    )}
                  </article>
                </div>
              )}

              {screen === 'overview' && (
                <div className="insight-banner">
                  <span className="insight-icon"><Sparkles size={21} /></span>
                  <div><strong>Pequenos passos hoje. Grandes conquistas amanhã.</strong><p>Organizar suas finanças é o primeiro passo para realizar seus sonhos.</p></div>
                  <Link to="/metas">Explore suas metas <ArrowRight size={16} /></Link>
                </div>
              )}
            </>
          )}

          <footer className="main-footer">
            <span>Feito para uma vida financeira mais leve.</span>
            <span>nova money<span className="brand-dot">.</span> <span className="footer-year">© {new Date().getFullYear()}</span></span>
          </footer>
        </main>
      </div>

      <AccountDialog open={account} onClose={() => setAccount(false)} />
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) {
            if (modal === 'help') markTutorialSeen();
            setModal(null);
          }
        }}
      >
        <DialogContent>
          {modal === 'notice' ? (
            <>
              <DialogTitle>Suas notificações ({dueAlerts.length})</DialogTitle>
              <DialogDescription>
                {dueAlerts.length > 0
                  ? 'Acompanhe suas cobranças e contas recorrentes próximas do vencimento.'
                  : 'Tudo em dia por aqui.'}
              </DialogDescription>
              {dueAlerts.length > 0 ? (
                <div className="budget-list" style={{ marginTop: '10px' }}>
                  {dueAlerts.map((ch) => (
                    <div className="info-box" key={ch.id} style={{ justifyContent: 'space-between' }}>
                      <span>
                        <strong>{ch.title}</strong> • {ch.dueDate}
                      </span>
                      <strong>{mask(Math.max(0, ch.totalAmount - ch.paidAmount))}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="info-box"><ShieldCheck size={21} /><span>Você não tem cobranças vencendo agora.</span></div>
              )}
            </>
          ) : (
            (() => {
              const steps = [
                {
                  title: '1. Comece pelas Transações',
                  desc: 'Registre suas receitas (salário, entradas) e despesas do mês para definir o seu saldo disponível.',
                },
                {
                  title: '2. Separe nas Categorias e Metas',
                  desc: 'Defina quanto deseja guardar em cada categoria ou meta. Esse valor é separado automaticamente do seu saldo livre.',
                },
                {
                  title: '3. Controle suas Cobranças',
                  desc: 'Cadastre contas recorrentes todo mês ou únicas, vincule a uma categoria e abata direto do valor guardado.',
                },
                {
                  title: '4. Acompanhe na Visão Geral',
                  desc: 'Veja seu fluxo de caixa de 6 meses, despesas por categoria, valor guardado por categoria e metas em tempo real.',
                },
              ];
              const current = steps[tutorialStep] ?? steps[0]!;
              const isLast = tutorialStep >= steps.length - 1;

              return (
                <>
                  <DialogTitle>{current.title}</DialogTitle>
                  <DialogDescription>Guia rápido • Passo {tutorialStep + 1} de {steps.length}</DialogDescription>
                  <div className="info-box" style={{ margin: '12px 0' }}>
                    <Sparkles size={21} />
                    <span>{current.desc}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={tutorialStep === 0}
                      onClick={() => setTutorialStep((s) => Math.max(0, s - 1))}
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => {
                        if (isLast) {
                          markTutorialSeen();
                          setModal(null);
                        } else {
                          setTutorialStep((s) => s + 1);
                        }
                      }}
                    >
                      {isLast ? 'Concluir tutorial' : 'Próximo'}
                    </button>
                  </div>
                </>
              );
            })()
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
