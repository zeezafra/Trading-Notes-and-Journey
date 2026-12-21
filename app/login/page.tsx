import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="loginwrap">
      <h1 className="display">{SITE_NAME}</h1>
      <p className="lead">Private. Enter the password to continue.</p>
      <LoginForm next={next ?? "/"} />
    </main>
  );
}
