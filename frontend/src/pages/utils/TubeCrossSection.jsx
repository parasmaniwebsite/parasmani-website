import { OD_MIN_MM, OD_MAX_MM } from "./unitConversion";

/**
 * The tube end drawn in the Weight and Pressure Calculators. The wall is true
 * to the OD (a 1 mm wall on a 10 mm tube really is a tenth of its width). The
 * tube grows with the OD on a compressed scale, so 1/4" is still easy to see
 * and 150 mm still fits. Until both sizes make a tube, a faint example shows.
 */
const W = 220;
const CX = W / 2;
const CY = 92;
const R_MIN = 44;
const R_MAX = 86;

const radiusFor = (od) => {
  const at = Math.log(od / OD_MIN_MM) / Math.log(OD_MAX_MM / OD_MIN_MM);
  return R_MIN + (R_MAX - R_MIN) * Math.min(1, Math.max(0, at));
};

const TEXT = { fontFamily: "var(--font-albert)", fontSize: 11, fontWeight: 500, fill: "#19234D" };

export default function TubeCrossSection({ od, wall }) {
  const ready = od > 0 && wall > 0 && wall * 2 < od;
  const r = radiusFor(od > 0 ? od : 15.88);
  const inner = r * (1 - 2 * (ready ? wall / od : 0.07));
  const odY = CY + r + 15;
  const wallX = CX + (r + inner) / 2;

  return (
    <svg
      viewBox={`0 0 ${W} 212`}
      role="img"
      aria-label={ready ? `Tube end, ${od.toFixed(2)} mm outside diameter, ${wall.toFixed(2)} mm wall` : "Example tube end"}
      style={{ width: "100%", maxWidth: 260, height: "auto", display: "block", margin: "0 auto" }}
    >
      <defs>
        <radialGradient id="tube-copper" cx="35%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#f2a07a" />
          <stop offset="35%" stopColor="#eb8048" />
          <stop offset="70%" stopColor="#b55233" />
          <stop offset="100%" stopColor="#7a3518" />
        </radialGradient>
        <radialGradient id="tube-bore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0c1230" />
          <stop offset="100%" stopColor="#000510" />
        </radialGradient>
      </defs>

      <g opacity={ready ? 1 : 0.3}>
        <circle cx={CX} cy={CY} r={r} fill="url(#tube-copper)" />
        <circle cx={CX} cy={CY} r={inner} fill="url(#tube-bore)" />
      </g>

      {ready && (
        <g stroke="#19234D" strokeWidth="1" fill="none">
          {/* OD, from edge to edge under the tube */}
          <path d={`M${CX - r} ${CY + 6}V${odY + 4}M${CX + r} ${CY + 6}V${odY + 4}`} strokeOpacity="0.25" />
          <path d={`M${CX - r} ${odY}H${CX + r}`} />
          <path d={`M${CX - r + 5} ${odY - 3}l-5 3 5 3M${CX + r - 5} ${odY - 3}l5 3-5 3`} />
          {/* Wall, pointed at from the right */}
          <path d={`M${wallX} ${CY}H${CX + r + 9}`} />
          <circle cx={wallX} cy={CY} r="1.8" fill="#19234D" stroke="none" />
        </g>
      )}
      {ready && (
        <>
          <text x={CX} y={odY + 15} textAnchor="middle" style={TEXT}>OD</text>
          <text x={CX + r + 12} y={CY + 4} style={TEXT}>T</text>
        </>
      )}
    </svg>
  );
}
