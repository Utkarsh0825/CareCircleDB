import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { ColorThemeProvider } from "@/components/color-theme-provider"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "CareCircle - Your Support Network, Always There",
  description: "A private, secure space for cancer patients to share daily updates and coordinate support from loved ones.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const savedTheme = localStorage.getItem('carecircle-color-scheme') || 'forest-serenity';
                  const themeClasses = ['theme-forest-serenity', 'theme-warm-sunset', 'theme-ocean-calm', 'theme-lavender-dreams', 'theme-rose-garden', 'theme-golden-hour'];
                  themeClasses.forEach(cls => document.documentElement.classList.remove(cls));
                  document.documentElement.classList.add('theme-' + savedTheme);
                } catch (e) {
                  // Fallback to default theme
                  document.documentElement.classList.add('theme-forest-serenity');
                }
              })();
            `,
          }}
        />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <ColorThemeProvider>
            {children}
            <Toaster />
          </ColorThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}