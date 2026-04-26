import { motion } from "framer-motion";
import { AlertTriangle, Award, BrainCircuit, FileText, ImageUp, LoaderCircle, RefreshCcw, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import BoardPill from "../components/BoardPill";
import { askGeminiToReviewAnswer } from "../utils/gemini";

function renderRichText(text) {
  return text.split("\n").map((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={index} className="h-3" />;
    if (trimmed.endsWith(":")) return <h3 key={index} className="mt-4 font-display text-2xl">{trimmed}</h3>;
    if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
      return <div key={index} className="ml-4 mt-2 list-item list-disc">{trimmed.slice(1).trim()}</div>;
    }
    return <p key={index} className="mt-2 leading-8 text-text-secondary">{trimmed}</p>;
  });
}

function UploadCard({ title, subtitle, file, preview, onPick, onDrop, textValue, onTextChange, inputRef }) {
  return (
    <div className="rounded-[28px] border bg-white p-5">
      <div className="flex items-center gap-3">
        <div className="inline-flex rounded-2xl bg-primary-light p-3 text-primary">
          <ImageUp className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-3xl">{title}</h3>
          <p className="text-sm text-text-secondary">{subtitle}</p>
        </div>
      </div>

      <button
        className="mt-5 flex min-h-[200px] w-full flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-border-strong bg-[#fffaf1] p-6 text-center transition hover:border-primary hover:bg-primary-light"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onDrop(event.dataTransfer.files?.[0]);
        }}
      >
        <ImageUp className="h-8 w-8 text-primary" />
        <div className="mt-4 text-lg font-medium">Upload labeled image</div>
        <div className="mt-2 text-sm text-text-secondary">Click or drag an image for this section</div>
      </button>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => onPick(event.target.files?.[0])} />

      {file && (
        <div className="mt-4 rounded-2xl border bg-muted p-3">
          <img src={preview} alt={title} className="max-h-[220px] w-full rounded-2xl object-contain bg-white" />
        </div>
      )}

      <div className="mt-4">
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-text-secondary">
          <FileText className="h-4 w-4" />
          Or type it here
        </label>
        <textarea
          className="input-base min-h-[130px]"
          value={textValue}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder={`Type the ${title.toLowerCase()} if you don't want to upload an image.`}
        />
      </div>
    </div>
  );
}

