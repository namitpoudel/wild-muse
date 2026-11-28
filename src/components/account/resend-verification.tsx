"use client";

import { useState, useTransition } from "react";
import { resendVerificationAction } from "@/app/actions/account";

export function ResendVerification() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="ml-1 inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await resendVerificationAction();
            setMsg(r.ok ? (r.message ?? "Sent.") : r.error);
          })
        }
        className="font-semibold text-terracotta underline underline-offset-4 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send it again"}
      </button>
      <span role="status" aria-live="polite" className="text-bark">
        {msg}
      </span>
    </span>
  );
}
