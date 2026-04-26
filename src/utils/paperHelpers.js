import papers from "../data/papers.json";

export const allPapers = papers;

export function getPaperById(paperId) {
  return allPapers.find((paper) => paper.id === paperId);
}

export function getPaperQuestions(paper) {
  return paper.sections.flatMap((section) =>
    section.questions.map((question, index) => ({
      ...question,
      sectionName: section.name,
      sectionType: section.type,
      questionNumber: index + 1,
    })),
  );
}

export function getCatalogMeta() {
  const boards = ["All", ...new Set(allPapers.map((paper) => paper.board))];
  const states = ["All", ...new Set(allPapers.map((paper) => paper.state || "General").filter(Boolean))];
  const subjects = ["All", ...new Set(allPapers.map((paper) => paper.subject))];
  const years = ["All", ...new Set(allPapers.map((paper) => paper.year))].sort((a, b) => (a === "All" ? -1 : b - a));

  return { boards, states, subjects, years };
}

export function filterPapers(filters) {
  return allPapers.filter((paper) => {
    const stateValue = paper.state || "General";
    return (
      (filters.board === "All" || paper.board === filters.board) &&
      (filters.state === "All" || stateValue === filters.state) &&
      (filters.subject === "All" || paper.subject === filters.subject) &&
      (filters.year === "All" || paper.year === Number(filters.year))
    );
  });
}

export function computeExamResult(paper, answers) {
  const questions = getPaperQuestions(paper);
  const perQuestionMark = paper.total_marks / questions.length;
  const reviewed = questions.map((question) => {
    const userAnswer = answers[question.id];
    const isCorrect = userAnswer === question.correct;
    return {
      ...question,
      userAnswer,
      isCorrect,
      marksAwarded: isCorrect ? perQuestionMark : 0,
      maxMarks: perQuestionMark,
      correctOptionText: question.options[question.correct],
      improvementTip: isCorrect
        ? "Keep this level of accuracy. You identified the correct option cleanly."
        : `To score this mark, choose option ${String.fromCharCode(65 + question.correct)} and revise the explanation before retaking.`,
    };
  });

  const marksObtained = reviewed.reduce((sum, item) => sum + item.marksAwarded, 0);
  const percentage = Math.round((marksObtained / paper.total_marks) * 100);
  const grade = percentage >= 90 ? "A1" : percentage >= 75 ? "A2" : percentage >= 60 ? "B1" : percentage >= 45 ? "B2" : "Needs Work";

  const sectionBreakdown = paper.sections.map((section) => {
    const sectionQuestions = reviewed.filter((question) => question.sectionName === section.name);
    const total = perQuestionMark * sectionQuestions.length;
    const score = sectionQuestions.reduce((sum, item) => sum + item.marksAwarded, 0);
    return {
      name: section.name,
      score,
      total,
      percentage: Math.round((score / total) * 100),
    };
  });

  return { reviewed, marksObtained, percentage, grade, sectionBreakdown };
}

export function formatDuration(totalSeconds) {
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}
