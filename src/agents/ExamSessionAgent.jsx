import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Flag, SendHorizonal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import ProgressRing from "../components/ProgressRing";
import { useAppStore } from "../store/useAppStore";
import { computeExamResult, formatDuration, getPaperById, getPaperQuestions } from "../utils/paperHelpers";

export default function ExamSessionAgent() {
  const { paperId } = useParams();
  const navigate = useNavigate();
  const exam = useAppStore((state) => state.exam);
  const tickExam = useAppStore((state) => state.tickExam);
  const setCurrentQuestionIndex = useAppStore((state) => state.setCurrentQuestionIndex);
  const answerQuestion = useAppStore((state) => state.answerQuestion);
  const toggleMarkedForReview = useAppStore((state) => state.toggleMarkedForReview);
  const submitExam = useAppStore((state) => state.submitExam);
  const paper = getPaperById(paperId);
  const [warningOpen, setWarningOpen] = useState(false);

  const questions = useMemo(() => (paper ? getPaperQuestions(paper) : []), [paper]);
  const currentQuestion = questions[exam.currentQuestionIndex];

  useEffect(() => {
    if (exam.status === "active") {
      const timer = window.setInterval(() => tickExam(), 1000);
      return () => window.clearInterval(timer);
    }
    return undefined;
  }, [exam.status, tickExam]);

  useEffect(() => {
    if (exam.status === "active" && exam.timeRemainingSeconds === 300) {
      setWarningOpen(true);
    }
    if (exam.status === "active" && exam.timeRemainingSeconds === 0) {
      handleSubmit();
    }
  }, [exam.status, exam.timeRemainingSeconds]);

  if (!paper) {
    return <Navigate to="/papers" replace />;
  }

  if (exam.paperId !== paperId || exam.status === "idle") {
    return <Navigate to={`/papers/${paperId}`} replace />;
  }

  function handleSubmit() {
    const result = computeExamResult(paper, exam.answers);
    const submittedAt = new Date().toISOString();
    submitExam({
      paperId: paper.id,
      sessionId: exam.sessionId,
      reviewed: result.reviewed,
      sectionBreakdown: result.sectionBreakdown,
      summary: {
        paperId: paper.id,
        title: paper.title,
        board: paper.board,
        subject: paper.subject,
        totalMarks: paper.total_marks,
        marksObtained: Number(result.marksObtained.toFixed(2)),
        percentage: result.percentage,
        grade: result.grade,
        submittedAt
      }
    });
    navigate(`/results/${exam.sessionId}`);
  }

  const answeredCount = Object.keys(exam.answers).length;
  const progress = exam.durationSeconds ? 1 - exam.timeRemainingSeconds / exam.durationSeconds : 0;

  return (
    <div className="min-h-screen bg-[#fcf7ef] text-text-primary">
      <div className="grid min-h-screen gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex min-h-screen flex-col">
          <div className="border-b bg-white/70 px-6 py-5 backdrop-blur sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-display text-3xl">{paper.title}</div>
                <div className="mt-2 text-sm text-text-secondary">Question {exam.currentQuestionIndex + 1} of {questions.length}</div>
              </div>
              <div className="flex items-center gap-4 rounded-[28px] border bg-white px-4 py-3 shadow-card">
                <ProgressRing size={84} strokeWidth={8} progress={progress}>
                  <div className="text-center">
                    <div className="text-xs uppercase tracking-[0.2em] text-text-muted">Time</div>
                    <div className="text-sm font-semibold">{formatDuration(exam.timeRemainingSeconds)}</div>
                  </div>
                </ProgressRing>
              </div>
            </div>
          </div>

          <div className="flex-1 px-6 py-8 sm:px-8">
            <div className="card-base p-8">
              <p className="mb-3 text-sm uppercase tracking-[0.2em] text-text-muted">{currentQuestion.sectionName}</p>
              <h1 className="font-display text-[32px] leading-tight sm:text-[36px]">{currentQuestion.text}</h1>
              <div className="mt-8 grid gap-4">
                {currentQuestion.options.map((option, index) => {
                  const active = exam.answers[currentQuestion.id] === index;
                  return (
                    <button
                      key={option}
                      className={[
                        "rounded-2xl border p-5 text-left transition",
                        active ? "border-accent bg-accent-light shadow-card" : "bg-white hover:border-border-strong hover:bg-muted"
                      ].join(" ")}
                      onClick={() => answerQuestion(currentQuestion.id, index)}
                    >
                      <div className="flex items-start gap-4">
                        <div className={["flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold", active ? "bg-accent text-white" : "bg-muted text-text-secondary"].join(" ")}>
                          {String.fromCharCode(65 + index)}
                        </div>
                        <div className="pt-2 text-lg">{option}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 border-t bg-white/95 px-6 py-4 backdrop-blur sm:px-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <button className="btn-ghost border" onClick={() => setCurrentQuestionIndex(Math.max(0, exam.currentQuestionIndex - 1))} disabled={exam.currentQuestionIndex === 0}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Previous
              </button>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button className="btn-secondary" onClick={() => toggleMarkedForReview(currentQuestion.id)}>
                  <Flag className="mr-2 h-4 w-4" />
                  {exam.markedForReview.includes(currentQuestion.id) ? "Unmark Review" : "Mark for Review"}
                </button>
                {exam.currentQuestionIndex < questions.length - 1 ? (
                  <button className="btn-primary" onClick={() => setCurrentQuestionIndex(exam.currentQuestionIndex + 1)}>
                    Next Question
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </button>
                ) : (
                  <button className="btn-primary" onClick={handleSubmit}>
                    Submit Paper
                    <SendHorizonal className="ml-2 h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <aside className="border-l bg-white/60 p-6 xl:sticky xl:top-0 xl:h-screen">
          <div className="rounded-[28px] border bg-white p-5 shadow-card">
            <div className="text-sm uppercase tracking-[0.2em] text-text-muted">Question Palette</div>
            <div className="mt-2 font-display text-3xl">Q.{exam.currentQuestionIndex + 1} of {questions.length}</div>
            <div className="mt-6 grid grid-cols-5 gap-3">
              {questions.map((question, index) => {
                const answered = exam.answers[question.id] !== undefined;
                const marked = exam.markedForReview.includes(question.id);
                const tone = marked ? "bg-primary text-white" : answered ? "bg-success text-white" : "bg-muted text-text-secondary";
                return (
                  <button key={question.id} onClick={() => setCurrentQuestionIndex(index)} className={`flex h-11 w-11 items-center justify-center rounded-2xl font-medium ${tone}`}>
                    {index + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-6 space-y-2 text-sm text-text-secondary">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-muted" /> Unanswered</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-success" /> Answered</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-primary" /> Marked Review</div>
            </div>
            <div className="mt-6 rounded-2xl bg-muted p-4">
              <div className="flex items-center gap-2 text-sm font-medium"><CheckCircle2 className="h-4 w-4 text-success" /> {answeredCount} answered</div>
              <div className="mt-2 text-sm text-text-secondary">{questions.length - answeredCount} still need attention</div>
            </div>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {warningOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="w-full max-w-md rounded-[28px] border bg-white p-6 shadow-lift" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}>
              <div className="inline-flex rounded-full bg-primary-light p-3 text-primary"><AlertTriangle className="h-5 w-5" /></div>
              <h2 className="mt-4 font-display text-3xl">5 minutes remaining</h2>
              <p className="mt-3 text-text-secondary">Review marked questions and submit when ready. The paper will auto-submit when time runs out.</p>
              <button className="btn-primary mt-6 w-full" onClick={() => setWarningOpen(false)}>Continue Exam</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
