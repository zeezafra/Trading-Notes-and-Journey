import type { Metadata } from "next";
import TradeForm from "./TradeForm";

export const metadata: Metadata = { title: "New trade" };
export const dynamic = "force-dynamic";

export default function NewTradePage() {
  return (
    <div className="prose">
      <h1>New trade</h1>
      <TradeForm />
    </div>
  );
}
