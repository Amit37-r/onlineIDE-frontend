# Forge frontend

A Next.js + TypeScript interface for the compiler backend. It includes sign-in and registration, a project dashboard, saved project files, a Monaco editor, compile/run output and diagnostics, and AI error assistance.

## Run locally

1. Start the backend from the project root with `npm run dev` (port 4000).
2. In another terminal, enter `frontend`, install dependencies with `npm install`, and start Next.js with `npm run dev` (port 3001).
3. Copy `.env.local.example` to `.env.local` if your backend is not at `http://localhost:4000`, then set `BACKEND_API_URL`. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local` and the same `GOOGLE_CLIENT_ID` in the backend `.env`; add `http://localhost:3001` as an authorized JavaScript origin in Google Cloud Console.
4. Open `http://localhost:3001` and create an account.

The Next.js API route proxies requests to the backend and stores the access token in an HTTP-only cookie. Protected dashboard and workspace pages are guarded by Next.js middleware. Google sign-in uses a verified Google ID token; existing users are matched by verified email. AI assistance requires `GEMINI_API_KEY` configured on the backend. Compiler runs for non-Mini languages use the backend's configured Piston service.

## Component styles

Component styles live beside their components: `AuthForm.css`, `Dashboard.css`, `Workspace.css`, and `CodeEditor.css`. `app/globals.css` contains shared design tokens, resets, and shared button/brand styles.


