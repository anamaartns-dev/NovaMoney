import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { transactionInput, toCents } from './finance';
export const getFinances = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({month:z.number().int().min(0).max(11),year:z.number().int().min(2000).max(2100),query:z.string().max(80).default('')})).handler(async ({data,context}) => {
 const start = `${data.year}-${String(data.month+1).padStart(2,'0')}-01`;
 const end = data.month === 11 ? `${data.year+1}-01-01` : `${data.year}-${String(data.month+2).padStart(2,'0')}-01`;
 let query = context.supabase.from('financial_transactions').select('id,description,category,amount_cents,kind,occurred_on').eq('user_id',context.userId).gte('occurred_on',start).lt('occurred_on',end).order('occurred_on',{ascending:false}).order('id',{ascending:false}).limit(50);
 if(data.query) query = query.ilike('description',`%${data.query.replace(/[%_]/g,'')}%`);
 const [rows,summary] = await Promise.all([query,context.supabase.rpc('finance_month_summary',{start_date:start,end_date:end})]);
 if(rows.error || summary.error) throw new Error('Não foi possível carregar seus lançamentos. Tente novamente.');
 return {rows:rows.data ?? [],income:Number(summary.data?.[0]?.income_cents ?? 0)/100,expense:Number(summary.data?.[0]?.expense_cents ?? 0)/100};
});
export const addTransaction = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(transactionInput).handler(async ({data,context}) => {
 const {error} = await context.supabase.from('financial_transactions').insert({user_id:context.userId,description:data.description,category:data.kind === 'income' ? 'Receita' : 'Outros',amount_cents:toCents(data.amount),kind:data.kind,occurred_on:data.occurredOn});
 if(error) throw new Error('Não foi possível salvar. Tente novamente.');
 return {success:true};
});

export const deleteTransaction = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async ({data,context}) => {
 const {error} = await context.supabase.from('financial_transactions').delete().eq('id',data.id).eq('user_id',context.userId);
 if(error) throw new Error('Não foi possível excluir. Tente novamente.');
 return {success:true};
});
