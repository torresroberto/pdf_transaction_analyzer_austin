import React, { useState } from 'react';
import { Upload, FileText, AlertCircle, Download, Search } from 'lucide-react';

export default function TransactionAnalyzer() {
  const [files, setFiles] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFileUpload = (e) => {
    const uploadedFiles = Array.from(e.target.files);
    setFiles(uploadedFiles);
    setTransactions([]);
    setError('');
  };

  const analyzeFileWithClaude = async (file) => {
    try {
      // Convert file to base64
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Call server proxy which forwards to Claude API (keeps API key secret)
      const response = await fetch('/api/claude', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'document',
                  source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64Data
                  }
                },
                {
                  type: 'text',
                  text: `Analyze this bank statement PDF and find ALL transactions related to:
1. "Eli" (any Zelle payment, transfer, or transaction to Eli)
2. "Laura Espinosa Samano" or "Espinosa Samano" (any transaction from or to this person)

For each matching transaction found, extract:
- Date (in MM/DD/YY format)
- Amount (include the dollar sign and negative sign if it's a payment/debit)
- Description (the full transaction description)

Return ONLY a JSON array with this exact format, no other text:
[
  {"date": "01/21/25", "amount": "-$644.00", "description": "Zelle payment to Eli Conf# su8i62k36"},
  {"date": "02/03/25", "amount": "-$705.00", "description": "Zelle payment to Eli Conf# u67q9invd"}
]

If no matching transactions are found, return an empty array: []`
                }
              ]
            }
          ]
        })
      });

      // Server returns the raw Claude response body; parse as JSON if possible
      let data;
      try {
        data = await response.json();
      } catch (e) {
        const text = await response.text();
        try { data = JSON.parse(text); } catch (e2) { data = { content: [{ type: 'text', text }] }; }
      }
      
      if (data.content && data.content.length > 0) {
        const textContent = data.content
          .filter(item => item.type === 'text')
          .map(item => item.text)
          .join('');
        
        // Extract JSON from the response
        const jsonMatch = textContent.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const transactions = JSON.parse(jsonMatch[0]);
          return transactions;
        }
      }
      
      return [];
    } catch (err) {
      console.error('Error analyzing file with Claude:', err);
      return [];
    }
  };

  const analyzeFiles = async () => {
    if (files.length === 0) {
      setError('Please upload PDF files first');
      return;
    }

    setIsProcessing(true);
    setError('');
    setTransactions([]);
    setProgress(0);

    const allTransactions = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress(Math.round(((i + 1) / files.length) * 100));

        const fileTransactions = await analyzeFileWithClaude(file);
        
        // Add filename to each transaction
        fileTransactions.forEach(t => {
          allTransactions.push({
            filename: file.name,
            date: t.date,
            amount: t.amount,
            description: t.description
          });
        });
      }

      setTransactions(allTransactions);
      
      if (allTransactions.length === 0) {
        setError('No matching transactions found in the uploaded files. Please ensure the PDFs contain transactions to Eli or Laura Espinosa Samano.');
      }
    } catch (err) {
      setError('Error processing files: ' + err.message);
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadCSV = () => {
    if (transactions.length === 0) return;

    const headers = ['File', 'Date', 'Amount', 'Description'];
    const csvContent = [
      headers.join(','),
      ...transactions.map(t => 
        [
          `"${t.filename}"`,
          `"${t.date}"`,
          `"${t.amount}"`,
          `"${t.description.replace(/"/g, '""')}"`
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (navigator.msSaveBlob) {
      // IE 10+
      navigator.msSaveBlob(blob, 'eli_transactions.csv');
    } else {
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = 'eli_transactions.csv';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 100);
    }
  };

  const getTotalAmount = () => {
    return transactions.reduce((sum, t) => {
      const amount = parseFloat(t.amount.replace(/[$,]/g, ''));
      return sum + amount;
    }, 0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center gap-3">
            <FileText className="text-indigo-600" />
            PDF Transaction Analyzer
          </h1>
          <p className="text-gray-600 mb-4">
            Upload bank statements to find transactions to Eli or Laura Espinosa Samano
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
            <p className="text-sm text-blue-800">
              <strong>Powered by Claude AI</strong> - Uses advanced AI to accurately read and analyze your PDFs
            </p>
          </div>

          <div className="mb-8">
            <label className="block mb-4">
              <div className="border-2 border-dashed border-indigo-300 rounded-lg p-8 text-center hover:border-indigo-500 transition cursor-pointer bg-indigo-50">
                <Upload className="mx-auto mb-3 text-indigo-600" size={48} />
                <p className="text-lg font-medium text-gray-700 mb-2">
                  Click to upload PDF files
                </p>
                <p className="text-sm text-gray-500 mb-2">
                  Upload up to 60 bank statement PDFs
                </p>
                <p className="text-xs text-blue-600">
                  Searches for: Zelle payments to Eli, transfers to Eli, and Laura Espinosa Samano
                </p>
                <input
                  type="file"
                  multiple
                  accept=".pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </label>

            {files.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-900">
                  {files.length} file{files.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}
          </div>

          <button
            onClick={analyzeFiles}
            disabled={isProcessing || files.length === 0}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <Search size={20} />
            {isProcessing ? `Analyzing... ${progress}%` : 'Analyze Files'}
          </button>

          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {transactions.length > 0 && (
            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">
                    Found {transactions.length} Transaction{transactions.length !== 1 ? 's' : ''}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    Total: <span className="font-semibold text-gray-800">${getTotalAmount().toFixed(2)}</span>
                  </p>
                </div>
                <button
                  onClick={downloadCSV}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                >
                  <Download size={18} />
                  Download CSV
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-indigo-100">
                      <th className="border border-indigo-200 px-4 py-3 text-left font-semibold text-gray-700">
                        File
                      </th>
                      <th className="border border-indigo-200 px-4 py-3 text-left font-semibold text-gray-700">
                        Date
                      </th>
                      <th className="border border-indigo-200 px-4 py-3 text-left font-semibold text-gray-700">
                        Amount
                      </th>
                      <th className="border border-indigo-200 px-4 py-3 text-left font-semibold text-gray-700">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-200 px-4 py-3 text-sm">
                          {t.filename}
                        </td>
                        <td className="border border-gray-200 px-4 py-3 text-sm">
                          {t.date}
                        </td>
                        <td className="border border-gray-200 px-4 py-3 text-sm font-semibold">
                          {t.amount}
                        </td>
                        <td className="border border-gray-200 px-4 py-3 text-sm text-gray-600">
                          {t.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}