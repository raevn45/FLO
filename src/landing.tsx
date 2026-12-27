import { useRef, useState, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleHelp, Flower2, Heart, Sparkles } from "lucide-react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import "./landing.css";

const moods = [
  { name: "Soft", note: "Taking it gently", icon: "☁", color: "#b8b8ce" },
  { name: "Steady", note: "Somewhere in the middle", icon: "◒", color: "#a7b99f" },
  { name: "Bright", note: "A little more like me", icon: "✳", color: "#e5ad87" },
  { name: "Tender", note: "Feeling everything", icon: "♡", color: "#d68e9d" },
];
const phases = [
  { name: "Menstrual", day: "01—05", title: "A little less, if you need it.", copy: "Your period is part of the picture. Log flow, notice symptoms and give your days the context they deserve.", color: "#c98691", symbol: "01" },
  { name: "Follicular", day: "06—13", title: "A new page, not a new you.", copy: "As the cycle moves on, your observations can help you notice what feels different from one month to the next.", color: "#d8aa75", symbol: "02" },
  { name: "Around ovulation", day: "14*", title: "Curiosity over certainty.", copy: "FLO can help you record signs and estimate a window. Calendar estimates alone cannot confirm ovulation.", color: "#a8b99c", symbol: "03" },
  { name: "Luteal", day: "15—28*", title: "Make room for the whole picture.", copy: "Mood, energy and symptoms can shift. Patterns become more useful when you can look back at your own notes.", color: "#9b91b0", symbol: "04" },
];

function PetalWorld({ progress, moodColor }: { progress: any; moodColor: string }) {
  const rotation = useTransform(progress, [0, 1], [-18, 210]);
  const scale = useTransform(progress, [0, .35, .7, 1], [1, .84, 1.12, .94]);
  const drift = useTransform(progress, [0, .5, 1], [0, 36, -22]);
  return <motion.div className="lp-world" style={{ rotate: rotation, scale, y: drift }}>
    <div className="lp-world-halo" />
    {Array.from({ length: 8 }, (_, i) => <motion.span key={i} className="lp-petal" style={{ rotate: i * 45, background: i % 2 ? "var(--lp-petal-two)" : "var(--lp-petal-one)" }} />)}
    <motion.div className="lp-world-core" animate={{ backgroundColor: moodColor }} transition={{ duration: .6 }} />
    <div className="lp-world-orbit lp-world-orbit-a" /><div className="lp-world-orbit lp-world-orbit-b" />
  </motion.div>;
}

