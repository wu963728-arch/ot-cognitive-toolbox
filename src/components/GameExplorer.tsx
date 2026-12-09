"use client";

import { useState } from "react";
import { DOMAINS, GAMES, defaultVersion, gameUrl, type DomainId, type Game } from "@/data/games";

const domainOf = (id: DomainId) => DOMAINS.find((d) => d.id === id)!;

export default function GameExplorer() {
  const [domain, setDomain] = useState<DomainId | "all">("all");
  const [query, setQuery] = useState("");

  const q = query.trim();
  const list = GAMES.filter(
    (g) =>
      (domain === "all" || g.domain === domain) &&
      (!q || [g.name, g.summary, ...g.skills].some((t) => t.includes(q))),
  );

  return (
    <>
      <div className="sticky top-0 z-20 -mx-5 mb-8 border-b border-ink/10 bg-paper/90 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="scrollbar-hide -mx-5 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0">
          <div className="flex w-max gap-2 lg:w-auto lg:flex-wrap" role="group" aria-label="依認知領域篩選">
            <FilterChip active={domain === "all"} onClick={() => setDomain("all")} label="全部" count={GAMES.length} />
            {DOMAINS.map((d) => (
              <FilterChip
                key={d.id}
                active={domain === d.id}
                onClick={() => setDomain(d.id)}
                label={d.name}
                count={GAMES.filter((g) => g.domain === d.id).length}
                color={d.color}
              />
            ))}
          </div>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋活動或能力，例如：記憶、Stroop"
            className="w-full rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 lg:w-80"
          />
        </div>
        {domain !== "all" && <p className="mt-3 text-sm text-ink/60">{domainOf(domain).description}</p>}
      </div>

      {list.length === 0 ? (
        <p className="py-20 text-center text-ink/60">找不到符合的活動，換個關鍵字試試看。</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  color = "#1d2726",
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active ? "text-white" : "border-ink/15 bg-white text-ink/75 hover:border-ink/40"
      }`}
      style={active ? { backgroundColor: color, borderColor: color } : undefined}
    >
      {label}
      <span className={`ml-1.5 tabular-nums ${active ? "text-white/75" : "text-ink/40"}`}>{count}</span>
    </button>
  );
}

function GameCard({ game }: { game: Game }) {
  const d = domainOf(game.domain);
  const main = defaultVersion(game);
  const others = game.versions.filter((v) => v !== main);

  return (
    <article className="flex flex-col rounded-3xl bg-white p-6 ring-1 ring-ink/10 transition hover:shadow-[0_18px_40px_-24px_rgba(29,39,38,0.45)]">
      <div className="flex items-start gap-4">
        <span
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl"
          style={{ backgroundColor: d.soft }}
          aria-hidden
        >
          {game.emoji}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold" style={{ color: d.color }}>
            {d.name}
          </p>
          <h3 className="mt-1 text-xl font-black leading-snug">{game.name}</h3>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-ink/70">{game.summary}</p>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {game.skills.map((s) => (
          <li key={s} className="rounded-full bg-ink/[0.05] px-2.5 py-1 text-xs text-ink/70">
            {s}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6">
        <a
          href={gameUrl(game, main.dir)}
          target="_blank"
          rel="noopener"
          className="flex items-center justify-between rounded-2xl px-5 py-3.5 font-bold text-white transition hover:brightness-110"
          style={{ backgroundColor: d.color }}
        >
          <span>
            開始活動
            {game.versions.length > 1 && <span className="ml-2 text-sm font-medium text-white/80">{main.label}</span>}
          </span>
          <span aria-hidden>↗</span>
        </a>
        {main.note && <p className="mt-2 text-xs leading-relaxed text-ink/55">{main.note}</p>}

        {others.length > 0 && (
          <details className="group mt-3 rounded-2xl bg-ink/[0.03]">
            <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm font-semibold text-ink/70 hover:text-ink">
              其他版本（{others.length}）
              <span className="transition group-open:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>
            <ul className="space-y-1 px-2 pb-2">
              {others.map((v) => (
                <li key={v.dir}>
                  <a
                    href={gameUrl(game, v.dir)}
                    target="_blank"
                    rel="noopener"
                    className="flex items-start justify-between gap-3 rounded-xl px-3 py-2 text-sm hover:bg-white"
                  >
                    <span>
                      {v.label}
                      {v.note && <span className="mt-0.5 block text-xs text-ink/55">{v.note}</span>}
                    </span>
                    <span aria-hidden className="text-ink/40">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </article>
  );
}
