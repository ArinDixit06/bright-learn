import { getGeminiApiKey } from "./runtimeConfig";

function fileToBase64(file) {
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function extractJson(text) {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  const raw = fencedMatch ? fencedMatch[1] : text;
  return JSON.parse(raw);
}

function extractText(payload) {
  return (payload.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || "")
    .join("");
}

async function callGemini(parts) {
  const geminiApiKey = getGeminiApiKey();

  if (!geminiApiKey) {
    throw new Error("Missing GEMINI_API_KEY in the app environment. Add it to .env and restart the Vite server.");
  }

  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiApiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    }),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error?.message || "Gemini request failed.");
  }

  try {
    return extractJson(extractText(payload));
  } catch {
    throw new Error("Gemini returned an unreadable review payload. Please retry with clearer input.");
  }
}

async function buildOptionalImagePart(file) {
  if (!file) return null;
  return {
    inline_data: {
      mime_type: file.type || "image/jpeg",
      data: await fileToBase64(file),
    },
  };
}

export async function askGeminiToReviewAnswer({
  questionImage,
  questionText,
  answerImage,
  answerText,
  maxMarks,
}) {
  const questionImagePart = await buildOptionalImagePart(questionImage);
  const answerImagePart = await buildOptionalImagePart(answerImage);
  const hasQuestionText = questionText.trim().length > 0;
  const hasAnswerText = answerText.trim().length > 0;

  if (!questionImagePart && !hasQuestionText) {
    throw new Error("Add a question image or type the question before asking Gemini.");
  }

  const parts = [
    {
      text: `You are BrightLearn AI, an Indian board-exam checker for CBSE, ICSE, and State Boards.

First decide whether the provided material is genuinely related to a school board exam topic for classes 6-12 in India.
If it is not clearly academic board-exam content, do not solve or judge it.

Return ONLY valid JSON with this exact shape:
{
  "isBoardRelevant": true,
  "rejectionReason": "",
  "detectedSubject": "",
  "detectedTopic": "",
  "boardClassHint": "",
  "overallVerdict": "",
  "estimatedTotalMarks": 0,
  "maxMarks": ${maxMarks},
  "solution": "",
  "conceptExplained": "",
  "examTip": "",
  "questions": [
    {
      "questionLabel": "",
      "verdict": "correct | partially correct | incorrect | not answered",
      "marksAwarded": 0,
      "maxMarks": ${maxMarks},
      "correctAnswer": "",
      "howToScoreMore": "",
      "boardExaminerNote": ""
    }
  ]
}

Rules:
1. Use the question input and the student's answer input separately.
2. The question may be provided as image, typed text, or both.
3. The student's answer may be provided as image, typed text, or both.
4. If the content is not board relevant, set "isBoardRelevant" to false, fill "rejectionReason", and leave evaluation fields minimal.
5. If it is board relevant, evaluate in realistic Indian board style.
6. If the answer is wrong or incomplete, provide the correct board-style answer and what the student should write to score more.
7. If the answer is correct, explain why it is correct using the student's actual attempt.
8. Never judge random chats, memes, non-academic personal text, or unrelated images as board answers.`
    },
    {
      text: `QUESTION INPUT
Typed question:
${hasQuestionText ? questionText : "Not provided as text."}`
    },
    {
      text: `STUDENT ANSWER INPUT
Typed student answer:
${hasAnswerText ? answerText : "Not provided as text."}`
    },
  ];

  if (questionImagePart) {
    parts.push({ text: "QUESTION IMAGE" });
    parts.push(questionImagePart);
  }

  if (answerImagePart) {
    parts.push({ text: "STUDENT ANSWER IMAGE" });
    parts.push(answerImagePart);
  }

  return callGemini(parts);
}

export async function explainExamQuestionFeedback({
  paperTitle,
  board,
  subject,
  questionText,
  options,
  correctOptionIndex,
  userOptionIndex,
  marksAwarded,
  maxMarks,
  isCorrect,
}) {
  const optionLines = options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join("\n");
  const userAnswerLabel = userOptionIndex !== undefined ? String.fromCharCode(65 + userOptionIndex) : "Not answered";
  const userAnswerText = userOptionIndex !== undefined ? options[userOptionIndex] : "No answer submitted";
  const correctAnswerLabel = String.fromCharCode(65 + correctOptionIndex);
  const correctAnswerText = options[correctOptionIndex];

  return callGemini([
    {
      text: `You are BrightLearn AI, reviewing a completed Indian board exam MCQ.

Paper: ${paperTitle}
Board: ${board}
Subject: ${subject}

Question:
${questionText}

Options:
${optionLines}

Student attempted:
Label: ${userAnswerLabel}
Answer text: ${userAnswerText}

Correct answer:
Label: ${correctAnswerLabel}
Answer text: ${correctAnswerText}

Result:
isCorrect: ${isCorrect ? "yes" : "no"}
marksAwarded: ${marksAwarded}
maxMarks: ${maxMarks}

Return ONLY valid JSON:
{
  "verdict": "",
  "why": "",
  "boardStyleCorrectAnswer": "",
  "comparison": "",
  "howToScoreMore": "",
  "memoryTip": ""
}

Rules:
1. Use both the student's attempted answer and the correct answer in the explanation.
2. If the student was correct, explain why that choice is right and what confirms it.
3. If the student was wrong or blank, explain why the attempted answer is wrong, then give the correct board-style reasoning.
4. "comparison" must directly compare the attempted answer with the correct one.
5. "howToScoreMore" should tell the student exactly what to write or notice next time to secure full marks.
6. Keep it concise, specific, and customized to this exact question.`
    },
  ]);
}
