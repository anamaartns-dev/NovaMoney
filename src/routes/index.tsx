import { createFileRoute } from '@tanstack/react-router';
import { Platform } from '@/components/finance/platform';
export const Route = createFileRoute('/')({
  head: () => ({meta: [{title:'Nova Money — Sua organização financeira'},{name:'description',content:'Organize receitas, despesas e metas em um espaço simples para pessoas e famílias.'},{property:'og:title',content:'Nova Money — Sua organização financeira'},{property:'og:description',content:'Mais clareza para seu dinheiro e seus sonhos.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component: () => <Platform/>,
});
