import { createFileRoute } from '@tanstack/react-router';
import { Platform } from '@/components/finance/platform';
export const Route = createFileRoute('/configuracoes')({
 head: () => ({meta: [{title:'Configurações — Nova Money'},{name:'description',content:'Configurações na Nova Money. Organização financeira para pessoas e famílias.'},{property:'og:title',content:'Configurações — Nova Money'},{property:'og:description',content:'Seu dinheiro, com mais propósito.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component: () => <Platform screen="settings"/>,
});
