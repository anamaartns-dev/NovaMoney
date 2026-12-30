import { createFileRoute } from "@tanstack/react-router";
import { Platform } from "@/components/finance/platform";

export const Route = createFileRoute("/cobrancas")({
  head: () => ({
    meta: [
      { title: "Cobranças — Nova Money" },
      {
        name: "description",
        content: "Gerencie cobranças vinculadas às suas categorias na Nova Money.",
      },
      { property: "og:title", content: "Cobranças — Nova Money" },
      {
        property: "og:description",
        content: "Controle suas cobranças e descontos automáticos por categoria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Platform screen="charges" />,
});
