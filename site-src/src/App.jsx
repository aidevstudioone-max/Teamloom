import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion'
import { IconMenu, IconClose } from './components/Icons.jsx'

const ease = [0.22, 1, 0.3, 1]
const rise = (d = 0) => ({ initial: { opacity: 0, y: 26 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 0.8, delay: d, ease } })
const Arrow = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>)
const Mark = () => (<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><path d="M0 12h36M0 24h36" stroke="#e8a33d" strokeWidth="4" /><path d="M12 0v36M24 0v36" stroke="#c8553d" strokeWidth="4" strokeDasharray="8 4" /></svg>)

function useCount(to, go, dur = 1200) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!go) return
    let raf, t0
    const step = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, go, dur])
  return v
}
const inr = (n) => '₹' + n.toLocaleString('en-IN')

/* ---------------- nav ---------------- */
const LINKS = [['#people', 'People'], ['#attendance', 'Attendance'], ['#leave', 'Leave'], ['#payroll', 'Payroll'], ['#pricing', 'Pricing']]
function Nav() {
  const [on, setOn] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => { const f = () => setOn(scrollY > 8); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  return (
    <header className={`nav ${on ? 'on' : ''}`}>
      <div className="wrap nav-in">
        <a href="#top" className="logo"><span className="logo-mark"><Mark /></span>Teamloom</a>
        <nav className="nav-links">{LINKS.map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
        <a href="app.html" className="btn btn-indigo nav-cta" style={{ padding: '11px 20px' }}>Open the demo <Arrow /></a>
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <IconClose /> : <IconMenu />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="mnav" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} style={{ overflow: 'hidden' }}>
            {LINKS.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)}>{l}</a>)}
            <a href="app.html">Open the live demo →</a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ---------------- hero: the loom ---------------- */
const W = 600, H = 552
const PEOPLE = [
  { id: 'a', n: 'Aditi', r: 'Engineering', c: '#2b3a67', x: 0.22, y: 0.17 },
  { id: 'b', n: 'Rahul', r: 'Sales', c: '#c8553d', x: 0.78, y: 0.15 },
  { id: 'c', n: 'Meera', r: 'Design', c: '#e8a33d', x: 0.86, y: 0.5 },
  { id: 'd', n: 'Kabir', r: 'Operations', c: '#7a9e7e', x: 0.66, y: 0.76 },
  { id: 'e', n: 'Sana', r: 'Engineering', c: '#2b3a67', x: 0.3, y: 0.76 },
  { id: 'f', n: 'Vikram', r: 'Sales', c: '#c8553d', x: 0.12, y: 0.47 }
]
const HUB = { x: 0.5, y: 0.5 }
const LINKS2 = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'a'], ['a', 'c'], ['b', 'e'], ['f', 'd']]
function curve(p, q, bend) {
  const x1 = p.x * W, y1 = p.y * H, x2 = q.x * W, y2 = q.y * H
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const dx = x2 - x1, dy = y2 - y1
  return `M${x1} ${y1} Q${mx - dy * bend} ${my + dx * bend} ${x2} ${y2}`
}
function Loom() {
  const still = useReducedMotion()
  const by = Object.fromEntries(PEOPLE.map((p) => [p.id, p]))
  const [pulse, setPulse] = useState(0)
  useEffect(() => { if (still) return; const id = setInterval(() => setPulse((x) => (x + 1) % LINKS2.length), 1400); return () => clearInterval(id) }, [still])
  return (
    <div className="loom weave-bg" aria-label="Six teammates connected by coloured threads to the team">
      <svg className="threads" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {LINKS2.map(([a, b], i) => (
          <motion.path key={a + b} d={curve(by[a], by[b], i % 2 ? 0.18 : -0.18)} stroke={by[a].c} strokeWidth="2" strokeOpacity="0.35" strokeDasharray="7 5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 0.6 + i * 0.12 }} />
        ))}
        {PEOPLE.map((p, i) => (
          <motion.path key={p.id} d={curve(p, HUB, i % 2 ? 0.12 : -0.12)} stroke={p.c} strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 0.3 + i * 0.12, ease: 'easeInOut' }} />
        ))}
        {!still && LINKS2.map(([a, b], i) => i === pulse && (
          <motion.path key={'p' + pulse} d={curve(by[a], by[b], i % 2 ? 0.18 : -0.18)} stroke={by[a].c} strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0, pathOffset: 0, opacity: 1 }} animate={{ pathLength: [0, 0.25, 0], pathOffset: [0, 0.4, 1], opacity: [1, 1, 0] }} transition={{ duration: 1.3, ease: 'easeInOut' }} />
        ))}
      </svg>
      <motion.div className="person hub" style={{ left: '50%', top: '50%' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.2 }}>
        <span className="face">TEAM</span>
      </motion.div>
      {PEOPLE.map((p, i) => (
        <motion.div key={p.id} className="person" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--c': p.c }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 + i * 0.1, type: 'spring', stiffness: 220, damping: 16 }}>
          <motion.span className="face" animate={still ? {} : { y: [0, -4, 0] }} transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}>{p.n[0]}</motion.span>
          <span className="tag">{p.n}<small>{p.r}</small></span>
        </motion.div>
      ))}
      <span className="loom-cap">6 PEOPLE · 4 TEAMS · 1 CLOTH</span>
    </div>
  )
}

