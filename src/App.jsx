import { useState, useCallback } from "react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  ResponsiveContainer, Tooltip as RTip
} from "recharts";

// ── Score utilities ──────────────────────────────────────────────────────────
const Q  = s => s < 40 ? "#E24B4A" : s < 70 ? "#D97706" : "#3B8A22";
const QB = s => s < 40 ? "#FFF0EF" : s < 70 ? "#FFFBEB" : "#F0FDF4";
const QT = s => s < 40 ? "Crítico" : s < 70 ? "Brecha" : "Adecuado";

// ── Data ─────────────────────────────────────────────────────────────────────
const CAPS = [
  { id:"C1",  nm:"Legislación y política normativa",     sc:87, ok:false,
    subs:["C1.1 Marco legislativo RSI · ~80%","C1.2 Instrumentos normativos · ~93%"],
    nt:"Marco legal formalizado. Requiere actualización ante enmiendas 2024 del RSI.",
    out:["C2","C7"], into:[] },
  { id:"C2",  nm:"Coordinación IHR / Punto Focal",       sc:53, ok:false,
    subs:["C2.1 Funciones del Punto Focal Nacional · 40%","C2.2 Coordinación multisectorial · ~60%","C2.3 Advocacy para RSI · 40%"],
    nt:"PFN con funciones limitadas. Advocacy insuficiente. Coordinación multisectorial existe formalmente pero es débil.",
    out:["C7"], into:["C1"] },
  { id:"C3",  nm:"Financiamiento",                       sc:20, ok:true,
    subs:["C3.1 Financiamiento sostenible IHR · 20%","C3.2 Fondos para emergencias ESPII · 20%"],
    nt:"BRECHA CRÍTICA CONFIRMADA. Sin mecanismos de financiamiento sostenible ni fondos de contingencia. Ambos sub-indicadores en nivel mínimo.",
    out:["C4","C5","C6","C7"], into:[] },
  { id:"C4",  nm:"Laboratorio",                          sc:40, ok:true,
    subs:["C4.1 Sistema de referencia de muestras · 40%","C4.2 Bioseguridad · 40%","C4.3 Control de calidad · 40%"],
    nt:"Todas las sub-capacidades en nivel 40%. Red de laboratorios de salud pública insuficientemente desarrollada.",
    out:["C5"], into:["C3","C6"] },
  { id:"C5",  nm:"Vigilancia epidemiológica",            sc:80, ok:false,
    subs:["C5.1 SIVE-Alerta / Indicadores · ~80%","C5.2 Vigilancia basada en eventos · ~73%","C5.3 Análisis y respuesta · ~87%"],
    nt:"Fortaleza relativa del sistema. SIVE-Alerta funcional. Paradoja sistémica: Ecuador detecta emergencias pero C7=27% impide responder.",
    out:["C7","C10"], into:["C3","C4","C6","C11","C12","C13"] },
  { id:"C6",  nm:"Recursos humanos",                     sc:30, ok:true,
    subs:["C6.1 RRHH para implementar IHR · 40%","C6.2 Capacidad de escalada · 20%"],
    nt:"BRECHA CRÍTICA CONFIRMADA. Capacidad de surge al 20%. No puede aumentar el volumen de personal durante una emergencia.",
    out:["C5","C7"], into:["C3"] },
  { id:"C7",  nm:"Gestión de emergencias sanitarias",    sc:27, ok:true,
    subs:["C7.1 Planificación para emergencias · 40%","C7.2 Gestión operativa de respuesta · 20%","C7.3 Logística y cadena de suministro · 20%"],
    nt:"BRECHA SISTÉMICA CRÍTICA. Nodo con mayor densidad de dependencias: 8 capacidades dependen de su activación. Respuesta operativa severamente comprometida.",
    out:["C8","C9","C10"], into:["C1","C2","C3","C5","C6","C12","C14","C15"] },
  { id:"C8",  nm:"Prestación de servicios de salud",     sc:80, ok:false,
    subs:["C8.1 Capacidad de atención de emergencias · ~80%","C8.2 Acceso a servicios esenciales · ~80%"],
    nt:"Alta capacidad en condiciones normales. Vulnerable en emergencias masivas porque C7 (activador) opera al 27%.",
    out:[], into:["C7","C9"] },
  { id:"C9",  nm:"Prevención y control de infecciones",  sc:47, ok:false,
    subs:["C9.1 Programas IPC · 40%","C9.2 IPC en establecimientos · ~53%","C9.3 Acceso a servicios esenciales · 40%"],
    nt:"Programas IPC en desarrollo. Brecha en acceso a servicios esenciales durante respuesta.",
    out:["C8"], into:["C3","C7"] },
  { id:"C10", nm:"Comunicación de riesgos (RCCE)",       sc:60, ok:false,
    subs:["C10.1 Comunicación institucional · ~80%","C10.2 Participación comunitaria · 40%"],
    nt:"Comunicación institucional relativamente funcional. Brecha significativa en participación comunitaria activa.",
    out:[], into:["C5","C7"] },
  { id:"C11", nm:"Puntos de entrada (PoE)",              sc:67, ok:false,
    subs:["C11.1 Capacidades en 3 PoE designados · ~67%"],
    nt:"Ecuador tiene 3 puntos de entrada designados. Capacidad moderada. No figura entre indicadores más bajos.",
    out:["C5"], into:[] },
  { id:"C12", nm:"Enfermedades zoonóticas",              sc:40, ok:true,
    subs:["C12.1 Una Salud / Colaboración intersectorial · 40%"],
    nt:"Mecanismos Una Salud insuficientemente formalizados. Brecha en coordinación integrada humana-animal-ambiental.",
    out:["C5","C7"], into:[] },
  { id:"C13", nm:"Inocuidad de alimentos",               sc:20, ok:true,
    subs:["C13.1 Mecanismo multisectorial · 20%"],
    nt:"BRECHA CRÍTICA CONFIRMADA. Sin mecanismo multisectorial funcional para eventos de inocuidad alimentaria.",
    out:["C5"], into:[] },
  { id:"C14", nm:"Eventos químicos",                     sc:73, ok:false,
    subs:["C14.1 Preparación para eventos químicos · ~73%"],
    nt:"Capacidad moderada-alta. Activa el sistema de gestión de emergencias ante eventos de origen químico.",
    out:["C7"], into:[] },
  { id:"C15", nm:"Emergencias por radiación",            sc:80, ok:false,
    subs:["C15.1 Preparación radiológica · ~80%"],
    nt:"Una de las capacidades más altas. Activa C7 ante emergencias nucleares o radiológicas.",
    out:["C7"], into:[] },
];

