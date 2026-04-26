import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, ShieldCheck, X } from "lucide-react";

export default function SettingsModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1410]/50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-xl rounded-[28px] border bg-white p-6 shadow-lift"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 inline-flex rounded-full bg-primary-light p-3 text-primary">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h2 className="font-display text-3xl">Gemini API Settings</h2>
                <p className="mt-2 text-sm text-text-secondary">
                  BrightLearn reads <code>GEMINI_API_KEY</code> from your local <code>.env</code> file in development and from the Cloud Run runtime environment in production.
                </p>
              </div>
              <button className="rounded-full p-2 hover:bg-muted" onClick={onClose}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="mb-2 block text-sm font-medium text-text-secondary">Environment variable</label>
            <input className="input-base bg-muted" type="text" value="GEMINI_API_KEY" readOnly />

            <div className="mt-4 rounded-2xl bg-accent-light p-4 text-sm text-text-secondary">
              <div className="flex items-center gap-2 font-medium text-text-primary">
                <ShieldCheck className="h-4 w-4 text-accent" />
                Frontend runtime integration
              </div>
              <p className="mt-2">
                Add the key to <code>.env</code> locally, or set it as a Cloud Run service env var so BrightLearn can call Gemini from the browser after deployment.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button className="btn-primary" onClick={onClose}>Close</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
