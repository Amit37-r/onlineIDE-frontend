import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import GoogleAuthShell from "@/components/GoogleAuthShell";
export default function LoginPage() { return <Suspense><GoogleAuthShell><AuthForm mode="login"/></GoogleAuthShell></Suspense>; }