function Hero() {
  return (
    <section id="top" className="hero">
      <div className="wrap hero-grid">
        <div>
          <motion.span className="label" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><i />HR & payroll for growing teams</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }}>
            Your team,<br /><em>woven<motion.span className="stitch" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 0.9, ease }} /></em> together.
          </motion.h1>
          <motion.p className="hero-p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            Teamloom keeps your people directory, attendance, leave and payroll on one thread — so nothing slips between spreadsheets and everybody gets paid right, on time.
          </motion.p>
          <motion.div className="hero-cta" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, ease }}>
            <a href="app.html" className="btn btn-indigo">Try the live demo <Arrow /></a>
            <a href="#payroll" className="btn btn-line">See a payslip</a>
          </motion.div>
          <motion.div className="hero-foot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
            <div><b>4</b>modules, one record per person</div>
            <div><b>1-click</b>bulk salary payout</div>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.15, ease }}>
          <Loom />
        </motion.div>
      </div>
    </section>
  )
}

/* ---------------- departments ---------------- */
const DEPTS = [['Engineering', 'cl-eng', 14, 'Builders & fixers'], ['Sales', 'cl-sales', 9, 'Closers & openers'], ['Design', 'cl-design', 5, 'Pixels & people'], ['Operations', 'cl-ops', 7, 'Keeps it all running']]
function Swatch({ d, i, go }) {
  const v = useCount(d[2], go, 1000 + i * 150)
  return (
    <motion.div className="swatch" initial={{ opacity: 0, y: 30, rotate: i % 2 ? 2 : -2 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, delay: i * 0.1, ease }}>
      <motion.div className={`cloth ${d[1]}`} initial={{ clipPath: 'inset(0 100% 0 0)' }} whileInView={{ clipPath: 'inset(0 0% 0 0)' }} viewport={{ once: true }} transition={{ duration: 1.1, delay: 0.2 + i * 0.12, ease }} />
      <div className="info"><div><h4>{d[0]}</h4><p>{d[3]}</p></div><b>{v}</b></div>
    </motion.div>
  )
}
function People() {
  const ref = useRef(null)
  const go = useInView(ref, { once: true, amount: 0.3 })
  return (
    <section id="people" className="sec" ref={ref}>
      <div className="wrap">
        <motion.div {...rise()} style={{ maxWidth: 720 }}>
          <span className="label"><i />Directory</span>
          <h2 className="h2">Every person, every team — <em>one fabric.</em></h2>
          <p className="lede" style={{ marginTop: 18 }}>A living directory with roles, departments and who's on leave today. Filter by team in a tap; add a new joiner in seconds.</p>
        </motion.div>
        <div className="swatches">{DEPTS.map((d, i) => <Swatch key={d[0]} d={d} i={i} go={go} />)}</div>
      </div>
    </section>
  )
}

