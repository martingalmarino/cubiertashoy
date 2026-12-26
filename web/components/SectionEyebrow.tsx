import { cn } from "@/lib/utils";

type SectionEyebrowProps = {
  children: React.ReactNode;
  className?: string;
};

/** Etiqueta de sección: punto ámbar + mayúsculas espaciadas. */
export function SectionEyebrow({ children, className }: SectionEyebrowProps) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-tinta-500",
        className
      )}
    >
      <span
        className="size-1.5 shrink-0 rounded-full bg-ambar-500"
        aria-hidden
      />
      {children}
    </p>
  );
}
