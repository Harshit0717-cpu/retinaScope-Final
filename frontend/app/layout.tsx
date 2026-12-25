import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const sans = localFont({
  src: "./dm-sans.woff2",
  weight: "100 900",
  display: "optional",
  variable: "--sans",
});
const display = localFont({
  src: [
    { path: "./instrument-serif.woff2", weight: "400", style: "normal" },
    { path: "./instrument-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "optional",
  adjustFontFallback: "Times New Roman",
  variable: "--display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://retina-scope-final.vercel.app"),
  title: "RetinaScope AI | Explainable Diabetic Retinopathy Screening",
  description:
    "RetinaScope AI by Team Shadow is a research prototype for diabetic retinopathy screening with EfficientNet-B0, single- and dual-eye analysis, Grad-CAM and district-level planning.",
  applicationName: "RetinaScope AI",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "RetinaScope AI | Explainable Retinal Screening",
    description:
      "Explore the Team Shadow research prototype for retinal image analysis, Grad-CAM and healthcare resource planning.",
    url: "https://retina-scope-final.vercel.app/",
    siteName: "RetinaScope AI",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "RetinaScope AI | Explainable Retinal Screening",
    description: "A research prototype for AI-assisted diabetic retinopathy screening and district planning.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF0DC",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('retinascope-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
