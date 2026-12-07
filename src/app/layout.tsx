import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

const SITE_NAME = "DeltaVault";
const SITE_TITLE = "DeltaVault — Liquidez, PnL y Portafolio";
const SITE_DESCRIPTION =
  "Liquidez, PnL y Portafolio. Finanzas personales, trading y inversiones en un solo lugar, con saldos aislados y sincronización en tiempo real entre tus dispositivos.";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://delta-vault.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  keywords: [
    "DeltaVault",
    "finanzas personales",
    "trading",
    "parlays",
    "inversiones",
    "portafolio",
    "presupuestos",
    "Supabase",
  ],
  authors: [{ name: "DeltaVault" }],
  openGraph: {
    type: "website",
    locale: "es_SV",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "DeltaVault — Liquidez, PnL y Portafolio",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/icons/icon-512.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SITE_NAME,
  },
  icons: {
    icon: [
      { url: "/isotype.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0E11",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      className={`dark ${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background font-sans text-foreground">
        {children}
        <Toaster
          theme="dark"
          position="top-center"
          closeButton
          toastOptions={{
            style: {
              background: "#0F141B",
              border: "1px solid #232A35",
              color: "#F8FAFC",
            },
          }}
        />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
