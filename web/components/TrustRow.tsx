import { Clock3, History, RefreshCw, Store } from "lucide-react";

type TrustRowProps = {
  tiendas: number;
  ofertas: number;
  actualizadoHaceHoras: number | null;
};

function actualizadoLabel(horas: number | null): string {
  if (horas == null) return "Actualizado hoy";
  if (horas <= 0) return "Actualizado hace instantes";
  if (horas === 1) return "Actualizado hace 1 h";
  return `Actualizado hace ${horas} h`;
}

/** Señales de confianza con datos reales (sin contadores inventados). */
export function TrustRow({
  tiendas,
  ofertas,
  actualizadoHaceHoras,
}: TrustRowProps) {
  const items = [
    {
      icon: Clock3,
      title: actualizadoLabel(actualizadoHaceHoras),
      body: "precios frescos",
    },
    {
      icon: Store,
      title:
        ofertas > 0
          ? `${ofertas} ofertas · ${tiendas} ${tiendas === 1 ? "tienda" : "tiendas"}`
          : `${tiendas} ${tiendas === 1 ? "tienda" : "tiendas"}`,
      body: "que comparamos hoy",
    },
    {
      icon: RefreshCw,
      title: "2 veces al día",
      body: "relevamos de nuevo",
    },
    {
      icon: History,
      title: "Historial 90 días",
      body: "para ver si baja",
    },
  ] as const;

  return (
    <ul className="mx-auto grid max-w-4xl grid-cols-2 gap-3 text-left sm:grid-cols-4 sm:gap-4">
      {items.map((item) => (
        <li
          key={item.title}
          className="flex flex-col gap-3 rounded-[20px] border border-borde bg-superficie p-4 shadow-card"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full border border-borde bg-fondo text-tinta-700">
            <item.icon className="size-5" aria-hidden strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-tinta-900">
              {item.title}
            </p>
            <p className="mt-0.5 text-sm text-tinta-500">{item.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
