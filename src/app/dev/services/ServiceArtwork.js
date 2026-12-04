import { Activity, ArrowUpRight, Check, Code2, Database, Layers3, Sparkles, Workflow } from "lucide-react";
import styles from "./page.module.css";

const labels = [
  ["01 / SIGNAL", "Forecast workspace", "ILLUSTRATIVE DATA"],
  ["02 / FLOW", "Approval workflow", "ILLUSTRATIVE FLOW"],
  ["03 / CONTEXT", "Knowledge assistant", "ILLUSTRATIVE RESPONSE"],
];

export function HeroArtwork() {
  return (
    <div className={styles.heroArt} aria-hidden="true">
      <div className={styles.heroGlow} />
      <div className={styles.heroArtTop}><span>DEV // SYSTEMS</span><span>FIG. 01</span></div>
      <svg className={styles.orbital} viewBox="0 0 540 410" fill="none">
        <defs>
          <linearGradient id="service-orbit-ink" x1="90" y1="110" x2="450" y2="320" gradientUnits="userSpaceOnUse">
            <stop stopColor="#84adff"/><stop offset=".52" stopColor="#82e0de"/><stop offset="1" stopColor="#b99cff"/>
          </linearGradient>
        </defs>
        <g stroke="url(#service-orbit-ink)" className={styles.orbits}>
          <ellipse cx="270" cy="205" rx="203" ry="67" transform="rotate(-29 270 205)" opacity=".8"/>
          <ellipse cx="270" cy="205" rx="203" ry="67" transform="rotate(29 270 205)" opacity=".68"/>
          <ellipse cx="270" cy="205" rx="159" ry="121" transform="rotate(-14 270 205)" opacity=".35"/>
          <circle cx="270" cy="205" r="143" strokeDasharray="1 7" opacity=".55"/>
          <circle cx="270" cy="205" r="107" opacity=".3"/>
          <path d="M270 30v350M46 205h448" strokeDasharray="3 8" opacity=".28"/>
        </g>
        <g className={styles.orbitPoints} fill="#a9e8ec">
          <circle cx="117" cy="292" r="5"/><circle cx="431" cy="118" r="4"/><circle cx="431" cy="282" r="5"/>
          <circle cx="137" cy="136" r="3" fill="#ac9dff"/><circle cx="268" cy="339" r="3" fill="#ac9dff"/>
        </g>
      </svg>
      <div className={styles.core}><Layers3 size={40} strokeWidth={1.35}/></div>
      <span className={styles.orbitLabel} data-node="data"><Database size={13}/> INPUT</span>
      <span className={styles.orbitLabel} data-node="flow"><Workflow size={13}/> ACTION</span>
      <span className={styles.orbitLabel} data-node="result"><Sparkles size={13}/> OUTPUT</span>
      <div className={styles.heroArtBottom}><span><i/> SYSTEM MAP</span><span>DATA · WORKFLOW · LANGUAGE</span></div>
    </div>
  );
}

export function ServiceArtwork({ index }) {
  const [label, title, foot] = labels[index];
  return (
    <div className={styles.monitor} data-art={index} aria-hidden="true">
      <div className={styles.monitorHeader}><span><i/>{label}</span><div><b/><b/><b/></div></div>
      <div className={styles.monitorBody}>
        <div className={styles.monitorTitle}>{title}</div>
        {index === 0 ? <>
          <div className={styles.meter}><Activity size={16}/> Demand signal <span>Forecast ↗</span></div>
          <svg className={styles.chart} viewBox="0 0 360 138" fill="none">
            <path d="M1 26h358M1 55h358M1 84h358M1 113h358M71 0v138m72-138v138m72-138v138m72-138v138" stroke="currentColor" opacity=".17"/>
            <path className={styles.chartTrace} pathLength="1" d="M1 119 34 110 67 113 101 72 132 81 171 61 198 71 232 37" stroke="#8db1ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="m232 37 35 12 33-21 31 5 27-21" stroke="#9ce9e7" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="232" cy="37" r="5" fill="#b1c7ff"/>
          </svg>
          <div className={styles.legend}><span>● Historical</span><span>○ Forecast</span></div>
        </> : index === 1 ? (
          <div className={styles.flow}>
            <div><Database size={16}/><span>Document received</span><Check size={15}/></div>
            <div><Workflow size={16}/><span>Validate and route</span><Check size={15}/></div>
            <div><Check size={16}/><span>Human review</span><small>READY</small></div>
          </div>
        ) : (
          <div className={styles.chat}>
            <div className={styles.prompt}><Code2 size={15}/> Which approval do I need?</div>
            <div className={styles.answer}><Sparkles size={17}/><span>Requests outside policy go to a reviewer before they’re processed.</span></div>
            <span className={styles.source}>Policy guide · §2 <ArrowUpRight size={12}/></span>
          </div>
        )}
      </div>
      <div className={styles.monitorFooter}><span>{foot}</span><span>DEV SOFTWARE</span></div>
    </div>
  );
}
