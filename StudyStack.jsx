import React, { useState, useRef, useEffect } from "react";
import {
  Upload,
  CheckCircle2,
  ThumbsUp,
  Sparkles,
  MessageCircle,
  Send,
  Loader2,
  BookOpen,
  Languages,
  RotateCw,
  Award,
  LayoutDashboard,
  Users,
  FileText,
  TrendingUp,
  Trash2,
  ShieldOff,
  Download,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import mammoth from "mammoth";

const FONT_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');

.ss-root {
  --paper: #FAF7EF;
  --paper-line: #E4DCC3;
  --ink: #1B2A4A;
  --ink-soft: #5B6B8C;
  --highlight: #FFD23F;
  --verified: #2D9C6F;
  --redpen: #C0392B;
  font-family: 'Inter', sans-serif;
  color: var(--ink);
  background: var(--paper);
  position: relative;
  min-height: 100%;
}

.ss-headline { font-family: 'Caveat', cursive; }
.ss-mono { font-family: 'JetBrains Mono', monospace; }

.ss-root::before {
  content: '';
  position: absolute;
  top: 0; bottom: 0; left: 48px;
  width: 2px;
  background: var(--redpen);
  opacity: 0.35;
}

.ss-lines {
  background-image: repeating-linear-gradient(
    to bottom,
    transparent,
    transparent 27px,
    var(--paper-line) 28px
  );
}

.ss-tab {
  position: relative;
  clip-path: polygon(6% 0, 94% 0, 100% 100%, 0% 100%);
}

.ss-card {
  background: #FFFDF8;
  border: 1px solid var(--paper-line);
  box-shadow: 2px 3px 0 rgba(27,42,74,0.06);
  position: relative;
}

.ss-holes {
  position: absolute;
  left: -10px;
  top: 14px;
  bottom: 14px;
  width: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.ss-hole {
  width: 10px; height: 10px;
  border-radius: 50%;
  background: var(--paper);
  border: 1px solid var(--paper-line);
}

.ss-stamp {
  font-family: 'Caveat', cursive;
  font-weight: 700;
  border: 3px solid var(--verified);
  color: var(--verified);
  transform: rotate(-8deg);
  border-radius: 50% / 40%;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 12px;
  letter-spacing: 0.5px;
}

.ss-highlight-mark {
  background: linear-gradient(120deg, transparent 0%, var(--highlight) 0%);
  background-repeat: no-repeat;
  background-size: 100% 45%;
  background-position: 0 88%;
  padding: 0 2px;
}

.flip-card { perspective: 1200px; }
.flip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.5s;
  transform-style: preserve-3d;
}
.flip-card.flipped .flip-inner { transform: rotateY(180deg); }
.flip-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  border-radius: 10px;
  padding: 14px;
}
.flip-back { transform: rotateY(180deg); }

