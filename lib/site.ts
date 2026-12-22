export const SITE_NAME = "Trading Notes";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/lessons", label: "Lessons" },
  { href: "/reference", label: "Reference" },
  { href: "/glossary", label: "Glossary" },
  { href: "/journal", label: "Journal" },
  { href: "/checklists", label: "Checklists" },
  { href: "/log", label: "Consistency log" },
  { href: "/search", label: "Search" },
] as const;

// `notion` must match the Phase select option in your Lessons database exactly (used in Phase 2).
export const PHASES = [
  { n: 1, title: "Foundations and Mindset", notion: "Phase 1: Foundations and Mindset" },
  { n: 2, title: "Liquidity / Risk / Retracement Tools", notion: "Phase 2: Liquidity / Risk / Retracement Tools" },
  { n: 3, title: "Order Blocks / Equilibrium / Execution", notion: "Phase 3: Order Blocks / Equilibrium / Execution" },
  { n: 4, title: "Daily Bias and Trade Management", notion: "Phase 4: Daily Bias and Trade Management" },
  { n: 5, title: "Refinement / Practice / Completion", notion: "Phase 5: Refinement / Practice / Completion" },
] as const;

// Matches the Category select options in your Lessons database.
export const CATEGORIES = [
  "Mindset",
  "Structure",
  "Liquidity",
  "Risk Management",
  "Execution",
  "Daily Bias",
  "Psychology",
  "Backtesting",
] as const;
