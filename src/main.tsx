import React from 'react';
import { createRoot } from 'react-dom/client';
import TransactionAnalyzer from '../pdf_transaction_analyzer_austin';
import './global.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <TransactionAnalyzer />
  </React.StrictMode>
);