export default function Landing() {
  const page = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [mood, setMood] = useState("Steady");
  const [energy, setEnergy] = useState(3);
  const [selectedDay, setSelectedDay] = useState(12);
  const [month, setMonth] = useState(0);
  const [pattern, setPattern] = useState("Mood");
  const [error, setError] = useState("");
  const { scrollYProgress } = useScroll({ target: page, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 70, damping: 24, mass: .35 });
  const sceneTone = useTransform(progress, [0, .22, .47, .72, 1], ["#f3eee5", "#e7d8d1", "#e8e4d7", "#dce3d8", "#263b32"]);
  const px = useSpring(useMotionValue(0), { stiffness: 65, damping: 18 });
  const py = useSpring(useMotionValue(0), { stiffness: 65, damping: 18 });
  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse") return;
    px.set((event.clientX / window.innerWidth - .5) * 22);
    py.set((event.clientY / window.innerHeight - .5) * 22);
  };
  const signIn = async () => {
    if (!auth) { setError("Sign-in is not configured yet. Please try again later."); return; }
    try { await signInWithPopup(auth, googleProvider); }
    catch { setError("Sign-in didn’t finish. Please try again."); }
  };
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  const monthLabel = month === 0 ? "October" : month > 0 ? "November" : "September";
  const monthOffset = month === 0 ? 3 : month > 0 ? 6 : 1;
  const daysInMonth = month > 0 ? 30 : month < 0 ? 30 : 31;
  const calendarDays = Array.from({ length: 42 }, (_, i) => i);
  const moodColor = moods.find(item => item.name === mood)?.color || "#a7b99f";

  return <motion.main ref={page} className="lp" style={{ backgroundColor: sceneTone }} onPointerMove={onPointer}>
    <div className="lp-grain" aria-hidden="true" />
    <header className="lp-nav">
      <button className="lp-wordmark" onClick={() => go("top")} aria-label="FLO home">fl<span>o</span><i>.</i></button>
      <div className="lp-nav-links"><button onClick={() => go("rhythm")}>The rhythm</button><button onClick={() => go("checkin")}>Daily notes</button><button onClick={() => go("patterns")}>Your patterns</button></div>
      <button className="lp-nav-cta" onClick={signIn}>Sign in <ArrowUpRight size={15} /></button>
    </header>

    <section id="top" className="lp-hero">
      <div className="lp-hero-copy">
        <div className="lp-eyebrow"><span className="lp-eyebrow-dot" /> A more personal kind of cycle tracking</div>
        <h1>Get to know<br /><em>your</em> rhythm.</h1>
        <p className="lp-hero-sub">Not just dates on a calendar. The little shifts, the recurring patterns, the context that makes your cycle yours.</p>
        <div className="lp-hero-actions"><button className="lp-button lp-button-dark" onClick={signIn}>Find your rhythm <ArrowRight size={16} /></button><button className="lp-text-button" onClick={() => go("rhythm")}>Take a look <ArrowDown size={15} /></button></div>
        {error && <p className="lp-error" role="alert">{error}</p>}
        <div className="lp-hero-foot"><span>01 / 05</span><span>Made for noticing, not predicting your life.</span></div>
      </div>
      <div className="lp-hero-art" aria-label="Abstract botanical illustration">
        <motion.div className="lp-art-backdrop" style={reduced ? {} : { x: px, y: py }} />
        <motion.div className="lp-hero-flower" style={reduced ? {} : { x: px, y: py }}><PetalWorld progress={progress} moodColor={moodColor} /></motion.div>
        <div className="lp-art-note lp-note-top"><Sparkles size={14} /> A little more in tune</div>
        <div className="lp-art-note lp-note-bottom"><span>FLO / 001</span><span>YOUR BODY, YOUR DATA</span></div>
        <div className="lp-side-caption">A CYCLE IS A STORY IN MOTION</div>
      </div>
      <div className="lp-scroll-cue"><span /> SCROLL TO EXPLORE</div>
    </section>

    <section className="lp-manifesto">
      <div className="lp-section-index">A DIFFERENT WAY TO TRACK <span>✳</span> 02 / 05</div>
      <div className="lp-manifesto-grid"><p className="lp-kicker">The bigger picture</p><h2>Your cycle is<br />more than <em>a date.</em></h2><div className="lp-manifesto-aside"><p>It’s a collection of signals, sensations and small details. FLO gives them somewhere to live, so you can look back and make sense of what you notice.</p><span>Less guesswork. More context.</span></div></div>
      <div className="lp-ribbon"><span>FLOW</span><i>✳</i><span>MOOD</span><i>✳</i><span>ENERGY</span><i>✳</i><span>SYMPTOMS</span><i>✳</i><span>NOTES</span><i>✳</i><span>FLOW</span></div>
    </section>

    <section id="rhythm" className="lp-rhythm">
      <div className="lp-section-index">THE CYCLE, IN CONTEXT <span>✳</span> 03 / 05</div>
      <div className="lp-rhythm-head"><div><p className="lp-kicker">Four chapters, one cycle</p><h2>Every phase has<br /><em>its own story.</em></h2></div><p className="lp-rhythm-intro">Explore the broad stages of a typical cycle. Your timing can vary, and your own logged history matters more than a textbook average.</p></div>
      <div className="lp-phase-layout">
        <div className="lp-phase-art"><div className="lp-phase-ring"><span className="lp-ring-label">A CYCLE<br />ISN’T LINEAR</span><div className="lp-ring-center"><Flower2 size={48} strokeWidth={1} /></div></div><span className="lp-phase-art-caption">OBSERVE / RECORD / REFLECT</span></div>
        <div className="lp-phase-list">{phases.map((phase, index) => <motion.article className="lp-phase-row" key={phase.name} initial={reduced ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .35 }} transition={{ duration: .55, delay: index * .07 }}><span className="lp-phase-no" style={{ color: phase.color }}>{phase.symbol}</span><div className="lp-phase-content"><div className="lp-phase-meta"><span>{phase.name}</span><small>DAY {phase.day}</small></div><h3>{phase.title}</h3><p>{phase.copy}</p></div><span className="lp-phase-orb" style={{ background: phase.color }} /></motion.article>)}
          <p className="lp-disclaimer">*Cycle lengths and ovulation timing vary. Phase and fertile-window estimates are not confirmation of ovulation and should not be used as contraception.</p>
        </div>
      </div>
    </section>

    <section id="checkin" className="lp-checkin">
      <div className="lp-section-index">A MOMENT FOR YOU <span>✳</span> 04 / 05</div>
      <div className="lp-checkin-grid">
        <div className="lp-checkin-copy"><p className="lp-kicker">The everyday stuff</p><h2>How are you<br /><em>arriving today?</em></h2><p>Some days are easy to name. Some aren’t. A tiny check-in can give tomorrow-you a little more context.</p><div className="lp-demo-caption"><span className="lp-live-dot" /> INTERACTIVE PREVIEW <span>·</span> NOT SAVED</div></div>
        <div className="lp-checkin-card">
          <div className="lp-card-top"><span>YOUR DAILY NOTE</span><span>DEMO / 01</span></div><div className="lp-card-question">What’s the mood<br />of the moment?</div>
          <div className="lp-mood-grid">{moods.map(item => <button key={item.name} className={"lp-mood " + (mood === item.name ? "is-selected" : "")} onClick={() => setMood(item.name)} aria-pressed={mood === item.name}><span className="lp-mood-icon" style={{ background: item.color }}>{item.icon}</span><span>{item.name}</span>{mood === item.name && <Check size={14} />}</button>)}</div>
          <div className="lp-card-divider" /><div className="lp-energy-row"><div><span className="lp-field-label">ENERGY LEVEL</span><strong>{energy}<small> / 5</small></strong></div><div className="lp-energy-controls">{[1,2,3,4,5].map(n => <button key={n} className={energy === n ? "active" : ""} onClick={() => setEnergy(n)} aria-label={"Set energy to " + n}>{n}</button>)}</div></div>
          <div className="lp-card-response"><span>{moods.find(item => item.name === mood)?.icon}</span><p>{moods.find(item => item.name === mood)?.note}. This is one small piece of your bigger picture.</p></div><div className="lp-card-bottom"><span>YOUR NOTES STAY YOURS</span><Heart size={15} /></div>
        </div>
      </div>
    </section>

    <section id="patterns" className="lp-patterns">
      <div className="lp-section-index">ZOOM OUT A LITTLE <span>✳</span> 05 / 05</div>
      <div className="lp-patterns-head"><div><p className="lp-kicker">The things you start to notice</p><h2>Small notes.<br /><em>Wider patterns.</em></h2></div><p>One day is a snapshot. A few cycles can start to show you what repeats, what changes and what’s worth paying attention to.</p></div>
      <div className="lp-insight-board">
        <div className="lp-insight-side"><span className="lp-field-label">A SAMPLE VIEW</span><h3>Your month,<br />with a little<br /><em>perspective.</em></h3><p>Switch the lens to explore a fictional sample of the kinds of observations you can review in FLO.</p><div className="lp-pattern-tabs">{["Mood","Energy","Symptoms"].map(item => <button key={item} className={pattern === item ? "active" : ""} onClick={() => setPattern(item)}>{item}</button>)}</div><span className="lp-insight-foot">ILLUSTRATIVE DATA · NOT A HEALTH CLAIM</span></div>
        <div className="lp-chart-area"><div className="lp-chart-heading"><div><span className="lp-field-label">OBSERVATIONS OVER TIME</span><h4>{pattern} <span>· sample</span></h4></div><span className="lp-chart-period">4 WEEKS ↗</span></div>
          <div className="lp-chart"><div className="lp-chart-y"><span>High</span><span>Mid</span><span>Low</span></div><div className="lp-chart-lines"><i /><i /><i /><div className={"lp-chart-path path-" + pattern.toLowerCase()}>{Array.from({length:12},(_,i)=><span key={i} />)}</div></div><div className="lp-chart-x"><span>WEEK 01</span><span>WEEK 02</span><span>WEEK 03</span><span>WEEK 04</span></div></div>
          <div className="lp-chart-legend"><span><i /> {pattern} observations</span><span><i className="legend-muted" /> Cycle timeline</span></div><div className="lp-insight-callout"><Sparkles size={16} /><p>{pattern === "Mood" ? "A pattern is a prompt for curiosity, not a verdict about how you should feel." : pattern === "Energy" ? "Your energy notes can help you compare how different days feel across cycles." : "Logging symptoms over time can make recurring experiences easier to discuss with a health professional."}</p></div>
        </div>
      </div>
    </section>

    <section className="lp-calendar">
      <div className="lp-calendar-copy"><p className="lp-kicker">A place for the details</p><h2>See the month.<br /><em>Keep the nuance.</em></h2><p>A calendar that makes room for your logs, not just a predicted start date. Tap a day in this preview to see how a simple daily note might look.</p><div className="lp-calendar-legend"><span><i className="dot-period" /> Period log</span><span><i className="dot-note" /> Daily note</span><span><i className="dot-estimate" /> Estimate</span></div></div>
      <div className="lp-calendar-card"><div className="lp-cal-top"><span>YOUR CYCLE CALENDAR</span><span>DEMO / 02</span></div>
        <div className="lp-cal-month"><button onClick={() => setMonth(m => Math.max(-1,m-1))} aria-label="Previous month"><ChevronLeft size={18} /></button><strong>{monthLabel} <small>2026</small></strong><button onClick={() => setMonth(m => Math.min(1,m+1))} aria-label="Next month"><ChevronRight size={18} /></button></div>
        <div className="lp-cal-grid">{["M","T","W","T","F","S","S"].map((d,i)=><span className="lp-cal-weekday" key={d+i}>{d}</span>)}{calendarDays.map((day,i)=>{const date=day-monthOffset+1;const valid=date>0&&date<=daysInMonth;const marked=valid&&[3,4,5,6].includes(date)&&month===0;const estimated=valid&&[17,18,19].includes(date)&&month===0;return <button key={i} disabled={!valid} className={(valid?"":"outside ") +(selectedDay===date&&valid?"chosen ":"") +(marked?"period ":"") +(estimated?"estimate ":"") +(valid&&[9,12,22].includes(date)?"has-note":"")} onClick={()=>valid&&setSelectedDay(date)}>{valid?date:""}</button>;})}</div>
        <div className="lp-cal-selected"><div><span className="lp-field-label">SELECTED DAY</span><strong>{selectedDay} {monthLabel}</strong></div><p>{selectedDay===4&&month===0?"Period log · Flow recorded":selectedDay===18&&month===0?"Estimated window · Not confirmed":"Daily log · Add your observations"}</p><ArrowUpRight size={17} /></div><div className="lp-cal-bottom"><span>ESTIMATES ARE JUST THAT: ESTIMATES.</span><CircleHelp size={14} /></div>
      </div>
    </section>

    <footer className="lp-footer"><div className="lp-footer-art"><PetalWorld progress={progress} moodColor="#e8b6a2" /></div><div className="lp-footer-top"><span>FLO / A MORE PERSONAL CYCLE TRACKER</span><span>MADE FOR YOUR RHYTHM ↗</span></div><div className="lp-footer-main"><p className="lp-kicker">Your story, in your own time</p><h2>Make room for<br /><em>your rhythm.</em></h2><button className="lp-button lp-button-light" onClick={signIn}>Get started with FLO <ArrowRight size={16} /></button>{error && <p className="lp-error">{error}</p>}</div><div className="lp-footer-bottom"><span className="lp-footer-logo">flo<span>.</span></span><span>Cycle tracking, with context.</span><button onClick={() => go("top")}>BACK TO TOP ↑</button></div></footer>
  </motion.main>;
}
