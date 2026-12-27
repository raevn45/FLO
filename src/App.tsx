import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, getDocs, orderBy, query, setDoc } from "firebase/firestore";
import {
  Activity, ArrowDownRight, ArrowRight, Bell, BookOpen, CalendarDays, Check,
  ChevronLeft, ChevronRight, CircleHelp, Cloud, Download, Droplets, Flower2,
  Heart, HeartPulse, LayoutDashboard, LockKeyhole, LogOut,
  Plus, Settings2, ShieldCheck, Sparkles, Sprout, Trash2, TrendingUp, X
} from "lucide-react";
import {
  addMonths, differenceInCalendarDays, eachDayOfInterval, endOfMonth,
  format, isSameDay, isSameMonth, parseISO, startOfMonth, subMonths
} from "date-fns";
import { auth, db, firebaseConfigured, googleProvider } from "./firebase";
import LandingPage from "./LandingPage";

type DailyLog = {
  date: string; flow: string; symptoms: string[]; mood: string; energy: number;
  pain: number; notes: string; periodStarted: boolean; periodEnded: boolean; discharge: string; moodTags: string[]; customSymptoms: string[]; ovulationTest: string; basalTemp: string; ovulationPain: boolean;
};
type JournalEntry = { id: string; date: string; title: string; body: string; tag: string };
type CareEntry = { id: string; date: string; name: string; detail: string; note: string };
type Tab = "today" | "calendar" | "insights" | "journal" | "care" | "settings";

const today = format(new Date(), "yyyy-MM-dd");
const symptomOptions = ["Cramps", "Headache", "Bloating", "Acne", "Breast tenderness", "Fatigue", "Nausea", "Backache", "Digestive changes", "Discharge changes", "Tenderness", "Other"];
const moods = ["Low", "Anxious", "Irritable", "Okay", "Good", "Great"];
const moodTags = ["Calm", "Sensitive", "Overwhelmed", "Focused", "Restless", "Motivated", "Tired", "Social", "Withdrawn", "Hopeful", "Frustrated", "Content"];
const emptyLog = (date: string): DailyLog => ({
  date, flow: "None", symptoms: [], mood: "Okay", energy: 3, pain: 0,
  notes: "", periodStarted: false, periodEnded: false, discharge: "Not noted", moodTags: [], customSymptoms: [], ovulationTest: "Not tested", basalTemp: "", ovulationPain: false
});

