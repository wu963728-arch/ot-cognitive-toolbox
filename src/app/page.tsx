import GameExplorer from "@/components/GameExplorer";
import { DOMAINS, GAMES, VERSION_COUNT } from "@/data/games";

const NOTES = [
  {
    title: "活動輔助，不是評估工具",
    text: "這些遊戲是非標準化的團體活動輔助工具，分數不能用於診斷、推論認知層級或判定療效。",
  },
  {
    title: "不輸入個案資料",
    text: "請勿在任何遊戲中輸入姓名、病歷號等可識別個案的資料。除了 Firebase 雲端紀錄版，成績都只存在目前使用的瀏覽器。",
  },
  {
    title: "投影小技巧",
    text: "遊戲會在新分頁開啟，按 F11 進入全螢幕。正式帶團前，建議先在現場投影機上試玩一次。",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* 頂部 */}
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5 font-bold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sage text-lg text-white">◎</span>
            認知治療活動工具箱
          </a>
          <nav className="hidden gap-6 text-sm text-ink/70 sm:flex">
            <a href="#games" className="hover:text-ink">
              所有活動
            </a>
            <a href="#notes" className="hover:text-ink">
              使用提醒
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto w-full max-w-7xl px-5 pb-14 pt-16 sm:px-8 md:pt-24">
        <p className="text-sm font-semibold tracking-[0.2em] text-sage">職能治療・認知團體</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
          打開就能帶的
          <br />
          認知團體活動。
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/70">
          把帶團時用的網頁遊戲整理在一起：依認知功能分類、可調難度、適合投影給整個團體一起玩。不用登入，不用安裝。
        </p>

        <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-4">
          {[
            [GAMES.length, "款活動"],
            [DOMAINS.length, "大認知領域"],
            [VERSION_COUNT, "個可用版本"],
          ].map(([n, label]) => (
            <div key={label} className="rounded-2xl bg-white p-5 ring-1 ring-ink/10">
              <dt className="text-sm text-ink/60">{label}</dt>
              <dd className="mt-1 text-3xl font-black tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 活動列表 */}
      <main id="games" className="mx-auto w-full max-w-7xl scroll-mt-4 px-5 pb-20 sm:px-8">
        <GameExplorer />
      </main>

      {/* 使用提醒 */}
      <section id="notes" className="scroll-mt-4 bg-ink text-paper">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <h2 className="text-2xl font-black">使用提醒</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {NOTES.map((n) => (
              <div key={n.title} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <h3 className="font-bold">{n.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/70">{n.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink/10">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-sage text-sm text-white">◎</span>
              <span className="font-bold text-sm">認知治療活動工具箱</span>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/50">
              <a href="#games" className="hover:text-ink">所有活動</a>
              <a href="#notes" className="hover:text-ink">使用提醒</a>
              <a
                href="https://github.com/wu963728-arch/ot-cognitive-toolbox"
                target="_blank"
                rel="noopener"
                className="hover:text-ink"
              >
                GitHub
              </a>
              <span>© {new Date().getFullYear()} 認知治療活動工具箱</span>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
