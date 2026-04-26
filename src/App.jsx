import { AnimatePresence, motion } from "framer-motion";
import { Route, Routes, useLocation } from "react-router-dom";
import ExamSessionAgent from "./agents/ExamSessionAgent";
import PaperBrowserAgent from "./agents/PaperBrowserAgent";
import ProgressAgent from "./agents/ProgressAgent";
import QuestionUploaderAgent from "./agents/QuestionUploaderAgent";
import ResultAgent from "./agents/ResultAgent";
import AppLayout from "./components/AppLayout";
import ScrollToTop from "./components/ScrollToTop";
import LandingPage from "./pages/LandingPage";
import NotFoundPage from "./pages/NotFoundPage";
import PaperDetailPage from "./pages/PaperDetailPage";
import SettingsPage from "./pages/SettingsPage";

const pageTransition = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.28, ease: "easeOut" },
};

function RoutedPage({ children }) {
  return <motion.div {...pageTransition}>{children}</motion.div>;
}

export default function App() {
  const location = useLocation();
  const isExamRoute = location.pathname.startsWith("/exam/");

  return (
    <AnimatePresence mode="wait">
      {isExamRoute ? (
        <Routes location={location} key={location.pathname}>
          <Route path="/exam/:paperId" element={<ExamSessionAgent />} />
        </Routes>
      ) : (
        <AppLayout>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<RoutedPage><LandingPage /></RoutedPage>} />
            <Route path="/papers" element={<RoutedPage><PaperBrowserAgent /></RoutedPage>} />
            <Route path="/papers/:paperId" element={<RoutedPage><PaperDetailPage /></RoutedPage>} />
            <Route path="/results/:sessionId" element={<RoutedPage><ResultAgent /></RoutedPage>} />
            <Route path="/ask" element={<RoutedPage><QuestionUploaderAgent /></RoutedPage>} />
            <Route path="/dashboard" element={<RoutedPage><ProgressAgent /></RoutedPage>} />
            <Route path="/settings" element={<RoutedPage><SettingsPage /></RoutedPage>} />
            <Route path="*" element={<RoutedPage><NotFoundPage /></RoutedPage>} />
          </Routes>
        </AppLayout>
      )}
    </AnimatePresence>
  );
}