// Compute radial network positions (340×335 SVG)
const CX = 170, CY = 162, CR = 130;
CAPS.forEach((c, i) => {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / 15;
  c.nx = Math.round(CX + CR * Math.cos(a));
  c.ny = Math.round(CY + CR * Math.sin(a));
});

// Build edge list
const EDGES = CAPS.flatMap(c =>
  c.out.map(id => ({ f: c, t: CAPS.find(x => x.id === id) })).filter(e => e.t)
);

// Radar data
const RDATA = CAPS.map(c => ({ id: c.id, score: c.sc, meta: 70 }));

// Sorted for bar chart
const SORTED = [...CAPS].sort((a, b) => a.sc - b.sc);

// ── Tiny components ──────────────────────────────────────────────────────────
function Tag({ s, label }) {
  return (
    <span style={{
      display: "inline-block", fontSize: 10, fontWeight: 600,
      padding: "2px 8px", borderRadius: 10,
      background: QB(s), color: Q(s), letterSpacing: "0.3px"
    }}>
      {label || s + "%"}
    </span>
  );
}

function SubRow({ text }) {
  return (
    <p style={{
      fontSize: 11, color: "#6B7280", margin: 0, padding: "4px 0",
      borderBottom: "0.5px solid rgba(0,0,0,0.07)"
    }}>{text}</p>
  );
}

