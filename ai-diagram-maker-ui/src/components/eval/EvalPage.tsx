"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface EvalResult {
  direct: { svg?: string; d2Code?: string; error?: string };
  plan: { planText?: string; svg?: string; d2Code?: string; error?: string };
}

const DEFAULT_PROMPTS = [
  "Create a flowchart for a user login and registration process with email verification",
  "Draw a sequence diagram showing how OAuth 2.0 authorization code flow works between a browser, app server, and auth provider",
  "Create a system architecture diagram for an e-commerce platform with a frontend, API gateway, microservices, and databases",
  "Make a diagram showing my app",
];

const STORAGE_KEY = "eval-prompts";

function loadPrompts(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return DEFAULT_PROMPTS;
}

function SvgView({ svg, label }: { svg: string; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div
        className="overflow-auto border rounded p-2 bg-white min-h-[200px] max-h-[500px]"
        dangerouslySetInnerHTML={{ __html: svg }}
        style={{ maxWidth: "100%" }}
      />
    </div>
  );
}

function CodeBlock({ code, summary }: { code: string; summary: string }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground select-none">
        {summary}
      </summary>
      <pre className="text-xs overflow-auto p-2 bg-muted rounded mt-1 max-h-[300px] whitespace-pre-wrap break-all">
        {code}
      </pre>
    </details>
  );
}