/* ---------------- attendance sampler ---------------- */
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const TEAM = [['Aditi R.', '#2b3a67', 'PPPLP--'], ['Rahul S.', '#c8553d', 'PPAPP--'], ['Meera K.', '#e8a33d', 'PPPPP--'], ['Kabir M.', '#7a9e7e', 'LLPPP--'], ['Sana Q.', '#2b3a67', 'PPPPA--'], ['Vikram T.', '#c8553d', 'PPPPP--']]
function Stitch({ k, d, go }) {
  const t = { initial: { pathLength: 0 }, animate: go ? { pathLength: 1 } : {}, transition: { duration: 0.3, delay: d } }
  if (k === 'P') return <svg viewBox="0 0 30 30"><motion.path d="M7 7 L23 23" stroke="#7a9e7e" {...t} /><motion.path d="M23 7 L7 23" stroke="#7a9e7e" {...{ ...t, transition: { duration: 0.3, delay: d + 0.15 } }} /></svg>
  if (k === 'L') return <svg viewBox="0 0 30 30"><motion.path d="M15 5 A10 10 0 1 1 14.9 5" stroke="#e8a33d" strokeDasharray="4 3" {...t} /></svg>
  if (k === 'A') return <svg viewBox="0 0 30 30"><motion.path d="M6 15 L24 15" stroke="#c8553d" {...t} /></svg>
  return <svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="1.6" fill="#c9c1b3" /></svg>
}
function Attendance() {
  const ref = useRef(null)
  const go = useInView(ref, { once: true, amount: 0.35 })
  return (
    <section id="attendance" className="sec" ref={ref} style={{ background: 'var(--linen-2)' }}>
      <div className="wrap att-wrap">
        <motion.div className="sampler" {...rise()}>
          <div className="srow h"><span /> {DAYS.map((d) => <span key={d}>{d}</span>)}</div>
          {TEAM.map(([n, c, w], r) => (
            <div className="srow" key={n}>
              <span className="nm"><i style={{ background: c }} />{n}</span>
              {w.split('').map((k, i) => <span className="st" key={i}><Stitch k={k} go={go} d={i * 0.22 + r * 0.06} /></span>)}
            </div>
          ))}
          <div className="legend">
            <span><svg viewBox="0 0 30 30"><path d="M7 7 L23 23 M23 7 L7 23" stroke="#7a9e7e" strokeWidth="3.2" fill="none" /></svg>Present</span>
            <span><svg viewBox="0 0 30 30"><path d="M15 5 A10 10 0 1 1 14.9 5" stroke="#e8a33d" strokeWidth="3.2" strokeDasharray="4 3" fill="none" /></svg>On leave</span>
            <span><svg viewBox="0 0 30 30"><path d="M6 15 L24 15" stroke="#c8553d" strokeWidth="3.2" fill="none" /></svg>Absent</span>
          </div>
        </motion.div>
        <motion.div {...rise(0.1)}>
          <span className="label"><i />Weekly attendance</span>
          <h2 className="h2">The week, <em>stitch by stitch.</em></h2>
          <p className="lede" style={{ marginTop: 18 }}>Mark present, absent or leave with a tap per day. Approved leave stitches itself in, so the register and the leave book never disagree.</p>
        </motion.div>
      </div>
    </section>
  )
}