export default function QuestionUploaderAgent() {
  const questionInputRef = useRef(null);
  const answerInputRef = useRef(null);
  const [questionImage, setQuestionImage] = useState(null);
  const [answerImage, setAnswerImage] = useState(null);
  const [questionText, setQuestionText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [maxMarks, setMaxMarks] = useState(5);

  const questionPreview = useMemo(() => (questionImage ? URL.createObjectURL(questionImage) : ""), [questionImage]);
  const answerPreview = useMemo(() => (answerImage ? URL.createObjectURL(answerImage) : ""), [answerImage]);

  const resetAll = () => {
    setQuestionImage(null);
    setAnswerImage(null);
    setQuestionText("");
    setAnswerText("");
    setResponse(null);
    setError("");
    setMaxMarks(5);
  };

  const handleAsk = async () => {
    if (!questionImage && !questionText.trim()) {
      setError("Add the question as an image or typed text before asking Gemini.");
      return;
    }

    setLoading(true);
    setError("");
    setResponse(null);

    try {
      const result = await askGeminiToReviewAnswer({
        questionImage,
        questionText,
        answerImage,
        answerText,
        maxMarks,
      });
      setResponse(result);
    } catch (err) {
      setError(err.message || "Unable to get AI explanation.");
    } finally {
      setLoading(false);
    }
  };

  const isRejected = response && response.isBoardRelevant === false;

  return (
    <div className="container-shell py-10">
      <div className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr]">
        <div className="space-y-6">
          <div className="card-base p-8">
            <div className="inline-flex rounded-2xl bg-primary-light p-3 text-primary">
              <ImageUp className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-5xl">QuestionUploaderAgent</h1>
            <p className="mt-4 text-lg leading-8 text-text-secondary">
              Give Gemini two clearly separated inputs: the board-exam question and the student's answer. Each one can be uploaded as an image, typed as text, or both.
            </p>

            <div className="mt-8 space-y-5">
              <UploadCard
                title="Question"
                subtitle="Board exam question only"
                file={questionImage}
                preview={questionPreview}
                onPick={(file) => { setQuestionImage(file || null); setResponse(null); setError(""); }}
                onDrop={(file) => { setQuestionImage(file || null); setResponse(null); setError(""); }}
                textValue={questionText}
                onTextChange={(value) => { setQuestionText(value); setResponse(null); setError(""); }}
                inputRef={questionInputRef}
              />

              <UploadCard
                title="Student Answer"
                subtitle="What the student wrote"
                file={answerImage}
                preview={answerPreview}
                onPick={(file) => { setAnswerImage(file || null); setResponse(null); setError(""); }}
                onDrop={(file) => { setAnswerImage(file || null); setResponse(null); setError(""); }}
                textValue={answerText}
                onTextChange={(value) => { setAnswerText(value); setResponse(null); setError(""); }}
                inputRef={answerInputRef}
              />

              <div className="rounded-2xl border bg-white p-5">
                <label className="mb-2 block text-sm font-medium text-text-secondary">Question marks</label>
                <input
                  className="input-base"
                  type="number"
                  min="1"
                  max="20"
                  value={maxMarks}
                  onChange={(event) => setMaxMarks(Number(event.target.value) || 1)}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="btn-primary" onClick={handleAsk} disabled={loading}>
                {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <BrainCircuit className="mr-2 h-4 w-4" />}
                Check with Gemini
              </button>
              <button className="btn-secondary" onClick={resetAll}>
                <RefreshCcw className="mr-2 h-4 w-4" />
                Reset Inputs
              </button>
            </div>
          </div>
        </div>

        <div className="card-base p-8">
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-2xl bg-accent-light p-3 text-accent">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-4xl">Gemini review</h2>
              <p className="text-sm text-text-secondary">Strictly board-topic aware. Random or unrelated content is refused.</p>
            </div>
          </div>

          {loading && (
            <div className="mt-8 space-y-4">
              {[1, 2, 3, 4].map((item) => <div key={item} className="h-6 animate-pulse rounded-full bg-muted" />)}
            </div>
          )}

          {!loading && error && <div className="mt-8 rounded-2xl bg-danger-light p-5 text-danger">{error}</div>}

          {!loading && isRejected && (
            <motion.div className="mt-8 rounded-[28px] border bg-danger-light p-6" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-5 w-5" />
                <div className="font-medium">Rejected as non-board content</div>
              </div>
              <p className="mt-3 leading-7 text-[#7f2a2a]">{response.rejectionReason || "Gemini could not confirm that this is an Indian board-exam topic."}</p>
            </motion.div>
          )}

          {!loading && !error && response && !isRejected && (
            <motion.div className="mt-8 rounded-[28px] border bg-[#fffdf8] p-6" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex flex-wrap gap-2">
                <BoardPill tone="accent">{response.detectedSubject || "Board Question"}</BoardPill>
                <BoardPill tone="success">{response.detectedTopic || "Topic detected by Gemini"}</BoardPill>
                <BoardPill>{response.boardClassHint || "Board/Class inferred"}</BoardPill>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-accent-light p-4">
                  <div className="text-sm text-text-secondary">Overall verdict</div>
                  <div className="mt-2 text-lg font-semibold">{response.overallVerdict}</div>
                </div>
                <div className="rounded-2xl bg-primary-light p-4">
                  <div className="text-sm text-text-secondary">Estimated score</div>
                  <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                    <Award className="h-4 w-4 text-primary" />
                    {response.estimatedTotalMarks} / {response.maxMarks}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {(response.questions || []).map((item, index) => (
                  <div key={`${item.questionLabel}-${index}`} className="rounded-2xl border bg-white p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <BoardPill tone={item.verdict === "correct" ? "success" : item.verdict === "partially correct" ? "accent" : "primary"}>
                        {item.questionLabel || `Part ${index + 1}`}
                      </BoardPill>
                      <BoardPill tone="accent">{item.verdict}</BoardPill>
                    </div>
                    <div className="mt-4 text-sm text-text-secondary">Marks</div>
                    <div className="text-lg font-semibold">{item.marksAwarded} / {item.maxMarks}</div>
                    <div className="mt-4 text-sm font-medium text-text-primary">Correct board answer</div>
                    <p className="mt-2 leading-7 text-text-secondary">{item.correctAnswer}</p>
                    <div className="mt-4 text-sm font-medium text-text-primary">How to score more</div>
                    <p className="mt-2 leading-7 text-text-secondary">{item.howToScoreMore}</p>
                    <div className="mt-4 text-sm font-medium text-text-primary">Examiner note</div>
                    <p className="mt-2 leading-7 text-text-secondary">{item.boardExaminerNote}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                {renderRichText(`Solution:\n${response.solution}\n\nConcept Explained:\n${response.conceptExplained}\n\nExam Tip:\n${response.examTip}`)}
              </div>
            </motion.div>
          )}

          {!loading && !error && !response && (
            <div className="mt-8 rounded-[28px] bg-muted p-8 text-text-secondary">
              Add the board question and the student's answer in clearly labeled sections. Gemini will first check whether the content is actually related to Indian board academics before it evaluates anything.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
