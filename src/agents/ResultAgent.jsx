import { motion } from "framer-motion";
import { ArrowLeft, BrainCircuit, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import BoardPill from "../components/BoardPill";
import { useAppStore } from "../store/useAppStore";
import { explainExamQuestionFeedback } from "../utils/gemini";

export default function ResultAgent() {
  const { sessionId } = useParams();
  const result = useAppStore((state) => state.results[sessionId]);
  const [aiFeedback, setAiFeedback] = useState({});
  const [loadingMap, setLoadingMap] = useState({});

  if (!result) {
    return <Navigate to="/papers" replace />;
  }

  const gradeTone =
    result.summary.percentage >= 75 ? "success" : result.summary.percentage >= 50 ? "accent" : "primary";

  useEffect(() => {
    let cancelled = false;

    async function hydrateFeedback() {
      for (const question of result.reviewed) {
        if (cancelled) return;
        if (aiFeedback[question.id] || loadingMap[question.id]) continue;

        setLoadingMap((current) => ({ ...current, [question.id]: true }));
        try {
          const feedback = await explainExamQuestionFeedback({
            paperTitle: result.summary.title,
            board: result.summary.board,
            subject: result.summary.subject,
            questionText: question.text,
            options: question.options,
            correctOptionIndex: question.correct,
            userOptionIndex: question.userAnswer,
            marksAwarded: question.marksAwarded,
            maxMarks: question.maxMarks,
            isCorrect: question.isCorrect,
          });

          if (!cancelled) {
            setAiFeedback((current) => ({ ...current, [question.id]: feedback }));
          }
        } catch (error) {
          if (!cancelled) {
            setAiFeedback((current) => ({
              ...current,
              [question.id]: {
                verdict: "Unavailable",
                why: error.message || "Gemini feedback is unavailable for this answer.",
                boardStyleCorrectAnswer: question.correctOptionText,
                comparison: "Unable to compare this answer automatically right now.",
                howToScoreMore: question.improvementTip,
                memoryTip: "Retry after confirming the Gemini API key and server restart.",
              },
            }));
          }
        } finally {
          if (!cancelled) {
            setLoadingMap((current) => ({ ...current, [question.id]: false }));
          }
        }
      }
    }

    hydrateFeedback();

    return () => {
      cancelled = true;
    };
  }, [result]);

  return (
    <div className="container-shell py-10">
      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <motion.div className="card-base p-8" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}>
          <BoardPill tone={gradeTone}>ResultAgent</BoardPill>
          <h1 className="mt-4 font-display text-5xl">Your exam review is ready.</h1>
          <p className="mt-4 leading-8 text-text-secondary">{result.summary.title}</p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-primary-light p-5">
              <div className="text-sm text-text-secondary">Marks</div>
              <div className="mt-2 font-display text-4xl">
                {Math.round(result.summary.marksObtained)}/{result.summary.totalMarks}
              </div>
            </div>
            <div className="rounded-2xl bg-accent-light p-5">
              <div className="text-sm text-text-secondary">Percentage</div>
              <div className="mt-2 font-display text-4xl">{result.summary.percentage}%</div>
            </div>
            <div className="rounded-2xl bg-success-light p-5">
              <div className="text-sm text-text-secondary">Grade</div>
              <div className="mt-2 font-display text-4xl">{result.summary.grade}</div>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {result.sectionBreakdown.map((section, index) => (
              <div key={section.name}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span>{section.name}</span>
                  <span>
                    {Math.round(section.score)}/{Math.round(section.total)}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    initial={{ width: 0 }}
                    animate={{ width: `${section.percentage}%` }}
                    transition={{ delay: index * 0.12 }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3">
            <Link className="btn-primary" to={`/papers/${result.paperId}`}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Retake Exam
            </Link>
            <Link className="btn-secondary" to="/papers">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Browse Papers
            </Link>
            <Link className="btn-ghost border" to="/ask">
              <BrainCircuit className="mr-2 h-4 w-4" />
              Ask AI about a question
            </Link>
          </div>
        </motion.div>

        <div className="space-y-5">
          {result.reviewed.map((question, index) => {
            const userAnswerLabel =
              question.userAnswer !== undefined ? String.fromCharCode(65 + question.userAnswer) : "Not answered";
            const correctAnswerLabel = String.fromCharCode(65 + question.correct);

            return (
              <motion.div
                key={question.id}
                className="card-base p-6"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <BoardPill tone={question.isCorrect ? "success" : "primary"}>
                    {question.isCorrect ? "Correct" : "Review"}
                  </BoardPill>
                  <BoardPill tone="accent">{question.sectionName}</BoardPill>
                </div>
                <h2 className="mt-4 font-display text-3xl leading-tight">{question.text}</h2>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className={`rounded-2xl p-4 ${question.isCorrect ? "bg-success-light" : "bg-danger-light"}`}>
                    <div className="text-sm text-text-secondary">Your answer</div>
                    <div className="mt-2 text-lg font-semibold">{userAnswerLabel}</div>
                  </div>
                  <div className="rounded-2xl bg-accent-light p-4">
                    <div className="text-sm text-text-secondary">Correct answer</div>
                    <div className="mt-2 text-lg font-semibold">
                      {correctAnswerLabel} | {question.correctOptionText}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-muted p-4">
                    <div className="text-sm text-text-secondary">Marks awarded</div>
                    <div className="mt-2 text-lg font-semibold">
                      {question.marksAwarded.toFixed(1)} / {question.maxMarks.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-primary-light p-4">
                    <div className="text-sm text-text-secondary">How to score more</div>
                    <div className="mt-2 text-sm leading-6 text-text-primary">{question.improvementTip}</div>
                  </div>
                </div>

                <p className="mt-5 rounded-2xl bg-muted p-4 leading-7 text-text-secondary">{question.explanation}</p>

                <div className="mt-5 rounded-2xl border bg-white p-5">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-accent" />
                    <div className="text-sm font-medium text-text-primary">Gemini explanation for this attempt</div>
                  </div>

                  {loadingMap[question.id] && (
                    <div className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
                      <LoaderCircle className="h-4 w-4 animate-spin text-accent" />
                      Generating a customized explanation using the attempted answer and the correct answer.
                    </div>
                  )}

                  {!loadingMap[question.id] && aiFeedback[question.id] && (
                    <div className="mt-4 space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <BoardPill tone={question.isCorrect ? "success" : "primary"}>{aiFeedback[question.id].verdict}</BoardPill>
                        <BoardPill tone="accent">
                          Attempted: {question.userAnswer !== undefined ? `${String.fromCharCode(65 + question.userAnswer)} | ${question.options[question.userAnswer]}` : "Not answered"}
                        </BoardPill>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text-primary">Why</div>
                        <p className="mt-1 leading-7 text-text-secondary">{aiFeedback[question.id].why}</p>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text-primary">Board-style correct answer</div>
                        <p className="mt-1 leading-7 text-text-secondary">{aiFeedback[question.id].boardStyleCorrectAnswer}</p>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text-primary">Attempt vs correct answer</div>
                        <p className="mt-1 leading-7 text-text-secondary">{aiFeedback[question.id].comparison}</p>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text-primary">How to score more</div>
                        <p className="mt-1 leading-7 text-text-secondary">{aiFeedback[question.id].howToScoreMore}</p>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text-primary">Memory tip</div>
                        <p className="mt-1 leading-7 text-text-secondary">{aiFeedback[question.id].memoryTip}</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