export default function EvalPage() {
  const [prompts, setPrompts] = useState<string[]>([]);
  const [newPrompt, setNewPrompt] = useState("");
  const [isRunning, setIsRunning] = useState<string | null>(null); // holds the running prompt
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [result, setResult] = useState<EvalResult | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isApplyingFeedback, setIsApplyingFeedback] = useState(false);
  const [updatedPrompt, setUpdatedPrompt] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [isGeneratingPrompts, setIsGeneratingPrompts] = useState(false);
  const [runAllActive, setRunAllActive] = useState(false);
  const runAllRef = useRef(false);

  // Load from localStorage on mount
  useEffect(() => {
    setPrompts(loadPrompts());
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (prompts.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
    }
  }, [prompts]);

  async function runPrompt(prompt: string) {
    setIsRunning(prompt);
    setSelectedPrompt(prompt);
    setResult(null);
    setUpdatedPrompt(null);
    setSaveStatus("idle");

    try {
      const res = await fetch("/api/eval/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setResult({
        direct: { error: String(e) },
        plan: { error: String(e) },
      });
    } finally {
      setIsRunning(null);
    }
  }

  async function runAll() {
    runAllRef.current = true;
    setRunAllActive(true);
    for (const prompt of prompts) {
      if (!runAllRef.current) break;
      await runPrompt(prompt);
    }
    runAllRef.current = false;
    setRunAllActive(false);
  }

  function stopRunAll() {
    runAllRef.current = false;
    setRunAllActive(false);
  }

  function addPrompt() {
    const trimmed = newPrompt.trim();
    if (!trimmed) return;
    setPrompts((prev) => [...prev, trimmed]);
    setNewPrompt("");
  }

  function deletePrompt(index: number) {
    setPrompts((prev) => prev.filter((_, i) => i !== index));
  }

  async function generatePrompts() {
    setIsGeneratingPrompts(true);
    try {
      const res = await fetch("/api/eval/generate-prompts");
      const data = await res.json();
      if (data.prompts) {
        setPrompts((prev) => [...prev, ...data.prompts]);
      }
    } catch (e) {
      console.error("Failed to generate prompts:", e);
    } finally {
      setIsGeneratingPrompts(false);
    }
  }

  async function applyFeedback() {
    if (!feedback.trim()) return;
    setIsApplyingFeedback(true);
    setUpdatedPrompt(null);
    setSaveStatus("idle");
    try {
      const res = await fetch("/api/eval/apply-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback }),
      });
      const data = await res.json();
      if (data.updatedPrompt) {
        setUpdatedPrompt(data.updatedPrompt);
      }
    } catch (e) {
      console.error("Failed to apply feedback:", e);
    } finally {
      setIsApplyingFeedback(false);
    }
  }

  async function savePrompt() {
    if (!updatedPrompt) return;
    setIsSaving(true);
    setSaveStatus("idle");
    try {
      const res = await fetch("/api/eval/save-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updatedPrompt }),
      });
      const data = await res.json();
      setSaveStatus(data.success ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  }

  const someRunning = isRunning !== null;

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      {/* Left panel: Prompt Manager */}
      <div className="lg:w-80 xl:w-96 flex-shrink-0 flex flex-col border-r overflow-hidden">
        <div className="p-4 border-b">
          <h1 className="text-lg font-semibold">Plan Mode Eval</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compare direct vs plan-based diagram generation
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {prompts.map((prompt, i) => (
            <div
              key={i}
              className={`group flex items-start gap-2 p-2 rounded border text-sm cursor-pointer transition-colors
                ${selectedPrompt === prompt ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
              onClick={() => setSelectedPrompt(prompt)}
            >
              <span className="flex-1 line-clamp-2 text-xs leading-relaxed">{prompt}</span>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 flex-shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-xs"
                  disabled={someRunning}
                  onClick={(e) => { e.stopPropagation(); runPrompt(prompt); }}
                >
                  {isRunning === prompt ? "..." : "Run"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-1.5 text-xs text-muted-foreground hover:text-destructive"
                  onClick={(e) => { e.stopPropagation(); deletePrompt(i); }}
                >
                  ×
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t flex flex-col gap-2 flex-shrink-0">
          <div className="flex gap-2">
            <Textarea
              placeholder="Add a test prompt..."
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              className="text-xs min-h-[60px] max-h-[120px] overflow-y-auto resize-none"
              onKeyDown={(e) => { if (e.key === "Enter" && e.metaKey) addPrompt(); }}
            />
          </div>
          <Button size="sm" variant="outline" className="w-full text-xs" onClick={addPrompt} disabled={!newPrompt.trim()}>
            + Add Prompt
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="w-full text-xs"
            onClick={generatePrompts}
            disabled={isGeneratingPrompts}
          >
            {isGeneratingPrompts ? "Generating..." : "✨ Generate Prompts"}
          </Button>
          {runAllActive ? (
            <Button size="sm" variant="destructive" className="w-full text-xs" onClick={stopRunAll}>
              Stop
            </Button>
          ) : (
            <Button
              size="sm"
              className="w-full text-xs"
              onClick={runAll}
              disabled={someRunning || prompts.length === 0}
            >
              ▶ Run All
            </Button>
          )}
        </div>
      </div>

      {/* Right panel: Comparison View */}
      <div className="flex-1 overflow-y-auto">
        {!selectedPrompt ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Select a prompt and click Run to compare outputs
          </div>
        ) : (
          <div className="p-4 flex flex-col gap-4">
            {/* Selected prompt header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1">Running comparison for:</p>
                <p className="text-sm font-medium">{selectedPrompt}</p>
              </div>
              <Button
                size="sm"
                disabled={someRunning}
                onClick={() => runPrompt(selectedPrompt)}
              >
                {isRunning === selectedPrompt ? "Running..." : "Re-run"}
              </Button>
            </div>

            {isRunning === selectedPrompt && (
              <div className="text-sm text-muted-foreground animate-pulse">
                Running — this may take 30–60 seconds (3 LLM calls)...
              </div>
            )}

            {result && (
              <>
                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* Direct */}
                  <Card>
                    <CardHeader className="pb-2 pt-4">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Badge variant="secondary">Direct</Badge>
                        <span className="text-xs font-normal text-muted-foreground">No plan, immediate generation</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      {result.direct.error && !result.direct.svg && (
                        <p className="text-xs text-destructive bg-destructive/10 rounded p-2">
                          {result.direct.error}
                        </p>
                      )}
                      {result.direct.svg && (
                        <SvgView svg={result.direct.svg} label="Diagram" />
                      )}
                      {result.direct.d2Code && (
                        <CodeBlock code={result.direct.d2Code} summary="Show D2 code" />
                      )}
                    </CardContent>
                  </Card>

                  {/* Plan → Diagram */}
                  <Card>
                    <CardHeader className="pb-2 pt-4">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Badge>Plan → Diagram</Badge>
                        <span className="text-xs font-normal text-muted-foreground">Plan first, then generate</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      {result.plan.error && !result.plan.svg && (
                        <p className="text-xs text-destructive bg-destructive/10 rounded p-2">
                          {result.plan.error}
                        </p>
                      )}
                      {result.plan.planText && (
                        <CodeBlock code={result.plan.planText} summary="Show plan text" />
                      )}
                      {result.plan.svg && (
                        <SvgView svg={result.plan.svg} label="Diagram" />
                      )}
                      {result.plan.d2Code && (
                        <CodeBlock code={result.plan.d2Code} summary="Show D2 code" />
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Feedback section */}
                <Card>
                  <CardHeader className="pb-2 pt-4">
                    <CardTitle className="text-sm">Feedback</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <Textarea
                      placeholder="Describe what needs to change in the plan mode prompt. E.g. 'The plan produces too many nodes. The direct version captured the hierarchy better. The plan should emphasize consolidation of sequential steps.'"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="min-h-[100px] text-sm"
                    />
                    <div className="flex justify-end">
                      <Button
                        onClick={applyFeedback}
                        disabled={!feedback.trim() || isApplyingFeedback}
                      >
                        {isApplyingFeedback ? "Applying..." : "Apply Feedback"}
                      </Button>
                    </div>

                    {updatedPrompt && (
                      <div className="flex flex-col gap-2 border-t pt-3">
                        <p className="text-xs text-muted-foreground font-medium">Updated system prompt — review before saving:</p>
                        <Textarea
                          value={updatedPrompt}
                          onChange={(e) => setUpdatedPrompt(e.target.value)}
                          className="min-h-[200px] text-xs font-mono"
                        />
                        <div className="flex items-center gap-3">
                          <Button
                            size="sm"
                            onClick={savePrompt}
                            disabled={isSaving}
                          >
                            {isSaving ? "Saving..." : "Save to File"}
                          </Button>
                          {saveStatus === "saved" && (
                            <span className="text-xs text-green-600">
                              Saved — dev server will hot-reload. Re-run to test.
                            </span>
                          )}
                          {saveStatus === "error" && (
                            <span className="text-xs text-destructive">Save failed — check console.</span>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
