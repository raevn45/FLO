import { useRef, useState, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import "./landing.css";

const stops = [0, 0.33, 0.66, 1];
const moods = { Low: "#8d93a8", Okay: "#A8B5A0", Good: "#d9a98f", Great: "#c97f8f" };

export default function Landing() {
  const page = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const [mood, setMood] = useState<keyof typeof moods>("Okay");
  const [energy, setEnergy] = useState(3);
  const [error, setError] = useState("");

  const { scrollYProgress } = useScroll({ target: page, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 22 });
  const background = useTransform(p, stops, ["#F6F1E9", "#D8C6C9", "#A8B5A0", "#263C32"]);
  const x = useTransform(p, stops, ["18vw", "-22vw", "-26vw", "0vw"]);
  const scale = useTransform(p, stops, [1, 1.15, 0.75, 1.35]);
  const rotate = useTransform(p, [0, 1], [0, 320]);
  const shape = useTransform(p, stops, [
    "62% 38% 55% 45% / 48% 60% 40% 52%",
    "50% 50% 50% 50% / 50% 50% 50% 50%",
    "38% 62% 30% 70% / 60% 35% 65% 40%",
    "50% 50% 50% 50% / 50% 50% 50% 50%",
  ]);

  const px = useSpring(useMotionValue(0));
  const py = useSpring(useMotionValue(0));
  const onPointer = (e: PointerEvent) => {
    if (still || e.pointerType !== "mouse") return;
    px.set((e.clientX / window.innerWidth - 0.5) * 40);
    py.set((e.clientY / window.innerHeight - 0.5) * 40);
  };

  const signIn = async () => {
    if (!auth) return;
    try { await signInWithPopup(auth, googleProvider); }
    catch { setError("Sign-in didn’t finish. Please try again."); }
  };
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: still ? "auto" : "smooth" });

  return (
    <motion.div className="lp" ref={page} style={{ background }} onPointerMove={onPointer}>
      <div className="lp-stage" aria-hidden="true">
        <motion.div className="lp-form" style={still ? {} : { x, scale }}>
          <motion.div style={{ x: px, y: py }}>
            {[0, 1, 2, 3].map(i => (
              <motion.i key={i} style={{ borderRadius: shape, rotate: still ? i * 25 : rotate, inset: `${i * 11}%`, marginLeft: i * 6 }} />
            ))}
            <motion.b animate={{ background: moods[mood], scale: 0.6 + energy * 0.13 }} />
          </motion.div>
        </motion.div>
      </div>

      <div className="lp-scenes">
        <nav>
          <span className="lp-mark">flo.</span>
          <button onClick={() => go("rhythm")}>Rhythm</button>
          <button onClick={() => go("daily")}>Daily check-in</button>
          <button onClick={signIn}>Sign in</button>
        </nav>

        <section className="lp-hero">
          <h1>Your body has its own rhythm.</h1>
          <p>Understand your cycle. Notice your patterns. Make space for how you feel.</p>
          <div>
            <button className="lp-cta" onClick={signIn}>Start with FLO</button>
            <button onClick={() => go("rhythm")}>Explore the experience</button>
          </div>
          {error && <p role="alert">{error}</p>}
        </section>

        <section id="rhythm" className="lp-right">
          <h2>Your cycle is more than a date.</h2>
          {[["Menstrual", "Bleeding days, which you record."], ["Follicular", "The stretch before ovulation."], ["Around ovulation", "An estimate that dates alone can’t confirm."], ["Luteal", "The days leading to your next period."]].map(([name, text]) => (
            <motion.div key={name} className="lp-phase" initial={{ opacity: 0.2 }} whileInView={{ opacity: 1 }} viewport={{ margin: "-35% 0px -35% 0px" }}>
              <h3>{name}</h3><p>{text}</p>
            </motion.div>
          ))}
          <p>Phases shown in FLO are estimates, and aren’t suitable for contraception.</p>
        </section>

        <section id="daily" className="lp-right">
          <h2>Every day tells you something.</h2>
          <div className="lp-demo">
            <p>Try it. Nothing here is saved.</p>
            <div>{(Object.keys(moods) as (keyof typeof moods)[]).map(m => (
              <button key={m} aria-pressed={m === mood} onClick={() => setMood(m)}>{m}</button>
            ))}</div>
            <label>Energy {energy} of 5
              <input type="range" min="1" max="5" value={energy} onChange={e => setEnergy(Number(e.target.value))} />
            </label>
          </div>
        </section>

        <section className="lp-end">
          <h2>Get to know your rhythm.</h2>
          <p>Your cycle, your observations, your patterns. All in one place.</p>
          <button className="lp-cta" onClick={signIn}>Start with FLO</button>
        </section>
      </div>
    </motion.div>
  );
}