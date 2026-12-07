import type { Metadata } from "next";
import { Inter, Geist, Geist_Mono, Noto_Sans, Fira_Code } from "next/font/google";
import { GoogleTagManager } from "@next/third-parties/google";
import "./globals.css";
import { SWRProvider } from "@/components/providers/SWRProvider";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { PostHogProvider } from "@/components/providers/PostHogProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HeaderHelpTourProvider } from "@/components/HeaderHelpTourContext";
import { config } from "@/lib/config";
import { SunsetBanner } from "@/components/SunsetBanner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Diagram Maker",
  description: "Create software engineering diagrams using AI-powered conversational interface",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = config.analytics.gtmId;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('ai-diagram-maker-theme') || 'light';
                  document.documentElement.classList.remove('light', 'dark');
                  document.documentElement.classList.add(theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      {gtmId && <GoogleTagManager gtmId={gtmId} />}
      <body
        className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} ${notoSans.variable} ${firaCode.variable} antialiased`}
        suppressHydrationWarning={true}
      >
        <SunsetBanner />
        <PostHogProvider>
          <ThemeProvider
            defaultTheme="light"
            storageKey="ai-diagram-maker-theme"
          >
            <ReactQueryProvider>
              <SWRProvider>
                <TooltipProvider delayDuration={0}>
                  <HeaderHelpTourProvider>{children}</HeaderHelpTourProvider>
                </TooltipProvider>
              </SWRProvider>
            </ReactQueryProvider>
            <Toaster richColors position="top-center" />
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
