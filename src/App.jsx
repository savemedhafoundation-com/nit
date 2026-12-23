import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import RouteSEO from './components/RouteSEO';
import Home from './pages/Home';
import ProtectedRoute from './components/ProtectedRoute';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const PatientProfile = lazy(() => import('./pages/PatientProfile'));
const PatientTreatmentPlans = lazy(() => import('./pages/PatientTreatmentPlans'));
const PatientHistory = lazy(() => import('./pages/PatientHistory'));

const About = lazy(() => import('./pages/About'));
const Diseases = lazy(() => import('./pages/Diseases'));
const Boosters = lazy(() => import('./pages/Boosters'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogDetails = lazy(() => import('./pages/BlogDetails'));
const Ebooks = lazy(() => import('./pages/Ebooks'));
const EbookDetails = lazy(() => import('./pages/EbookDetails'));
const CaseStudies = lazy(() => import('./pages/CaseStudies'));
const CaseStudyDetails = lazy(() => import('./pages/CaseStudyDetails'));
const Contact = lazy(() => import('./pages/Contact'));
const MedicalReviewBoard = lazy(() => import('./pages/MedicalReviewBoard'));
const AuthorProfile = lazy(() => import('./pages/AuthorProfile'));
const SymptomChecker = lazy(() => import('./pages/SymptomChecker'));
const UploadReport = lazy(() => import('./pages/UploadReport'));
const ReportResult = lazy(() => import('./pages/ReportResult'));
const AIChatBot = lazy(() => import('@/components/AIChatBot'));

const PageFallback = () => (
  <div className="min-h-[40vh] bg-slate-50" aria-live="polite" />
);

function App() {
  const { pathname } = useLocation();
  const privatePage = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    const loadChat = () => setShowChat(true);

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(loadChat, { timeout: 3000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timerId = window.setTimeout(loadChat, 3000);
    return () => window.clearTimeout(timerId);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
      <ScrollToTop />
      <RouteSEO />
      <Navbar />
      <main className="flex-1 w-full">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />}>
                <Route index element={<PatientProfile />} />
                <Route path="history" element={<PatientHistory />} />
                <Route path="treatment-plans" element={<PatientTreatmentPlans />} />
              </Route>
            </Route>
            <Route path="/about" element={<About />} />
            <Route path="/diseases" element={<Diseases />} />
            <Route path="/boosters" element={<Boosters />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:id" element={<BlogDetails />} />
            <Route path="/ebooks" element={<Ebooks />} />
            <Route path="/ebooks/:id" element={<EbookDetails />} />
            <Route path="/case-studies" element={<CaseStudies />} />
            <Route path="/case-studies/:id" element={<CaseStudyDetails />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/medical-review-board" element={<MedicalReviewBoard />} />
            <Route path="/authors/:slug" element={<AuthorProfile />} />
            <Route path="/symptom-checker" element={<SymptomChecker />} />
            <Route path="/upload-report" element={<UploadReport />} />
            <Route path="/report-result" element={<ReportResult />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      {showChat && !privatePage && (
        <Suspense fallback={null}>
          <AIChatBot />
        </Suspense>
      )}
    </div>
  );
}

export default App;
