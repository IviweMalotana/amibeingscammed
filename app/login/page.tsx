import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/account");

  return (
    <div className="container narrow section">
      <p className="eyebrow">Account</p>
      <h1>Sign in</h1>
      <p className="lede">
        The play account keeps the bulk console and the conversation analyser open while the
        public tools stay free.
      </p>
      <Suspense fallback={<div className="card auth-card" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
