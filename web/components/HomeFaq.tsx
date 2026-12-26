"use client";

import { Plus } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type HomeFaqProps = {
  nTiendas: number;
  tiendaNombres: string[];
};

export function HomeFaq({ nTiendas, tiendaNombres }: HomeFaqProps) {
  const lista =
    tiendaNombres.length > 0
      ? tiendaNombres.join(", ")
      : "tiendas argentinas";
  const faqs = [
    {
      q: "¿Cubiertas o neumáticos?",
      a: "Es lo mismo. En Argentina se dice cubierta; en fichas y marcas suele decirse neumático. Acá comparamos precios de ambos términos.",
    },
    {
      q: "¿Los precios son por unidad o por kit?",
      a: "Siempre por unidad. Si una tienda publica kit x2 o x4, dividimos el precio para comparar manzana con manzana.",
    },
    {
      q: "¿Cómo sé si un descuento es real?",
      a: "Comparamos el precio “antes” con el historial de las últimas semanas. Si el “antes” está inflado respecto a lo que se venía cobrando, lo marcamos.",
    },
    {
      q: "¿De dónde salen los precios?",
      a: `De ${nTiendas} ${nTiendas === 1 ? "tienda" : "tiendas"} que monitoreamos (${lista}). Los actualizamos dos veces al día; siempre verificá el precio en la ficha de la tienda.`,
    },
    {
      q: "¿Puedo buscar por auto?",
      a: "Sí. Entrá a Cubiertas por auto o usá el buscador con marca y modelo. Siempre confirmá la medida en el flanco de tu cubierta.",
    },
  ] as const;

  return (
    <Accordion className="divide-y divide-borde rounded-xl border border-borde bg-superficie px-4 shadow-card">
      {faqs.map((item, i) => (
        <AccordionItem key={item.q} value={`item-${i}`} className="border-borde">
          <AccordionTrigger className="min-h-11 py-4 text-base font-medium text-tinta-900 hover:no-underline **:data-[slot=accordion-trigger-icon]:hidden">
            <span className="pr-4 text-left">{item.q}</span>
            <Plus
              aria-hidden
              className="ml-auto size-4 shrink-0 text-tinta-500 transition-transform duration-200 group-aria-expanded/accordion-trigger:rotate-45"
            />
          </AccordionTrigger>
          <AccordionContent className="pb-4 text-tinta-500">
            <p>{item.a}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