// ── Network SVG ───────────────────────────────────────────────────────────────
function Network({ sel, onSelect }) {
  const relIds = sel ? new Set([sel.id, ...sel.out, ...sel.into]) : null;

  return (
    <svg width="100%" viewBox="0 0 340 338" style={{ display: "block" }}>
      <defs>
        <marker id="arh" viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>

      {/* Edges */}
      {EDGES.map(({ f, t }, i) => {
        const dx = t.nx - f.nx, dy = t.ny - f.ny;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const sx = f.nx + 18 * (dx / dist), sy = f.ny + 18 * (dy / dist);
        const ex = t.nx - 20 * (dx / dist), ey = t.ny - 20 * (dy / dist);
        const mx = (sx + ex) / 2, my = (sy + ey) / 2;
        const cpx = mx * 0.3 + CX * 0.7, cpy = my * 0.3 + CY * 0.7;
        const active = sel && (f.id === sel.id || t.id === sel.id);
        const dimmed = !!sel && !active;
        return (
          <path key={i}
            d={`M${sx},${sy} Q${cpx},${cpy} ${ex},${ey}`}
            fill="none" stroke={Q(f.sc)}
            strokeWidth={active ? 1.8 : 0.7}
            opacity={dimmed ? 0.04 : active ? 0.9 : 0.2}
            markerEnd="url(#arh)"
            style={{ transition: "opacity 0.18s, stroke-width 0.18s" }}
          />
        );
      })}

      {/* Nodes */}
      {CAPS.map(c => {
        const isSel = sel?.id === c.id;
        const isRel = relIds?.has(c.id);
        const isDim = !!sel && !isRel;
        return (
          <g key={c.id} onClick={() => onSelect(c)}
            style={{ cursor: "pointer", opacity: isDim ? 0.18 : 1, transition: "opacity 0.18s" }}>
            {isSel && <circle cx={c.nx} cy={c.ny} r={26} fill={Q(c.sc)} opacity={0.12} />}
            <circle cx={c.nx} cy={c.ny} r={17}
              fill={QB(c.sc)} stroke={Q(c.sc)}
              strokeWidth={isSel ? 2 : 0.8} />
            <text x={c.nx} y={c.ny - 4} textAnchor="middle"
              dominantBaseline="middle" fontSize={8} fontWeight="700"
              fill={Q(c.sc)} style={{ fontFamily: "'DM Mono',monospace" }}>
              {c.id}
            </text>
            <text x={c.nx} y={c.ny + 6} textAnchor="middle"
              dominantBaseline="middle" fontSize={7.5}
              fill={Q(c.sc)} style={{ fontFamily: "system-ui,sans-serif" }}>
              {c.sc}%
            </text>
          </g>
        );
      })}

      {/* Center label */}
      <text x={CX} y={CY - 7} textAnchor="middle" fontSize={12} fontWeight="600"
        fill="#111827" style={{ fontFamily: "'DM Serif Display',Georgia,serif" }}>
        Ecuador
      </text>
      <text x={CX} y={CY + 7} textAnchor="middle" fontSize={9}
        fill="#6B7280" style={{ fontFamily: "system-ui,sans-serif" }}>
        SPAR 2024 · 54%
      </text>

      {/* Legend */}
      {[["#E24B4A", "Crítico <40%", 8],
        ["#D97706", "Brecha 40–69%", 116],
        ["#3B8A22", "Adecuado ≥70%", 232]].map(([c, l, x]) => (
        <g key={l}>
          <circle cx={x + 5} cy={330} r={4.5} fill={c} />
          <text x={x + 13} y={333} fontSize={8.5} fill="#6B7280"
            dominantBaseline="middle" style={{ fontFamily: "system-ui,sans-serif" }}>
            {l}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────
function Detail({ cap, onClose }) {
  const insight = {
    C3: "Efecto cascada: C3 es el cuello de botella financiero del sistema completo. Con C3 en 20%, las capacidades C4, C5, C6 y C7 operan sin financiamiento sostenible. El promedio de 54% es estructuralmente engañoso cuando la capacidad que financia todo el sistema opera al 20%.",
    C6: "C6 al 30% compromete toda la capacidad operativa. Con surge capacity en 20%, Ecuador no puede aumentar el volumen de personal durante una emergencia. Esto degrada directamente C5 (Vigilancia) y C7 (Respuesta), independientemente de cuán bien estén planificados.",
    C7: "C7 al 27% crea la paradoja central de Ecuador: el sistema detecta (C5=80%) pero no puede responder. C7 activa C8, C9 y C10. Tiene 8 capacidades que dependen de él. Es el nodo de mayor riesgo sistémico de todo el SPAR.",
    C13: "C13 al 20% deja sin mecanismo de respuesta a una de las fuentes más frecuentes de brotes. Eventos de inocuidad alimentaria no pueden gestionarse sistemáticamente bajo el RSI sin coordinación INEN-ARCSA-MSP.",
  };
  return (
    <div style={{
      border: "1px solid #E5E7EB", borderRadius: 12, padding: "14px 16px",
      marginTop: 12, background: "#FAFAFA"
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, letterSpacing: "0.5px",
              fontFamily: "'DM Mono',monospace", color: Q(cap.sc)
            }}>{cap.id}</span>
            <Tag s={cap.sc} label={QT(cap.sc) + " · " + cap.sc + "%"} />
            {cap.ok && <span style={{ fontSize: 10, color: "#6B7280" }}>● Confirmado SPH/OMS</span>}
          </div>
          <p style={{ fontSize: 14, fontWeight: 600, margin: "0 0 8px", color: "#111827" }}>{cap.nm}</p>
          <div style={{ marginBottom: 8 }}>{cap.subs.map((s, i) => <SubRow key={i} text={s} />)}</div>
          <p style={{ fontSize: 12, color: "#374151", margin: 0, lineHeight: 1.6 }}>{cap.nt}</p>
          {insight[cap.id] && (
            <div style={{
              marginTop: 10, padding: "8px 12px", borderRadius: 8,
              borderLeft: "3px solid " + Q(cap.sc), background: QB(cap.sc)
            }}>
              <p style={{ fontSize: 11, color: "#374151", margin: 0, lineHeight: 1.6 }}>{insight[cap.id]}</p>
            </div>
          )}
        </div>
        <div style={{ textAlign: "center", minWidth: 72 }}>
          <p style={{ fontSize: 36, fontWeight: 700, margin: 0, color: Q(cap.sc),
            fontFamily: "'DM Serif Display',Georgia,serif" }}>{cap.sc}</p>
          <p style={{ fontSize: 10, color: "#6B7280", margin: "2px 0 8px" }}>/ 100</p>
          <button onClick={onClose} style={{
            fontSize: 11, padding: "4px 10px", borderRadius: 6,
            border: "0.5px solid #D1D5DB", background: "transparent", cursor: "pointer", color: "#6B7280"
          }}>cerrar</button>
        </div>
      </div>
      {(cap.out.length > 0 || cap.into.length > 0) && (
        <div style={{ marginTop: 10, paddingTop: 8, borderTop: "0.5px solid #E5E7EB",
          display: "flex", gap: 24, flexWrap: "wrap" }}>
          {cap.out.length > 0 && (
            <div>
              <p style={{ fontSize: 10, color: "#9CA3AF", margin: "0 0 4px" }}>Habilita →</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {cap.out.map(id => {
                  const t = CAPS.find(x => x.id === id);
                  return <span key={id} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 8,
                    background: QB(t.sc), color: Q(t.sc), fontWeight: 600 }}>{id} {t.sc}%</span>;
                })}
              </div>
            </div>
          )}
          {cap.into.length > 0 && (
            <div>
              <p style={{ fontSize: 10, color: "#9CA3AF", margin: "0 0 4px" }}>← Requiere</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {cap.into.map(id => {
                  const t = CAPS.find(x => x.id === id);
                  return <span key={id} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 8,
                    background: QB(t.sc), color: Q(t.sc), fontWeight: 600 }}>{id} {t.sc}%</span>;
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Tab: Mapa ─────────────────────────────────────────────────────────────────
function TabMapa({ sel, onSelect }) {
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
      <div style={{ flex: "0 0 275px" }}>
        <p style={{ fontSize: 11, color: "#9CA3AF", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.6px" }}>
          Perfil de capacidades RSI
        </p>
        <ResponsiveContainer width={275} height={268}>
          <RadarChart data={RDATA} cx="50%" cy="50%" outerRadius="70%">
            <PolarGrid stroke="rgba(0,0,0,0.08)" />
            <PolarAngleAxis dataKey="id" tick={{ fontSize: 9, fill: "#9CA3AF", fontFamily: "'DM Mono',monospace" }} />
            <Radar name="Meta 70%" dataKey="meta" stroke="#3B8A22" fill="#3B8A22"
              fillOpacity={0.07} strokeDasharray="4 3" dot={false} />
            <Radar name="SPAR 2024" dataKey="score" stroke="#D97706" fill="#D97706"
              fillOpacity={0.32} dot={{ r: 2, fill: "#D97706" }} />
            <RTip formatter={(v, n) => [v + "%", n === "SPAR 2024" ? "Puntaje 2024" : "Meta mínima"]} />
          </RadarChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 10, marginTop: 2 }}>
          {[["#D97706", "SPAR 2024"], ["#3B8A22", "Meta 70%"]].map(([c, l]) => (
            <span key={l} style={{ fontSize: 10, color: "#6B7280", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: c, display: "inline-block" }} />{l}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {[{ l: "Promedio", v: "54%", c: "#D97706" },
            { l: "Críticas (<40%)", v: "4", c: "#E24B4A" },
            { l: "En brecha (40–69%)", v: "5", c: "#D97706" },
            { l: "Adecuadas (≥70%)", v: "6", c: "#3B8A22" }].map(({ l, v, c }) => (
            <div key={l} style={{ background: "#F9FAFB", borderRadius: 8, padding: "8px 10px", border: "0.5px solid #E5E7EB" }}>
              <p style={{ fontSize: 9, color: "#9CA3AF", margin: 0, textTransform: "uppercase", letterSpacing: "0.4px" }}>{l}</p>
              <p style={{ fontSize: 20, fontWeight: 700, margin: "1px 0 0", color: c, fontFamily: "'DM Serif Display',Georgia,serif" }}>{v}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 11, color: "#9CA3AF", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.6px" }}>
          Red de interdependencias — clic en un nodo
        </p>
        <Network sel={sel} onSelect={onSelect} />
      </div>
    </div>
  );
}

// ── Tab: Brechas ──────────────────────────────────────────────────────────────
function TabBrechas({ onSelect }) {
  const LM = 220, BW = 390, BH = 20, GAP = 5;
  const h = SORTED.length * (BH + GAP) + 60;
  const avgX = LM + BW * 0.54;

  return (
    <div>
      <p style={{ fontSize: 11, color: "#9CA3AF", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: "0.6px" }}>
        Distribución de puntajes por capacidad · SPAR 2024 · Ecuador
      </p>
      <p style={{ fontSize: 10, color: "#9CA3AF", margin: "0 0 8px", fontStyle: "italic" }}>
        Confirmados por SPH/OMS: C3, C4, C6, C7, C12, C13 · Restantes: estimados de sub-indicadores públicos
      </p>
      <svg width="100%" viewBox={`0 0 660 ${h}`} style={{ display: "block" }}>
        {/* Avg line */}
        <line x1={avgX} y1={10} x2={avgX} y2={h - 12}
          stroke="#D1D5DB" strokeWidth={0.8} strokeDasharray="4 3" />
        <text x={avgX + 4} y={18} fontSize={9} fill="#9CA3AF"
          style={{ fontFamily: "system-ui,sans-serif" }}>54% prom.</text>

        {/* Reference line 70% */}
        <line x1={LM + BW * 0.7} y1={10} x2={LM + BW * 0.7} y2={h - 12}
          stroke="#BBF7D0" strokeWidth={0.8} strokeDasharray="4 3" />
        <text x={LM + BW * 0.7 + 4} y={18} fontSize={9} fill="#3B8A22"
          style={{ fontFamily: "system-ui,sans-serif" }}>70% meta</text>

        {SORTED.map((c, i) => {
          const y = 28 + i * (BH + GAP);
          const bw = Math.round(BW * c.sc / 100);
          return (
            <g key={c.id} onClick={() => onSelect(c)} style={{ cursor: "pointer" }}>
              {/* track */}
              <rect x={LM} y={y} width={BW} height={BH} rx={3}
                fill="rgba(0,0,0,0.03)" />
              {/* bar */}
              <rect x={LM} y={y} width={bw} height={BH} rx={3}
                fill={QB(c.sc)} />
              {/* accent */}
              <rect x={LM} y={y} width={3} height={BH} rx={1} fill={Q(c.sc)} />
              {/* label */}
              <text x={LM - 8} y={y + BH / 2} textAnchor="end"
                dominantBaseline="middle" fontSize={10} fill="#374151"
                style={{ fontFamily: "system-ui,sans-serif" }}>
                <tspan fontFamily="'DM Mono',monospace" fontWeight="700" fontSize={9}
                  fill={Q(c.sc)}>{c.id}</tspan>
                {" · " + (c.nm.length > 28 ? c.nm.slice(0, 28) + "…" : c.nm)}
              </text>
              {/* confirmed dot */}
              {c.ok && <circle cx={LM - 214} cy={y + BH / 2} r={3} fill={Q(c.sc)} />}
              {/* value */}
              <text x={LM + bw + 6} y={y + BH / 2} dominantBaseline="middle"
                fontSize={10} fontWeight="700" fill={Q(c.sc)}
                style={{ fontFamily: "'DM Mono',monospace" }}>
                {c.sc}%{c.ok ? "" : "*"}
              </text>
            </g>
          );
        })}
        <text x={10} y={h - 4} fontSize={9} fill="#9CA3AF"
          style={{ fontFamily: "system-ui,sans-serif" }}>
          ● Valores confirmados   * Valores estimados de sub-indicadores públicos SPH/OMS
        </text>
      </svg>
    </div>
  );
}

// ── Tab: Cascada ──────────────────────────────────────────────────────────────
function TabCascada() {
  const nodes = [
    { id: "C3", sc: 20, x: 100, y: 40, label: "Financiamiento" },
    { id: "C6", sc: 30, x: 280, y: 40, label: "Recursos humanos" },
    { id: "C4", sc: 40, x: 20,  y: 160, label: "Laboratorio" },
    { id: "C5", sc: 80, x: 130, y: 160, label: "Vigilancia" },
    { id: "C7", sc: 27, x: 280, y: 160, label: "Gest. emergencias" },
    { id: "C8", sc: 80, x: 190, y: 280, label: "Servicios salud" },
    { id: "C9", sc: 47, x: 310, y: 280, label: "IPC" },
    { id: "C10",sc: 60, x: 420, y: 280, label: "RCCE" },
  ];
  const edgs = [
    ["C3","C4"],["C3","C5"],["C3","C6"],["C3","C7"],
    ["C6","C5"],["C6","C7"],
    ["C4","C5"],["C5","C7"],
    ["C7","C8"],["C7","C9"],["C7","C10"],
  ];
  const nm = id => nodes.find(n => n.id === id);
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[
          { t: "El 54% promedio es engañoso", b: "Oculta que los 3 nodos fundacionales del sistema (C3, C6, C7) operan por debajo del 30%. Un promedio que incluye capacidades técnicas altas como C1=87% o C5=80% no refleja la capacidad operativa real del sistema ante una emergencia." },
          { t: "Detección sin respuesta", b: "Ecuador tiene C5 (Vigilancia) en 80%. Puede detectar una emergencia. Pero C7 (Gestión) en 27% impide convertir esa alerta en respuesta. C7 activa C8, C9 y C10 — todos dependen de él." },
          { t: "La paradoja de OKR", b: "Invertir más en vigilancia (C5) sin resolver C3 y C7 es una trampa: genera inteligencia epidemiológica que el sistema no tiene capacidad operativa ni financiera para procesar." },
        ].map(({ t, b }) => (
          <div key={t} style={{ flex: 1, background: "#FFF8F8", border: "0.5px solid #FECACA",
            borderRadius: 10, padding: "10px 12px" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#B91C1C", margin: "0 0 4px" }}>{t}</p>
            <p style={{ fontSize: 10, color: "#6B7280", margin: 0, lineHeight: 1.6 }}>{b}</p>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 11, color: "#9CA3AF", margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
        Mapa de cascada — nodos fundacionales y su propagación
      </p>
      <svg width="100%" viewBox="0 0 520 340" style={{ display: "block" }}>
        <defs>
          <marker id="ca" viewBox="0 0 10 10" refX="8" refY="5"
            markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>
        {edgs.map(([fid, tid], i) => {
          const f = nm(fid), t = nm(tid);
          if (!f || !t) return null;
          const fx = f.x + 55, fy = f.y + 20, tx = t.x + 55, ty = t.y + 20;
          return (
            <line key={i} x1={fx} y1={fy + 22} x2={tx} y2={ty - 22}
              stroke={Q(f.sc)} strokeWidth={1.2} opacity={0.5}
              markerEnd="url(#ca)" />
          );
        })}
        {nodes.map(n => (
          <g key={n.id}>
            <rect x={n.x} y={n.y} width={110} height={44} rx={8}
              fill={QB(n.sc)} stroke={Q(n.sc)} strokeWidth={n.sc < 40 ? 2 : 0.8} />
            <text x={n.x + 8} y={n.y + 15} fontSize={10} fontWeight="700"
              fill={Q(n.sc)} style={{ fontFamily: "'DM Mono',monospace" }}>{n.id}</text>
            <text x={n.x + 8} y={n.y + 28} fontSize={9} fill="#374151"
              style={{ fontFamily: "system-ui,sans-serif" }}>{n.label}</text>
            <text x={n.x + 95} y={n.y + 14} textAnchor="end" fontSize={14} fontWeight="700"
              fill={Q(n.sc)} style={{ fontFamily: "'DM Serif Display',Georgia,serif" }}>
              {n.sc}%
            </text>
          </g>
        ))}
        <text x={10} y={330} fontSize={9} fill="#9CA3AF"
          style={{ fontFamily: "system-ui,sans-serif" }}>
          Fila superior: nodos fundacionales · Flecha = flujo de dependencia
        </text>
      </svg>
    </div>
  );
}

// ── Tab: OKR ─────────────────────────────────────────────────────────────────
function TabOKR() {
  const okrs = [
    {
      cap: "C3", nm: "Financiamiento", sc: 20,
      obj: "Ecuador tiene mecanismos de financiamiento sostenible para la seguridad sanitaria, independientes del ciclo de emergencias y verificables en el presupuesto nacional.",
      krs: [
        { txt: "Línea presupuestaria específica para RSI en el POA del MSP ≥ $2M aprobada para 2027", meta: "POA 2027 aprobado" },
        { txt: "Fondo de contingencia para ESPII constituido, con mecanismo de acceso documentado en menos de 72 horas", meta: "Fondo operativo" },
        { txt: "Puntaje C3 SPAR ≥ 60% en ciclo de reporte 2026", meta: "C3 de 20% → 60%" },
      ],
    },
    {
      cap: "C7", nm: "Gestión de emergencias", sc: 27,
      obj: "Ecuador puede activar y sostener una respuesta operativa efectiva ante una ESPII, con cadena logística funcional y mecanismos de coordinación probados.",
      krs: [
        { txt: "Plan Nacional de Respuesta actualizado, incorporando enmiendas 2024, con simulacro funcional de mesa documentado", meta: "Simulacro realizado" },
        { txt: "C7.2 (Gestión operativa) y C7.3 (Logística) SPAR ≥ 60% en ciclo 2026", meta: "C7.2, C7.3: 20% → 60%" },
        { txt: "Tiempo de activación del COES-Salud inferior a 6 horas, documentado en ejercicio oficial", meta: "<6h activación" },
      ],
    },
    {
      cap: "C6", nm: "Recursos humanos", sc: 30,
      obj: "Ecuador puede escalar su fuerza de trabajo sanitaria durante una emergencia de salud pública con mecanismos formalizados y probados.",
      krs: [
        { txt: "Registro nacional de personal de reserva para emergencias con ≥ 500 efectivos capacitados y disponibles", meta: "≥500 reserva" },
        { txt: "C6.2 (Surge capacity) SPAR ≥ 60% en ciclo 2026", meta: "C6.2: 20% → 60%" },
        { txt: "Al menos un simulacro de escalada de RRHH realizado, documentado y con informe técnico de lecciones aprendidas", meta: "Simulacro RRHH" },
      ],
    },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <p style={{ fontSize: 11, color: "#6B7280", margin: 0, padding: "8px 12px",
        background: "#F9FAFB", borderRadius: 8, border: "0.5px solid #E5E7EB" }}>
        Los OKR (Objectives and Key Results) reemplazan la matriz de actividades del NAPHS tradicional. 
        El Objetivo define la aspiración de capacidad. Los Key Results son métricas verificables — no actividades.
        Si los tres KR se logran, el Objetivo se alcanzó. Revisión trimestral obligatoria.
      </p>
      {okrs.map(({ cap, nm, sc, obj, krs }) => (
        <div key={cap} style={{ border: `1px solid ${Q(sc)}40`, borderRadius: 12,
          padding: "14px 16px", background: QB(sc) + "40" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "'DM Mono',monospace", color: Q(sc) }}>{cap}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{nm}</span>
            <Tag s={sc} />
          </div>
          <p style={{ fontSize: 12, fontWeight: 500, color: "#374151", margin: "0 0 10px",
            padding: "8px 12px", background: "white", borderRadius: 8,
            borderLeft: `3px solid ${Q(sc)}` }}>
            <span style={{ fontSize: 10, color: Q(sc), fontWeight: 700, display: "block",
              textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 2 }}>Objetivo</span>
            {obj}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {krs.map(({ txt, meta }, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10,
                padding: "7px 10px", background: "white", borderRadius: 8,
                border: "0.5px solid #E5E7EB" }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#9CA3AF",
                  fontFamily: "'DM Mono',monospace", minWidth: 22, paddingTop: 1 }}>KR{i + 1}</span>
                <p style={{ fontSize: 11, color: "#374151", margin: 0, flex: 1, lineHeight: 1.6 }}>{txt}</p>
                <span style={{ fontSize: 10, background: "#F3F4F6", color: "#374151",
                  padding: "2px 8px", borderRadius: 8, whiteSpace: "nowrap", fontWeight: 500 }}>{meta}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── App root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("mapa");
  const [sel, setSel] = useState(null);

  const handleSelect = useCallback(c => {
    setSel(prev => (prev?.id === c.id ? null : c));
  }, []);

  const TABS = [
    { k: "mapa",    l: "Mapa del sistema" },
    { k: "brechas", l: "Análisis de brechas" },
    { k: "cascada", l: "Cascada de riesgo" },
    { k: "okr",     l: "OKR propuestos" },
  ];

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif", padding: "0 0 20px" }}>
      {/* Header */}
      <div style={{ padding: "14px 0 10px", borderBottom: "0.5px solid #E5E7EB", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{
            width: 36, height: 24, display: "flex", flexDirection: "column",
            borderRadius: 4, overflow: "hidden", flexShrink: 0
          }}>
            <div style={{ flex: 1, background: "#FFD100" }} />
            <div style={{ flex: 1, background: "#003087" }} />
            <div style={{ flex: 1, background: "#CE1126" }} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#111827",
              fontFamily: "'DM Serif Display',Georgia,serif" }}>
              Sistema de Seguridad Sanitaria — Ecuador
            </h1>
            <p style={{ margin: 0, fontSize: 10, color: "#9CA3AF" }}>
              Mapa de Capacidades RSI · SPAR 2024 · Componente 1 del NAPHS · OPS/OMS Región de las Américas
            </p>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            <span style={{ fontSize: 10, fontWeight: 600, padding: "3px 10px", borderRadius: 10,
              background: "#FFFBEB", color: "#D97706" }}>54% SPAR avg</span>
            <span style={{ fontSize: 10, fontWeight: 600, padding: "3px 10px", borderRadius: 10,
              background: "#FFF0EF", color: "#B91C1C" }}>4 capacidades críticas</span>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div style={{ display: "flex", borderBottom: "0.5px solid #E5E7EB", marginBottom: 14 }}>
        {TABS.map(({ k, l }) => (
          <button key={k} onClick={() => { setTab(k); if (k !== "mapa" && k !== "brechas") setSel(null); }}
            style={{
              padding: "6px 16px", fontSize: 12, border: "none", background: "transparent",
              cursor: "pointer", fontWeight: tab === k ? 600 : 400, color: tab === k ? "#111827" : "#9CA3AF",
              borderBottom: tab === k ? "2px solid #111827" : "2px solid transparent",
              fontFamily: "system-ui,sans-serif"
            }}>
            {l}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "mapa"    && <TabMapa    sel={sel} onSelect={handleSelect} />}
      {tab === "brechas" && <TabBrechas onSelect={handleSelect} />}
      {tab === "cascada" && <TabCascada />}
      {tab === "okr"     && <TabOKR />}

      {/* Detail panel (shown in mapa + brechas) */}
      {sel && (tab === "mapa" || tab === "brechas") && (
        <Detail cap={sel} onClose={() => setSel(null)} />
      )}
    </div>
  );
}
