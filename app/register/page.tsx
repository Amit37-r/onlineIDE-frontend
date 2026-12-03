import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import GoogleAuthShell from "@/components/GoogleAuthShell";
export default function RegisterPage() { return <Suspense><GoogleAuthShell><AuthForm mode="register"/></GoogleAuthShell></Suspense>; }

