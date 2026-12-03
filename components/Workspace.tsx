"use client";
import "./Workspace.css";
import ThemeToggle from "@/components/ThemeToggle";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import CodeEditor from "@/components/CodeEditor";
import { api, json, type CodeFile, type CompileResult, type Diagnostic, type Project, type User, ApiClientError } from "@/lib/api";
import { languages, languageForFile, starterCode, type Language } from "@/lib/languages";

export default function Workspace() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [file, setFile] = useState<CodeFile | null>(null);
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState<Language>("mini");
  const [savedSource, setSavedSource] = useState("");
  const [savedLanguage, setSavedLanguage] = useState<Language>("mini");
  const [result, setResult] = useState<CompileResult | null>(null);
  const [activeResult, setActiveResult] = useState<"output" | "problems" | "ast">("output");
  const [focusLine, setFocusLine] = useState<number | null>(null);
  const [assistantTab, setAssistantTab] = useState<"explain" | "fix">("explain");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newFile, setNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState("main.mini");
  const dirty = source !== savedSource || language !== savedLanguage;
  const selectedLanguage = useMemo(() => languages.find((item) => item.id === language)!, [language]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [projectData, fileList, profile] = await Promise.all([
        api<Project>(`/projects/${projectId}`), api<CodeFile[]>(`/projects/${projectId}/files`), api<User>("/me"),
      ]);
      setProject(projectData); setFiles(fileList); setUser(profile);
      const preferred = new URLSearchParams(window.location.search).get("file");
      const chosen = fileList.find((entry) => entry.id === preferred) ?? fileList[0] ?? null;
      const chosenLanguage = chosen ? languageForFile(chosen.name, chosen.language) : "mini";
      setFile(chosen); setSource(chosen?.sourceCode ?? ""); setLanguage(chosenLanguage);
      setSavedSource(chosen?.sourceCode ?? ""); setSavedLanguage(chosenLanguage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open this project.");
      if (cause instanceof ApiClientError && cause.status === 401) router.replace("/login");
    } finally { setLoading(false); }
  }, [projectId, router]);
  useEffect(() => { void load(); }, [load]);

  async function selectFile(next: CodeFile) {
    if (dirty && !window.confirm("Discard unsaved changes and open another file?")) return;
    const nextLanguage = languageForFile(next.name, next.language);
    setFile(next); setSource(next.sourceCode); setLanguage(nextLanguage);
    setSavedSource(next.sourceCode); setSavedLanguage(nextLanguage); setResult(null); setAiAnswer("");
    router.replace(`/workspace/${projectId}?file=${next.id}`);
  }
  async function save() {
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await api<CodeFile>(`/files/${file.id}`, json("PATCH", { sourceCode: source, language }));
      setFile(updated); setFiles((items) => items.map((item) => item.id === updated.id ? updated : item));
      setSavedSource(source); setSavedLanguage(language); setNotice("Saved"); window.setTimeout(() => setNotice(""), 1800);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this file."); }
    finally { setBusy(false); }
  }
  async function createFile(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    const newLanguage = languageForFile(newFileName, "mini");
    try {
      const created = await api<CodeFile>(`/projects/${projectId}/files`, json("POST", { name: newFileName, language: newLanguage, sourceCode: starterCode[newLanguage] }));
      setFiles((items) => [...items, created]); setFile(created); setSource(created.sourceCode); setSavedSource(created.sourceCode);
      setLanguage(newLanguage); setSavedLanguage(newLanguage); setResult(null); setNewFile(false);
      router.replace(`/workspace/${projectId}?file=${created.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create file."); }
    finally { setBusy(false); }
  }
  async function run(action: "compile" | "execute") {
    if (!file) { setError("Create a file before compiling."); return; }
    setBusy(true); setError(""); setResult(null); setAiAnswer(""); setFocusLine(null);
    setActiveResult(action === "compile" ? "problems" : "output");
    try {
      const response = await api<CompileResult>(`/code/${action}`, json("POST", { source, language }));
      setResult(response); if (!response.ok) setActiveResult("problems");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Compilation request failed."); }
    finally { setBusy(false); }
  }
  async function askAi(mode: "explain-error" | "suggest-fix") {
    const diagnostic = result?.diagnostics[0]; if (!diagnostic) return;
    setAiBusy(true); setError(""); setAiAnswer(""); setAssistantTab(mode === "explain-error" ? "explain" : "fix");
    try {
      const data = await api<{ explanation?: string; suggestedFix?: string }>(`/ai/${mode}`, json("POST", { source, diagnostic }));
      setAiAnswer(data.explanation || data.suggestedFix || "The assistant returned an empty response.");
    } catch (cause) { setAiAnswer(cause instanceof Error ? cause.message : "AI help is unavailable right now."); }
    finally { setAiBusy(false); }
  }
  async function signOut() {
    try { await api("/auth/logout", json("POST")); }
    finally { router.replace("/login"); router.refresh(); }
  }

  const diagnostics: Diagnostic[] = result?.diagnostics || [];
  const markerDiagnostics = diagnostics.map((diagnostic) => ({ ...diagnostic, severity: diagnostic.severity || "error" }));
  if (loading) return <main className="workspace-loading"><div className="loading-mark">⌘</div><p>Opening your workspace…</p></main>;
  if (error && !project) return <main className="workspace-error"><div className="error-card"><div className="error-mark">!</div><h1>We couldn’t open this project</h1><p>{error}</p><button className="primary-button" onClick={() => router.push("/dashboard")}>Back to projects</button></div></main>;

  return <main className="ide-shell">
    <header className="ide-topbar"><a className="brand" href="/dashboard"><span className="brand-mark">⌘</span><span>forge<span className="brand-period">.</span></span></a><span className="top-divider"/><button className="back-projects" onClick={() => router.push("/dashboard")}>Projects <span>›</span> <b>{project?.name}</b></button><div className="ide-top-spacer"/><ThemeToggle/><span className="save-indicator"><i className={dirty ? "dirty" : ""}/>{notice || (dirty ? "Unsaved changes" : "All changes saved")}</span><button className="user-avatar" title={user?.name}>{(user?.name || "F").slice(0, 1).toUpperCase()}</button><button className="text-button signout-small" onClick={signOut}>Sign out</button></header>
    <div className="ide-layout">
      <aside className="file-explorer"><div className="explorer-heading"><span>EXPLORER</span><button title="New file" onClick={() => { setNewFile(true); setNewFileName(`main.${selectedLanguage.extension}`); }}>＋</button></div><div className="project-tree"><div className="tree-project"><span>⌄</span> {project?.name}</div>{files.map((entry) => <button className={`tree-file ${file?.id === entry.id ? "selected" : ""}`} key={entry.id} onClick={() => void selectFile(entry)}><span className="file-tree-icon">◈</span>{entry.name}{entry.id === file?.id && dirty && <i/>}</button>)}{!files.length && <div className="no-files">No files yet. Create one to begin.</div>}{newFile && <form className="new-file-form" onSubmit={createFile}><input autoFocus value={newFileName} onChange={(e) => setNewFileName(e.target.value)} aria-label="New file name" required/><div><button type="button" onClick={() => setNewFile(false)}>Cancel</button><button disabled={busy}>Create</button></div></form>}</div><div className="explorer-bottom"><div className="explorer-help">✳<span><b>Need a hand?</b><br/>Run your code, then ask Forge AI.</span></div></div></aside>
      <section className="ide-main">
        <div className="ide-breadcrumb"><span>{project?.name}</span><b>/</b><span>{file?.name || "No file selected"}</span><span className="local-badge">WORKSPACE</span></div>
        {error && <div className="workspace-alert" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
        <div className="ide-toolbar"><div className="file-language"><label htmlFor="language">LANGUAGE</label><select id="language" value={language} onChange={(event) => { setLanguage(event.target.value as Language); setResult(null); setAiAnswer(""); }} disabled={!file}>{languages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></div><div className="ide-toolbar-spacer"/><button className="subtle-button" onClick={() => void save()} disabled={!file || !dirty || busy}>↥ {busy && dirty ? "Saving…" : "Save"}</button><button className="compile-button" onClick={() => void run("compile")} disabled={busy || !file}>✓ Compile</button><button className="run-button" onClick={() => void run("execute")} disabled={busy || !file}>▶ {busy ? "Working…" : "Run code"}<kbd>Ctrl ↵</kbd></button></div>
        <div className="monaco-card"><div className="monaco-title"><span className="file-tree-icon">◈</span>{file?.name || "Untitled"}{dirty && <i/>}<span className="monaco-info">UTF-8 <b>·</b> {selectedLanguage.label}</span></div>{file ? <div className="monaco-area"><CodeEditor value={source} language={selectedLanguage.monaco} onChange={setSource} diagnostics={markerDiagnostics} focusLine={focusLine} onRun={() => void run("execute")}/></div> : <div className="no-file-panel"><div>⌘</div><h3>Start with a new file</h3><p>Your project is ready for its first program.</p><button className="primary-button" onClick={() => setNewFile(true)}>Create a file →</button></div>}<div className="monaco-status"><span><i/> {dirty ? "Modified" : "Ready"}</span><span>{source.split("\n").length} lines <b>·</b> {source.length} characters</span></div></div>
        <section className="compiler-panel"><div className="compiler-tabs"><button className={activeResult === "output" ? "active" : ""} onClick={() => setActiveResult("output")}>⌁ Output</button><button className={activeResult === "problems" ? "active" : ""} onClick={() => setActiveResult("problems")}>⚠ Problems {diagnostics.length > 0 && <i>{diagnostics.length}</i>}</button>{language === "mini" && result?.ast != null && <button className={activeResult === "ast" ? "active" : ""} onClick={() => setActiveResult("ast")}>⌘ AST</button>}<span className="compiler-state">{result ? result.ok ? <><i className="good"/> Finished successfully</> : <><i className="bad"/> Finished with errors</> : "Ready to compile"}</span></div><div className="compiler-content">{activeResult === "output" ? result?.ok ? <pre>{result.output || <span className="no-output">Program finished with no output.</span>}</pre> : <div className="compiler-empty">Run your program to see the output here.</div> : activeResult === "problems" ? diagnostics.length ? <div className="diagnostics-list">{diagnostics.map((item, index) => <button className="diagnostic-row" key={index} onClick={() => setFocusLine(item.line || 1)}><span className="diagnostic-error-icon">!</span><span className="diagnostic-message"><b>{item.message}</b><small>{item.source || "compiler"}</small></span><span className="diagnostic-location">Ln {item.line || 1}, Col {item.column || 1} <b>↗</b></span></button>)}</div> : <div className="compiler-empty">{result?.ok ? "No problems found. Looking good." : "Compile or run your code to see diagnostics."}</div> : <pre className="ast-view">{JSON.stringify(result?.ast ?? {}, null, 2)}</pre>}</div></section>
      </section>
      <aside className="assistant-panel"><div className="assistant-heading"><span className="assistant-spark">✳</span><div><b>Forge AI</b><small>Your coding companion</small></div><span className="ai-beta">BETA</span></div><div className="assistant-tabs"><button className={assistantTab === "explain" ? "active" : ""} onClick={() => setAssistantTab("explain")}>Explain error</button><button className={assistantTab === "fix" ? "active" : ""} onClick={() => setAssistantTab("fix")}>Suggest fix</button></div>{diagnostics[0] ? <><div className="assistant-context"><span>SELECTED DIAGNOSTIC</span><p>{diagnostics[0].message}</p><small>Line {diagnostics[0].line || 1}, column {diagnostics[0].column || 1}</small></div><div className="assistant-actions"><button onClick={() => void askAi("explain-error")} disabled={aiBusy}>✳ Explain this error</button><button onClick={() => void askAi("suggest-fix")} disabled={aiBusy}>⌁ Suggest a fix</button></div>{aiBusy ? <div className="ai-response ai-loading"><span className="loading-pulse"/> Thinking through the error…</div> : aiAnswer ? <div className="ai-response"><div className="ai-response-title">{assistantTab === "explain" ? "IN PLAIN LANGUAGE" : "POSSIBLE FIX"}<button title="Copy response" onClick={() => void navigator.clipboard.writeText(aiAnswer)}>Copy</button></div><p>{aiAnswer}</p>{assistantTab === "fix" && <small className="ai-note">Review the suggestion before applying it to your code.</small>}</div> : <div className="assistant-empty"><div className="assistant-empty-art">✳</div><b>{assistantTab === "explain" ? "Let’s make sense of it." : "Let’s find a way forward."}</b><p>{assistantTab === "explain" ? "Get a plain-language explanation of the selected compiler diagnostic." : "Ask for a possible correction based on your code and diagnostic."}</p></div>}</> : <div className="assistant-empty assistant-no-error"><div className="assistant-empty-art">✳</div><b>Your AI helper is ready.</b><p>Compile code with an error, then ask for an explanation or a possible fix.</p><span className="ai-private">AI calls stay on your backend.</span></div>}<div className="assistant-disclaimer">AI suggestions can be inaccurate. Review before using.</div></aside>
    </div>
  </main>;
}


