import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Providers from "@/app/components/Providers";

// Load Inter from Google Fonts
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Load Dx Lactos Vol 02 Free Personal (custom font)
// Font files are in app/fonts/ directory
const dxLactos = localFont({
  src: [
    {
      path: "./fonts/DxLactosVol02FreePersonal-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/DxLactosVol02FreePersonal-Medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-dx-lactos",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
  display: "swap",
});

// Load Dx Aiter Free Demo (custom font)
const dxAiter = localFont({
  src: "./fonts/Dx Aiter Free Demo.otf",
  variable: "--font-dx-aiter",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
  display: "swap",
});

// Load Dx Figgle Free to Try (custom font)
const dxFiggle = localFont({
  src: "./fonts/Dx-Figgle-Free-to-Try.otf",
  variable: "--font-dx-figgle",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
  display: "swap",
});

export const metadata = {
  title: "KoaLab",
  description: "From Chaos To Harmony",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${dxLactos.variable} ${dxAiter.variable} ${dxFiggle.variable} font-sans antialiased flex flex-col min-h-screen`}
      >
        <Providers>
          {/* <Header/> */}
          <main className="flex-grow">{children}</main>
          {/* <Footer/> */}
        </Providers>
      </body>
    </html>
  );
}
