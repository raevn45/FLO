import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Flower2, Leaf, LockKeyhole, Sparkles } from "lucide-react";
import "./LandingPage.css";

type LandingPageProps = {
  onEnter: () => void;
  onSignIn: () => void;
};

const scenes = [
  { id: 0, number: "01", label: "A different way to notice" },
  { id: 1, number: "02", label: "The rhythm" },
  { id: 2, number: "03", label: "The everyday" },
  { id: 3, number: "04", label: "The patterns" },
  { id: 4, number: "05", label: "Your space" },
];

const moods = ["Grounded", "Okay", "Tender", "Bright"];
const demoSymptoms = ["Cramps", "Low energy", "Headache"];

function CycleArtwork() {
  return (
    <div className="cycle-artwork" aria-hidden="true">
      <div className="art-halo art-halo-one" />
      <div className="art-halo art-halo-two" />
      <div className="art-ribbon ribbon-one" />
      <div className="art-ribbon ribbon-two" />
      <div className="art-petal petal-one" />
      <div className="art-petal petal-two" />
      <div className="art-petal petal-three" />
      <div className="art-petal petal-four" />
      <div className="art-core"><span>f</span></div>
      <span className="art-caption caption-one">A little more in tune</span>
      <span className="art-caption caption-two">YOUR RHYTHM, YOURS</span>
      <span className="art-orbit-dot dot-one" />
      <span className="art-orbit-dot dot-two" />
      <span className="art-orbit-dot dot-three" />
    </div>
  );
}