const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard; sub: string }[] = [
  { id: "today", label: "Today", icon: LayoutDashboard, sub: "Your daily space" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, sub: "The bigger picture" },
  { id: "insights", label: "Patterns", icon: TrendingUp, sub: "What you're noticing" },
  { id: "journal", label: "Journal", icon: BookOpen, sub: "Thoughts & notes" },
  { id: "care", label: "Care cabinet", icon: Heart, sub: "Your care log" },
  { id: "settings", label: "Settings", icon: Settings2, sub: "Your preferences" }
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [tab, setTab] = useState<Tab>("today");
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [care, setCare] = useState<CareEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [permission, setPermission] = useState(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [journalTitle, setJournalTitle] = useState("");
  const [journalBody, setJournalBody] = useState("");
  const [journalTag, setJournalTag] = useState("Reflection");
  const [careName, setCareName] = useState("");
  const [careDetail, setCareDetail] = useState("");
  const [careNote, setCareNote] = useState("");
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [showCareForm, setShowCareForm] = useState(false);
  const [customSymptom, setCustomSymptom] = useState("");

  const log = logs.find(item => item.date === date) ?? emptyLog(date);
  const updateLog = (patch: Partial<DailyLog>) => {
    const next = { ...log, ...patch };
    setLogs(old => [...old.filter(item => item.date !== date), next].sort((a, b) => b.date.localeCompare(a.date)));
  };

  useEffect(() => {
    if (!auth) { setAuthReady(true); return; }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (user && db) void loadAccountData();
    else { setLogs([]); setJournal([]); setCare([]); }
  }, [user]);

  async function loadAccountData() {
    if (!db || !user) return;
    try {
      const [logSnap, journalSnap, careSnap, settingsSnap] = await Promise.all([
        getDocs(query(collection(db, "users", user.uid, "dailyLogs"), orderBy("date", "desc"))),
        getDocs(query(collection(db, "users", user.uid, "journal"), orderBy("date", "desc"))),
        getDocs(query(collection(db, "users", user.uid, "care"), orderBy("date", "desc"))),
        getDocs(collection(db, "users", user.uid, "preferences"))
      ]);
      setLogs(logSnap.docs.map(item => item.data() as DailyLog));
      setJournal(journalSnap.docs.map(item => item.data() as JournalEntry));
      setCare(careSnap.docs.map(item => item.data() as CareEntry));
      const settings = settingsSnap.docs.find(item => item.id === "general")?.data();
      if (settings) {
        setCycleLength(Number(settings.cycleLength) || 28);
        setPeriodLength(Number(settings.periodLength) || 5);
        setReminderEnabled(Boolean(settings.reminderEnabled));
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn't load your records.");
    }
  }

  async function login() {
    if (!auth) return;
    try { await signInWithPopup(auth, googleProvider); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Sign-in failed."); }
  }

  async function saveLog() {
    if (!db || !user) return;
    setBusy(true); setStatus("");
    try {
      const payload = { ...log, date, updatedAt: new Date().toISOString() };
      await setDoc(doc(db, "users", user.uid, "dailyLogs", date), payload);
      setLogs(old => [payload, ...old.filter(item => item.date !== date)].sort((a, b) => b.date.localeCompare(a.date)));
      setStatus("Saved. Your record is up to date.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Couldn't save this entry."); }
    finally { setBusy(false); }
  }

  async function addJournalEntry() {
    if (!db || !user || !journalBody.trim()) return;
    const id = crypto.randomUUID();
    const entry: JournalEntry = { id, date, title: journalTitle.trim() || "A note to myself", body: journalBody.trim(), tag: journalTag };
    await setDoc(doc(db, "users", user.uid, "journal", id), entry);
    setJournal(old => [entry, ...old]);
    setJournalTitle(""); setJournalBody(""); setShowJournalForm(false);
  }

  async function removeJournalEntry(id: string) {
    if (!db || !user) return;
    await deleteDoc(doc(db, "users", user.uid, "journal", id));
    setJournal(old => old.filter(entry => entry.id !== id));
  }

  async function addCareEntry() {
    if (!db || !user || !careName.trim()) return;
    const id = crypto.randomUUID();
    const entry: CareEntry = { id, date, name: careName.trim(), detail: careDetail.trim(), note: careNote.trim() };
    await setDoc(doc(db, "users", user.uid, "care", id), entry);
    setCare(old => [entry, ...old]);
    setCareName(""); setCareDetail(""); setCareNote(""); setShowCareForm(false);
  }

  async function removeCareEntry(id: string) {
    if (!db || !user) return;
    await deleteDoc(doc(db, "users", user.uid, "care", id));
    setCare(old => old.filter(entry => entry.id !== id));
  }

  async function savePreferences() {
    if (!db || !user) return;
    await setDoc(doc(db, "users", user.uid, "preferences", "general"), { cycleLength, periodLength, reminderEnabled, updatedAt: new Date().toISOString() });
    setStatus("Preferences saved.");
  }

  async function enableNotifications() {
    if (!("Notification" in window)) { setPermission("unsupported"); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") new Notification("FLO reminders are enabled", { body: "You can manage your reminder preferences here." });
  }

  function exportRecords() {
    const rows = [["date", "period_started", "period_ended", "flow", "symptoms", "custom_symptoms", "mood", "mood_tags", "energy", "pain", "discharge", "ovulation_test", "basal_temperature", "ovulation_pain", "notes"],
      ...logs.map(item => [item.date, String(item.periodStarted), String(item.periodEnded || false), item.flow, item.symptoms.join("; "), (item.customSymptoms || []).join("; "), item.mood, (item.moodTags || []).join("; "), String(item.energy), String(item.pain), item.discharge, item.ovulationTest || "Not tested", item.basalTemp || "", String(item.ovulationPain || false), item.notes])];
    const csv = rows.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "flo-cycle-records.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  const periodStarts = useMemo(() => logs.filter(item => item.periodStarted).map(item => item.date).sort(), [logs]);
  const cycleIntervals = useMemo(() => periodStarts.slice(1).map((item, index) => differenceInCalendarDays(parseISO(item), parseISO(periodStarts[index]))).filter(value => value > 0 && value < 100), [periodStarts]);
  const recentIntervals = cycleIntervals.slice(-6).slice().sort((a, b) => a - b);
  const personalAverage = recentIntervals.length
    ? recentIntervals.length % 2
      ? recentIntervals[Math.floor(recentIntervals.length / 2)]
      : Math.round((recentIntervals[recentIntervals.length / 2 - 1] + recentIntervals[recentIntervals.length / 2]) / 2)
    : null;
  const averageCycle = personalAverage ?? cycleLength;
  const lastStart = periodStarts.at(-1);
  const daysSinceLatestStart = lastStart ? differenceInCalendarDays(parseISO(today), parseISO(lastStart)) : null;
  const projectedCyclesAhead = daysSinceLatestStart !== null && daysSinceLatestStart >= averageCycle
    ? Math.floor(daysSinceLatestStart / averageCycle)
    : 1;
  const nextEstimate = lastStart ? format(new Date(parseISO(lastStart).getTime() + projectedCyclesAhead * averageCycle * 86400000), "d MMM") : "Not enough data";
  const getCycleAnchorForDate = (target: Date) => {
    const targetKey = format(target, "yyyy-MM-dd");
    const loggedAnchor = periodStarts.filter(start => start <= targetKey).at(-1);
    if (lastStart && targetKey >= lastStart) {
      const elapsed = differenceInCalendarDays(target, parseISO(lastStart));
      const projectedCycles = Math.floor(elapsed / averageCycle);
      return new Date(parseISO(lastStart).getTime() + projectedCycles * averageCycle * 86400000);
    }
    return loggedAnchor ? parseISO(loggedAnchor) : null;
  };
  const selectedCycleAnchor = getCycleAnchorForDate(parseISO(date));
  const daysFromAnchor = selectedCycleAnchor ? differenceInCalendarDays(parseISO(date), selectedCycleAnchor) : null;
  const cycleDay = daysFromAnchor === null ? null : daysFromAnchor + 1;
  const estimatedOvulationDay = Math.max(8, averageCycle - 14);
  const fertileWindowStart = estimatedOvulationDay - 5;
  const phaseLabel = cycleDay === null ? "Log a period start to see your cycle phase" : cycleDay <= periodLength ? "Menstrual phase · estimated" : cycleDay < fertileWindowStart ? "Follicular phase · estimated" : cycleDay <= estimatedOvulationDay + 1 ? "Around ovulation · estimated" : "Luteal phase · estimated";
  const ovulationEstimate = selectedCycleAnchor && periodStarts.length >= 2 ? format(new Date(selectedCycleAnchor.getTime() + (estimatedOvulationDay - 1) * 86400000), "d MMM") : "More cycle history needed";
  const fertileWindowEstimate = selectedCycleAnchor && periodStarts.length >= 2 ? format(new Date(selectedCycleAnchor.getTime() + (fertileWindowStart - 1) * 86400000), "d MMM") + " – " + format(new Date(selectedCycleAnchor.getTime() + (estimatedOvulationDay - 1) * 86400000), "d MMM") : "Building your history";
  const monthDays = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const leadingDays = (startOfMonth(month).getDay() + 6) % 7;
  const recentLogs = logs.slice(0, 5);
  const averagePain = logs.length ? (logs.reduce((sum, item) => sum + (item.pain || 0), 0) / logs.length).toFixed(1) : "—";
  const mostLoggedSymptoms = useMemo(() => {
    const counts = new Map<string, number>();
    logs.forEach(item => [...item.symptoms, ...(item.customSymptoms || [])].forEach(symptom => counts.set(symptom, (counts.get(symptom) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [logs]);

  if (!firebaseConfigured) return <main className="setup-screen"><section className="setup-panel"><span className="wordmark">flo<span>.</span></span><p className="eyebrow">A MORE PERSONAL CYCLE JOURNAL</p><h1>Your space is almost ready.</h1><p>Add your Firebase web app values to <code>.env.local</code>, enable Google Authentication and create Firestore to begin.</p></section></main>;

  if (!authReady) return <main className="landing-loading" aria-label="Loading FLO"><span className="loading-mark">flō.</span><span className="loading-orbit" /></main>;

  if (!user && showLanding) return <LandingPage onEnter={() => setShowLanding(false)} onSignIn={() => setShowLanding(false)} />;

  if (!user) return <main className="auth-screen"><div className="auth-art"><div className="auth-orbit orbit-a"/><div className="auth-orbit orbit-b"/><div className="auth-stamp">YOUR BODY<br/>YOUR NOTES<br/>YOUR PACE</div><span className="auth-flower">✳</span></div><section className="auth-panel"><span className="wordmark">flo<span>.</span></span><p className="eyebrow">A PRIVATE SPACE TO NOTICE</p><h1>Get to know<br/><em>your rhythm.</em></h1><p>Track the details, keep the context, and build a picture of your cycle over time. No judgement. No noise.</p><button className="button button-dark" onClick={login}>Continue with Google <ArrowRight size={16}/></button><div className="auth-foot"><ShieldCheck size={15}/> Your records are stored in your private account.</div>{status && <p className="form-status">{status}</p>}</section></main>;

  return <div className="flo-app redesign-shell">
    <div className="scroll-meter" aria-hidden="true"/>
    <header className="app-header">
      <button className="brand-lockup" onClick={() => setTab("today")} aria-label="FLO home"><span className="brand-symbol">f</span><span>flo<span>.</span></span></button>
      <nav className="top-navigation" aria-label="Main navigation">{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "top-nav-link active" : "top-nav-link"} onClick={() => setTab(item.id)}><Icon size={16}/><span>{item.label}</span></button>; })}</nav>
      <div className="header-account"><span className="cloud-status"><Cloud size={14}/> Private</span><button className="account-button" onClick={() => auth && signOut(auth)} title="Sign out"><span className="avatar">{(user.displayName || user.email || "F").slice(0, 1).toUpperCase()}</span><LogOut size={15}/></button></div>
    </header>
    <main className="workspace">
      <div className="workspace-top"><div className="breadcrumb">YOUR SPACE <span>/</span> {navItems.find(item => item.id === tab)?.label}</div><div className="top-date">{format(new Date(), "EEEE, d MMMM yyyy")}</div></div>

      {tab === "today" && <div className="page page-today">
        <section className="today-masthead">
          <div className="masthead-copy">
            <p className="eyebrow">YOUR DAILY SPACE · {format(new Date(), "d MMMM").toUpperCase()}</p>
            <h1>Know your rhythm.<br/><em>Not just the date.</em></h1>
            <p>One place for your cycle, your patterns, and the details that make each day feel different.</p>
            <div className="masthead-actions">
              <button className="button button-dark" onClick={() => document.getElementById("today-checkin")?.scrollIntoView({ behavior: "smooth" })}>Log today <ArrowDownRight size={16}/></button>
              <button className="text-link" onClick={() => setTab("calendar")}>Open cycle calendar <ArrowRight size={16}/></button>
            </div>
          </div>
          <div className="cycle-orbit-card">
            <div className="orbit-kicker">YOUR CYCLE · ESTIMATED</div>
            <div className="cycle-orbit">
              <div className="orbit-track"/>
              <div className="orbit-progress" style={{ "--cycle-progress": ((cycleDay || 1) / Math.max(averageCycle, 1) * 100) + "%" } as CSSProperties}/>
              <div className="orbit-core"><span>DAY</span><strong>{cycleDay && cycleDay > 0 ? cycleDay : "—"}</strong><small>OF ~{averageCycle}</small></div>
              <span className="orbit-dot orbit-dot-a"/><span className="orbit-dot orbit-dot-b"/><span className="orbit-dot orbit-dot-c"/>
            </div>
            <div className="orbit-phase">{phaseLabel}</div>
            <div className="orbit-caption">{cycleIntervals.length ? "Based on " + cycleIntervals.length + " recorded cycle interval" + (cycleIntervals.length === 1 ? "" : "s") : "Using your saved cycle-length estimate until more starts are logged."}<br/>{lastStart ? "Last period start · " + format(parseISO(lastStart), "d MMM yyyy") : "Log your first period start to begin."}</div>
          </div>
          <div className="masthead-index"><span>01 / TODAY</span><span>SCROLL TO EXPLORE ↓</span></div>
        </section>
        <section className="cycle-overview">
          <div className="overview-heading">
            <div><p className="eyebrow">THE BIGGER PICTURE</p><h2>Your cycle, <em>in context.</em></h2></div>
            <div className="date-controls">
              <button className="round-button" onClick={() => setDate(format(new Date(parseISO(date).getTime() - 86400000), "yyyy-MM-dd"))}><ChevronLeft size={16}/></button>
              <button className="round-button" onClick={() => setDate(format(new Date(parseISO(date).getTime() + 86400000), "yyyy-MM-dd"))}><ChevronRight size={16}/></button>
              <button className="today-button" onClick={() => setDate(today)}>Today</button>
            </div>
          </div>
          <div className="overview-grid">
            <article className="overview-feature"><span className="eyebrow">SELECTED DAY</span><strong>{format(parseISO(date), "d")}</strong><div><b>{format(parseISO(date), "MMMM yyyy")}</b><small>{format(parseISO(date), "EEEE")}</small></div></article>
            <article className="overview-stat"><span className="eyebrow">AVERAGE CYCLE</span><strong>{cycleIntervals.length ? averageCycle : "—"}<small>days</small></strong><p>{cycleIntervals.length ? "Calculated from your logged starts." : "Personal average appears as you log cycles."}</p></article>
            <article className="overview-stat"><span className="eyebrow">NEXT PERIOD ESTIMATE</span><strong>{periodStarts.length >= 2 ? nextEstimate : "—"}</strong><p>{periodStarts.length >= 2 ? "Based on your recent cycle intervals." : "More history needed for a useful estimate."}</p></article>
            <article className="overview-stat"><span className="eyebrow">PERIODS LOGGED</span><strong>{periodStarts.length}</strong><p>{periodStarts.length < 3 ? "Keep recording start dates to improve estimates." : "Your cycle history is building."}</p></article>
          </div>
          <div className="phase-ribbon">
            <div><span className="phase-spark">✳</span><div><span className="eyebrow">PHASE ESTIMATE FOR {format(parseISO(date), "d MMM").toUpperCase()}</span><b>{phaseLabel}</b></div></div>
            <div className="phase-ribbon-detail"><span>OVULATION ESTIMATE</span><b>{ovulationEstimate}</b></div>
            <div className="phase-ribbon-detail"><span>ESTIMATED FERTILE WINDOW</span><b>{fertileWindowEstimate}</b></div>
            <p>Calendar-based estimates only. Ovulation is not confirmed by cycle dates.</p>
          </div>
          <div className="cycle-timeline">
            <div className="timeline-heading"><span>YOUR CYCLE PATH</span><b>{cycleDay ? "DAY " + cycleDay : "WAITING FOR A PERIOD START"}</b></div>
            <div className="timeline-track">
              <i className="timeline-menstrual" style={{ width: (periodLength / averageCycle * 100) + "%" }}/>
              <i className="timeline-follicular" style={{ width: (Math.max(0, estimatedOvulationDay - periodLength - 1) / averageCycle * 100) + "%" }}/>
              <i className="timeline-ovulatory" style={{ width: (1 / averageCycle * 100) + "%" }}/>
              <i className="timeline-luteal" style={{ width: (Math.max(0, averageCycle - estimatedOvulationDay) / averageCycle * 100) + "%" }}/>
              {cycleDay && <span className="timeline-marker" style={{ left: (Math.min(100, (cycleDay - 1) / averageCycle * 100)) + "%" }}/>}
            </div>
            <div className="timeline-labels"><span>Menstrual</span><span>Follicular</span><span>Ovulation estimate</span><span>Luteal</span></div>
          </div>
        </section>
        <section className="checkin-section" id="today-checkin">
          <div className="section-intro"><p className="eyebrow">YOUR DAILY CHECK-IN</p><h2>What is today <em>like?</em></h2><p>Choose what feels relevant. You can leave anything blank.</p></div>
          <div className="checkin-layout">
            <div className="checkin-main">
              <div className="form-block"><div className="block-heading"><span>01</span><div><h3>Period & flow</h3><p>Only record what applies today.</p></div><Droplets/></div><label className="switch-row"><input type="checkbox" checked={log.periodStarted} onChange={event => updateLog({ periodStarted: event.target.checked, flow: event.target.checked && log.flow === "None" ? "Medium" : log.flow })}/><span className="switch-ui"/><span><b>Period started today</b><small>Mark the first day of your period.</small></span></label><div className="input-group"><label>Flow</label><div className="pill-options">{["None", "Spotting", "Light", "Medium", "Heavy"].map(value => <button key={value} className={log.flow === value ? "pill-option chosen" : "pill-option"} onClick={() => updateLog({ flow: value })}>{value}</button>)}</div></div><label className="switch-row"><input type="checkbox" checked={log.periodEnded || false} onChange={event => updateLog({ periodEnded: event.target.checked })}/><span className="switch-ui"/><span><b>Period ended today</b><small>Mark the last day of bleeding.</small></span></label></div>
              <div className="form-block"><div className="block-heading"><span>02</span><div><h3>Body notes</h3><p>Choose any symptoms you noticed.</p></div><Activity/></div><div className="symptom-cloud">{symptomOptions.map(value => <button key={value} className={log.symptoms.includes(value) ? "symptom-pill chosen" : "symptom-pill"} onClick={() => updateLog({ symptoms: log.symptoms.includes(value) ? log.symptoms.filter(item => item !== value) : [...log.symptoms, value] })}>{log.symptoms.includes(value) && <Check size={13}/>} {value}</button>)}</div><div className="input-group"><label>Discharge observation <span>OPTIONAL</span></label><div className="pill-options">{["Not noted", "Dry", "Sticky", "Creamy", "Watery", "Egg-white"].map(value => <button key={value} className={log.discharge === value ? "pill-option chosen" : "pill-option"} onClick={() => updateLog({ discharge: value })}>{value}</button>)}</div><small className="field-hint">Observations only. FLO does not use this to determine fertility.</small></div><div className="input-group"><label>Ovulation test result <span>OPTIONAL</span></label><div className="pill-options">{["Not tested", "Negative", "Positive", "Inconclusive"].map(value => <button key={value} className={log.ovulationTest === value ? "pill-option chosen" : "pill-option"} onClick={() => updateLog({ ovulationTest: value })}>{value}</button>)}</div><label className="field-label-spaced">Basal body temperature · optional</label><input className="text-input" type="number" step="0.01" min="30" max="45" placeholder="e.g. 36.55 °C" value={log.basalTemp || ""} onChange={event => updateLog({ basalTemp: event.target.value })}/><label className="switch-row ovulation-check"><input type="checkbox" checked={log.ovulationPain || false} onChange={event => updateLog({ ovulationPain: event.target.checked })}/><span className="switch-ui"/><span><b>Noticed mid-cycle discomfort</b><small>Record an observation, not proof of ovulation.</small></span></label></div><div className="input-group"><label>Add your own symptom</label><div className="custom-entry-row"><input className="text-input" placeholder="Type a symptom..." value={customSymptom} onChange={event => setCustomSymptom(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && customSymptom.trim()) { updateLog({ customSymptoms: [...(log.customSymptoms || []), customSymptom.trim()] }); setCustomSymptom(""); } }}/><button className="button button-outline" onClick={() => { if (customSymptom.trim()) { updateLog({ customSymptoms: [...(log.customSymptoms || []), customSymptom.trim()] }); setCustomSymptom(""); } }}>Add</button></div><div className="symptom-cloud custom-symptoms">{(log.customSymptoms || []).map(value => <button key={value} className="symptom-pill chosen" onClick={() => updateLog({ customSymptoms: (log.customSymptoms || []).filter(item => item !== value) })}>{value} <X size={12}/></button>)}</div></div></div>
              <div className="form-block"><div className="block-heading"><span>03</span><div><h3>Your wellbeing</h3><p>There isn't a right answer.</p></div><Sparkles/></div><div className="input-group"><label>Overall mood</label><div className="mood-options">{moods.map(value => <button key={value} className={log.mood === value ? "mood-option chosen" : "mood-option"} onClick={() => updateLog({ mood: value })}>{value}</button>)}</div><label className="field-label-spaced">More specifically, I feel...</label><div className="symptom-cloud">{moodTags.map(value => <button key={value} className={(log.moodTags || []).includes(value) ? "symptom-pill chosen" : "symptom-pill"} onClick={() => updateLog({ moodTags: (log.moodTags || []).includes(value) ? (log.moodTags || []).filter(item => item !== value) : [...(log.moodTags || []), value] })}>{(log.moodTags || []).includes(value) && <Check size={13}/>} {value}</button>)}</div></div><div className="range-field"><label>Pain or discomfort <b>{log.pain}<small>/10</small></b></label><input type="range" min="0" max="10" value={log.pain} onChange={event => updateLog({ pain: Number(event.target.value) })}/><div className="range-ends"><span>None</span><span>Strong</span></div></div><div className="range-field"><label>Energy <b>{log.energy}<small>/5</small></b></label><input type="range" min="1" max="5" value={log.energy} onChange={event => updateLog({ energy: Number(event.target.value) })}/><div className="range-ends"><span>Running low</span><span>Plenty</span></div></div></div>
              <div className="form-block last-block"><div className="block-heading"><span>04</span><div><h3>A note for later</h3><p>Anything you want future-you to remember?</p></div><BookOpen/></div><textarea className="journal-textarea" rows={4} placeholder="The little things count too..." value={log.notes} onChange={event => updateLog({ notes: event.target.value })}/><div className="save-line"><span>{status || "Only you can access your records."}</span><button className="button button-dark" disabled={busy} onClick={saveLog}>{busy ? "Saving..." : "Save today's check-in"} <ArrowRight size={15}/></button></div></div>
            </div>
            <aside className="checkin-aside"><div className="aside-card today-card"><span className="eyebrow">A GENTLE REMINDER</span><div className="aside-flower">✳</div><h3>There is no perfect way to feel.</h3><p>Tracking is an invitation to notice, not another thing to get right.</p></div><div className="aside-card"><span className="eyebrow">RECENT NOTES</span><h3>Your last few days</h3>{recentLogs.length ? recentLogs.map(item => <button className="mini-record" key={item.date} onClick={() => setDate(item.date)}><span>{format(parseISO(item.date), "d MMM")}</span><b>{item.periodStarted ? "Period started" : item.mood}</b><ChevronRight size={14}/></button>) : <p className="aside-muted">Your saved check-ins will appear here.</p>}<button className="underlined-link" onClick={() => setTab("calendar")}>View calendar <ArrowRight size={14}/></button></div></aside>
          </div>
        </section>
        <section className="closing-note"><span>✳</span><p>Little by little, a clearer picture.</p><button onClick={() => setTab("insights")}>See your patterns <ArrowRight size={15}/></button></section>
      </div>}

      {tab === "calendar" && <div className="page inner-page"><div className="page-heading"><div><p className="eyebrow">YOUR MONTH, AT A GLANCE</p><h1>Make room for <em>the patterns.</em></h1><p>Every marked day is a small piece of your bigger picture.</p></div><div className="heading-ornament">✳</div></div><section className="calendar-panel"><div className="calendar-head"><div><span className="eyebrow">CYCLE CALENDAR</span><h2>{format(month, "MMMM yyyy")}</h2></div><div className="calendar-arrows"><button className="round-button" onClick={() => setMonth(subMonths(month, 1))}><ChevronLeft/></button><button className="round-button" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight/></button></div></div><div className="calendar-grid">{["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map(day => <span className="weekday" key={day}>{day}</span>)}{Array.from({ length: leadingDays }).map((_, index) => <span className="calendar-blank" key={"blank" + index} />)}{monthDays.map(day => { const key = format(day, "yyyy-MM-dd"); const item = logs.find(entry => entry.date === key); const dayAnchor = getCycleAnchorForDate(day); const dayCycle = dayAnchor ? differenceInCalendarDays(day, dayAnchor) + 1 : null; const fertileMark = periodStarts.length >= 2 && dayCycle !== null && dayCycle >= fertileWindowStart && dayCycle < estimatedOvulationDay; const ovulationMark = periodStarts.length >= 2 && dayCycle === estimatedOvulationDay; return <button key={key} className={["calendar-day", !isSameMonth(day, month) ? "outside" : "", item?.periodStarted ? "period-day" : "", fertileMark ? "fertile-estimate" : "", ovulationMark ? "ovulation-estimate" : "", key === date ? "selected-day" : "", isSameDay(day, new Date()) ? "is-today" : ""].join(" ")} onClick={() => { setDate(key); setTab("today"); }}><span>{format(day, "d")}</span>{item && <i/>}</button>; })}</div><div className="calendar-legend"><span><i className="legend-period"/> Period start</span><span><i className="legend-log"/> Logged day</span><span><i className="legend-fertile"/> Estimated fertile window</span><span><i className="legend-ovulation"/> Estimated ovulation</span><span><i className="legend-today"/> Today</span></div></section><div className="calendar-lower"><section className="soft-panel"><span className="eyebrow">CYCLE AT A GLANCE</span><h3>{periodStarts.length ? periodStarts.length + " period starts recorded" : "Your calendar starts with you."}</h3><p>{periodStarts.length >= 2 ? "You have enough recorded starts for an early estimate. Keep logging to make your personal average more useful." : "Add the first day of your period in a daily check-in. A few cycles help FLO calculate a more meaningful average."}</p></section><section className="soft-panel"><span className="eyebrow">SELECTED DAY</span><h3>{format(parseISO(date), "EEEE, d MMMM")}</h3><p>{logs.find(item => item.date === date)?.symptoms.join(" · ") || "No symptoms recorded for this day."}</p><button className="underlined-link" onClick={() => setTab("today")}>Open this day's check-in <ArrowRight size={14}/></button></section></div></div>}

      {tab === "insights" && <div className="page inner-page"><div className="page-heading"><div><p className="eyebrow">THE THINGS YOU'VE NOTICED</p><h1>Patterns, not <em>predictions.</em></h1><p>Your personal records, reflected back. More entries make these summaries more useful.</p></div><div className="heading-ornament"><TrendingUp size={38}/></div></div><div className="insight-grid"><section className="insight-card plum-card"><span className="eyebrow">AVERAGE CYCLE LENGTH</span><div className="insight-number">{cycleIntervals.length ? averageCycle : "—"}<small>{cycleIntervals.length ? "days" : "need more data"}</small></div><p>{cycleIntervals.length ? "Calculated from the period starts you've recorded." : "Log at least two period intervals to calculate your average."}</p></section><section className="insight-card"><span className="eyebrow">PERIOD STARTS LOGGED</span><div className="insight-number">{periodStarts.length}<small>records</small></div><p>Each start helps build a more personal history.</p></section><section className="insight-card"><span className="eyebrow">AVERAGE PAIN RATING</span><div className="insight-number">{averagePain}<small>/ 10</small></div><p>Across {logs.length} daily {logs.length === 1 ? "entry" : "entries"} with a pain rating.</p></section></div><section className="insight-section"><div className="insight-section-head"><div><span className="eyebrow">01 — WHAT SHOWS UP</span><h2>Frequently logged symptoms</h2></div><Activity/></div>{mostLoggedSymptoms.length ? <div className="symptom-bars">{mostLoggedSymptoms.map(([name, count]) => <div className="symptom-bar-row" key={name}><span>{name}</span><div className="bar-track"><i style={{ width: (count / (mostLoggedSymptoms[0]?.[1] || 1) * 100) + "%" }}/></div><b>{count}</b></div>)}</div> : <p className="empty-copy">Your symptom patterns will appear after you have logged a few days.</p>}</section><section className="insight-section"><div className="insight-section-head"><div><span className="eyebrow">02 — YOUR RECENT RHYTHM</span><h2>Period start history</h2></div><CalendarDays/></div>{periodStarts.length ? <div className="start-history">{periodStarts.slice().reverse().map((item, index) => <div className="start-history-item" key={item}><span className="history-node">{String(index + 1).padStart(2, "0")}</span><div><b>{format(parseISO(item), "d MMMM yyyy")}</b><small>{index < periodStarts.length - 1 ? differenceInCalendarDays(parseISO(item), parseISO(periodStarts.slice().reverse()[index + 1])) + " days since previous logged start" : "Most recent recorded start"}</small></div></div>)}</div> : <p className="empty-copy">No period starts recorded yet. You can mark one in your daily check-in.</p>}</section><p className="medical-note"><ShieldCheck size={16}/> FLO summaries describe your logged data. They are not diagnoses, medical advice, or a guarantee of future cycle dates.</p></div>}

      {tab === "journal" && <div className="page inner-page"><div className="page-heading"><div><p className="eyebrow">A SPACE FOR THE IN-BETWEEN</p><h1>Keep a little <em>record.</em></h1><p>Thoughts, observations, questions for later. This space belongs to you.</p></div><div className="heading-ornament"><BookOpen size={38}/></div></div><div className="journal-toolbar"><span className="eyebrow">{journal.length} {journal.length === 1 ? "ENTRY" : "ENTRIES"}</span><button className="button button-dark" onClick={() => setShowJournalForm(!showJournalForm)}>{showJournalForm ? <X size={16}/> : <Plus size={16}/>} {showJournalForm ? "Close" : "New journal entry"}</button></div>{showJournalForm && <section className="editor-panel"><span className="eyebrow">NEW ENTRY · {format(parseISO(date), "d MMM yyyy")}</span><input className="text-input" placeholder="Give this note a title..." value={journalTitle} onChange={event => setJournalTitle(event.target.value)}/><div className="tag-options">{["Reflection", "Symptom note", "Question", "Good moment"].map(tag => <button key={tag} className={journalTag === tag ? "tag chosen" : "tag"} onClick={() => setJournalTag(tag)}>{tag}</button>)}</div><textarea className="journal-textarea" rows={6} placeholder="Write whatever feels useful to remember..." value={journalBody} onChange={event => setJournalBody(event.target.value)}/><div className="editor-actions"><span>Saved privately to your account.</span><button className="button button-dark" onClick={addJournalEntry} disabled={!journalBody.trim()}>Save entry <ArrowRight size={15}/></button></div></section>}<div className="journal-list">{journal.length ? journal.map(entry => <article className="journal-entry" key={entry.id}><div className="journal-entry-top"><span className="journal-tag">{entry.tag}</span><time>{format(parseISO(entry.date), "d MMM yyyy")}</time><button className="icon-quiet" onClick={() => removeJournalEntry(entry.id)} aria-label="Delete journal entry"><Trash2 size={15}/></button></div><h2>{entry.title}</h2><p>{entry.body}</p></article>) : <div className="empty-state"><BookOpen size={28}/><h3>Your pages are waiting.</h3><p>Start with a small observation, a question, or something you want to remember.</p><button className="underlined-link" onClick={() => setShowJournalForm(true)}>Write your first entry <ArrowRight size={14}/></button></div>}</div></div>}

      {tab === "care" && <div className="page inner-page"><div className="page-heading"><div><p className="eyebrow">THE PRACTICAL SIDE OF FEELING OKAY</p><h1>Your personal <em>care cabinet.</em></h1><p>Keep a simple record of the care routines and products you choose to use.</p></div><div className="heading-ornament"><Heart size={38}/></div></div><div className="care-intro"><div><Sprout size={24}/><h2>Care looks different every day.</h2><p>Use this space to keep track of medication or care items you've already been advised to use. FLO doesn't recommend treatments or dosages.</p></div></div><div className="journal-toolbar"><span className="eyebrow">{care.length} LOGGED ITEMS</span><button className="button button-dark" onClick={() => setShowCareForm(!showCareForm)}>{showCareForm ? <X size={16}/> : <Plus size={16}/>} {showCareForm ? "Close" : "Log a care item"}</button></div>{showCareForm && <section className="editor-panel"><span className="eyebrow">CARE LOG · {format(parseISO(date), "d MMM yyyy")}</span><input className="text-input" placeholder="Item or medication name" value={careName} onChange={event => setCareName(event.target.value)}/><input className="text-input" placeholder="Label or prescribed instructions (optional)" value={careDetail} onChange={event => setCareDetail(event.target.value)}/><textarea className="journal-textarea" rows={3} placeholder="Optional note..." value={careNote} onChange={event => setCareNote(event.target.value)}/><div className="editor-actions"><span>Record only. No dosage recommendations.</span><button className="button button-dark" onClick={addCareEntry} disabled={!careName.trim()}>Save care log <ArrowRight size={15}/></button></div></section>}<div className="care-list">{care.length ? care.map(entry => <article className="care-entry" key={entry.id}><div className="care-icon"><HeartPulse size={20}/></div><div className="care-entry-copy"><span className="eyebrow">{format(parseISO(entry.date), "d MMM yyyy")}</span><h3>{entry.name}</h3>{entry.detail && <p>{entry.detail}</p>}{entry.note && <small>{entry.note}</small>}</div><button className="icon-quiet" onClick={() => removeCareEntry(entry.id)} aria-label="Delete care log"><Trash2 size={15}/></button></article>) : <div className="empty-state"><Heart size={28}/><h3>Your care log, when you need it.</h3><p>Keep a record of care items and routines in one private place.</p></div>}</div></div>}

      {tab === "settings" && <div className="page inner-page"><div className="page-heading"><div><p className="eyebrow">MAKE FLO YOUR OWN</p><h1>Your space, <em>your settings.</em></h1><p>Adjust your tracking preferences and manage your records.</p></div><div className="heading-ornament"><Settings2 size={38}/></div></div><section className="settings-panel"><div className="settings-heading"><div><span className="eyebrow">01 — CYCLE PREFERENCES</span><h2>Your usual rhythm</h2><p>These are starting estimates, not rules. Your logged dates take priority in pattern summaries.</p></div><Flower2/></div><div className="setting-row"><div><b>Cycle length estimate</b><small>Used only until enough personal history is available.</small></div><div className="stepper"><button onClick={() => setCycleLength(value => Math.max(15, value - 1))}>−</button><b>{cycleLength} days</b><button onClick={() => setCycleLength(value => Math.min(60, value + 1))}>+</button></div></div><div className="setting-row"><div><b>Period length estimate</b><small>A reference preference for your own notes.</small></div><div className="stepper"><button onClick={() => setPeriodLength(value => Math.max(1, value - 1))}>−</button><b>{periodLength} days</b><button onClick={() => setPeriodLength(value => Math.min(10, value + 1))}>+</button></div></div><div className="settings-heading second"><div><span className="eyebrow">02 — REMINDERS</span><h2>A gentle nudge</h2><p>Browser permission is device-specific. This prototype does not send scheduled push notifications.</p></div><Bell/></div><div className="setting-row"><div><b>Browser notifications</b><small>{permission === "granted" ? "Permission granted on this device." : permission === "denied" ? "Blocked in your browser settings." : "Not enabled on this device."}</small></div><button className="button button-outline" onClick={enableNotifications}>{permission === "granted" ? "Enabled" : "Enable on this device"}</button></div><div className="setting-row"><div><b>Reminder preference</b><small>Save your preference for a future scheduled reminder feature.</small></div><button className={reminderEnabled ? "toggle on" : "toggle"} onClick={() => setReminderEnabled(value => !value)} aria-label="Toggle reminder preference"><i/></button></div><div className="settings-actions"><span>{status}</span><button className="button button-dark" onClick={savePreferences}>Save preferences <Check size={15}/></button></div></section><section className="settings-panel data-panel"><div className="settings-heading"><div><span className="eyebrow">03 — YOUR DATA</span><h2>Your records belong to you.</h2><p>Export your daily logs as a CSV file or review how FLO handles your information.</p></div><ShieldCheck/></div><div className="data-actions"><button className="button button-outline" onClick={exportRecords}><Download size={16}/> Export daily records</button><div className="privacy-explainer"><LockKeyhole size={17}/><p>Your records are stored under your signed-in account. Firestore rules restrict access to the account owner. This app does not currently provide end-to-end encryption.</p></div></div></section><p className="medical-note"><CircleHelp size={16}/> FLO is a personal tracking journal, not a medical service. Talk with a qualified healthcare professional about health concerns.</p></div>}
      <footer className="workspace-footer"><span>flo<span>.</span> · A little more in tune.</span><span>Made for noticing, not judging.</span></footer>
    </main>
  </div>;
}