.ss-btn {
  font-weight: 600;
  transition: transform 0.15s ease;
}
.ss-btn:active { transform: scale(0.97); }
`;

const initialNotes = [
  {
    id: 1,
    subject: "Data Structures",
    title: "Trees & Graphs — Unit 3",
    uploader: "Priya (AIR topper, 9.4 CGPA)",
    isTopper: true,
    upvotes: 5,
  },
  {
    id: 2,
    subject: "Data Structures",
    title: "Sorting Algorithms — Unit 2",
    uploader: "Rahul",
    isTopper: false,
    upvotes: 1,
  },
];

function callClaude(messages, system, maxTokens = 1000, tools = null) {
  const body = {
    model: "claude-sonnet-4-6",
    max_tokens: maxTokens,
    system: system,
    messages: messages,
  };
  if (tools) body.tools = tools;
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

function extractText(data) {
  if (!data || !data.content) return "";
  return data.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .filter(Boolean)
    .join("\n");
}

function extractJSON(rawText) {
  const clean = rawText.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("No JSON object found in the response.");
  }
  return JSON.parse(clean.slice(start, end + 1));
}

const TABS = [
  { key: "upload", label: "Upload", icon: Upload },
  { key: "trust", label: "Verify", icon: ThumbsUp },
  { key: "aikit", label: "AI Study Kit", icon: Sparkles },
  { key: "doubtbot", label: "Doubt Bot", icon: MessageCircle },
  { key: "admin", label: "Admin", icon: LayoutDashboard },
];

export default function App() {
  const [notes, setNotes] = useState(initialNotes);
  const [activeTab, setActiveTab] = useState("upload");

  const [form, setForm] = useState({
    subject: "",
    title: "",
    uploader: "",
    isTopper: false,
    file: null,
  });
  const [filePreviewLoading, setFilePreviewLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [expandedNoteId, setExpandedNoteId] = useState(null);

  // ---- Admin / analytics tracking (real session activity, not fake) ----
  const [activityLog, setActivityLog] = useState([]);
  const [langUsage, setLangUsage] = useState({
    Gujarati: 0,
    English: 0,
    Hindi: 0,
    Marathi: 0,
  });

  // Real visitor tracking — shared across everyone who opens this prototype.
  // Starts at 0 and only goes up when someone actually loads the app.
  const [visitLog, setVisitLog] = useState([]);
  const [visitTrackingError, setVisitTrackingError] = useState("");
  useEffect(() => {
    let cancelled = false;
    async function trackVisit() {
      try {
        const key = "studystack:visit_log";
        let log = [];
        try {
          const res = await window.storage.get(key, true);
          log = res && res.value ? JSON.parse(res.value) : [];
        } catch (e) {
          log = []; // key doesn't exist yet — first ever visitor
        }
        log.push(new Date().toISOString());
        if (log.length > 2000) log = log.slice(-2000);
        await window.storage.set(key, JSON.stringify(log), true);
        if (!cancelled) setVisitLog(log);
      } catch (e) {
        if (!cancelled)
          setVisitTrackingError(
            "Couldn't reach shared storage to log this visit."
          );
      }
    }
    trackVisit();
    return () => {
      cancelled = true;
    };
  }, []);

  // Admin access gate — demo-level protection only.
  // A hardcoded client-side password is NOT real security (anyone can read
  // it in the code); a production build needs this checked on a server.
  const ADMIN_PASSWORD = "sharktank2026";
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [adminError, setAdminError] = useState("");
  const tryAdminUnlock = () => {
    if (adminPasswordInput === ADMIN_PASSWORD) {
      setAdminUnlocked(true);
      setAdminError("");
    } else {
      setAdminError("Wrong password.");
    }
  };

  const logActivity = (action, detail) => {
    setActivityLog((prev) =>
      [
        {
          time: new Date().toLocaleTimeString(),
          action,
          detail,
        },
        ...prev,
      ].slice(0, 25)
    );
  };

  const isVerified = (n) => !n.adminUnverified && (n.isTopper || n.upvotes >= 3);

  const deleteNote = (id) => {
    const n = notes.find((x) => x.id === id);
    setNotes((prev) => prev.filter((x) => x.id !== id));
    logActivity("Note deleted by admin", n ? `${n.subject} — ${n.title}` : `#${id}`);
  };

  const toggleAdminUnverify = (id) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, adminUnverified: !n.adminUnverified } : n
      )
    );
    const n = notes.find((x) => x.id === id);
    logActivity(
      n && !n.adminUnverified ? "Note unverified by admin" : "Note re-verified by admin",
      n ? `${n.subject} — ${n.title}` : `#${id}`
    );
  };

  const addNote = async () => {
    if (!form.subject || !form.title || !form.uploader) return;
    setFileError("");
    let fileName = null;
    let fileType = null;
    let contentPreview = null;
    let fileUrl = null;

    if (form.file) {
      fileName = form.file.name;
      fileType = form.file.name.split(".").pop().toLowerCase();
      // Browsers can render PDFs natively from a blob URL — no library
      // needed, this makes a real, viewable PDF preview possible.
      try {
        fileUrl = URL.createObjectURL(form.file);
      } catch (e) {
        fileUrl = null;
      }
      if (fileType === "docx") {
        try {
          setFilePreviewLoading(true);
          const arrayBuffer = await form.file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          contentPreview = result.value.slice(0, 3000);
        } catch (e) {
          setFileError(
            "Couldn't read that .docx file — the note was still saved, just without a text preview."
          );
        } finally {
          setFilePreviewLoading(false);
        }
      }
      // .doc (old binary format) has no in-browser renderer or text
      // extractor available here — filename/type still gets stored and a
      // download link is offered instead.
    }

    setNotes((prev) => [
      ...prev,
      {
        id: Date.now(),
        subject: form.subject,
        title: form.title,
        uploader: form.uploader,
        isTopper: form.isTopper,
        upvotes: 0,
        fileName,
        fileType,
        contentPreview,
        fileUrl,
        adminUnverified: false,
      },
    ]);
    logActivity(
      "Note uploaded",
      `${form.subject} — ${form.title}${fileName ? ` (${fileName})` : ""}`
    );
    setForm({ subject: "", title: "", uploader: "", isTopper: false, file: null });
    setActiveTab("trust");
  };

  const upvote = (id) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, upvotes: n.upvotes + 1 } : n))
    );
    const n = notes.find((x) => x.id === id);
    logActivity("Note upvoted", n ? n.title : `#${id}`);
  };

  // ---- AI Study Kit state ----
  const verifiedNotes = notes.filter(isVerified);
  const [kitMode, setKitMode] = useState("lookup"); // "lookup" | "notes"
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [noteContent, setNoteContent] = useState(
    "Binary Search Trees: A BST is a node-based tree where left child < parent < right child. Insertion, deletion and search all run in O(log n) average time, O(n) worst case for skewed trees. Traversals: inorder gives sorted order, preorder is used to copy trees, postorder is used to delete trees. AVL and Red-Black trees are self-balancing variants that guarantee O(log n)."
  );
  const [gtuCode, setGtuCode] = useState("");
  const [branch, setBranch] = useState("Computer Engineering");
  const [semester, setSemester] = useState("5");
  const [language, setLanguage] = useState("Gujarati");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiOutput, setAiOutput] = useState(null);
  const [flippedIdx, setFlippedIdx] = useState({});

  // Lets the student choose what they actually want back — some just want
  // important questions, some want detailed topic notes, some want both.
  const [outputSections, setOutputSections] = useState({
    summary: true,
    topics: true,
    questions: true,
    flashcards: true,
  });
  const toggleSection = (key) =>
    setOutputSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const buildSchema = (lang) => {
    const parts = [];
    if (outputSections.summary)
      parts.push(
        `"summary": "3-4 sentence plain overview of the subject/topics, in ${lang}"`
      );
    if (outputSections.topics)
      parts.push(
        `"importantTopics": [{"topic": "topic/unit name in ${lang}", "detail": "2-3 sentence explanation of why it matters and what to actually study in it, in ${lang}"}] (6-10 items, this is the detailed important-notes section)`
      );
    if (outputSections.questions)
      parts.push(
        `"questions": ["5 likely exam questions, in ${lang}, matching real GTU-style phrasing where possible"]`
      );
    if (outputSections.flashcards)
      parts.push(
        `"flashcards": [{"q":"short question in ${lang}","a":"short answer in ${lang}"}] (exactly 5 items)`
      );
    return `{${parts.join(", ")}}`;
  };

  const BRANCHES = [
    "Computer Engineering",
    "Information Technology",
    "Mechanical Engineering",
    "Civil Engineering",
    "Electrical Engineering",
    "Electronics & Communication",
    "Chemical Engineering",
    "Other",
  ];

  // Mode 1: quick lookup — just code + branch + semester, no note upload needed.
  // Uses live web search to pull the real GTU syllabus instead of guessing.
  const generateFromGTU = async () => {
    if (!gtuCode.trim()) {
      setAiError("Enter a GTU subject code first.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    setAiOutput(null);
    const sys = `You are an exam-prep assistant for GTU (Gujarat Technological University) students. Search the web for the official GTU syllabus of: Branch "${branch}", Semester "${semester}", Subject code "${gtuCode}". Use the actual unit-wise syllabus and, where you can find them, past year question patterns, to identify genuinely important topics — do not invent content if you cannot find the real syllabus; instead say so plainly in the summary. Once you are done searching, your FINAL message must contain nothing but the JSON object below — no "here is the result", no explanation of what you searched, no markdown fences, just the raw JSON starting with { and ending with }.

Respond with ONLY valid JSON, no markdown fences, no preamble, matching exactly this shape (only include the keys listed — do not add keys that aren't in this shape):
${buildSchema(language)}
Write every field in ${language} script, not transliterated English.`;
    try {
      const data = await callClaude(
        [
          {
            role: "user",
            content: `Branch: ${branch}\nSemester: ${semester}\nGTU Subject code: ${gtuCode}\n\nFind this subject's real GTU syllabus and build the study kit from it.`,
          },
        ],
        sys,
        1600,
        [{ type: "web_search_20250305", name: "web_search" }]
      );
      const raw = extractText(data);
      const parsed = extractJSON(raw);
      setAiOutput(parsed);
      setLangUsage((prev) => ({ ...prev, [language]: (prev[language] || 0) + 1 }));
      logActivity(
        "AI kit generated (GTU lookup)",
        `${branch}, Sem ${semester}, code ${gtuCode} — ${language}`
      );
    } catch (err) {
      setAiError(
        "Couldn't fetch the syllabus right now. " + (err.message || "")
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Mode 2: from a verified note the student/senior actually uploaded.
  const generateKit = async () => {
    setAiLoading(true);
    setAiError("");
    setAiOutput(null);
    const selected = notes.find((n) => n.id === selectedNoteId);
    const sys = `You are an exam-prep assistant for GTU (Gujarat Technological University) students. ${
      gtuCode
        ? `The student gave GTU subject code "${gtuCode}". Use your best knowledge of this GTU subject's syllabus and typical GTU exam pattern to identify important topics — but if you are not fully certain the code matches, say so briefly inside the summary rather than inventing a syllabus.`
        : ""
    } You ONLY use the note content given to you for the summary, questions and flashcards. Respond with ONLY valid JSON, no markdown fences, no preamble, matching exactly this shape (only include the keys listed — do not add keys that aren't in this shape):
${buildSchema(language)}
Write every field in ${language} script, not transliterated English.`;
    try {
      const data = await callClaude(
        [
          {
            role: "user",
            content: `GTU Subject code: ${gtuCode || "not provided"}\nSubject: ${
              selected ? selected.subject : "General"
            }\nNote title: ${
              selected ? selected.title : ""
            }\n\nNote content:\n${noteContent}`,
          },
        ],
        sys,
        1400
      );
      const raw = extractText(data);
      const parsed = extractJSON(raw);
      setAiOutput(parsed);
      setLangUsage((prev) => ({ ...prev, [language]: (prev[language] || 0) + 1 }));
      logActivity(
        "AI kit generated (from note)",
        `${selected ? selected.title : "note"} — ${language}`
      );
    } catch (err) {
      setAiError(
        "Couldn't generate the kit right now. " + (err.message || "")
      );
    } finally {
      setAiLoading(false);
    }
  };

  // ---- Doubt bot state ----
  // Scoped by branch + semester + subject (like the GTU lookup mode), not
  // restricted to only what's been uploaded — students can ask anything
  // about that subject. If verified notes exist for it, they're used as
  // bonus grounding, but they aren't a hard requirement to ask a question.
  const [chatBranch, setChatBranch] = useState("Computer Engineering");
  const [chatSemester, setChatSemester] = useState("5");
  const [chatSubjectName, setChatSubjectName] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const scrollRef = useRef(null);

  const resetDoubtChat = () => setMessages([]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatLoading]);

  const sendDoubt = async () => {
    if (!chatInput.trim() || !chatSubjectName.trim()) return;
    const relatedNotes = verifiedNotes.filter(
      (n) =>
        n.subject.trim().toLowerCase() ===
        chatSubjectName.trim().toLowerCase()
    );
    const notesContext = relatedNotes
      .map(
        (n) =>
          `## ${n.title} (uploaded by ${n.uploader})\n${
            n.contentPreview || "(no extracted text available for this file)"
          }`
      )
      .join("\n\n");
    const userMsg = { role: "user", content: chatInput };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setChatInput("");
    setChatLoading(true);
    const sys = `You are a doubt-solving tutor for GTU (Gujarat Technological University) students.
Branch: ${chatBranch}
Semester: ${chatSemester}
Subject: ${chatSubjectName}

Answer the student's doubts clearly and correctly, using standard knowledge of what is typically taught in this subject for this GTU branch and semester. Keep answers focused and exam-relevant, and mention if something can vary by professor or year.

Formatting rule: if the question touches more than one topic or sub-topic, do NOT answer as one flat paragraph. Instead, bucket the answer under short topic headings, one per relevant topic, each followed by a tight 2-4 line explanation — e.g.:
Topic name 1:
short explanation
Topic name 2:
short explanation
If the question is about a single narrow topic, just answer directly without inventing extra headings.${
      relatedNotes.length > 0
        ? `\n\nThere are also verified student notes uploaded for this subject — use them for extra grounding where relevant:\n\n${notesContext}`
        : ""
    }`;
    try {
      const data = await callClaude(
        newMessages.map((m) => ({ role: m.role, content: m.content })),
        sys,
        700
      );
      const reply = extractText(data) || "Sorry, I couldn't process that.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      logActivity(
        "Doubt asked",
        `${chatBranch}, Sem ${chatSemester}, ${chatSubjectName}: "${chatInput.slice(
          0,
          40
        )}"`
      );
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong reaching the AI. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // ---- Admin dashboard derived data ----
  const subjectCounts = notes.reduce((acc, n) => {
    acc[n.subject] = (acc[n.subject] || 0) + 1;
    return acc;
  }, {});
  const subjectChartData = Object.entries(subjectCounts).map(
    ([subject, count]) => ({ subject, count })
  );

  const PIE_COLORS = ["#FFD23F", "#2D9C6F", "#C0392B", "#5B6B8C"];
  const langChartData = Object.entries(langUsage)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  // Real visits trend — built from actual timestamps in shared storage.
  const dayKey = (d) => d.toISOString().slice(0, 10);
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return dayKey(d);
  });
  const visitsByDay = visitLog.reduce((acc, iso) => {
    const k = iso.slice(0, 10);
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  const visitsTrend = last7Days.map((k) => ({
    day: k.slice(5),
    visits: visitsByDay[k] || 0,
  }));
  const totalVisits = visitLog.length;

  return (
    <div className="ss-root" style={{ minHeight: "100vh" }}>
      <style>{FONT_STYLES}</style>


      <div className="max-w-4xl mx-auto pl-14 pr-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="ss-headline text-5xl leading-none">StudyStack</h1>
          <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>
            Verified notes. AI that only knows your syllabus. One flow, from
            upload to doubt-clearing.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 flex-wrap">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className="ss-tab ss-btn flex items-center gap-2 px-4 py-2 text-sm"
                style={{
                  background: active ? "var(--highlight)" : "#FFFDF8",
                  border: "1px solid var(--paper-line)",
                  color: "var(--ink)",
                }}
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* UPLOAD TAB */}
        {activeTab === "upload" && (
          <div className="ss-card rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <Upload size={18} /> Upload notes
            </h2>
            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
              Add notes for your course. Toppers get an instant verified
              badge — everyone else earns it through upvotes.
            </p>
            <div className="grid gap-3 max-w-md">
              <input
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder="Subject (e.g. Data Structures)"
                value={form.subject}
                onChange={(e) =>
                  setForm({ ...form, subject: e.target.value })
                }
              />
              <input
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder="Note title (e.g. Unit 4 — Hashing)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <input
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder="Your name"
                value={form.uploader}
                onChange={(e) =>
                  setForm({ ...form, uploader: e.target.value })
                }
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isTopper}
                  onChange={(e) =>
                    setForm({ ...form, isTopper: e.target.checked })
                  }
                />
                I'm a topper / senior with strong grades in this subject
              </label>

              <label className="text-sm font-medium">
                Attach file (PDF or Word, optional)
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="text-sm"
                onChange={(e) =>
                  setForm({ ...form, file: e.target.files[0] || null })
                }
              />
              {form.file && (
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  Selected: {form.file.name}
                </p>
              )}
              <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                PDFs can be viewed inline in the Verify tab. .docx files also
                get a text preview. Old-format .doc files are stored by name
                only — no in-browser reader exists for that format.
              </p>
              {fileError && (
                <p className="text-xs" style={{ color: "var(--redpen)" }}>
                  {fileError}
                </p>
              )}

              <button
                disabled={filePreviewLoading}
                onClick={addNote}
                className="ss-btn rounded px-4 py-2 text-sm text-white w-fit flex items-center gap-2 disabled:opacity-50"
                style={{ background: "var(--ink)" }}
              >
                {filePreviewLoading && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Add note
              </button>
            </div>
          </div>
        )}

        {/* TRUST TAB */}
        {activeTab === "trust" && (
          <div className="grid gap-5">
            {notes.map((n) => (
              <div
                key={n.id}
                className="ss-card rounded-lg p-5 ml-3 relative"
              >
                <div className="ss-holes">
                  <div className="ss-hole" />
                  <div className="ss-hole" />
                  <div className="ss-hole" />
                </div>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p
                      className="text-xs uppercase tracking-wide"
                      style={{ color: "var(--ink-soft)" }}
                    >
                      {n.subject}
                    </p>
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                      Uploaded by {n.uploader}
                    </p>
                    {n.fileName && (
                      <p
                        className="text-xs mt-1 flex items-center gap-1"
                        style={{ color: "var(--ink-soft)" }}
                      >
                        <FileText size={12} /> {n.fileName}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => upvote(n.id)}
                      className="ss-btn flex items-center gap-1 text-sm border rounded px-3 py-1"
                      style={{ borderColor: "var(--paper-line)" }}
                    >
                      <ThumbsUp size={14} /> {n.upvotes}
                    </button>
                    {isVerified(n) ? (
                      <span className="ss-stamp text-sm">
                        <CheckCircle2 size={14} /> Verified
                      </span>
                    ) : (
                      <span
                        className="text-xs"
                        style={{ color: "var(--ink-soft)" }}
                      >
                        {3 - n.upvotes} more upvote
                        {3 - n.upvotes === 1 ? "" : "s"} to verify
                      </span>
                    )}
                  </div>
                </div>

                {(n.fileName || n.contentPreview) && (
                  <>
                    <button
                      onClick={() =>
                        setExpandedNoteId(
                          expandedNoteId === n.id ? null : n.id
                        )
                      }
                      className="text-xs mt-3 underline"
                      style={{ color: "var(--ink-soft)" }}
                    >
                      {expandedNoteId === n.id ? "Hide note" : "View note"}
                    </button>
                {expandedNoteId === n.id && (
                      <div className="mt-2">
                        {n.fileType === "pdf" && n.fileUrl ? (
                          <div>
                            <iframe
                              src={n.fileUrl}
                              title={n.title}
                              style={{
                                width: "100%",
                                height: 440,
                                border: "1px solid var(--paper-line)",
                                borderRadius: 6,
                              }}
                            />
                            <div className="flex items-center gap-4 mt-1">
                              <a
                                href={n.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs underline inline-block"
                                style={{ color: "var(--ink-soft)" }}
                              >
                                Open PDF in a new tab
                              </a>
                              <a
                                href={n.fileUrl}
                                download={n.fileName || "note.pdf"}
                                className="ss-btn text-xs inline-flex items-center gap-1 rounded px-2 py-1 text-white"
                                style={{ background: "var(--ink)" }}
                              >
                                <Download size={12} /> Download PDF
                              </a>
                            </div>
                          </div>
                        ) : n.contentPreview ? (
                          <div
                            className="text-sm p-3 rounded max-h-56 overflow-y-auto whitespace-pre-wrap"
                            style={{ background: "#F3EEDD" }}
                          >
                            {n.contentPreview}
                          </div>
                        ) : n.fileUrl ? (
                          <div
                            className="text-sm p-3 rounded"
                            style={{ background: "#F3EEDD" }}
                          >
                            No inline preview available for this{" "}
                            {n.fileType ? "." + n.fileType : "file"} type in
                            this prototype.{" "}
                            <a
                              href={n.fileUrl}
                              download={n.fileName}
                              className="underline inline-flex items-center gap-1"
                            >
                              <Download size={12} /> Download the file
                            </a>
                            .
                          </div>
                        ) : (
                          <div
                            className="text-sm p-3 rounded"
                            style={{ background: "#F3EEDD" }}
                          >
                            No file attached to this note.
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AI KIT TAB */}
        {activeTab === "aikit" && (
          <div className="ss-card rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <Sparkles size={18} /> AI Study Kit
            </h2>
            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
              Just give the GTU subject code, branch and semester — no note
              upload needed. Prefer to build from a verified note instead?
              Switch modes below.
            </p>

            <div className="flex gap-1 mb-5">
              <button
                onClick={() => {
                  setKitMode("lookup");
                  setAiOutput(null);
                  setAiError("");
                }}
                className="ss-btn text-sm px-3 py-1.5 rounded"
                style={{
                  background:
                    kitMode === "lookup" ? "var(--highlight)" : "#FFFDF8",
                  border: "1px solid var(--paper-line)",
                }}
              >
                GTU code + branch
              </button>
              <button
                onClick={() => {
                  setKitMode("notes");
                  setAiOutput(null);
                  setAiError("");
                }}
                className="ss-btn text-sm px-3 py-1.5 rounded"
                style={{
                  background:
                    kitMode === "notes" ? "var(--highlight)" : "#FFFDF8",
                  border: "1px solid var(--paper-line)",
                }}
              >
                From a verified note
              </button>
            </div>

            {kitMode === "lookup" && (
              <div className="grid gap-3 max-w-lg mb-4">
                <label className="text-sm font-medium">Branch</label>
                <select
                  className="border rounded px-3 py-2 text-sm"
                  style={{ borderColor: "var(--paper-line)" }}
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                >
                  {BRANCHES.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>

                <label className="text-sm font-medium">Semester</label>
                <select
                  className="border rounded px-3 py-2 text-sm"
                  style={{ borderColor: "var(--paper-line)" }}
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>

                <label className="text-sm font-medium">
                  GTU subject code
                </label>
                <input
                  className="border rounded px-3 py-2 text-sm"
                  style={{ borderColor: "var(--paper-line)" }}
                  placeholder="e.g. 3150713"
                  value={gtuCode}
                  onChange={(e) => setGtuCode(e.target.value)}
                />

                <label className="text-sm font-medium">
                  What do you want back?
                </label>
                <div className="flex flex-wrap gap-3 text-sm">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={outputSections.summary}
                      onChange={() => toggleSection("summary")}
                    />
                    Summary
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={outputSections.topics}
                      onChange={() => toggleSection("topics")}
                    />
                    Important topics (detailed notes)
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={outputSections.questions}
                      onChange={() => toggleSection("questions")}
                    />
                    Important questions
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={outputSections.flashcards}
                      onChange={() => toggleSection("flashcards")}
                    />
                    Flashcards
                  </label>
                </div>

                <label className="text-sm font-medium flex items-center gap-2">
                  <Languages size={14} /> Output language
                </label>
                <select
                  className="border rounded px-3 py-2 text-sm"
                  style={{ borderColor: "var(--paper-line)" }}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option>Gujarati</option>
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Marathi</option>
                </select>

                <button
                  disabled={
                    aiLoading || !Object.values(outputSections).some(Boolean)
                  }
                  onClick={generateFromGTU}
                  className="ss-btn rounded px-4 py-2 text-sm text-white w-fit flex items-center gap-2 disabled:opacity-50"
                  style={{ background: "var(--ink)" }}
                >
                  {aiLoading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  Get important topics
                </button>
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  This searches the web for the official GTU syllabus for
                  your subject code instead of guessing.
                </p>
              </div>
            )}

            {kitMode === "notes" &&
              (verifiedNotes.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--redpen)" }}>
                  No verified notes yet — go verify one in the Verify tab
                  first.
                </p>
              ) : (
                <div className="grid gap-3 max-w-lg mb-4">
                  <select
                    className="border rounded px-3 py-2 text-sm"
                    style={{ borderColor: "var(--paper-line)" }}
                    value={selectedNoteId || ""}
                    onChange={(e) =>
                      setSelectedNoteId(Number(e.target.value))
                    }
                  >
                    <option value="">Select a verified note…</option>
                    {verifiedNotes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.subject} — {n.title}
                      </option>
                    ))}
                  </select>

                  <label className="text-sm font-medium flex items-center gap-2">
                    <Languages size={14} /> Output language
                  </label>
                  <select
                    className="border rounded px-3 py-2 text-sm"
                    style={{ borderColor: "var(--paper-line)" }}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option>Gujarati</option>
                    <option>English</option>
                    <option>Hindi</option>
                    <option>Marathi</option>
                  </select>

                  <label className="text-sm font-medium">
                    What do you want back?
                  </label>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={outputSections.summary}
                        onChange={() => toggleSection("summary")}
                      />
                      Summary
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={outputSections.topics}
                        onChange={() => toggleSection("topics")}
                      />
                      Important topics (detailed notes)
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={outputSections.questions}
                        onChange={() => toggleSection("questions")}
                      />
                      Important questions
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={outputSections.flashcards}
                        onChange={() => toggleSection("flashcards")}
                      />
                      Flashcards
                    </label>
                  </div>

                  <label className="text-sm font-medium">
                    GTU subject code (optional, e.g. 3140702)
                  </label>
                  <input
                    className="border rounded px-3 py-2 text-sm"
                    style={{ borderColor: "var(--paper-line)" }}
                    placeholder="GTU subject code"
                    value={gtuCode}
                    onChange={(e) => setGtuCode(e.target.value)}
                  />

                  <label className="text-sm font-medium">
                    Paste note content (stand-in for PDF/photo upload)
                  </label>
                  <textarea
                    className="border rounded px-3 py-2 text-sm ss-lines"
                    style={{
                      borderColor: "var(--paper-line)",
                      minHeight: 110,
                    }}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                  />

                  <button
                    disabled={
                      !selectedNoteId ||
                      aiLoading ||
                      !Object.values(outputSections).some(Boolean)
                    }
                    onClick={generateKit}
                    className="ss-btn rounded px-4 py-2 text-sm text-white w-fit flex items-center gap-2 disabled:opacity-50"
                    style={{ background: "var(--ink)" }}
                  >
                    {aiLoading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    Generate exam kit
                  </button>
                </div>
              ))}

            {aiError && (
              <p className="text-sm" style={{ color: "var(--redpen)" }}>
                {aiError}
              </p>
            )}

            {aiOutput && (
              <div className="grid gap-6 mt-4">
                {aiOutput.summary && (
                  <div>
                    <h3 className="font-semibold mb-1 flex items-center gap-2">
                      <BookOpen size={16} /> Simplified summary
                    </h3>
                    <p className="text-sm leading-relaxed">
                      {aiOutput.summary}
                    </p>
                  </div>
                )}

                {aiOutput.importantTopics &&
                  aiOutput.importantTopics.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Award size={16} /> Important topics
                        {gtuCode ? ` — GTU ${gtuCode}` : ""}
                      </h3>
                      <div className="grid gap-3">
                        {aiOutput.importantTopics.map((t, i) => (
                          <div
                            key={i}
                            className="text-sm pl-3"
                            style={{
                              borderLeft: "3px solid var(--verified)",
                            }}
                          >
                            <p className="font-medium">
                              {typeof t === "string" ? t : t.topic}
                            </p>
                            {typeof t !== "string" && t.detail && (
                              <p
                                className="mt-0.5"
                                style={{ color: "var(--ink-soft)" }}
                              >
                                {t.detail}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      <p
                        className="text-xs mt-2"
                        style={{ color: "var(--ink-soft)" }}
                      >
                        AI-generated from its general knowledge of the GTU
                        syllabus — always cross-check against the official
                        GTU syllabus/PYQs before relying on it.
                      </p>
                    </div>
                  )}

                {aiOutput.questions && aiOutput.questions.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Award size={16} /> Likely to be asked
                    </h3>
                    <ul className="grid gap-1 text-sm list-disc pl-5">
                      {aiOutput.questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiOutput.flashcards && aiOutput.flashcards.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <RotateCw size={16} /> Flashcards (tap to flip)
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {aiOutput.flashcards.map((f, i) => (
                        <div
                          key={i}
                          className={`flip-card ${
                            flippedIdx[i] ? "flipped" : ""
                          }`}
                          style={{ height: 110, cursor: "pointer" }}
                          onClick={() =>
                            setFlippedIdx((p) => ({ ...p, [i]: !p[i] }))
                          }
                        >
                          <div className="flip-inner">
                            <div
                              className="flip-face text-sm font-medium"
                              style={{
                                background: "var(--highlight)",
                                color: "var(--ink)",
                              }}
                            >
                              {f.q}
                            </div>
                            <div
                              className="flip-face flip-back text-sm"
                              style={{
                                background: "var(--ink)",
                                color: "#FFFDF8",
                              }}
                            >
                              {f.a}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* DOUBT BOT TAB */}
        {activeTab === "doubtbot" && (
          <div className="ss-card rounded-lg p-6 flex flex-col" style={{ height: 620 }}>
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <MessageCircle size={18} /> Doubt bot
            </h2>
            <p className="text-sm mb-3" style={{ color: "var(--ink-soft)" }}>
              Pick your branch, semester and subject, then ask anything —
              it isn't limited to only what's been uploaded. If verified
              notes exist for that subject, it uses them as extra grounding.
            </p>

            <div className="grid sm:grid-cols-3 gap-2 mb-3 max-w-2xl">
              <select
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                value={chatBranch}
                onChange={(e) => {
                  setChatBranch(e.target.value);
                  resetDoubtChat();
                }}
              >
                {BRANCHES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <select
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                value={chatSemester}
                onChange={(e) => {
                  setChatSemester(e.target.value);
                  resetDoubtChat();
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
              <input
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder="Subject (e.g. Data Structures)"
                value={chatSubjectName}
                onChange={(e) => {
                  setChatSubjectName(e.target.value);
                }}
                onBlur={resetDoubtChat}
              />
            </div>

            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto border rounded p-3 mb-3 grid gap-2 content-start"
              style={{ borderColor: "var(--paper-line)", background: "#FFFDF8" }}
            >
              {messages.length === 0 && (
                <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                  {chatSubjectName.trim()
                    ? `Ask anything about ${chatSubjectName} (${chatBranch}, Semester ${chatSemester}).`
                    : "Type a subject name above, then ask your doubt."}
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className="text-sm px-3 py-2 rounded-lg whitespace-pre-wrap"
                  style={{
                    alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                    background:
                      m.role === "user" ? "var(--highlight)" : "#EFEAD9",
                    maxWidth: "80%",
                  }}
                >
                  {m.content}
                </div>
              ))}
              {chatLoading && (
                <div className="text-sm flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
                  <Loader2 size={14} className="animate-spin" /> thinking…
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                disabled={!chatSubjectName.trim()}
                className="border rounded px-3 py-2 text-sm flex-1 disabled:opacity-50"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder={
                  chatSubjectName.trim()
                    ? "Type your doubt…"
                    : "Enter a subject first"
                }
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendDoubt()}
              />
              <button
                disabled={!chatSubjectName.trim() || chatLoading}
                onClick={sendDoubt}
                className="ss-btn rounded px-4 py-2 text-sm text-white flex items-center gap-2 disabled:opacity-50"
                style={{ background: "var(--ink)" }}
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        )}

        {/* ADMIN TAB — password gated */}
        {activeTab === "admin" && !adminUnlocked && (
          <div className="ss-card rounded-lg p-6 max-w-sm">
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <LayoutDashboard size={18} /> Admin dashboard
            </h2>
            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
              This area is restricted. Enter the admin password to continue.
            </p>
            <div className="grid gap-3">
              <input
                type="password"
                className="border rounded px-3 py-2 text-sm"
                style={{ borderColor: "var(--paper-line)" }}
                placeholder="Admin password"
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && tryAdminUnlock()}
              />
              <button
                onClick={tryAdminUnlock}
                className="ss-btn rounded px-4 py-2 text-sm text-white w-fit"
                style={{ background: "var(--ink)" }}
              >
                Unlock
              </button>
              {adminError && (
                <p className="text-sm" style={{ color: "var(--redpen)" }}>
                  {adminError}
                </p>
              )}
            </div>
            <p className="text-xs mt-4" style={{ color: "var(--ink-soft)" }}>
              Demo-only gate — the password lives in the frontend code, so
              this blocks casual clicking around but isn't real security.
              A production version needs this checked on a server with
              proper admin accounts.
            </p>
          </div>
        )}

        {activeTab === "admin" && adminUnlocked && (
          <div className="grid gap-6">
            <div>
              <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <LayoutDashboard size={18} /> Admin dashboard
              </h2>
              <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                Visitor counts are real — tracked in shared storage every
                time someone opens this prototype, starting from 0. Subject
                mix, language usage, and the activity log are also real,
                built from what's actually happened.
              </p>
              {visitTrackingError && (
                <p className="text-xs mt-1" style={{ color: "var(--redpen)" }}>
                  {visitTrackingError}
                </p>
              )}
            </div>

            {/* Metric cards */}
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="ss-card rounded-lg p-4">
                <p
                  className="text-xs flex items-center gap-1"
                  style={{ color: "var(--ink-soft)" }}
                >
                  <Users size={12} /> Total visits (real, all-time)
                </p>
                <p className="text-2xl font-semibold mt-1">
                  {totalVisits.toLocaleString()}
                </p>
              </div>
              <div className="ss-card rounded-lg p-4">
                <p
                  className="text-xs flex items-center gap-1"
                  style={{ color: "var(--ink-soft)" }}
                >
                  <TrendingUp size={12} /> AI kits generated (real, session)
                </p>
                <p className="text-2xl font-semibold mt-1">
                  {
                    activityLog.filter((a) =>
                      a.action.startsWith("AI kit generated")
                    ).length
                  }
                </p>
              </div>
              <div className="ss-card rounded-lg p-4">
                <p
                  className="text-xs flex items-center gap-1"
                  style={{ color: "var(--ink-soft)" }}
                >
                  <FileText size={12} /> Notes uploaded (real)
                </p>
                <p className="text-2xl font-semibold mt-1">{notes.length}</p>
              </div>
              <div className="ss-card rounded-lg p-4">
                <p
                  className="text-xs flex items-center gap-1"
                  style={{ color: "var(--ink-soft)" }}
                >
                  <CheckCircle2 size={12} /> Verified notes (real)
                </p>
                <p className="text-2xl font-semibold mt-1">
                  {verifiedNotes.length}
                </p>
              </div>
            </div>

            {/* Visits trend chart (real) */}
            <div className="ss-card rounded-lg p-4">
              <h3 className="text-sm font-semibold mb-2">
                Visits — last 7 days (real)
              </h3>
              <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer>
                  <LineChart data={visitsTrend}>
                    <CartesianGrid stroke="var(--paper-line)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="visits"
                      stroke="var(--ink)"
                      strokeWidth={2}
                      dot={{ fill: "var(--highlight)", r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Subject mix (real) */}
              <div className="ss-card rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-2">
                  Notes by subject (real)
                </h3>
                {subjectChartData.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                    No notes uploaded yet.
                  </p>
                ) : (
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer>
                      <BarChart data={subjectChartData}>
                        <CartesianGrid stroke="var(--paper-line)" />
                        <XAxis
                          dataKey="subject"
                          tick={{ fontSize: 11 }}
                          interval={0}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="var(--verified)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Language usage (real, seeded with a few demo values) */}
              <div className="ss-card rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-2">
                  AI kit language usage
                </h3>
                <div style={{ width: "100%", height: 220 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={langChartData}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={75}
                        label={(d) => d.name}
                      >
                        {langChartData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Manage notes (admin-only actions) */}
            <div className="ss-card rounded-lg p-4">
              <h3 className="text-sm font-semibold mb-3">
                Manage notes (admin only)
              </h3>
              {notes.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                  No notes uploaded yet.
                </p>
              ) : (
                <div className="grid gap-2">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between gap-3 text-sm border-b py-2 flex-wrap"
                      style={{ borderColor: "var(--paper-line)" }}
                    >
                      <div>
                        <span className="font-medium">{n.title}</span>{" "}
                        <span style={{ color: "var(--ink-soft)" }}>
                          ({n.subject} — {n.uploader})
                        </span>{" "}
                        {isVerified(n) ? (
                          <span
                            className="text-xs"
                            style={{ color: "var(--verified)" }}
                          >
                            verified
                          </span>
                        ) : (
                          <span
                            className="text-xs"
                            style={{ color: "var(--ink-soft)" }}
                          >
                            not verified
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleAdminUnverify(n.id)}
                          className="ss-btn flex items-center gap-1 text-xs border rounded px-2 py-1"
                          style={{ borderColor: "var(--paper-line)" }}
                        >
                          <ShieldOff size={12} />
                          {n.adminUnverified ? "Re-verify" : "Unverify"}
                        </button>
                        <button
                          onClick={() => deleteNote(n.id)}
                          className="ss-btn flex items-center gap-1 text-xs rounded px-2 py-1 text-white"
                          style={{ background: "var(--redpen)" }}
                        >
                          <Trash2 size={12} />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity log (real) */}
            <div className="ss-card rounded-lg p-4">
              <h3 className="text-sm font-semibold mb-3">
                Recent activity (real, this session)
              </h3>
              {activityLog.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                  Nothing yet — upload a note, verify one, generate an AI
                  kit, or ask the doubt bot something to see it show up
                  here.
                </p>
              ) : (
                <div className="grid gap-1 max-h-72 overflow-y-auto">
                  {activityLog.map((a, i) => (
                    <div
                      key={i}
                      className="text-sm flex gap-3 border-b py-1.5"
                      style={{ borderColor: "var(--paper-line)" }}
                    >
                      <span
                        className="ss-mono text-xs shrink-0"
                        style={{ color: "var(--ink-soft)", minWidth: 70 }}
                      >
                        {a.time}
                      </span>
                      <span className="font-medium shrink-0">{a.action}</span>
                      <span
                        className="truncate"
                        style={{ color: "var(--ink-soft)" }}
                      >
                        {a.detail}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <footer
          className="mt-10 pt-4 border-t text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
          style={{ borderColor: "var(--paper-line)", color: "var(--ink-soft)" }}
        >
          <span>
            © {new Date().getFullYear()} StudyStack. All rights reserved.
          </span>
          <span>Founded by Edith</span>
        </footer>
        <p className="text-xs mt-2" style={{ color: "var(--ink-soft)" }}>
          Prototype — for pitching &amp; validation only. Notes storage,
          upvotes and users reset on refresh (visit counts persist).
        </p>
      </div>
    </div>
  );
}
