/**
 * src/App.jsx — Root component with route definitions
 *
 * Route Map:
 *  /            → HomePage    (select role, start interview)
 *  /interview   → InterviewPage (answer questions one by one)
 *  /results/:id → ResultPage  (show AI evaluation for an interview)
 *  /dashboard   → DashboardPage (history of all past interviews)
 */

import React from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import InterviewPage from "./pages/InterviewPage";
import ResultPage from "./pages/ResultPage";
import DashboardPage from "./pages/DashboardPage";

function App() {
  return (
    <div className="app-wrapper">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/interview" element={<InterviewPage />} />
          <Route path="/results/:id" element={<ResultPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
