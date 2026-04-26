import { KeyRound, ShieldCheck } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="container-shell py-10">
      <div className="mx-auto max-w-3xl card-base p-8">
        <div className="inline-flex rounded-2xl bg-primary-light p-3 text-primary">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-5 font-display text-5xl">Settings</h1>
        <p className="mt-4 max-w-2xl leading-8 text-text-secondary">
          BrightLearn reads the Gemini key from your local <code>.env</code> file in development and from the Cloud Run runtime environment in production.
        </p>

        <div className="mt-8 rounded-2xl border bg-white p-5">
          <label className="mb-2 block text-sm font-medium text-text-secondary">Gemini environment key</label>
          <input className="input-base bg-muted" type="text" value="GEMINI_API_KEY" readOnly />
        </div>

        <div className="mt-8 rounded-2xl bg-accent-light p-5 text-sm text-text-secondary">
          <div className="flex items-center gap-2 font-medium text-text-primary">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Runtime environment loading
          </div>
          <p className="mt-2">
            Add <code>GEMINI_API_KEY=your_key_here</code> to <code>.env</code> for local development, or set the same key as a Cloud Run service env var when deploying.
          </p>
        </div>
      </div>
    </div>
  );
}
