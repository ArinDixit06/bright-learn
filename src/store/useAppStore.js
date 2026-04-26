import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const safeProgress = () => {
  try {
    return JSON.parse(localStorage.getItem("bl_progress") || "{}");
  } catch {
    return {};
  }
};

const initialExam = {
  paperId: null,
  sessionId: null,
  startedAt: null,
  submittedAt: null,
  timeRemainingSeconds: 0,
  durationSeconds: 0,
  answers: {},
  markedForReview: [],
  currentQuestionIndex: 0,
  status: "idle",
};

export const useAppStore = create(
  persist(
    (set, get) => ({
      catalogFilters: { board: "All", state: "All", subject: "All", year: "All" },
      exam: initialExam,
      results: {},
      settings: { apiKey: localStorage.getItem("bl_api_key") || "" },
      progress: safeProgress(),
      setCatalogFilter: (key, value) =>
        set((state) => ({ catalogFilters: { ...state.catalogFilters, [key]: value } })),
      resetCatalogFilters: () =>
        set({ catalogFilters: { board: "All", state: "All", subject: "All", year: "All" } }),
      setApiKey: (apiKey) => {
        localStorage.setItem("bl_api_key", apiKey);
        set((state) => ({ settings: { ...state.settings, apiKey } }));
      },
      startExam: ({ paperId, durationSeconds }) =>
        set({
          exam: {
            ...initialExam,
            paperId,
            sessionId: `session-${Date.now()}`,
            startedAt: new Date().toISOString(),
            timeRemainingSeconds: durationSeconds,
            durationSeconds,
            status: "active",
          },
        }),
      tickExam: () =>
        set((state) =>
          state.exam.status !== "active" || state.exam.timeRemainingSeconds <= 0
            ? state
            : {
                exam: {
                  ...state.exam,
                  timeRemainingSeconds: state.exam.timeRemainingSeconds - 1,
                },
              },
        ),
      setCurrentQuestionIndex: (currentQuestionIndex) =>
        set((state) => ({ exam: { ...state.exam, currentQuestionIndex } })),
      answerQuestion: (questionId, optionIndex) =>
        set((state) => ({
          exam: {
            ...state.exam,
            answers: { ...state.exam.answers, [questionId]: optionIndex },
          },
        })),
      toggleMarkedForReview: (questionId) =>
        set((state) => {
          const exists = state.exam.markedForReview.includes(questionId);
          return {
            exam: {
              ...state.exam,
              markedForReview: exists
                ? state.exam.markedForReview.filter((id) => id !== questionId)
                : [...state.exam.markedForReview, questionId],
            },
          };
        }),
      submitExam: (payload) =>
        set((state) => {
          const progress = {
            ...state.progress,
            [payload.paperId]: {
              attempts: [...(state.progress[payload.paperId]?.attempts || []), payload.summary],
              lastScore: payload.summary.percentage,
              lastAttemptedAt: payload.summary.submittedAt,
              board: payload.summary.board,
              subject: payload.summary.subject,
            },
          };
          localStorage.setItem("bl_progress", JSON.stringify(progress));
          return {
            exam: { ...state.exam, submittedAt: payload.summary.submittedAt, status: "submitted" },
            results: { ...state.results, [payload.sessionId]: payload },
            progress,
          };
        }),
      resetExam: () => set({ exam: initialExam }),
      getResultBySessionId: (sessionId) => get().results[sessionId],
    }),
    {
      name: "brightlearn-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        catalogFilters: state.catalogFilters,
        results: state.results,
        settings: state.settings,
        progress: state.progress,
      }),
    },
  ),
);
