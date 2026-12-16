import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { Background } from "../Background";
import { useVariant } from "../theme";
import { useSocial } from "../useSocial";

const rise = Easing.bezier(0.16, 1, 0.3, 1);
const drawEase = Easing.bezier(0.22, 1, 0.36, 1);

const VB_W = 980;
const VB_H = 760;
const PAD_L = 84;
const PAD_R = 72;
const PAD_T = 28;
const PAD_B = 100;

const plotW = VB_W - PAD_L - PAD_R;
const plotH = VB_H - PAD_T - PAD_B;

const pathLength = (points: { x: number; y: number }[]) => {
  let length = 0;
  for (let index = 1; index < points.length; index++) {
    length += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return length;
};

export const Forecast: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme, fontFamily, variant } = useVariant();
  const { copy, drop, lang } = useSocial();
  const { hours, period, place } = drop.chart;
  const dark = variant === "dark";

  const temps = hours.map((item) => item.temp);
  const rains = hours.map((item) => item.rain);
  const tLo = Math.floor(Math.min(...temps) - 1);
  const tHi = Math.ceil(Math.max(...temps) + 1);
  const rainPeak = Math.max(...rains);
  const showRain = rainPeak > 0;
  const rMax = showRain ? Math.max(2, Math.ceil(rainPeak)) : 1;
  const last = Math.max(hours.length - 1, 1);

  const xAt = (index: number) => PAD_L + (index / last) * plotW;
  const yTemp = (temp: number) => PAD_T + ((tHi - temp) / (tHi - tLo)) * plotH;
  const yRain = (rain: number) => PAD_T + plotH - (rain / rMax) * plotH;
  const baseY = PAD_T + plotH;

  const points = hours.map((item, index) => ({
    x: xAt(index),
    y: yTemp(item.temp),
    rainTop: yRain(item.rain),
  }));
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${points[points.length - 1].x.toFixed(1)} ${baseY} L${points[0].x.toFixed(1)} ${baseY} Z`;
  const length = pathLength(points);

  const draw = interpolate(frame, [28, 148], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: drawEase,
  });
  const cursorIndex = draw * last;
  const left = Math.floor(cursorIndex);
  const right = Math.min(hours.length - 1, left + 1);
  const mix = cursorIndex - left;
  const dotX = points[left].x + (points[right].x - points[left].x) * mix;
  const dotY = points[left].y + (points[right].y - points[left].y) * mix;
  const tip = hours[Math.round(cursorIndex)];

  const tempTicks: number[] = [];
  for (let tick = tLo; tick <= tHi; tick += 2) tempTicks.push(tick);
  const rainStep = rMax <= 2 ? 0.5 : rMax <= 6 ? 1 : Math.ceil(rMax / 4);
  const rainTicks: number[] = [];
  for (let value = 0; value <= rMax + 0.001; value += rainStep) {
    rainTicks.push(Math.round(value * 10) / 10);
  }

  const card = dark ? "#1e4a86" : "#ffffff";
  const cardBorder = dark ? "#7eb0ef" : "#e2e8f0";
  const grid = dark ? "#8eb4e0" : "#e2e8f0";
  const tick = dark ? "#f8fafc" : "#64748b";
  const lineColor = dark ? "#dbeafe" : "#2563eb";
  const barColor = dark ? "#bae6fd" : "#7dd3fc";
  const weekend = "#f87171";
  const barW = Math.min(22, (plotW / hours.length) * 0.62);

  const daySpans = (() => {
    const starts = hours.flatMap((item, index) => (item.dayEn ? [index] : []));
    if (period !== "3d" || starts.length < 2) {
      return [{ from: 0, to: hours.length }];
    }
    return starts.map((from, index) => ({
      from,
      to: index + 1 < starts.length ? starts[index + 1] : hours.length,
    }));
  })();
  const extremes = daySpans.flatMap((span) => {
    let min = span.from;
    let max = span.from;
    for (let index = span.from + 1; index < span.to; index++) {
      if (hours[index].temp < hours[min].temp) min = index;
      if (hours[index].temp > hours[max].temp) max = index;
    }
    const marks: { kind: "min" | "max"; index: number; from: number; to: number }[] = [
      { kind: "max", index: max, ...span },
    ];
    if (min !== max) marks.push({ kind: "min", index: min, ...span });
    return marks;
  });
  const chipBoxes = extremes.map((mark) => {
    if (daySpans.length < 2) return null;
    const x = points[mark.index].x;
    const y = points[mark.index].y;
    const x0 = points[mark.from].x;
    const x1 = points[mark.to - 1].x;
    let left = x - CHIP_W / 2;
    let top = mark.kind === "max" ? y - CHIP_H - 16 : y + 18;
    const minLeft = Math.max(8, x0 - 20);
    const maxLeft = Math.min(VB_W - CHIP_W - 8, Math.max(minLeft, x1 - CHIP_W + 36));
    left = Math.min(Math.max(left, minLeft), maxLeft);
    if (top < 8) top = 8;
    if (top + CHIP_H > baseY - 8) top = Math.max(8, y - CHIP_H - 16);
    return { left: Math.round(left), top: Math.round(top) };
  });
  for (let i = 0; i < chipBoxes.length; i++) {
    const box = chipBoxes[i];
    if (!box) continue;
    for (let j = 0; j < i; j++) {
      const other = chipBoxes[j];
      if (!other) continue;
      const hits =
        box.left < other.left + CHIP_W &&
        box.left + CHIP_W > other.left &&
        box.top < other.top + CHIP_H &&
        box.top + CHIP_H > other.top;
      if (!hits) continue;
      const below = other.top + CHIP_H + 12;
      box.top = below + CHIP_H < baseY - 8 ? below : Math.max(8, other.top - CHIP_H - 12);
    }
  }
  const clockAt = (index: number) => {
    let day = "";
    if (period === "3d") {
      for (let i = index; i >= 0; i--) {
        const label = lang === "lv" ? hours[i].dayLv : hours[i].dayEn;
        if (label) {
          day = label;
          break;
        }
      }
    }
    const clock = `${hours[index].hour}:00`;
    return day ? `${day} ${clock}` : clock;
  };

  const tipOnLeft = dotX > PAD_L + plotW * 0.55;
  const tipBelow = dotY < PAD_T + 150;
  const tipLeft = Math.round(
    Math.min(VB_W - 228, Math.max(8, tipOnLeft ? dotX - 228 : dotX + 18)),
  );
  const tipTop = Math.round(
    Math.min(VB_H - 130, Math.max(8, tipBelow ? dotY + 22 : dotY - 124)),
  );
  const tipW = 220;
  const tipH = showRain ? 132 : 100;
  for (const box of chipBoxes) {
    if (!box) continue;
    const hits =
      tipLeft < box.left + CHIP_W &&
      tipLeft + tipW > box.left &&
      tipTop < box.top + CHIP_H &&
      tipTop + tipH > box.top;
    if (!hits) continue;
    const above = tipTop - CHIP_H - 12;
    if (above >= 8) box.top = above;
    else box.left = Math.max(8, tipLeft - CHIP_W - 12);
  }

  return (
    <AbsoluteFill name="Forecast">
      <Background />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 80,
          fontFamily,
          textAlign: "center",
        }}
      >
        <Interactive.Div
          name="Chart title"
          style={{
            width: 960,
            color: theme.ink,
            fontSize: 78,
            fontWeight: 800,
            lineHeight: "86px",
            letterSpacing: -2,
            textAlign: "center",
            opacity: interpolate(frame, [0, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [0, 20], ["0px 24px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {showRain ? copy.chartTitle : copy.chartTemp}
        </Interactive.Div>
        <Interactive.Div
          name="Chart place"
          style={{
            width: 960,
            marginTop: 16,
            color: theme.inkMuted,
            fontSize: 36,
            lineHeight: "44px",
            textAlign: "center",
            opacity: interpolate(frame, [8, 22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {drop.scope === "latvia" && drop.horizon === "weekend" ? copy.place : place} · {copy.when}
        </Interactive.Div>

        <Interactive.Div
          name="Chart card"
          style={{
            marginTop: 96,
            borderRadius: 36,
            background: card,
            border: `1px solid ${dark ? "rgba(219,234,254,0.7)" : cardBorder}`,
            boxShadow: dark
              ? "0 0 90px rgba(96,165,250,0.55), 0 30px 90px rgba(0,0,0,0.35)"
              : "0 0 60px rgba(37,99,235,0.18), 0 24px 60px rgba(15,23,42,0.1)",
            padding: "20px 8px 8px",
            position: "relative",
            opacity: interpolate(frame, [12, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [12, 32], ["0px 36px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {showRain ? (
            <div style={{ display: "flex", justifyContent: "center", gap: 28, paddingBottom: 8 }}>
              <LegendSwatch color={lineColor} label={copy.chartTemp} />
              <LegendSwatch color={barColor} label={copy.chartRain} />
            </div>
          ) : null}
          <div style={{ position: "relative", width: VB_W, height: VB_H }}>
          <svg width={VB_W} height={VB_H} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <defs>
              <linearGradient id="temp-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={lineColor} stopOpacity={0.55} />
                <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
              </linearGradient>
              <clipPath id="chart-reveal">
                <rect x={0} y={0} width={PAD_L + plotW * draw + barW / 2} height={VB_H} />
              </clipPath>
            </defs>
            {tempTicks.map((tickValue) => (
              <line
                key={tickValue}
                x1={PAD_L}
                x2={PAD_L + plotW}
                y1={yTemp(tickValue)}
                y2={yTemp(tickValue)}
                stroke={grid}
                strokeWidth={1}
              />
            ))}
            {hours.map((item, index) =>
              item.dayEn ? (
                <line
                  key={`day-${item.dayEn}`}
                  x1={xAt(index)}
                  x2={xAt(index)}
                  y1={PAD_T}
                  y2={baseY}
                  stroke={grid}
                  strokeWidth={1}
                />
              ) : null,
            )}
            <g clipPath="url(#chart-reveal)">
              {hours.map((item, index) => {
                const grow = interpolate(draw * last, [index - 0.4, index + 0.8], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const full = baseY - points[index].rainTop;
                const height = Math.max(item.rain > 0 ? full * grow : 0, 0);
                return (
                  <rect
                    key={`${item.hour}-${index}`}
                    x={points[index].x - barW / 2}
                    y={baseY - height}
                    width={barW}
                    height={height}
                    rx={4}
                    fill={barColor}
                  />
                );
              })}
              <path d={area} fill="url(#temp-fill)" />
              <path
                d={line}
                fill="none"
                stroke={lineColor}
                strokeWidth={18}
                strokeOpacity={0.35}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={length}
                strokeDashoffset={length * (1 - draw)}
              />
              <path
                d={line}
                fill="none"
                stroke={lineColor}
                strokeWidth={7}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={length}
                strokeDashoffset={length * (1 - draw)}
              />
            </g>
            <line
              x1={PAD_L}
              x2={PAD_L + plotW}
              y1={baseY}
              y2={baseY}
              stroke={cardBorder}
              strokeWidth={2}
            />
            {tempTicks.map((tickValue) => (
              <text
                key={`t-${tickValue}`}
                x={PAD_L - 14}
                y={yTemp(tickValue) + 6}
                textAnchor="end"
                fill={tick}
                fontSize={20}
                fontFamily={fontFamily}
              >
                {tickValue}°
              </text>
            ))}
            {showRain
              ? rainTicks.map((tickValue, index) => (
              <text
                key={`r-${tickValue}`}
                x={PAD_L + plotW + 12}
                y={yRain(tickValue) + 6}
                textAnchor="start"
                fill={tick}
                fontSize={20}
                fontFamily={fontFamily}
              >
                {tickValue.toFixed(tickValue % 1 === 0 ? 0 : 1)}
                {index === rainTicks.length - 1 ? " mm" : ""}
              </text>
            ))
              : null}
            {hours.map((item, index) => {
              const showHour =
                period === "24h" ? index % 3 === 0 : item.hour === "00" || item.hour === "12";
              return (
                <g key={`label-${index}`}>
                  {showHour ? (
                    <text
                      x={xAt(index)}
                      y={baseY + 32}
                      textAnchor="middle"
                      fill={tick}
                      fontSize={18}
                      fontFamily={fontFamily}
                    >
                      {item.hour}:00
                    </text>
                  ) : null}
                  {item.dayEn ? (
                    <text
                      x={xAt(index) + plotW / hours.length}
                      y={baseY + 82}
                      textAnchor="start"
                      fill={item.dayEn === "Fri" ? tick : weekend}
                      fontSize={42}
                      fontWeight={800}
                      fontFamily={fontFamily}
                    >
                      {lang === "lv" ? item.dayLv : item.dayEn}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <circle cx={dotX} cy={dotY} r={14} fill={card} stroke={lineColor} strokeWidth={5} />
            {extremes.map((mark) => (
              <circle
                key={`pin-${mark.kind}-${mark.index}`}
                cx={points[mark.index].x}
                cy={points[mark.index].y}
                r={7}
                fill={lineColor}
                opacity={interpolate(cursorIndex, [mark.index - 0.2, mark.index + 0.5], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
              />
            ))}
          </svg>
          <div
            style={{
              position: "absolute",
              left: tipLeft,
              top: tipTop,
              width: 220,
              borderRadius: 16,
              background: dark ? "#0b1f3d" : "#ffffff",
              border: `1px solid ${cardBorder}`,
              padding: "14px 16px",
              opacity: interpolate(frame, [40, 54], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div style={{ color: tick, fontSize: 22, lineHeight: "28px" }}>{tip.hour}:00</div>
            <div
              style={{
                marginTop: 4,
                color: lineColor,
                fontSize: 32,
                fontWeight: 800,
                lineHeight: "38px",
              }}
            >
              {tip.temp.toFixed(1)}°
            </div>
            {showRain ? (
              <div
                style={{
                  color: dark ? "#e0f2fe" : "#0369a1",
                  fontSize: 26,
                  fontWeight: 700,
                  lineHeight: "32px",
                }}
              >
                {tip.rain.toFixed(1)} mm
              </div>
            ) : null}
          </div>
          {extremes.map((mark, index) => (
            <ExtremeTag
              key={`${mark.kind}-${mark.index}`}
              kind={mark.kind}
              label={mark.kind === "max" ? copy.chartHigh : copy.chartLow}
              temp={hours[mark.index].temp}
              when={clockAt(mark.index)}
              x={points[mark.index].x}
              y={points[mark.index].y}
              left={chipBoxes[index]?.left}
              top={chipBoxes[index]?.top}
              shown={interpolate(cursorIndex, [mark.index - 0.2, mark.index + 0.5], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
            />
          ))}
          </div>
        </Interactive.Div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: daySpans.length > 1 ? 64 : 80,
            marginTop: 40,
            width: 960,
          }}
        >
          {daySpans.map((span) => {
            const day =
              period === "3d"
                ? lang === "lv"
                  ? hours[span.from].dayLv
                  : hours[span.from].dayEn
                : "";
            const marks = extremes
              .filter((mark) => mark.from === span.from)
              .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "min" ? -1 : 1));
            return (
              <div
                key={span.from}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}
              >
                {day ? (
                  <div
                    style={{
                      color: weekend,
                      fontSize: 36,
                      fontWeight: 800,
                      lineHeight: "42px",
                    }}
                  >
                    {day}
                  </div>
                ) : null}
                <div style={{ display: "flex", gap: 48 }}>
                  {marks.map((mark) => (
                    <ExtremeStat
                      key={`${mark.kind}-${mark.index}`}
                      label={mark.kind === "max" ? copy.chartHigh : copy.chartLow}
                      temp={hours[mark.index].temp}
                      when={`${hours[mark.index].hour}:00`}
                      shown={interpolate(cursorIndex, [mark.index - 0.2, mark.index + 0.5], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ExtremeStat: React.FC<{
  label: string;
  temp: number;
  when: string;
  shown: number;
}> = ({ label, temp, when, shown }) => {
  const { theme, fontFamily } = useVariant();
  return (
    <div style={{ minWidth: 170, opacity: shown, fontFamily, textAlign: "center" }}>
      <div
        style={{
          color: theme.inkMuted,
          fontSize: 24,
          fontWeight: 700,
          lineHeight: "30px",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 4,
          color: theme.ink,
          fontSize: 48,
          fontWeight: 800,
          lineHeight: "54px",
        }}
      >
        {temp.toFixed(1)}°
      </div>
      <div
        style={{
          marginTop: 2,
          color: theme.inkMuted,
          fontSize: 28,
          lineHeight: "34px",
        }}
      >
        {when}
      </div>
    </div>
  );
};

const CHIP_W = 176;
const CHIP_H = 108;

const ExtremeTag: React.FC<{
  kind: "min" | "max";
  label: string;
  temp: number;
  when: string;
  x: number;
  y: number;
  left?: number;
  top?: number;
  shown: number;
}> = ({ kind, label, temp, when, x, y, left: leftProp, top: topProp, shown }) => {
  const { fontFamily, variant } = useVariant();
  const dark = variant === "dark";
  let left = leftProp ?? (kind === "max" ? x - CHIP_W - 18 : x + 22);
  let top = topProp ?? (kind === "max" ? y - 28 : y - CHIP_H - 12);
  if (leftProp === undefined) {
    if (left < 8) left = x + 22;
    if (left + CHIP_W > VB_W - 8) left = x - CHIP_W - 18;
    if (top < 8) top = 8;
    if (top + CHIP_H > VB_H - 8) top = y - CHIP_H - 12;
    left = Math.min(VB_W - CHIP_W - 8, Math.max(8, left));
    top = Math.min(VB_H - CHIP_H - 8, Math.max(8, top));
  }

  return (
    <div
      style={{
        position: "absolute",
        left: Math.round(left),
        top: Math.round(top),
        width: CHIP_W,
        borderRadius: 16,
        background: dark ? "#0b1f3d" : "#ffffff",
        border: `1px solid ${dark ? "#7eb0ef" : "#e2e8f0"}`,
        padding: "10px 12px 12px",
        textAlign: "center",
        fontFamily,
        opacity: shown,
      }}
    >
      <div
        style={{
          color: dark ? "#bae6fd" : "#2563eb",
          fontSize: 18,
          fontWeight: 700,
          lineHeight: "22px",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 2,
          color: dark ? "#f8fafc" : "#0b1220",
          fontSize: 34,
          fontWeight: 800,
          lineHeight: "40px",
        }}
      >
        {temp.toFixed(1)}°
      </div>
      <div
        style={{
          color: dark ? "#dbeafe" : "#334155",
          fontSize: 22,
          lineHeight: "28px",
        }}
      >
        {when}
      </div>
    </div>
  );
};

const LegendSwatch: React.FC<{ color: string; label: string }> = ({ color, label }) => {
  const { fontFamily, variant } = useVariant();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily }}>
      <div style={{ width: 22, height: 22, borderRadius: 6, background: color }} />
      <div
        style={{
          color: variant === "dark" ? "#cbd5e1" : "#334155",
          fontSize: 24,
          lineHeight: "30px",
          fontWeight: 600,
        }}
      >
        {label}
      </div>
    </div>
  );
};