export default function LandingPage({ onEnter, onSignIn }: LandingPageProps) {
  const [activeScene, setActiveScene] = useState(0);
  const [selectedMood, setSelectedMood] = useState("Grounded");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(["Low energy"]);
  const [selectedDay, setSelectedDay] = useState(12);
  const [menuOpen, setMenuOpen] = useState(false);
  const sceneRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveScene(Number((visible.target as HTMLElement).dataset.scene ?? 0));
    }, { rootMargin: "-34% 0px -34% 0px", threshold: [0, 0.15, 0.35, 0.55, 0.75] });

    sceneRefs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".flo-landing");
    if (!root) return;
    let frame = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (window.matchMedia("(pointer: coarse)").matches) return;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 2;
        const y = (event.clientY / window.innerHeight - 0.5) * 2;
        root.style.setProperty("--pointer-x", x.toFixed(3));
        root.style.setProperty("--pointer-y", y.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setMenuOpen(false);
  };

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((current) => current.includes(symptom)
      ? current.filter((item) => item !== symptom)
      : [...current, symptom]);
  };

  return (
    <div className="flo-landing" data-scene={activeScene}>
      <header className="landing-nav">
        <button className="landing-brand" onClick={() => scrollTo("flo-opening")} aria-label="FLO home">
          <span className="brand-flower"><Flower2 size={19} strokeWidth={1.5} /></span>
          <span>flō<span className="brand-period">.</span></span>
        </button>
        <nav className={menuOpen ? "landing-links is-open" : "landing-links"} aria-label="Landing navigation">
          <button onClick={() => scrollTo("flo-rhythm")}>The rhythm</button>
          <button onClick={() => scrollTo("flo-everyday")}>Daily tracking</button>
          <button onClick={() => scrollTo("flo-patterns")}>Your patterns</button>
          <button onClick={() => scrollTo("flo-space")}>Your space</button>
        </nav>
        <div className="landing-nav-actions">
          <button className="landing-signin" onClick={onSignIn}>Sign in</button>
          <button className="landing-nav-cta" onClick={onEnter}>Get started <ArrowUpRight size={15} /></button>
        </div>
        <button className="landing-menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
          <span /><span />
        </button>
      </header>

      <main>
        <section className="flo-journey" aria-label="Discover FLO">
          <div className="journey-copy">
            <article id="flo-opening" className="journey-scene scene-opening" data-scene="0" ref={(node) => { sceneRefs.current[0] = node; }}>
              <div className="scene-copy-inner">
                <p className="landing-eyebrow"><span className="eyebrow-line" /> A MORE PERSONAL CYCLE SPACE</p>
                <h1>Your body has<br />its own <em>rhythm.</em></h1>
                <p className="scene-description">Get to know the patterns, feelings and little changes that make every cycle your own.</p>
                <div className="opening-actions">
                  <button className="landing-primary" onClick={onEnter}>Find your rhythm <ArrowUpRight size={17} /></button>
                  <button className="landing-text-action" onClick={() => scrollTo("flo-rhythm")}>Step inside <ArrowDown size={15} /></button>
                </div>
                <div className="opening-footnote"><LockKeyhole size={13} /> A private space for your own observations.</div>
              </div>
              <div className="scene-index"><span>01 — 05</span><span>SCROLL TO BEGIN <ArrowDown size={12} /></span></div>
            </article>

            <article id="flo-rhythm" className="journey-scene" data-scene="1" ref={(node) => { sceneRefs.current[1] = node; }}>
              <div className="scene-copy-inner">
                <p className="landing-eyebrow"><span className="eyebrow-line" /> THE BIGGER PICTURE</p>
                <p className="scene-overline">Not just a date.</p>
                <h2>A cycle is<br />a <em>changing rhythm.</em></h2>
                <p className="scene-description">Follow your cycle over time. See where you are, what you have recorded, and what is only an estimate.</p>
                <div className="scene-facts">
                  <span><i className="fact-dot fact-plum" /> Period days</span>
                  <span><i className="fact-dot fact-sage" /> Phase estimates</span>
                  <span><i className="fact-dot fact-lilac" /> Your observations</span>
                </div>
                <button className="landing-inline-link" onClick={onEnter}>Explore your cycle <ArrowUpRight size={15} /></button>
              </div>
              <div className="scene-index"><span>02 — THE RHYTHM</span><span>KEEP GOING ↓</span></div>
            </article>

            <article id="flo-everyday" className="journey-scene" data-scene="2" ref={(node) => { sceneRefs.current[2] = node; }}>
              <div className="scene-copy-inner">
                <p className="landing-eyebrow"><span className="eyebrow-line" /> THE EVERYDAY</p>
                <p className="scene-overline">A moment to check in.</p>
                <h2>Make room<br />for <em>how you feel.</em></h2>
                <p className="scene-description">A quick daily check-in for mood, energy, flow and symptoms. Keep what matters. Skip what doesn't.</p>
                <div className="scene-note"><Sparkles size={16} /><span>Your check-in is yours to shape. Add your own symptoms and observations whenever you need.</span></div>
                <button className="landing-inline-link" onClick={onEnter}>See the daily space <ArrowUpRight size={15} /></button>
              </div>
              <div className="scene-index"><span>03 — THE EVERYDAY</span><span>TRY THE PREVIEW ↓</span></div>
            </article>

            <article id="flo-patterns" className="journey-scene" data-scene="3" ref={(node) => { sceneRefs.current[3] = node; }}>
              <div className="scene-copy-inner">
                <p className="landing-eyebrow"><span className="eyebrow-line" /> OVER TIME</p>
                <p className="scene-overline">Little notes. Bigger picture.</p>
                <h2>Notice what<br /><em>repeats.</em></h2>
                <p className="scene-description">Your entries can reveal personal patterns over time. Explore your history without forcing a conclusion from a handful of days.</p>
                <div className="scene-note scene-note-light"><Leaf size={16} /><span>FLO shows your recorded observations separately from estimates. Your data deserves context.</span></div>
                <button className="landing-inline-link" onClick={onEnter}>Explore your patterns <ArrowUpRight size={15} /></button>
              </div>
              <div className="scene-index"><span>04 — THE PATTERNS</span><span>KEEP GOING ↓</span></div>
            </article>

            <article id="flo-space" className="journey-scene" data-scene="4" ref={(node) => { sceneRefs.current[4] = node; }}>
              <div className="scene-copy-inner">
                <p className="landing-eyebrow"><span className="eyebrow-line" /> YOUR OWN SPACE</p>
                <p className="scene-overline">A place to come back to.</p>
                <h2>Your cycle.<br /><em>Your context.</em></h2>
                <p className="scene-description">A calendar, a journal, your care notes and the details you choose to keep. All in one considered space.</p>
                <div className="scene-note"><LockKeyhole size={16} /><span>Your records belong to your private account. You choose what to track.</span></div>
                <button className="landing-inline-link" onClick={onEnter}>Make it your space <ArrowUpRight size={15} /></button>
              </div>
              <div className="scene-index"><span>05 — YOUR SPACE</span><span>ALMOST THERE ↓</span></div>
            </article>
          </div>

          <div className="journey-stage" aria-label="Interactive FLO product story">
            <div className="stage-backdrop">
              <div className="stage-grid" />
              <div className="stage-glow stage-glow-a" />
              <div className="stage-glow stage-glow-b" />
              <div className="stage-orbit orbit-outer" />
              <div className="stage-orbit orbit-inner" />
              <div className="stage-object"><CycleArtwork /></div>
              <div className="stage-scene stage-scene-rhythm">
                <div className="cycle-wheel">
                  <div className="wheel-center"><span>YOUR CYCLE</span><strong>in motion</strong><small>Every cycle is individual</small></div>
                  <span className="wheel-label wheel-period">PERIOD</span><span className="wheel-label wheel-follicular">FOLLICULAR</span><span className="wheel-label wheel-ovulation">OVULATION*</span><span className="wheel-label wheel-luteal">LUTEAL</span>
                </div>
                <p className="stage-disclaimer">*Phase and ovulation dates are estimates, not confirmation.</p>
              </div>
              <div className="stage-scene stage-scene-checkin">
                <div className="demo-window">
                  <div className="demo-topline"><span>FLO / DAILY CHECK-IN</span><span>DEMO PREVIEW</span></div>
                  <div className="demo-question">How are you feeling today?</div>
                  <div className="demo-moods">{moods.map((mood, index) => <button key={mood} className={selectedMood === mood ? "demo-mood selected" : "demo-mood"} onClick={() => setSelectedMood(mood)}><span className={"mood-orb mood-orb-" + index}>{["☼", "◒", "☾", "✳"][index]}</span>{mood}</button>)}</div>
                  <div className="demo-divider" />
                  <div className="demo-question demo-small-question">Anything you're noticing?</div>
                  <div className="demo-symptoms">{demoSymptoms.map((symptom) => <button key={symptom} className={selectedSymptoms.includes(symptom) ? "demo-symptom selected" : "demo-symptom"} onClick={() => toggleSymptom(symptom)}>{selectedSymptoms.includes(symptom) && <Check size={12} />}{symptom}</button>)}</div>
                  <div className="demo-feedback"><span className="feedback-mark">✳</span><span><b>{selectedMood}</b> · {selectedSymptoms.length ? selectedSymptoms.join(", ") : "No symptoms selected"}</span><small>Preview only · nothing is saved</small></div>
                </div>
              </div>
              <div className="stage-scene stage-scene-patterns">
                <div className="pattern-window">
                  <div className="demo-topline"><span>YOUR PATTERNS</span><span>ILLUSTRATIVE DATA</span></div>
                  <div className="pattern-heading">A few things<br /><em>you've noticed.</em></div>
                  <div className="pattern-chart">
                    <div className="chart-y-labels"><span>High</span><span>Some</span><span>Low</span></div>
                    <svg viewBox="0 0 440 170" role="img" aria-label="Illustrative mood and energy trend over seven days">
                      <defs><linearGradient id="chartFillFlo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#b58ca5" stopOpacity=".34"/><stop offset="1" stopColor="#b58ca5" stopOpacity="0"/></linearGradient></defs>
                      <path d="M8 42 C38 35 48 78 82 68 S126 32 155 52 S202 112 236 91 S284 34 319 54 S370 96 432 30 L432 160 L8 160Z" fill="url(#chartFillFlo)" />
                      <path d="M8 42 C38 35 48 78 82 68 S126 32 155 52 S202 112 236 91 S284 34 319 54 S370 96 432 30" fill="none" stroke="#805b75" strokeWidth="3" strokeLinecap="round" />
                      {[8,82,155,236,319,432].map((x, i) => <circle key={x} cx={x} cy={[42,68,52,91,54,30][i]} r="4.5" fill="#fffaf5" stroke="#805b75" strokeWidth="2" />)}
                    </svg>
                    <div className="chart-x-labels"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>
                  </div>
                  <div className="pattern-foot"><span><i /> Example trend, not personal data</span><span>7 DAYS</span></div>
                </div>
              </div>
              <div className="stage-scene stage-scene-space">
                <div className="calendar-window">
                  <div className="demo-topline"><span>YOUR MONTH</span><span>DEMO CALENDAR</span></div>
                  <div className="calendar-month"><button onClick={() => setSelectedDay((day) => Math.max(1, day - 1))} aria-label="Previous day"><ChevronLeft size={15} /></button><strong>October <em>2026</em></strong><button onClick={() => setSelectedDay((day) => Math.min(31, day + 1))} aria-label="Next day"><ChevronRight size={15} /></button></div>
                  <div className="calendar-grid-demo">{["M","T","W","T","F","S","S"].map((day, i) => <span className="calendar-weekday" key={day + i}>{day}</span>)}{Array.from({ length: 35 }, (_, i) => i - 2).map((day) => <button key={day} disabled={day < 1 || day > 31} className={day === selectedDay ? "calendar-date selected" : [3,4,5,6,7].includes(day) ? "calendar-date period" : [17,18,19,20].includes(day) ? "calendar-date fertile" : "calendar-date"} onClick={() => setSelectedDay(day)}>{day > 0 && day <= 31 ? day : ""}</button>)}</div>
                  <div className="calendar-selected"><span className="selected-date-number">{selectedDay}</span><span><b>October {selectedDay}, 2026</b><small>{[3,4,5,6,7].includes(selectedDay) ? "Illustrative logged period" : [17,18,19,20].includes(selectedDay) ? "Illustrative fertile-window estimate" : "Select a date to explore the preview"}</small></span></div>
                  <div className="calendar-legend"><span><i className="legend-period" /> Logged</span><span><i className="legend-fertile" /> Estimated</span></div>
                </div>
              </div>
              <div className="stage-bottomline"><span>FLO / A SPACE TO NOTICE</span><span>{String(activeScene + 1).padStart(2, "0")} <i /> 05</span></div>
            </div>
          </div>
        </section>

        <section className="landing-closing">
          <div className="closing-art" aria-hidden="true"><div className="closing-ring ring-a" /><div className="closing-ring ring-b" /><div className="closing-flower">flō<span>.</span></div><div className="closing-orbit orbit-c" /><div className="closing-orbit orbit-d" /></div>
          <div className="closing-copy">
            <p className="landing-eyebrow"><span className="eyebrow-line" /> COME BACK TO YOURSELF</p>
            <h2>Get to know<br /><em>your rhythm.</em></h2>
            <p>A little more awareness, one day at a time.</p>
            <button className="landing-primary closing-cta" onClick={onEnter}>Start with FLO <ArrowUpRight size={17} /></button>
          </div>
          <div className="closing-footer"><span>flō. © 2026</span><span>YOUR CYCLE. YOUR CONTEXT. YOUR SPACE.</span><button onClick={() => scrollTo("flo-opening")}>BACK TO TOP ↑</button></div>
        </section>
      </main>
    </div>
  );
}
