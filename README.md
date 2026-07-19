# StudyStack

A prototype for a combined notes + AI-tutor app for GTU (Gujarat Technological University) students.

Founded by Edith.

## What it does

- **Upload** — students/seniors upload notes (PDF, DOCX, or plain entries) for their course.
- **Verify** — notes get a trust badge from toppers or peer upvotes; anyone can view/download the uploaded PDF or read the extracted DOCX text.
- **AI Study Kit** — either look up a GTU subject code + branch + semester directly (uses live web search to find the real syllabus), or build a kit from a verified note. Choose which sections you want: summary, detailed important topics, likely exam questions, and/or flashcards. Output can be generated in Gujarati, English, Hindi, or Marathi.
- **Doubt Bot** — pick a branch, semester, and subject, then ask anything. It answers using general subject knowledge and buckets multi-part answers by topic; if verified notes exist for that subject, they're used as extra grounding.
- **Admin dashboard** — password-protected (demo password: `sharktank2026`). Shows real visitor counts (tracked via shared storage, starting at 0), notes/verification stats, activity log, and lets an admin delete or unverify notes.

## Status

This is a **frontend-only prototype** built as a single React component, originally created as a Claude.ai artifact. It calls the Anthropic API directly from the browser for the AI features (study kit generation, doubt bot, web search for GTU syllabus lookup).

Known limitations (intentional, for a prototype):
- No real backend — notes and votes reset on page refresh (visitor count persists via shared storage).
- No real user accounts — the admin password lives in the frontend code, which is fine for a demo gate but is **not real security**.
- PDF text extraction isn't done (PDFs are viewable/downloadable, not parsed); DOCX text extraction works via `mammoth`.
- Old-format `.doc` files have no in-browser preview.

## Running it

This file (`StudyStack.jsx`) was built to run inside Claude.ai's artifact environment, which provides:
- React, Tailwind (core utility classes only), and libraries like `recharts`, `lucide-react`, `mammoth` pre-loaded
- A `window.storage` key-value API for persistence
- A proxied Anthropic API endpoint at `/v1/messages` with no API key required

To run it as a standalone app outside that environment, you'll need to:
1. Set up a React project (e.g. Vite or Create React App) and install `recharts`, `lucide-react`, `mammoth`.
2. Replace the `fetch("https://api.anthropic.com/v1/messages", ...)` calls with calls to your own backend, which should hold your real Anthropic API key (never ship it in frontend code).
3. Replace `window.storage` calls with your own persistence layer (e.g. a small backend + database).

## License

Not yet decided — add a LICENSE file before making this repo public if you plan to open-source it.
