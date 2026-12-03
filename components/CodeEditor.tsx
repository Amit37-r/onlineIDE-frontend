"use client";
import "./CodeEditor.css";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { editor } from "monaco-editor";
import type { Diagnostic } from "@/lib/api";

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false, loading: () => <div className="monaco-loading">Opening editor…</div> });
type Props = { value: string; language: string; onChange: (value: string) => void; diagnostics: Diagnostic[]; focusLine?: number | null; onRun: () => void };
export default function CodeEditor({ value, language, onChange, diagnostics, focusLine, onRun }: Props) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import("monaco-editor") | null>(null);
  const onRunRef = useRef(onRun);
  const [theme, setTheme] = useState("forge-light");
  useEffect(() => { onRunRef.current = onRun; }, [onRun]);
  useEffect(() => {
    const sync = () => setTheme(document.documentElement.dataset.theme === "dark" ? "forge-dark" : "forge-light");
    sync(); window.addEventListener("forge-theme-change", sync);
    return () => window.removeEventListener("forge-theme-change", sync);
  }, []);
  const onMount = (instance: editor.IStandaloneCodeEditor, monaco: typeof import("monaco-editor")) => {
    editorRef.current = instance; monacoRef.current = monaco;
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => onRunRef.current());
  };
  useEffect(() => {
    const instance = editorRef.current; const monaco = monacoRef.current;
    if (!instance || !monaco) return;
    const model = instance.getModel(); if (!model) return;
    const severity = (value: string) => value === "warning" ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error;
    monaco.editor.setModelMarkers(model, "forge", diagnostics.map((item) => ({ startLineNumber: item.line || 1, endLineNumber: item.line || 1, startColumn: item.column || 1, endColumn: (item.column || 1) + 1, message: item.message, severity: severity(item.severity || "error") })));
  }, [diagnostics]);
  useEffect(() => {
    if (focusLine && editorRef.current) { editorRef.current.revealLineInCenter(focusLine); editorRef.current.setPosition({ lineNumber: focusLine, column: 1 }); editorRef.current.focus(); }
  }, [focusLine]);
  return <Monaco height="100%" language={language} value={value} onChange={(next) => onChange(next || "")} onMount={onMount} theme={theme}
    beforeMount={(monaco) => {
      monaco.editor.defineTheme("forge-light", { base: "vs", inherit: true, rules: [{ token: "keyword", foreground: "8069AC" }, { token: "string", foreground: "9B83C4" }, { token: "comment", foreground: "A2A0AA", fontStyle: "italic" }], colors: { "editor.background": "#FFFFFF", "editor.foreground": "#28233C", "editorLineNumber.foreground": "#BDB7C8", "editorLineNumber.activeForeground": "#8069AC", "editor.lineHighlightBackground": "#F8F6FC", "editorCursor.foreground": "#8069AC", "editor.selectionBackground": "#D9CDEF" } });
      monaco.editor.defineTheme("forge-dark", { base: "vs-dark", inherit: true, rules: [{ token: "keyword", foreground: "C2A9E7" }, { token: "string", foreground: "D9CDEF" }, { token: "comment", foreground: "9991A9", fontStyle: "italic" }], colors: { "editor.background": "#211E2D", "editor.foreground": "#F4F1FA", "editorLineNumber.foreground": "#726B80", "editorLineNumber.activeForeground": "#D9CDEF", "editor.lineHighlightBackground": "#28233C", "editorCursor.foreground": "#D9CDEF", "editor.selectionBackground": "#4D4262" } });
    }}
    options={{ minimap: { enabled: false }, fontSize: 13, fontFamily: "DM Mono, Consolas, monospace", lineHeight: 23, padding: { top: 18, bottom: 14 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4, wordWrap: "off", renderLineHighlight: "line", overviewRulerLanes: 0, scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 }, quickSuggestions: true }} />;
}
