import type { Metadata } from "next";

import { SITE_NAME } from "@/lib/site";
import "./globals.css";

const serif={variable:""};
const sans={variable:""};

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Private trading study notes.",
  robots: { index: false, follow: false },
};

// Applies the saved theme before first paint so the page never flashes the wrong colors.
const themeScript = `try{var t=localStorage.getItem("tn-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
