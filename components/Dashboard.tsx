"use client";
import "./Dashboard.css";
import ThemeToggle from "@/components/ThemeToggle";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, json, type Project, type User, ApiClientError } from "@/lib/api";

function initials(name: string) { return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "F"; }
export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [items, profile] = await Promise.all([api<Project[]>("/projects"), api<User>("/me")]);
      setProjects(items); setUser(profile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your workspace.");
      if (cause instanceof ApiClientError && cause.status === 401) router.replace("/login");
    } finally { setLoading(false); }
  }, [router]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function createProject(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const project = await api<Project>("/projects", json("POST", { name, description }));
      const file = await api<{ id: string }>(`/projects/${project.id}/files`, json("POST", { name: "main.mini", language: "mini", sourceCode: 'let greeting = "Hello, world!";\nprint(greeting);' }));
      router.push(`/workspace/${project.id}?file=${file.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create project."); }
    finally { setBusy(false); }
  }
  async function remove(project: Project) {
    if (!window.confirm(`Delete “${project.name}” and its files?`)) return;
    try { await api<void>(`/projects/${project.id}`, json("DELETE")); setProjects((items) => items.filter((item) => item.id !== project.id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete project."); }
  }
  async function logout() {
    try { await api("/auth/logout", json("POST")); }
    finally { router.replace("/login"); router.refresh(); }
  }

  return <main className="dashboard-page">
    <header className="dash-nav"><a className="brand" href="/dashboard"><span className="brand-mark">⌘</span><span>forge<span className="brand-period">.</span></span></a><div className="dash-theme"><ThemeToggle/></div><div className="dash-nav-right"><span className="dash-plan"><i/> Compiler workspace</span><span className="dash-user"><span className="user-avatar">{initials(user?.name || "F")}</span>{user?.name || "Your workspace"}</span><button className="text-button" onClick={logout}>Sign out</button></div></header>
    <section className="dash-content">
      <div className="dash-welcome"><div><div className="dash-kicker">YOUR WORKSPACE</div><h1>Good to see you, {user?.name?.split(" ")[0] || "builder"}.</h1><p>Your next idea is only a few lines away.</p></div><button className="primary-button" onClick={() => { setCreating(true); setName(""); setDescription(""); }}>＋ New project</button></div>
      {error && <div className="notice-error">{error}</div>}
      <div className="section-heading"><div><h2>Projects</h2><span>{projects.length} {projects.length === 1 ? "project" : "projects"}</span></div><button className="subtle-button" onClick={() => void refresh()}>↻ Refresh</button></div>
      {loading ? <div className="loading-grid"><div/><div/><div/></div> : projects.length ? <div className="project-grid">{projects.map((project, index) => <article className="project-card" key={project.id}><button className="project-open" onClick={() => router.push(`/workspace/${project.id}`)}><div className={`project-art art-${index % 4}`}><span>{project.name.slice(0, 1).toUpperCase()}</span><i>⌘</i></div><div className="project-details"><h3>{project.name}</h3><p>{project.description || "A place for your code experiments."}</p><div className="project-meta"><span><b/> Updated {new Date(project.updatedAt).toLocaleDateString()}</span><span>Open workspace →</span></div></div></button><button className="project-menu" title="Delete project" onClick={() => void remove(project)}>···</button></article>)}</div> : <div className="empty-projects"><div className="empty-project-icon">⌘</div><h3>Your workspace starts here</h3><p>Create a project to save files, compile code, and get AI help with errors.</p><button className="primary-button" onClick={() => setCreating(true)}>Create your first project <span>→</span></button></div>}
      <div className="dash-tip"><div className="tip-glyph">✳</div><div><strong>Start with an idea, not a setup.</strong><p>Forge keeps your editor, compiler, and AI helper together in one calm workspace.</p></div><span className="tip-label">FORGE NOTE 01</span></div>
    </section>
    {creating && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreating(false); }}><form className="project-modal" onSubmit={createProject}><button type="button" className="modal-close" onClick={() => setCreating(false)}>×</button><div className="auth-eyebrow">A FRESH CANVAS</div><h2>Create a project</h2><p>Give this workspace a name. You can change it later.</p>{error && <div className="notice-error">{error}</div>}<label>Project name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="My first compiler project" required maxLength={120}/></label><label>Description <span className="optional">OPTIONAL</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you exploring?" maxLength={1000}/></label><div className="modal-actions"><button type="button" className="subtle-button" onClick={() => setCreating(false)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? "Creating…" : "Create project →"}</button></div></form></div>}
  </main>;
}

