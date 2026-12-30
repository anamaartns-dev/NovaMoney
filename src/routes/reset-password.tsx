import { createFileRoute } from '@tanstack/react-router';
import { PasswordReset } from '@/components/finance/auth';
export const Route = createFileRoute('/reset-password')({head:()=>({meta:[{title:'Recuperar senha — Nova Money'},{name:'description',content:'Crie uma nova senha para sua conta Nova Money.'},{property:'og:title',content:'Recuperar senha — Nova Money'},{property:'og:description',content:'Acesso seguro à sua organização financeira.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:PasswordReset});
