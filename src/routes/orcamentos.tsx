import { createFileRoute } from "@tanstack/react-router";
import { Platform } from "@/components/finance/platform";
export const Route = createFileRoute("/orcamentos")({
  head: () => ({
    meta: [
      { title: "Categorias — Nova Money" },
      {
        name: "description",
        content:
          "Categorias de gastos na Nova Money. Organização financeira para pessoas e famílias.",
      },
      { property: "og:title", content: "Categorias — Nova Money" },
      { property: "og:description", content: "Seu dinheiro, com mais propósito." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Platform screen="budgets" />,
});
