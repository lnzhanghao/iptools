import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from './pages/Home';
import Study from './pages/Study';
import Success from './pages/Success';
import Report from './pages/Report';
import DataCheck from './pages/DataCheck';
import ImportWorkbench from './pages/ImportWorkbench';
import WordBank from './pages/WordBank';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/study" element={<Study />} />
        <Route path="/success" element={<Success />} />
        <Route path="/report" element={<Report />} />
        <Route path="/data-check" element={<DataCheck />} />
        <Route path="/import" element={<ImportWorkbench />} />
        <Route path="/wordbank" element={<WordBank />} />
      </Routes>
    </Router>
  );
}
