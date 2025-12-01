# PDF Transaction Analyzer (local dev)

Quick steps to run this React + Vite project locally.

Prerequisites:
- Node.js (>= 18 recommended)
- npm or yarn

Install and run:

Install and run (client + proxy server):

```powershell
cd D:\ProyectRepos\pdf_transaction_analyzer_austin
npm install
copy NUL .env
notepad .env   # then add CLAUDE_API_KEY=your_key_here and save
npm run dev
```

Open `http://localhost:5173` in your browser.

Notes:
- The main UI component is the file `pdf_transaction_analyzer_austin.tsx` at the repository root.
- The app now uses a local Express proxy at `/api/claude` to forward requests to Anthropic/Claude. Set your API key in a `.env` file as `CLAUDE_API_KEY=sk-...` before running.
- Tailwind is included and configured; the `src/global.css` contains Tailwind directives. If you don't want Tailwind's CLI/process, the CSS file contains fallback styles so the UI remains usable.
- The server listens on port `3001` by default and the dev script runs both the client and server concurrently.
