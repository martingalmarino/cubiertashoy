export type Medida = {
  label: string;
  slug: string;
  ancho: number;
  perfil: number;
  rodado: number;
  prioridad: number;
  tipo: "auto" | "camioneta" | string;
};

export type Oferta = {
  id: string;
  medidaSlug: string;
  tiendaId: string;
  tiendaNombre: string;
  marca: string;
  modelo: string;
  indice: string;
  precioEfectivo: number;
  precioTarjeta: number;
  precioAnterior?: number;
  cuotas: number;
  cuotasSinInteres: boolean;
  colocacionGratis: boolean;
  url: string;
  /** Link de afiliado (p. ej. Mercado Libre). Si existe, los CTAs lo usan. */
  affiliateUrl?: string;
  actualizadoHaceHoras: number;
  ejemplo: boolean;
  /** Título crudo de la tienda (para filtrar accesorios). */
  tituloOriginal?: string;
  /**
   * Unidades del paquete en origen (kits). Los scrapers ya guardan precio
   * unitario; este campo es metadata para dedupe / variantes.
   */
  unidadesPorPaquete?: number;
  /**
   * Unidades reales del paquete en DB (no se usa para re-dividir precios).
   * Sirve para preferir la publicación unitaria frente al kit en conteos SEO.
   */
  kitUnits?: number;
  /** false = sin stock en el último snapshot. null/undefined = desconocido. */
  enStock?: boolean | null;
};

export type HistorialPunto = {
  medidaSlug: string;
  fecha: string;
  mediana: number;
  min: number;
  max: number;
  ejemplo: boolean;
};

export type MedidaParsed = {
  ancho: number;
  perfil: number;
  rodado: number;
  slug: string;
  label: string;
};

export type AutoMedida = {
  marca: string;
  modelo: string;
  version: string | null;
  anioDesde: number | null;
  anioHasta: number | null;
  medidaLabel: string;
  medidaSlug: string;
  fuente: string;
  estado: string;
  vehicleSlug?: string;
};

export type VehicleSizeOption = {
  version: string | null;
  anioDesde: number | null;
  anioHasta: number | null;
  medidaSlug: string;
  medidaLabel: string;
  original: boolean;
  fuente: string;
  estado: string;
};

export type Vehicle = {
  slug: string;
  marca: string;
  modelo: string;
  sizes: VehicleSizeOption[];
};

export type DiscountKind = "real" | "inflado" | null;

export type OfertaEnriquecida = Oferta & {
  descuento: DiscountKind;
};
