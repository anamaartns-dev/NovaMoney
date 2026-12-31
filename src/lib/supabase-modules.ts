import { supabase } from '@/integrations/supabase/client';
import type {
    BudgetCategoryItem,
    BusinessExpense,
    ChargeItem,
    GoalItem,
    PaymentChannel,
    SaleRecord,
    SaleStatus,
} from '@/lib/entrepreneur';

const db = supabase as any;
const MODULES_CACHE_KEY = 'novamoney:modules-cache:';
const ACCESS_CACHE_KEY = 'novamoney:access-cache:';

export function getCachedModules(userId: string) {
    try {
        const raw = window.sessionStorage.getItem(MODULES_CACHE_KEY + userId);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function setCachedModules(userId: string, payload: unknown) {
    try {
        window.sessionStorage.setItem(MODULES_CACHE_KEY + userId, JSON.stringify(payload));
    } catch {
        // Ignore storage errors
    }
}

export function getCachedAccess(userId: string): { hasAccess: boolean; isAdmin?: boolean; expiredDate: string | null } | null {
    try {
        const raw = window.sessionStorage.getItem(ACCESS_CACHE_KEY + userId);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function setCachedAccess(userId: string, payload: { hasAccess: boolean; isAdmin?: boolean; expiredDate: string | null }) {
    try {
        window.sessionStorage.setItem(ACCESS_CACHE_KEY + userId, JSON.stringify(payload));
    } catch {
        // Ignore storage errors
    }
}

export async function fetchUserModules(userId: string) {
    const [catsRes, goalsRes, chargesRes, salesRes, expRes] = await Promise.all([
        db.from('budget_categories').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
        db.from('financial_goals').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
        db.from('financial_charges').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        db.from('sales_records').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        db.from('business_expenses').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    const categories: BudgetCategoryItem[] = ((catsRes.data as any[]) ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        spent: Number(row.spent ?? 0),
        limit: Number(row.limit ?? 0),
        tone: (row.tone as BudgetCategoryItem['tone']) || 'green',
    }));

    const goals: GoalItem[] = ((goalsRes.data as any[]) ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        saved: Number(row.saved ?? 0),
        total: Number(row.total ?? 0),
        tone: (row.tone as GoalItem['tone']) || 'green',
    }));

    const charges: ChargeItem[] = ((chargesRes.data as any[]) ?? []).map((row) => ({
        id: String(row.id),
        title: String(row.title),
        totalAmount: Number(row.total_amount ?? 0),
        paidAmount: Number(row.paid_amount ?? 0),
        categoryId: row.category_id ? String(row.category_id) : null,
        dueDate: String(row.due_date ?? 'Mensal'),
    }));

    const sales: (SaleRecord & { dbId?: string })[] = ((salesRes.data as any[]) ?? []).map((row, index) => ({
        id: index + 1,
        dbId: String(row.id),
        product: String(row.product),
        customer: String(row.customer ?? 'Cliente avulso'),
        channel: (row.channel as PaymentChannel) || 'Pix',
        status: (row.status as SaleStatus) || 'paid',
        amount: Number(row.amount ?? 0),
        date: String(row.sale_date ?? 'Hoje'),
        isSample: false,
    }));

    const expenses: (BusinessExpense & { dbId?: string })[] = ((expRes.data as any[]) ?? []).map((row, index) => ({
        id: index + 1,
        dbId: String(row.id),
        description: String(row.description),
        category: String(row.category ?? 'Operação'),
        status: (row.status as SaleStatus) || 'pending',
        amount: Number(row.amount ?? 0),
        dueDate: String(row.due_date ?? 'Hoje'),
        isSample: false,
    }));

    const result = { categories, goals, charges, sales, expenses };
    setCachedModules(userId, result);
    return result;
}

export async function dbAddCategory(name: string, limit: number): Promise<BudgetCategoryItem | null> {
    const { data, error } = await db
        .from('budget_categories')
        .insert({ name, spent: 0, limit, tone: 'green' })
        .select()
        .single();
    if (error || !data) return null;
    return { id: String(data.id), name: String(data.name), spent: Number(data.spent), limit: Number(data.limit), tone: 'green' };
}

export async function dbUpdateCategory(id: string, spent: number, limit: number) {
    await db.from('budget_categories').update({ spent, limit }).eq('id', id);
}

export async function dbDeleteCategory(id: string) {
    await db.from('budget_categories').delete().eq('id', id);
}

export async function dbAddGoal(name: string, total: number): Promise<GoalItem | null> {
    const { data, error } = await db
        .from('financial_goals')
        .insert({ name, saved: 0, total, tone: 'green' })
        .select()
        .single();
    if (error || !data) return null;
    return { id: String(data.id), name: String(data.name), saved: Number(data.saved), total: Number(data.total), tone: 'green' };
}

export async function dbUpdateGoal(id: string, saved: number, total: number) {
    await db.from('financial_goals').update({ saved, total }).eq('id', id);
}

export async function dbDeleteGoal(id: string) {
    await db.from('financial_goals').delete().eq('id', id);
}

export async function dbAddCharge(charge: Omit<ChargeItem, 'id'>): Promise<ChargeItem | null> {
    const { data, error } = await db
        .from('financial_charges')
        .insert({
            title: charge.title,
            total_amount: charge.totalAmount,
            paid_amount: charge.paidAmount,
            category_id: charge.categoryId,
            due_date: charge.dueDate,
        })
        .select()
        .single();
    if (error || !data) return null;
    return {
        id: String(data.id),
        title: String(data.title),
        totalAmount: Number(data.total_amount),
        paidAmount: Number(data.paid_amount),
        categoryId: data.category_id ? String(data.category_id) : null,
        dueDate: String(data.due_date),
    };
}

export async function dbPayCharge(id: string, paidAmount: number) {
    await db.from('financial_charges').update({ paid_amount: paidAmount }).eq('id', id);
}

export async function dbUpdateChargeAmount(id: string, totalAmount: number) {
    await db.from('financial_charges').update({ total_amount: totalAmount, paid_amount: 0 }).eq('id', id);
}

export async function dbDeleteCharge(id: string) {
    await db.from('financial_charges').delete().eq('id', id);
}

export async function dbAddSale(sale: Omit<SaleRecord, 'id' | 'date'>) {
    await db.from('sales_records').insert({
        product: sale.product,
        customer: sale.customer,
        channel: sale.channel,
        status: sale.status,
        amount: sale.amount,
        sale_date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
    });
}

export async function dbAddBusinessExpense(expense: Omit<BusinessExpense, 'id' | 'dueDate'>) {
    await db.from('business_expenses').insert({
        description: expense.description,
        category: expense.category,
        status: expense.status,
        amount: expense.amount,
        due_date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
    });
}

export async function dbToggleBusinessExpense(dbId: string, nextStatus: SaleStatus) {
    await db.from('business_expenses').update({ status: nextStatus }).eq('id', dbId);
}

export async function dbDeleteBusinessExpense(dbId: string) {
    await db.from('business_expenses').delete().eq('id', dbId);
}

export interface AdminUserRow {
    user_id: string;
    email: string;
    created_at: string;
    status: 'active' | 'inactive' | 'past_due' | 'canceled';
    plan: string;
    expires_at: string | null;
    last_sign_in_at?: string | null;
}

export async function adminListUsers(): Promise<AdminUserRow[]> {
    const { data, error } = await db.rpc('admin_list_users');
    if (error || !data) return [];
    return data as AdminUserRow[];
}

export async function touchLastSeen() {
    try {
        await db.rpc('touch_last_seen');
    } catch {
        // Ignore if RPC is not deployed yet
    }
}

export async function adminGetLastSeen(): Promise<Record<string, string>> {
    try {
        const { data, error } = await db.rpc('admin_get_last_seen');
        if (error || !Array.isArray(data)) return {};
        const map: Record<string, string> = {};
        for (const row of data as { user_id?: string; last_seen_at?: string | null }[]) {
            if (row.user_id && row.last_seen_at) {
                map[row.user_id] = row.last_seen_at;
            }
        }
        return map;
    } catch {
        return {};
    }
}

export async function adminSetSubscription(
    targetUserId: string,
    newStatus: 'active' | 'inactive',
    newPlan: string,
    daysValid: number | null,
) {
    await db.rpc('admin_set_subscription', {
        target_user_id: targetUserId,
        new_status: newStatus,
        new_plan: newPlan,
        days_valid: daysValid,
    });
}

export async function adminCreateUser(
    email: string,
    password: string,
    plan: string,
    daysValid: number | null,
): Promise<{ ok: boolean; error?: string }> {
    const { error } = await db.rpc('admin_create_user', {
        new_email: email,
        new_password: password,
        new_plan: plan,
        days_valid: daysValid,
    });
    if (error) {
        return { ok: false, error: error.message || 'Não foi possível criar o acesso.' };
    }
    return { ok: true };
}

const SUGGESTED_CATEGORIES: { name: string; tone: BudgetCategoryItem['tone'] }[] = [
    { name: 'Moradia', tone: 'green' },
    { name: 'Alimentação', tone: 'lime' },
    { name: 'Transporte', tone: 'orange' },
    { name: 'Saúde', tone: 'purple' },
    { name: 'Educação', tone: 'green' },
    { name: 'Lazer', tone: 'orange' },
    { name: 'Reserva', tone: 'purple' },
];

export async function seedDefaultCategoriesIfEmpty(userId: string): Promise<BudgetCategoryItem[]> {
    const seedFlag = `novamoney:seeded-cats:${userId}`;
    try {
        if (window.localStorage.getItem(seedFlag) === 'true') return [];
    } catch {
        // Ignore storage errors
    }

    const rows = SUGGESTED_CATEGORIES.map((c) => ({
        user_id: userId,
        name: c.name,
        spent: 0,
        limit: 0,
        tone: c.tone,
    }));

    const { data, error } = await db.from('budget_categories').insert(rows).select();
    try {
        window.localStorage.setItem(seedFlag, 'true');
    } catch {
        // Ignore storage errors
    }

    if (error || !data) return [];
    return (data as any[]).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        spent: 0,
        limit: 0,
        tone: (row.tone as BudgetCategoryItem['tone']) || 'green',
    }));
}
