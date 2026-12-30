import { createFileRoute } from "@tanstack/react-router";
import { Platform } from "@/components/finance/platform";

export const Route = createFileRoute("/vendas")({
  head: () => ({
    meta: [
      { title: "Receita de vendas — Nova Money" },
      {
        name: "description",
        content:
          "Controle sua receita de vendas, faturamento, pagamentos e despesas na Nova Money.",
      },
      { property: "og:title", content: "Receita de vendas — Nova Money" },
      {
        property: "og:description",
        content: "Controle a receita de vendas do seu negócio em um painel simples.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Platform screen="sales" />,
});
