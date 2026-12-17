# English Buddy

A desktop-grade conversational English speaking partner and live grammar review workspace built with **React 19**, **Tailwind CSS v4**, **Express**, **SQLite (`node:sqlite`)**, and the **Google GenAI Interactions API (`@google/genai`)**.

## Highlights
- **Editorial Conversation Workspace**: Natural dialogue with **Maya**, an adaptive speaking partner who keeps conversations moving and explains words in English (or English + Hindi whenever you ask in Hindi) without interrupting your flow to lecture on grammar.
- **Live Grammar Review Dock**: Inline diff comparison (`Original` vs. `Corrected` vs. `Natural`), concise grammar explanations, and expandable vocabulary notes with phonetic transcriptions and Devanagari Hindi glosses.
- **Complete Study Suite**: Overview metrics ledger & 7-day charts, Daily Practice scenarios & sentence revision exercises, dictionary-style Vocabulary Lexicon with keyboard-driven Study Cards (`Space`, `←`, `→`, `M`), Grammar Log, CEFR Proficiency scale (`A1–C1`), Session History, and Dark/Light workspace themes.

## Running Locally

1. **Configure `GEMINI_API_KEY`**:
   Add your key to `.env` or paste it inside **Settings → AI Engine & Credentials**:
   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key
   PORT=3001
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

2. **Start Development Server**:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173`.