/* ---------------- leave flow ---------------- */
function Leave() {
  const still = useReducedMotion()
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.35 })
  const [s, setS] = useState(still ? 2 : 0)
  useEffect(() => {
    if (still || !inView) return
    const id = setInterval(() => setS((x) => (x + 1) % 4), 1600)
    return () => clearInterval(id)
  }, [still, inView])
  const days = Array.from({ length: 14 }, (_, i) => i + 15)
  return (
    <section id="leave" className="sec leave-sec" ref={ref}>
      <div className="wrap">
        <motion.div {...rise()} style={{ maxWidth: 720 }}>
          <span className="label"><i />Leave requests</span>
          <h2 className="h2">Ask, approve, done — <em>in two taps.</em></h2>
          <p className="lede" style={{ marginTop: 18 }}>Employees request time off; managers approve or reject from the dashboard. Approved days flow straight into attendance — no double entry.</p>
        </motion.div>
        <div className="flow">
          <div className="flow-step">
            <span className="n">01 · REQUEST</span><h3>Meera asks</h3>
            <motion.div className="lcard" animate={{ y: s >= 1 ? -4 : 0 }}>
              <b>Meera K.</b><span className="when">Thu 18 – Fri 19 Dec · Family function</span>
              <AnimatePresence>{s >= 0 && <motion.span className="stamp pend" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>PENDING</motion.span>}</AnimatePresence>
            </motion.div>
          </div>
          <div className="flow-step">
            <span className="n">02 · APPROVE</span><h3>Manager taps ✓</h3>
            <AnimatePresence mode="wait">
              {s >= 1 ? (
                <motion.div key="ok" className="lcard" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ ease }}>
                  <b>Meera K.</b><span className="when">2 days · Design</span>
                  {s >= 2 && <motion.span className="stamp ok" initial={{ scale: 2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 8 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>APPROVED</motion.span>}
                </motion.div>
              ) : <motion.div key="wait" className="lcard" style={{ opacity: 0.35 }}>waiting for a request…</motion.div>}
            </AnimatePresence>
          </div>
          <div className="flow-step">
            <span className="n">03 · ATTENDANCE</span><h3>Calendar updates</h3>
            <div className="cal">{days.map((d) => <motion.span key={d} className={s >= 3 && (d === 18 || d === 19) ? 'on' : ''} animate={s >= 3 && (d === 18 || d === 19) ? { scale: [1, 1.25, 1] } : {}}>{d}</motion.span>)}</div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- payroll ---------------- */
function Payroll() {
  const ref = useRef(null)
  const go = useInView(ref, { once: true, amount: 0.4 })
  const net = useCount(61240, go, 1600)
  const rows = [['Basic', 34000], ['HRA', 17000], ['Special allowance', 17000]]
  const ded = [['Provident fund', -4080], ['Professional tax', -200], ['TDS', -2480]]
  return (
    <section id="payroll" className="sec" ref={ref}>
      <div className="wrap pay-wrap">
        <motion.div {...rise()}>
          <span className="label"><i />Payroll & payslips</span>
          <h2 className="h2">Salaries out. <em>Payslips in.</em> Nobody chasing.</h2>
          <p className="lede" style={{ marginTop: 18 }}>Basic, HRA, PF, professional tax and TDS worked out for every employee. Pay one person or the whole team in a single run — each payout gets a UTR and a printable payslip.</p>
          <a href="app.html" className="btn btn-madder" style={{ marginTop: 28 }}>Run a demo payroll <Arrow /></a>
        </motion.div>
        <motion.div className="slip" initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }} animate={go ? { opacity: 1, clipPath: 'inset(0% 0% -5% 0%)' } : {}} transition={{ duration: 1.3, ease }}>
          <div className="slip-h"><div><h4>Aditi Rao</h4><p>Senior Engineer · Engineering</p></div><div className="m">PAYSLIP<br />DECEMBER 2026</div></div>
          {rows.map(([l, v], i) => <motion.div key={l} className="sl" initial={{ opacity: 0, x: -10 }} animate={go ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.5 + i * 0.12 }}><span>{l}</span><span>{inr(v)}</span></motion.div>)}
          {ded.map(([l, v], i) => <motion.div key={l} className="sl ded" initial={{ opacity: 0, x: -10 }} animate={go ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.9 + i * 0.12 }}><span>{l}</span><span>− {inr(-v)}</span></motion.div>)}
          <div className="net"><span>Net pay</span><b>{inr(net)}</b></div>
          <motion.div className="utr" initial={{ opacity: 0 }} animate={go ? { opacity: 1 } : {}} transition={{ delay: 1.8 }}><span>UTR · HDFC6120394471</span><span className="ok">● PAID TO ****4821</span></motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function Preview() {
  return (
    <section id="preview" className="sec" style={{ background: 'var(--linen-2)' }}>
      <div className="wrap">
        <motion.div {...rise()} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 20, marginBottom: 40 }}>
          <div>
            <span className="label"><i />Live demo</span>
            <h2 className="h2">Pull a thread. <em>Try it here.</em></h2>
          </div>
          <a href="app.html" className="btn btn-indigo">Open full screen <Arrow /></a>
        </motion.div>
        <motion.div className="frame" initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 1, ease }}>
          <div className="frame-bar"><i /><i /><i /><span style={{ marginLeft: 10 }}>teamloom.thikaana.co/app</span></div>
          <iframe src="app.html" title="Teamloom live demo" loading="lazy" />
        </motion.div>
      </div>
    </section>
  )
}

