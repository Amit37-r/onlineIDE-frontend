"use client";
import "./AuthForm.css";
import ThemeToggle from "@/components/ThemeToggle";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, json, ApiClientError } from "@/lib/api";

type Props = { mode: "login" | "register" };
export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      if (isRegister) {
        await api("/auth/register", json("POST", { name, email, password }));
        router.push("/login?registered=1");
      } else {
        await api("/auth/login", json("POST", { email, password }));
        const next = params.get("next");
        router.push(next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  async function signInWithGoogle(response: CredentialResponse) {
    if (!response.credential) { setError("Google sign-in did not return a credential."); return; }
    setError(""); setBusy(true);
    try {
      await api("/auth/google", json("POST", { credential: response.credential }));
      const next = params.get("next");
      router.push(next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : "Could not sign in with Google.");
    } finally { setBusy(false); }
  }
  return <main className="auth-page">
    <div className="auth-aside">
      <a className="brand auth-brand" href="/login"><span className="brand-mark">⌘</span><span>forge<span className="brand-period">.</span></span></a>
      <div className="auth-pitch">
        <div className="auth-kicker"><span className="save-dot"/> YOUR IDE, IN THE BROWSER</div>
        <h1>Ideas become<br/><em>programs.</em></h1>
        <p>A focused space to write code, understand errors, and keep your experiments moving.</p>
        <div className="pitch-code"><div><i/><i/><i/><span>main.mini</span></div><pre><b>let</b> idea = <strong>"something new"</strong>;{"\n"}<b>print</b>(idea);</pre><div className="pitch-success"><span>✓</span> Ready to run</div></div>
      </div>
      <div className="auth-aside-foot">Built for curious minds <span>·</span> Powered by your compiler</div>
    </div>
    <section className="auth-main"><ThemeToggle/><div className="auth-card">
      <div className="auth-mobile-brand"><span className="brand-mark">⌘</span> forge<span className="brand-period">.</span></div>
      <div className="auth-eyebrow">{isRegister ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</div>
      <h2>{isRegister ? "Start building" : "Sign in to Forge"}</h2>
      <p className="auth-subtitle">{isRegister ? "A home for all the code you’re figuring out." : "Pick up where your last idea left off."}</p>
      {!isRegister && params.get("registered") && <div className="notice-success">Account created. Sign in to continue.</div>}
      {error && <div className="notice-error" role="alert">{error}</div>}
      {googleClientId ? <>
        <div className="oauth-button"><GoogleLogin onSuccess={(response) => { void signInWithGoogle(response); }} onError={() => setError("Google sign-in was cancelled or failed.")} text="continue_with" shape="rectangular" theme="outline" size="large" width="320"/></div>
        <div className="oauth-divider"><span>OR CONTINUE WITH EMAIL</span></div>
      </> : <div className="oauth-unavailable"><button type="button" disabled><span className="google-g">G</span> Continue with Google</button><small>Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable Google sign-in.</small></div>}      <form className="auth-form" onSubmit={submit}>
        {isRegister && <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" autoComplete="name" required maxLength={120}/></label>}
        <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required/></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={8}/></label>
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}<span>→</span></button>
      </form>
      <div className="auth-switch">{isRegister ? "Already have an account?" : "New to Forge?"} <a href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</a></div>
      <div className="auth-privacy">Your code stays in your workspace.</div>
    </div></section>
  </main>;
}


