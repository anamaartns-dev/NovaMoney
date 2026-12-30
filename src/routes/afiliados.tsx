import { createFileRoute } from '@tanstack/react-router';
import { Platform } from '@/components/finance/platform';
export const Route = createFileRoute('/afiliados')({
 head: () => ({meta: [{title:'Área de afiliados — Nova Money'},{name:'description',content:'Área de afiliados na Nova Money. Organização financeira para pessoas e famílias.'},{property:'og:title',content:'Área de afiliados — Nova Money'},{property:'og:description',content:'Seu dinheiro, com mais propósito.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component: () => <Platform screen="affiliates"/>,
});
