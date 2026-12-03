import type { Language } from "./api";

export type { Language } from "./api";

export const languages: { id: Language; label: string; extension: string; monaco: string }[] = [
  { id: "mini", label: "MiniLang", extension: "mini", monaco: "javascript" },
  { id: "javascript", label: "JavaScript", extension: "js", monaco: "javascript" },
  { id: "typescript", label: "TypeScript", extension: "ts", monaco: "typescript" },
  { id: "python", label: "Python", extension: "py", monaco: "python" },
  { id: "cpp", label: "C++", extension: "cpp", monaco: "cpp" },
  { id: "c", label: "C", extension: "c", monaco: "c" },
  { id: "java", label: "Java", extension: "java", monaco: "java" },
];

export const starterCode: Record<Language, string> = {
  mini: 'let greeting = "Hello, world!";\nprint(greeting);\n\nlet answer = 6 * 7;\nprint(answer);',
  javascript: 'const greeting = "Hello, world!";\nconsole.log(greeting);\n\nconst answer = 6 * 7;\nconsole.log(answer);',
  typescript: 'const greeting: string = "Hello, world!";\nconsole.log(greeting);\n\nconst answer: number = 6 * 7;\nconsole.log(answer);',
  python: 'greeting = "Hello, world!"\nprint(greeting)\n\nanswer = 6 * 7\nprint(answer)',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, world!" << endl;\n    cout << 6 * 7 << endl;\n    return 0;\n}',
  c: '#include <stdio.h>\n\nint main() {\n    printf("Hello, world!\\n");\n    printf("%d\\n", 6 * 7);\n    return 0;\n}',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n        System.out.println(6 * 7);\n    }\n}',
};

export function languageForFile(name: string, fallback: string): Language {
  const ext = name.split(".").pop()?.toLowerCase();
  const match = languages.find((item) => item.extension === ext || item.id === fallback.toLowerCase());
  return (match?.id ?? "mini") as Language;
}
