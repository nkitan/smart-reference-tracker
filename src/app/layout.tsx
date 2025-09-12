import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ReactQueryProvider } from "@/providers/ReactQueryProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { NetworkProvider } from "@/contexts/NetworkContext";
import { AppConfigProvider } from "@/contexts/AppConfigContext";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SessionExpiryBanner } from "@/components/SessionExpiryBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smart Reference Tracker - Hospital Reference Management",
  description:
    "A secure, real-time application for hospital departments to send, receive, and track patient references",
  keywords: [
    "hospital",
    "reference",
    "medical",
    "healthcare",
    "patient",
    "department",
    "tracking",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function setTheme() {
                  try {
                    const theme = localStorage.getItem('theme') || 'system';
                    const root = document.documentElement;
                    
                    // Remove existing theme classes
                    root.classList.remove('light', 'dark');
                    
                    let isDark = false;
                    
                    if (theme === 'dark') {
                      isDark = true;
                    } else if (theme === 'light') {
                      isDark = false;
                    } else {
                      // System theme
                      isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                    }
                    
                    // Apply the theme class
                    if (isDark) {
                      root.classList.add('dark');
                    } else {
                      root.classList.add('light');
                    }
                    
                    // Ensure the system theme preference is stored
                    if (!localStorage.getItem('theme')) {
                      localStorage.setItem('theme', 'system');
                    }
                  } catch (e) {
                    console.error('Theme initialization error:', e);
                    // Fallback to light theme
                    document.documentElement.classList.add('light');
                  }
                }
                
                // Set theme immediately
                setTheme();
                
                // Listen for system theme changes only if using system theme
                try {
                  if (window.matchMedia) {
                    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
                    const handleChange = function(e) {
                      const currentTheme = localStorage.getItem('theme');
                      if (currentTheme === 'system' || !currentTheme) {
                        setTheme();
                      }
                    };
                    
                    if (mediaQuery.addEventListener) {
                      mediaQuery.addEventListener('change', handleChange);
                    } else if (mediaQuery.addListener) {
                      mediaQuery.addListener(handleChange);
                    }
                  }
                } catch (e) {
                  console.error('Media query listener error:', e);
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ReactQueryProvider>
          <AuthProvider>
            <NetworkProvider>
              <ThemeProvider defaultTheme="system">
                <AppConfigProvider>
                  <ErrorBoundary>
                    <OfflineBanner />
                    <SessionExpiryBanner />
                    {children}
                  </ErrorBoundary>
                </AppConfigProvider>
              </ThemeProvider>
            </NetworkProvider>
          </AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
