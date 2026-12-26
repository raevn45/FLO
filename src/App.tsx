import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, getDocs, orderBy, query, setDoc, doc } from "firebase/firestore";
import { Activity, CalendarDays, ChevronLeft, ChevronRight, CircleUserRound, Cloud, Droplets, HeartPulse, LogOut, Save, ShieldCheck, Sparkles } from "lucide-react";
import { format, parseISO } from "date-fns";
import { auth, db, firebaseConfigured, googleProvider } from "./firebase";

type DailyLog = { date: string; flow: string; symptoms: string[]; mood: string; energy: number; pain: number; notes: string; periodStarted: boolean };
const symptomOptions = ["Cramps","Headache","Bloating","Acne","Breast tenderness","Fatigue","Nausea","Backache","Digestive changes","Discharge changes","Other"];
const today = format(new Date(), "yyyy-MM-dd");
const emptyLog = (date: string): DailyLog => ({ date, flow: "None", symptoms: [], mood: "Okay", energy: 3, pain: 0, notes: "", periodStarted: false });

export default function App() {
  const [user,setUser] = useState<User|null>(null);
  const [date,setDate] = useState(today);
  const [log,setLog] = useState<DailyLog>(emptyLog(today));
  const [history,setHistory] = useState<DailyLog[]>([]);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const [tab,setTab] = useState<"today"|"history">("today");
  const [permission,setPermission] = useState(typeof Notification === "undefined" ? "unsupported" : Notification.permission);

  useEffect(() => { if (!auth) return; return onAuthStateChanged(auth, setUser); }, []);
  useEffect(() => { if (user && db) void loadHistory(); }, [user]);
  useEffect(() => { const found=history.find(x=>x.date===date); setLog(found ?? emptyLog(date)); }, [date,history]);
  async function loadHistory() {
    if (!db || !user) return;
    const q=query(collection(db,"users",user.uid,"dailyLogs"),orderBy("date","desc"));
    const snap=await getDocs(q); setHistory(snap.docs.map(d=>d.data() as DailyLog));
  }
  async function login() {
    if (!auth) return;
    try { await signInWithPopup(auth,googleProvider); } catch(e) { setStatus(e instanceof Error ? e.message : "Sign-in failed."); }
  }
  async function saveLog() {
    if (!db || !user) return;
    setBusy(true); setStatus("");
    try { await setDoc(doc(db,"users",user.uid,"dailyLogs",date),{...log,date,updatedAt:new Date().toISOString()}); await loadHistory(); setStatus("Saved to your private account."); }
    catch(e) { setStatus(e instanceof Error ? e.message : "Could not save. Check your connection."); }
    finally { setBusy(false); }
  }
  async function askNotifications() {
    if (!("Notification" in window)) { setPermission("unsupported"); return; }
    const p=await Notification.requestPermission(); setPermission(p);
    if (p==="granted") new Notification("FLO notifications enabled",{body:"You can now choose reminders in Settings."});
  }
  const cycleStarts=useMemo(()=>history.filter(x=>x.periodStarted).map(x=>x.date).sort().reverse(),[history]);
  const update=(patch:Partial<DailyLog>)=>setLog(old=>({...old,...patch}));
  const toggleSymptom=(s:string)=>update({symptoms:log.symptoms.includes(s)?log.symptoms.filter(x=>x!==s):[...log.symptoms,s]});

  if (!firebaseConfigured) return <main className="setup"><div className="setup-card"><div className="brand-mark">f</div><p className="eyebrow">FLO · SETUP REQUIRED</p><h1>Connect your Firebase project.</h1><p>Add your Firebase web app values to <code>.env.local</code> using the keys in <code>.env.example</code>, enable Google Authentication and create Firestore. Then run the app again.</p><p className="muted">No health data is stored until Firebase is configured and you sign in.</p></div></main>;

  return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark">f</span><span>flo<span className="brand-dot">.</span></span></div><div className="side-label">WORKSPACE</div><button className={tab==="today"?"nav active":"nav"} onClick={()=>setTab("today")}><HeartPulse size={18}/> Today</button><button className={tab==="history"?"nav active":"nav"} onClick={()=>setTab("history")}><CalendarDays size={18}/> History</button><div className="sidebar-bottom"><div className="privacy-note"><ShieldCheck size={16}/><span>Your records are private to your account.</span></div>{user&&<button className="profile" onClick={()=>auth&&signOut(auth)}><CircleUserRound size={19}/><span>{user.displayName||user.email}</span><LogOut size={15}/></button>}</div></aside>
  <main className="main"><header className="topbar"><div><p className="eyebrow">PERSONAL HEALTH JOURNAL</p><h1>{tab==="today"?"Your daily check-in":"Your history"}</h1></div><div className="top-actions">{user?<span className="sync"><Cloud size={15}/> Synced</span>:<button className="google-btn" onClick={login}>Continue with Google</button>}</div></header>
  {!user?<section className="welcome card"><div className="welcome-icon"><HeartPulse size={25}/></div><p className="eyebrow">YOUR SPACE, YOUR DATA</p><h2>Understand your patterns.<br/><i>On your terms.</i></h2><p>Sign in with Google to save your daily health entries and access them across devices.</p><button className="primary" onClick={login}>Sign in with Google</button><p className="tiny"><ShieldCheck size={13}/> Your account can only access its own records.</p></section>:tab==="today"?<>
  <section className="story-hero">
    <div className="story-orbit orbit-one"/><div className="story-orbit orbit-two"/>
    <div className="story-copy"><p className="eyebrow">A LITTLE MORE IN TUNE</p><h2>Your body has<br/><em>its own rhythm.</em></h2><p>A private space to notice patterns, keep the little details, and understand how each day feels.</p><button className="story-scroll" onClick={()=>document.getElementById("daily-checkin")?.scrollIntoView({behavior:"smooth"})}>Explore your day <span>↓</span></button></div>
    <div className="story-art" aria-hidden="true"><div className="art-ring ring-a"/><div className="art-ring ring-b"/><div className="art-core"><span>f.</span><small>IN YOUR OWN TIME</small></div><span className="art-caption caption-a">notice</span><span className="art-caption caption-b">understand</span><span className="art-caption caption-c">care</span></div>
    <div className="hero-index"><span>01</span><span>YOUR DAILY STORY</span><span>SCROLL TO EXPLORE ↓</span></div>
  </section>
  <section className="date-strip"><button className="icon-btn" onClick={()=>setDate(format(new Date(parseISO(date).getTime()-86400000),"yyyy-MM-dd"))}><ChevronLeft/></button><div><span className="eyebrow">{date===today?"TODAY":"SELECTED DATE"}</span><strong>{format(parseISO(date),"EEEE, d MMMM yyyy")}</strong></div><button className="icon-btn" onClick={()=>setDate(format(new Date(parseISO(date).getTime()+86400000),"yyyy-MM-dd"))}><ChevronRight/></button><button className="text-btn" onClick={()=>setDate(today)}>Jump to today</button></section>
  <div className="dashboard-grid"><section className="card log-card" id="daily-checkin"><div className="section-heading"><div><p className="eyebrow">01 / CYCLE</p><h2>Period & flow</h2></div><Droplets className="section-icon"/></div><label className="check-row"><input type="checkbox" checked={log.periodStarted} onChange={e=>update({periodStarted:e.target.checked,flow:e.target.checked&&log.flow==="None"?"Medium":log.flow})}/><span><b>Period started today</b><small>Mark this date as a period start.</small></span></label><div className="field"><label>Flow</label><div className="choice-row">{["None","Spotting","Light","Medium","Heavy"].map(v=><button key={v} className={log.flow===v?"choice selected":"choice"} onClick={()=>update({flow:v})}>{v}</button>)}</div></div><div className="divider"/><div className="section-heading"><div><p className="eyebrow">02 / BODY</p><h2>Symptoms</h2></div><Activity className="section-icon"/></div><p className="helper">Select everything you noticed today.</p><div className="symptom-grid">{symptomOptions.map(s=><button key={s} className={log.symptoms.includes(s)?"symptom selected":"symptom"} onClick={()=>toggleSymptom(s)}>{log.symptoms.includes(s)&&<span>✓ </span>}{s}</button>)}</div><div className="divider"/><div className="section-heading"><div><p className="eyebrow">03 / WELLBEING</p><h2>How are you feeling?</h2></div><Sparkles className="section-icon"/></div><div className="field"><label>Mood</label><div className="choice-row">{["Low","Anxious","Irritable","Okay","Good","Great"].map(v=><button key={v} className={log.mood===v?"choice selected":"choice"} onClick={()=>update({mood:v})}>{v}</button>)}</div></div><div className="range-row"><label htmlFor="pain">Pain / discomfort <b>{log.pain}/10</b></label><input id="pain" type="range" min="0" max="10" value={log.pain} onChange={e=>update({pain:Number(e.target.value)})}/></div><div className="range-row"><label htmlFor="energy">Energy <b>{log.energy}/5</b></label><input id="energy" type="range" min="1" max="5" value={log.energy} onChange={e=>update({energy:Number(e.target.value)})}/></div><div className="field"><label htmlFor="notes">Notes</label><textarea id="notes" rows={4} placeholder="Anything else you want to remember..." value={log.notes} onChange={e=>update({notes:e.target.value})}/></div><div className="save-row"><span className="save-status">{status}</span><button className="primary" onClick={saveLog} disabled={busy}><Save size={16}/>{busy?"Saving...":"Save check-in"}</button></div></section>
  <aside className="right-column"><section className="card side-card"><p className="eyebrow">CYCLE OVERVIEW</p><h3>Logged period starts</h3><p className="big-number">{cycleStarts.length}</p><p className="muted">Recorded starts in your history. Add more entries to establish your personal cycle patterns.</p>{cycleStarts.slice(0,4).map(d=><div className="history-line" key={d}><span>{format(parseISO(d),"d MMM yyyy")}</span><span className="dot-status">Period start</span></div>)}</section><section className="card side-card"><p className="eyebrow">REMINDERS</p><h3>App notifications</h3><p className="muted">Allow notifications to receive reminders on this device. You can change this later in device settings.</p><button className="secondary" onClick={askNotifications}>{permission==="granted"?"Notifications enabled":permission==="denied"?"Blocked in browser settings":"Enable notifications"}</button></section><section className="disclaimer"><ShieldCheck size={16}/><p>FLO records observations. Cycle estimates are not diagnoses or contraception guidance.</p></section></aside></div>
  </>:<section className="card history-card"><p className="eyebrow">YOUR RECORDS</p><h2>Daily entries</h2>{history.length===0?<p className="muted">Your saved check-ins will appear here.</p>:history.map(item=><button className="history-entry" key={item.date} onClick={()=>{setDate(item.date);setTab("today")}}><span><b>{format(parseISO(item.date),"EEE, d MMM yyyy")}</b><small>{item.symptoms.length?item.symptoms.join(" · "):"No symptoms recorded"}</small></span><span className="entry-flow">{item.periodStarted?"Period start":item.flow}</span></button>)}</section>}
  </main></div>;
}
