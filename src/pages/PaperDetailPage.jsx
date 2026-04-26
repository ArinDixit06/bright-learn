import { ArrowRight, Clock3, FileBadge2, Layers2, NotebookPen } from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import BoardPill from "../components/BoardPill";
import { useAppStore } from "../store/useAppStore";
import { getPaperById, getPaperQuestions } from "../utils/paperHelpers";

export default function PaperDetailPage() {
  const { paperId } = useParams();
  const navigate = useNavigate();
  const startExam = useAppStore((state) => state.startExam);
  const paper = getPaperById(paperId);

  if (!paper) {
    return <Navigate to="/papers" replace />;
  }

  const questions = getPaperQuestions(paper);

  const handleStartExam = () => {
    startExam({ paperId: paper.id, durationSeconds: paper.duration_minutes * 60 });
    navigate(`/exam/${paper.id}`);
  };

  return (
    <div className="container-shell py-10">
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="card-base overflow-hidden">
          <div className="border-b bg-primary-light/60 p-8">
            <div className="flex flex-wrap items-center gap-3">
              <BoardPill>{paper.board}</BoardPill>
              <BoardPill tone="accent">{paper.classLabel}</BoardPill>
              <BoardPill tone="success">{paper.subject}</BoardPill>
            </div>
            <h1 className="mt-6 font-display text-5xl leading-tight">{paper.title}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-text-secondary">
              Real-paper style MCQ practice with sectioned questions, authentic timing, and instant review.
            </p>
          </div>
          <div className="grid gap-6 p-8 sm:grid-cols-2">
            <div className="rounded-2xl bg-muted p-5"><Clock3 className="h-5 w-5 text-primary" /><div className="mt-4 text-sm text-text-secondary">Duration</div><div className="mt-1 text-2xl font-semibold">{paper.duration_minutes} mins</div></div>
            <div className="rounded-2xl bg-muted p-5"><FileBadge2 className="h-5 w-5 text-accent" /><div className="mt-4 text-sm text-text-secondary">Total marks</div><div className="mt-1 text-2xl font-semibold">{paper.total_marks}</div></div>
            <div className="rounded-2xl bg-muted p-5"><Layers2 className="h-5 w-5 text-success" /><div className="mt-4 text-sm text-text-secondary">Sections</div><div className="mt-1 text-2xl font-semibold">{paper.sections.length}</div></div>
            <div className="rounded-2xl bg-muted p-5"><NotebookPen className="h-5 w-5 text-primary" /><div className="mt-4 text-sm text-text-secondary">Questions</div><div className="mt-1 text-2xl font-semibold">{questions.length}</div></div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-base p-6">
            <h2 className="font-display text-3xl">Sections inside this paper</h2>
            <div className="mt-5 space-y-4">
              {paper.sections.map((section) => (
                <div key={section.name} className="rounded-2xl border bg-muted p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-lg font-medium">{section.name}</div>
                      <div className="mt-1 text-sm text-text-secondary">{section.questions.length} MCQs</div>
                    </div>
                    <BoardPill tone="accent">{section.type.toUpperCase()}</BoardPill>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-base p-6">
            <h2 className="font-display text-3xl">Ready to attempt?</h2>
            <p className="mt-3 leading-7 text-text-secondary">
              Once you start, the exam runs full-screen with a live timer and auto-submit at zero.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button className="btn-primary gap-2" onClick={handleStartExam}>
                Start Timed Exam
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link to="/ask" className="btn-secondary">Ask AI About a Written Question</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
