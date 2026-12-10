
import type { Metadata } from "next";
import "./tailwind.css";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { PreferencesProvider } from "@/components/settings/PreferencesProvider";

export const metadata: Metadata = {
  title: "PROBLEMTRACE - Every Problem Has a History. Every Solution Leaves Evidence.",
  description:
    "A constraint-driven scientific research and verifiable solution lineage social workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta
          name="google-site-verification"
          content="c_0o7URUUkCS6aa5jZPgUkoQGQFCGsKw0ZDo9uS3mN8"
        />

        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var r=localStorage.getItem("problemtrace_preferences_v1");if(!r)return;var p=JSON.parse(r);var t=p.theme==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):(p.theme||"light");var d=document.documentElement;d.setAttribute("data-theme",t);if(p.fontFamily)d.setAttribute("data-font",p.fontFamily);if(p.fontSize)d.setAttribute("data-font-size",p.fontSize);if(p.reducedMotion!==undefined)d.setAttribute("data-reduced-motion",String(p.reducedMotion));if(p.highContrast!==undefined)d.setAttribute("data-high-contrast",String(p.highContrast));if(p.language)d.lang=p.language;}catch(e){}})();`,
          }}
        />
      </head>

      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <PreferencesProvider>{children}</PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
