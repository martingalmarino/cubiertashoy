import { ImageResponse } from "next/og";
import { getActiveStoresCount } from "@/lib/data";

export const alt =
  "Precio Neumáticos — compará precios de neumáticos y cubiertas por medida";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const nTiendas = await getActiveStoresCount();
  const tiendasLine =
    nTiendas > 0
      ? `Cubiertas por medida, en las ${nTiendas} tiendas que monitoreamos.`
      : "Cubiertas por medida, en las tiendas que monitoreamos.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0B0F14",
          padding: 64,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontSize: 40,
              fontWeight: 700,
              color: "#FAFAF7",
              letterSpacing: "-0.02em",
            }}
          >
            Precio
          </span>
          <span
            style={{
              background: "#F5A524",
              color: "#0B0F14",
              borderRadius: 999,
              padding: "6px 16px",
              fontSize: 28,
              fontWeight: 700,
              fontFamily: "ui-monospace, Menlo, monospace",
            }}
          >
            Neumáticos
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#FAFAF7",
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
              maxWidth: 900,
            }}
          >
            Compará el precio de tus neumáticos
          </div>
          <div style={{ fontSize: 28, color: "#8A96A3" }}>{tiendasLine}</div>
        </div>

        <div
          style={{
            display: "flex",
            fontFamily: "ui-monospace, Menlo, monospace",
            fontSize: 36,
            fontWeight: 700,
            color: "#F5A524",
            letterSpacing: "0.02em",
          }}
        >
          175/65 R14
        </div>
      </div>
    ),
    { ...size }
  );
}
