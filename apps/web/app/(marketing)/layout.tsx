import { MarketingShell } from "@/components/marketing/MarketingShell";

// Every landing page shares the navbar, footer and theme control
// (landing pages and liquid glass PRD, FR-1).
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <MarketingShell>{children}</MarketingShell>;
}
