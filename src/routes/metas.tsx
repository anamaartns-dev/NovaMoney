import { createFileRoute } from '@tanstack/react-router';
import { Platform } from '@/components/finance/platform';
export const Route = createFileRoute('/metas')({
 head: () => ({meta: [{title:'Metas financeiras — Nova Money'},{name:'description',content:'Metas financeiras na Nova Money. Organização financeira para pessoas e famílias.'},{property:'og:title',content:'Metas financeiras — Nova Money'},{property:'og:description',content:'Seu dinheiro, com mais propósito.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component: () => <Platform screen="goals"/>,
});