const PLANS = [
  { name: 'Starter', price: '₹999', unit: '/mo', desc: 'For teams up to 15 employees.', features: ['Up to 15 employees', 'Directory & attendance', 'Leave requests', 'Email support'], cta: 'Try the live demo', href: 'app.html' },
  { name: 'Team', price: '₹2,499', unit: '/mo', desc: 'For teams up to 75 employees.', features: ['Up to 75 employees', 'Everything in Starter', 'Department insights', 'Priority support'], cta: 'Try the live demo', href: 'app.html', feat: true },
  { name: 'Business', price: 'Custom', unit: '', desc: 'For larger organizations.', features: ['Unlimited employees', 'Everything in Team', 'Custom reporting', 'Dedicated onboarding'], cta: 'Talk to us', href: 'https://thikaana.co/#contact' }
]
function Pricing() {
  return (
    <section id="pricing" className="sec">
      <div className="wrap">
        <motion.div {...rise()} style={{ textAlign: 'center' }}>
          <span className="label" style={{ justifyContent: 'center' }}><i />Pricing<i /></span>
          <h2 className="h2">Pick your <em>size.</em></h2>
        </motion.div>
        <div className="labels">
          {PLANS.map((p, i) => (
            <motion.div key={p.name} className={`wlabel ${p.feat ? 'feat' : ''}`} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: p.feat ? -14 : 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, delay: i * 0.12, ease }}>
              <span className="fold" />
              <h3>{p.name}</h3>
              <div className="care">{p.feat ? 'MOST TEAMS · MADE IN INDIA' : 'MADE IN INDIA'}</div>
              <div className="pr">{p.price}<small>{p.unit}</small></div>
              <p className="for">{p.desc}</p>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <a href={p.href} className={`btn ${p.feat ? '' : 'btn-line'}`}>{p.cta}</a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Cta() {
  const colors = ['#2b3a67', '#c8553d', '#e8a33d', '#7a9e7e']
  return (
    <section className="sec cta">
      <div className="wrap">
        <svg className="knot" viewBox="0 0 560 90" aria-hidden="true">
          {colors.map((c, i) => (
            <motion.path key={c} d={`M0 ${30 + i * 10} C 140 ${30 + i * 10}, 200 ${80 - i * 14}, 280 ${45} S 420 ${10 + i * 14}, 560 ${30 + i * 10}`} stroke={c} initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 1.6, delay: i * 0.15, ease: 'easeInOut' }} />
          ))}
        </svg>
        <motion.h2 {...rise()}>Tie it all <em>together.</em></motion.h2>
        <motion.p {...rise(0.1)}>No sign-up. Open the demo company, approve a leave request and run this month's payroll in under a minute.</motion.p>
        <motion.div {...rise(0.2)}><a href="app.html" className="btn btn-indigo">Open the live demo <Arrow /></a></motion.div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-in">
          <a href="#top" className="logo"><span className="logo-mark"><Mark /></span>Teamloom</a>
          <nav>{LINKS.map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
        </div>
        <small>© 2026 Teamloom. Demo product by ठिkaana — all data is stored locally in your browser; no real employee records are processed.</small>
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <People />
        <Attendance />
        <Leave />
        <Payroll />
        <Preview />
        <Pricing />
        <Cta />
      </main>
      <Footer />
    </>
  )
}
