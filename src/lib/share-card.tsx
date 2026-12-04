import { ImageResponse } from "next/og";
import { GAME_COUNT } from "./best";
import type { Ranked } from "./rank";

// The picture that a chat or a social network shows next to a shared link: a heading and the
// first five games. Made once, when the site is built.
const SIZE = { width: 1200, height: 630 };

const BG = "#0d1117";
const FG = "#e6edf3";
const GREEN = "#3fb950";
const MUTED = "#8b949e";
const DIM = "#7d8590";
const PURPLE = "#a371f7";

export function shareCard(heading: string, top: Ranked[]) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BG,
          padding: "48px 72px",
          fontFamily: "monospace",
          color: FG,
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, color: MUTED }}>
            <span style={{ color: GREEN }}>$</span>
            <span style={{ marginLeft: 14 }}>game-ranker</span>
          </div>
          <div style={{ display: "flex", marginTop: 16, fontSize: heading.length > 30 ? 54 : 64, lineHeight: 1.1 }}>{heading}</div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 28, color: MUTED }}>
            ranked by critics (Metacritic) and players (Steam)
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          {top.map((g, i) => (
            <div key={g.title} style={{ display: "flex", alignItems: "center", fontSize: 32, marginTop: i === 0 ? 0 : 8 }}>
              <span style={{ display: "flex", width: 52, color: DIM }}>{i + 1}.</span>
              <span style={{ display: "flex", flex: 1, color: FG }}>{g.title}</span>
              <span style={{ display: "flex", color: GREEN }}>{g.composite.toFixed(1)}</span>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: DIM }}>
          <span style={{ color: PURPLE }}>games.hendragunawan.com</span>
          <span>{GAME_COUNT} games · refreshed weekly</span>
        </div>
      </div>
    ),
    SIZE
  );
}
