import Link from "next/link";
import { Logo } from "@/components/Logo";
import { TreadPattern } from "@/components/visual/TreadPattern";

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-borde bg-asfalto-950 text-papel">
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full text-white opacity-[0.04]"
        aria-hidden
      >
        <defs>
          <TreadPattern id="footer-tread" />
        </defs>
        <rect width="100%" height="100%" fill="url(#footer-tread)" />
      </svg>

      <div className="container-site relative grid grid-cols-1 gap-8 py-14 pb-28 md:pb-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-3 sm:col-span-2 lg:col-span-1">
          <Logo inverse />
          <p className="max-w-xs text-sm text-tinta-400">
            Compará precios de neumáticos por medida. Datos de tiendas de
            Argentina, actualizados dos veces al día.
          </p>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-papel">Explorar</p>
          <ul className="space-y-1 text-sm text-tinta-400">
            <li>
              <Link
                href="/medidas"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Medidas
              </Link>
            </li>
            <li>
              <Link
                href="/rodado/15"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Por rodado
              </Link>
            </li>
            <li>
              <Link
                href="/cuotas"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Cuotas
              </Link>
            </li>
            <li>
              <Link
                href="/guias"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Guías
              </Link>
            </li>
            <li>
              <Link
                href="/informes/precios-neumaticos"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Informe de precios
              </Link>
            </li>
            <li>
              <Link
                href="/#tiendas"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Tiendas
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-papel">Producto</p>
          <ul className="space-y-1 text-sm text-tinta-400">
            <li>
              <Link
                href="/medidas"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Medidas
              </Link>
            </li>
            <li>
              <Link
                href="/auto"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Por auto
              </Link>
            </li>
            <li>
              <Link
                href="/marca"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Marcas
              </Link>
            </li>
            <li>
              <Link
                href="/para-gomerias"
                className="inline-flex h-10 items-center transition-colors hover:text-papel"
              >
                Para gomerías
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-papel">Enlaces útiles</p>
          <ul className="space-y-1 text-sm text-tinta-400">
            <li>
              <a
                href="https://www.motoguia.com.ar/motos/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center transition-colors hover:text-papel focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Motos en Argentina
              </a>
            </li>
            <li>
              <a
                href="https://www.calculadorapatentes.ar/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center transition-colors hover:text-papel focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Calculadora de Patentes
              </a>
            </li>
            <li>
              <a
                href="https://www.autoschinos.ar/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center transition-colors hover:text-papel focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Autos Chinos
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-papel">Aviso</p>
          <p className="text-xs text-tinta-400 sm:text-sm">
            Precios por unidad, tomados de tiendas. Pueden cambiar: verificá en
            la ficha antes de comprar.
          </p>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-4 text-xs text-tinta-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Precio Neumáticos</p>
          <p>
            <a
              href="mailto:m.galmarino@gmail.com"
              className="transition-colors hover:text-papel focus-visible:ring-2 focus-visible:ring-accion-600"
            >
              Desarrollado por Martín Galmarino 🤖
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
