import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdDetailsPage } from './pages/AdDetailsPage';
import { AdEditPage } from './pages/AdEditPage';
import { AdsListPage } from './pages/AdsListPage';
import { NotFoundPage } from './pages/NotFoundPage';

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/ads" replace />} />
        <Route path="/ads" element={<AdsListPage />} />
        <Route path="/ads/:id" element={<AdDetailsPage />} />
        <Route path="/ads/:id/edit" element={<AdEditPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
