import type { ComponentProps } from "react";
import type { Ranked } from "@/lib/rank";

// The "Game" cell of the two tables (home page and best-of pages). On a phone there is no
// room for the columns year and platform, so they stand under the title, and tier and score
// stay on the screen.
export function GameTitle({
  g,
  linkProps,
}: {
  g: Ranked;
  linkProps?: Pick<ComponentProps<"a">, "onClick" | "onKeyDown">;
}) {
  return (
    <>
      <span className="text-sm text-[#e6edf3]">{g.title}</span>
      {g.indie && <span className="ml-1.5 text-[10px] text-[#a371f7]">◆</span>}
      {g.steamAppId && (
        <a
          href={`https://store.steampowered.com/app/${g.steamAppId}/`}
          target="_blank"
          rel="noopener noreferrer"
          title={`${g.title} on Steam`}
          className="ml-1.5 font-mono text-[11px] text-[#7d8590] hover:text-[#e6edf3]"
          {...linkProps}
        >
          steam↗
        </a>
      )}
      <span className="ml-2 hidden font-mono text-[11px] text-[#7d8590] sm:inline">{g.developer}</span>
      <span className="block font-mono text-[11px] text-[#7d8590] sm:hidden">
        {g.year} · {g.platforms.map((p) => (p === "PC" ? "PC" : "PS")).join("/")} · {g.developer}
      </span>
    </>
  );
}
