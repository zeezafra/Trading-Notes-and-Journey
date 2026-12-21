import SiteNav from "@/components/SiteNav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <SiteNav />
      <main id="main" className="main">
        {children}
      </main>
    </div>
  );
}
