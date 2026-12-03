"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/icon";
import { Button, Field, inputClass, useToast } from "@/components/ui";
import { isEmail } from "@/lib/format";
import { useAdmin } from "@/lib/store";

export default function SignInPage() {
  const { signIn, session } = useAdmin();
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("shai.hulud@wageet.example");
  const [error, setError] = useState("");
  useEffect(() => {
    if (session) router.replace("/dashboard");
  }, [session, router]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <form className="w-full max-w-[420px] rounded-[18px] border border-border bg-white p-6" onSubmit={(event) => {
        event.preventDefault();
        if (!isEmail(email)) { setError("Enter a valid staff email."); return; }
        const result = signIn(email);
        if (!result.ok) { setError(result.message); return; }
        toast({ title: "Signed in", body: result.message });
        router.push("/dashboard");
      }}>
        <Wordmark />
        <h1 className="mt-6 text-[28px] font-semibold">Wageet internal</h1>
        <p className="mt-2 text-[14px] text-secondary">Sign in with a staff email from this preview. No password is checked and no Wageet session is created.</p>
        <div className="mt-5">
          <Field label="Work email" error={error}><input className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" /></Field>
        </div>
        <Button type="submit" kind="primary" className="mt-4 w-full">Continue</Button>
        <p className="mt-4 text-[12px] leading-5 text-muted">Try shai.hulud@wageet.example, tolu.adeyemi@wageet.example, amina.yusuf@wageet.example or emeka.nwosu@wageet.example.</p>
      </form>
    </main>
  );
}
