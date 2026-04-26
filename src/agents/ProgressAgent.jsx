import { motion } from "framer-motion";
import { Flame, NotebookTabs, Target } from "lucide-react";
import BoardPill from "../components/BoardPill";
import { allPapers } from "../utils/paperHelpers";
import { useAppStore } from "../store/useAppStore";

function getMotivation(score) {
  if (score >= 85) return "You're in strong board shape. Keep pressure-testing the tougher subjects.";
  if (score >= 60) return "Good base. Another two or three timed papers can tighten accuracy.";
  return "Build consistency before speed. Review explanations, then retake with focus.";
}

export default function ProgressAgent() {
  const progress = useAppStore((state) => state.progress);
  const attemptedPapers = Object.keys(progress).length;
  const totalAttempts = Object.values(progress).flatMap((item) => item.attempts || []);
  const averageScore = totalAttempts.length ? Math.round(totalAttempts.reduce((sum, item) => sum + item.percentage, 0) / totalAttempts.length) : 0;
  const streak = Math.min(totalAttempts.length, 7);

  const subjectCells = allPapers.reduce((acc, paper) => {
    const entry = progress[paper.id];
    if (!entry?.attempts?.length) return acc;
    acc.push({ subject: paper.subject, score: entry.lastScore, id: paper.id });
    return acc;
  }, []);

  return (
    <div className="container-shell py-10">
      <div className="mb-8">
        <BoardPill tone="accent">ProgressAgent</BoardPill>
        <h1 className="mt-4 font-display text-5xl">Dashboard that rewards repeat practice, not random cramming.</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-base p-6"><NotebookTabs className="h-6 w-6 text-primary" /><div className="mt-4 text-sm text-text-secondary">Attempted papers</div><div className="mt-2 font-display text-5xl">{attemptedPapers} / {allPapers.length}</div></div>
        <div className="card-base p-6"><Target className="h-6 w-6 text-accent" /><div className="mt-4 text-sm text-text-secondary">Average score</div><div className="mt-2 font-display text-5xl">{averageScore}%</div></div>
        <div className="card-base p-6"><Flame className="h-6 w-6 text-success" /><div className="mt-4 text-sm text-text-secondary">Practice streak</div><div className="mt-2 font-display text-5xl">{streak} days</div></div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card-base p-8">
          <h2 className="font-display text-4xl">Subject heatmap</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {subjectCells.length === 0 && <div className="col-span-full rounded-2xl bg-muted p-5 text-text-secondary">Attempt a paper to light up your heatmap.</div>}
            {subjectCells.map((cell, index) => {
              const bg = cell.score >= 80 ? "bg-success-light" : cell.score >= 60 ? "bg-accent-light" : "bg-primary-light";
              return (
                <motion.div key={cell.id} className={`rounded-2xl p-4 ${bg}`} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05 }}>
                  <div className="text-xs uppercase tracking-[0.15em] text-text-muted">{cell.subject}</div>
                  <div className="mt-3 font-display text-3xl">{cell.score}%</div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-base p-8">
            <h2 className="font-display text-4xl">Momentum note</h2>
            <p className="mt-4 text-lg leading-8 text-text-secondary">{getMotivation(averageScore)}</p>
          </div>
          <div className="card-base p-8">
            <h2 className="font-display text-4xl">Recent attempts</h2>
            <div className="mt-5 space-y-3">
              {totalAttempts.slice(-5).reverse().map((attempt) => (
                <div key={`${attempt.paperId}-${attempt.submittedAt}`} className="rounded-2xl bg-muted p-4">
                  <div className="font-medium">{attempt.title}</div>
                  <div className="mt-1 text-sm text-text-secondary">{attempt.percentage}% · {new Date(attempt.submittedAt).toLocaleDateString()}</div>
                </div>
              ))}
              {totalAttempts.length === 0 && <div className="rounded-2xl bg-muted p-4 text-text-secondary">No attempts yet.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
