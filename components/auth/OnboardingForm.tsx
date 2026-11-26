"use client";

import { useActionState, useState } from "react";
import { saveOnboarding } from "@/app/onboarding/actions";

export default function OnboardingForm({ name, email, phone, saved }: {
  name: string; email: string; phone: string; saved: boolean;
}) {
  const [result, submit, pending] = useActionState(saveOnboarding, { error: "", saved });
  const [editing, setEditing] = useState(false);
  const personal = editing || !result.saved;
  const field = "mt-1 mb-3 block w-full rounded-lg border border-gray-300 p-3 focus-visible:outline-blue-600";

  return (
    <form action={submit} className="mt-6 space-y-3" onSubmit={() => setEditing(false)}>
      <p className="text-sm text-slate-600">{personal ? "Step 1 of 2 · Your details" : "Step 2 of 2 · Your role"}</p>
      <input type="hidden" name="step" value={personal ? "details" : "role"} />
      {personal ? (
        <>
          <label className="block">Full name<input className={field} name="name" autoComplete="name" defaultValue={name} maxLength={120} required /></label>
          <label className="block">Verified email<input className={field} value={email} readOnly /></label>
          <label className="block">Phone number (optional)<input className={field} type="tel" name="phone" autoComplete="tel" defaultValue={phone} maxLength={30} /></label>
        </>
      ) : (
        <fieldset className="space-y-2"><legend>How will you use VetMate?</legend>
          <label className="block rounded-xl border p-4"><input type="radio" name="role" value="livestock_keeper" required /> Livestock keeper</label>
          <label className="block rounded-xl border p-4"><input type="radio" name="role" value="vet" required /> Veterinarian</label>
          <p className="text-sm text-slate-600">Clinical access requires separate verification.</p>
          <button type="button" disabled={pending} className="min-h-11 underline" onClick={() => setEditing(true)}>Back</button>
        </fieldset>
      )}
      {result.error && <p role="alert" className="text-red-700">{result.error}</p>}
      <button disabled={pending} className="w-full min-h-11 rounded-xl bg-slate-900 px-4 text-white disabled:opacity-60">
        {pending ? "Saving…" : personal ? "Save and continue" : "Finish setup"}
      </button>
    </form>
  );
}
