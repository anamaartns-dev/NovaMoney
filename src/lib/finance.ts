import { z } from 'zod';
export const transactionInput = z.object({description:z.string().trim().min(1).max(80),amount:z.number().finite().positive().max(1000000000),kind:z.enum(['income','expense']),occurredOn:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)), 'Data inválida')});
export const toCents = (amount:number) => Math.round(amount*100);
export function signedAmount(cents:number,kind:string) { return (kind === 'income' ? 1 : -1)*cents/100; }
