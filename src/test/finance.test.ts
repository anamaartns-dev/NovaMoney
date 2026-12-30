import { describe,it,expect } from 'vitest';
import { transactionInput,toCents,signedAmount } from '@/lib/finance';
describe('Organização financeira',()=>{
 it('receitas aumentam o saldo e despesas reduzem o saldo',()=>{expect(signedAmount(10000,'income')).toBe(100);expect(signedAmount(10000,'expense')).toBe(-100);});
 it('mantém centavos do real brasileiro',()=>{expect(toCents(348.90)).toBe(34890);});
 it('exige descrição e valor positivo para um lançamento',()=>{const valid={description:'Mercado',amount:50,kind:'expense',occurredOn:'2026-12-30'};expect(transactionInput.safeParse(valid).success).toBe(true);expect(transactionInput.safeParse({...valid,amount:0}).success).toBe(false);expect(transactionInput.safeParse({...valid,description:'  '}).success).toBe(false);});
});
