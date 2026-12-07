import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DeltaVault — Liquidez, PnL y Portafolio",
    short_name: "DeltaVault",
    description:
      "Finanzas personales, trading y portafolio de inversiones con saldos aislados y sincronización en tiempo real.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B0E11",
    theme_color: "#0B0E11",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Resumen", url: "/dashboard" },
      { name: "Movimientos", url: "/movimientos" },
      { name: "Trading", url: "/trading" },
      { name: "Inversiones", url: "/inversiones" },
    ],
  };
}
