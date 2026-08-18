import { useNavigate } from "react-router"

import astroPig from "@/assets/showcase/astro-pig.png"
import mechanicalPigEx2 from "@/assets/showcase/mechanical-pig-ex2.png"
import mechanicalPig from "@/assets/showcase/mechanical-pig.png"
import pigSea from "@/assets/showcase/pigsea.webp"
import repeaterPig from "@/assets/showcase/repeater-pig.png"

/* ---------- Home page (RollPig main site) ---------- */
// Small RollPig-style card used inside the hero chat scene.
function ChatPigCard({
  name,
  desc,
  ex,
  imageSrc,
  className = "",
}: {
  name: string
  desc: string
  ex: string
  imageSrc: string
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl bg-white p-3 text-center shadow-md ${className}`}
    >
      <div className="mx-auto flex aspect-square w-[38%] items-center justify-center rounded-xl bg-[var(--pink-50)]">
        <img
          src={imageSrc}
          alt=""
          className="h-full w-full object-contain p-1"
        />
      </div>
      <h4 className="mt-2 font-display text-base text-[var(--pink-500)]">
        {name}
      </h4>
      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-soft)]">
        {desc}
      </p>
      <span className="mt-2 inline-block rounded-full bg-[var(--pink-100)] px-2 py-0.5 text-[11px] font-bold text-[var(--pink-500)]">
        {ex}
      </span>
    </div>
  )
}

const GUIDE_GROUPS = [
  {
    emoji: "🎲",
    title: "抽猪",
    desc: "每天领专属小猪，也能随机看图或搜索图库。",
    cmds: [
      { c: "今日小猪", d: "抽取今天属于你的命运之猪" },
      { c: "随机小猪", d: "随机抽取几张猪图" },
      { c: "找猪 关键词", d: "从 PigHub 模糊搜索指定小猪" },
    ],
  },
  {
    emoji: "📚",
    title: "收藏成长",
    desc: "小猪会进入你的猪圈，重复抽到还能提升等级。",
    cmds: [
      { c: "我的猪圈", d: "查看收集进度与保底概况" },
      { c: "小猪图鉴", d: "浏览全部小猪与解锁进度" },
      { c: "本周小猪", d: "看看本周抽到的小猪汇总" },
    ],
  },
  {
    emoji: "🔥",
    title: "群聊互动",
    desc: "拉上群友一起玩，来点欢乐的烤箱整活时间。",
    cmds: [
      { c: "今日烤猪", d: "把今天抽到的小猪烤成美味熟食" },
      { c: "烤群友 @目标", d: "点名群友烧烤，支持预约下锅" },
      { c: "烤箱补货", d: "发起投票表决，申请恢复烧烤配额" },
    ],
  },
]

const FAQ = [
  {
    q: "今天重复发送「今日小猪」会重新抽吗？",
    a: "不会。每天的小猪是固定的，当天重复发送只会再次展示你今天已经抽到的那只。",
  },
  {
    q: "EX Lv. 怎么提升？",
    a: "重复抽到同一只小猪会累积成长，并逐步提升 EX Lv.；有对应资源时会解锁新的差分图片或文案。",
  },
  {
    q: "为什么提升 EX 后画面可能没有变化？",
    a: "不是每一级都有专属差分。没有对应 EX 差分时会沿用当前画面，等有人投稿了该等级的差分后才会更新。",
  },
  {
    q: "怎么查看自己的收藏？",
    a: "发送「我的猪圈」查看已收藏的小猪，或用「小猪图鉴」查看整体解锁进度。",
  },
]

export default function HomePage() {
  const navigate = useNavigate()
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })

  return (
    <>
      {/* ---------- Hero: text + group-chat scene ---------- */}
      <section className="mt-6 overflow-hidden rounded-[32px] bg-gradient-to-br from-[var(--pink-100)] via-[var(--pink-50)] to-white px-6 py-12 md:px-12 md:py-16">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_0.9fr]">
          <div>
            <span className="inline-block rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-[var(--pink-500)]">
              QQ 群里的每日小猪抽取与互动插件
            </span>
            <h1 className="mt-4 font-display text-4xl leading-tight text-[var(--ink)] md:text-5xl">
              抽一只属于你的
              <br />
              <span className="font-brand text-[var(--pink-500)]">RollPig</span>{" "}
              小猪
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--ink-soft)]">
              每天抽一只属于你的小猪，慢慢养成自己的猪圈，也可以把群友烤了～
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => scrollTo("guide")}
                className="rounded-full bg-[var(--pink-500)] px-7 py-3 font-bold text-white shadow-lg shadow-pink-200 transition hover:bg-[var(--pink-600)] active:scale-95"
              >
                看看怎么玩
              </button>
              <button
                onClick={() => navigate("/submit")}
                className="rounded-full border-2 border-[var(--pink-300)] bg-white/60 px-7 py-3 font-bold text-[var(--pink-500)] transition hover:bg-white active:scale-95"
              >
                投稿小猪
              </button>
            </div>
          </div>

          {/* Group-chat mock */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="overflow-hidden rounded-[26px] border border-white/70 bg-white shadow-xl shadow-pink-200/40">
              <div className="flex items-center gap-2.5 border-b border-[var(--pink-100)] bg-[var(--pink-50)] px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-white bg-[var(--pink-100)]">
                  <img
                    src={pigSea}
                    alt="AAA小猪养殖群头像"
                    className="h-full w-full object-cover"
                  />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--ink)]">
                    AAA小猪养殖（123）
                  </p>
                  <p className="text-[11px] text-[var(--ink-soft)]">
                    RollPig · 在线
                  </p>
                </div>
              </div>
              <div className="space-y-3 bg-[var(--pink-50)]/40 px-4 py-4">
                <div className="flex justify-end">
                  <span className="rounded-2xl rounded-tr-sm bg-[var(--pink-500)] px-3.5 py-2 text-sm font-bold text-white shadow-sm">
                    今日小猪
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--pink-500)] text-[10px] font-brand font-extrabold tracking-tight text-white shadow-sm">
                    RP
                  </span>
                  <div className="rounded-2xl rounded-tl-sm bg-white/90 p-3 shadow-sm">
                    <p className="mb-2 text-xs text-[var(--ink-soft)]">
                      图鉴登记完成：【复读猪】｜专家等级 EX Lv. 0
                    </p>
                    <ChatPigCard
                      className="w-40"
                      name="复读猪"
                      desc="你说什么？我也说什么。"
                      ex="EX Lv.0"
                      imageSrc={repeaterPig}
                    />
                    <p className="mt-2 text-[11px] text-[var(--ink-soft)]">
                      已加入你的猪圈
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -right-3 -top-3 rotate-6 rounded-2xl bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-600 shadow-md">
              +1 只
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Core gameplay (varied compositions) ---------- */}
      <section className="mt-20">
        <p className="text-center text-sm font-bold uppercase tracking-widest text-[var(--pink-400)]">
          核心功能
        </p>
        <h2 className="mt-2 text-center font-display text-3xl text-[var(--ink)]">
          让群聊每天都有新话题
        </h2>

        {/* 01 今日抽猪 — visual left, text right */}
        <div className="mt-10 grid items-center gap-8 md:grid-cols-2">
          <div className="flex items-center justify-center rounded-[28px] bg-gradient-to-br from-[var(--pink-100)] to-[var(--pink-50)] p-10">
            <ChatPigCard
              className="w-48 rotate-[-3deg]"
              name="猪航员"
              desc="出发前先绕地球打个盹。"
              ex="EX Lv.1"
              imageSrc={astroPig}
            />
          </div>
          <div>
            <span className="font-brand text-sm font-extrabold text-[var(--pink-400)]">
              01
            </span>
            <h3 className="mt-1 font-display text-2xl text-[var(--ink)]">
              今日抽猪
            </h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--ink-soft)]">
              每天一次，抽取属于你的专属小猪。想回顾昨天抽到了什么，可以用{" "}
              <b className="text-[var(--pink-500)]">昨日小猪</b>；还可以用{" "}
              <b className="text-[var(--pink-500)]">明日小猪</b> 偷看明天。
            </p>
          </div>
        </div>

        {/* 02 猪圈成长与 EX — text left, growing thumbnails right */}
        <div className="mt-8 grid items-center gap-8 md:grid-cols-2">
          <div className="order-2 md:order-1">
            <span className="font-brand text-sm font-extrabold text-[var(--pink-400)]">
              02
            </span>
            <h3 className="mt-1 font-display text-2xl text-[var(--ink)]">
              猪圈成长与 EX
            </h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--ink-soft)]">
              抽到的小猪会加入你的猪圈。重复抽到同一只会不断成长，
              达到条件后提升 <b className="text-[var(--pink-500)]">EX Lv.</b>
              ，解锁更稀有的差分形象。
            </p>
          </div>
          <div className="order-1 flex items-end justify-center gap-3 rounded-[28px] bg-white p-6 shadow-sm md:order-2">
            {[
              { lv: "Lv.1", w: "w-20", imageSrc: mechanicalPig },
              { lv: "Lv.2", w: "w-24", imageSrc: mechanicalPigEx2 },
            ].map((t) => (
              <div key={t.lv} className="text-center">
                <div
                  className={`mx-auto flex ${t.w} aspect-square items-center justify-center rounded-2xl bg-[var(--pink-50)]`}
                >
                  <img
                    src={t.imageSrc}
                    alt=""
                    className="h-[78%] w-[78%] object-contain"
                  />
                </div>
                <span className="mt-2 inline-block rounded-full bg-[var(--pink-100)] px-2 py-0.5 text-[11px] font-bold text-[var(--pink-500)]">
                  EX {t.lv}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 03 魔法烤箱 — full-width banner */}
        <div className="mt-8 flex flex-col items-center gap-6 overflow-hidden rounded-[28px] bg-gradient-to-r from-[var(--pink-400)] to-[var(--pink-500)] p-8 text-white md:flex-row md:gap-10 md:p-10">
          <div className="md:flex-[1.25]">
            <span className="font-brand text-sm font-extrabold text-white/70">
              03
            </span>
            <h3 className="mt-1 font-display text-2xl">魔法烤箱</h3>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/90">
              <span className="block">
                抽到的小猪还能进烤箱！发送 <b>今日烤猪</b>{" "}
                把自己的小猪加工成美味熟食。
              </span>
              <span className="mt-1 block">
                或者直接 <b>烤群友 @目标</b>，把群友的小猪拖去烧烤。
              </span>
              <span className="mt-1 block">
                对方还没抽猪？烤箱会自动“预约下锅”，等对方抽猪瞬间端上餐桌。
              </span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="rounded-2xl rounded-tr-sm bg-white/20 px-3.5 py-2 text-sm font-bold backdrop-blur">
              烤群友 @群友
            </span>
            <span className="rounded-2xl rounded-br-sm bg-white/15 px-3.5 py-2 text-xs font-bold text-white/90 shadow-sm backdrop-blur">
              🔥 烤箱出炉！获得【叉烧】+1
            </span>
          </div>
        </div>
      </section>

      {/* ---------- Quick start / guide by purpose ---------- */}
      <section id="guide" className="mt-20">
        <p className="text-center text-sm font-bold uppercase tracking-widest text-[var(--pink-400)]">
          快速开始
        </p>
        <h2 className="mt-2 text-center font-display text-3xl text-[var(--ink)]">
          常用指令怎么用
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {GUIDE_GROUPS.map((g) => (
            <div
              key={g.title}
              className="rounded-3xl border border-[var(--pink-100)] bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--pink-50)] text-xl">
                  {g.emoji}
                </span>
                <h3 className="font-display text-xl text-[var(--ink)]">
                  {g.title}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
                {g.desc}
              </p>
              <ul className="mt-4 space-y-2.5 border-t border-[var(--pink-100)] pt-4">
                {g.cmds.map((cmd) => (
                  <li key={cmd.c} className="flex items-baseline gap-2.5">
                    <code className="shrink-0 rounded-lg bg-[var(--pink-100)] px-2 py-0.5 font-brand text-xs font-bold text-[var(--pink-500)]">
                      {cmd.c}
                    </code>
                    <span className="text-sm leading-snug text-[var(--ink-soft)]">
                      {cmd.d}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Lightweight install hint */}
        <div className="mt-10 text-center">
          <p className="text-sm font-bold text-[var(--ink)]">
            🧩 RollPig Plus 已上架 NoneBot 插件商店
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-soft)]">
            想让自己的 Bot 也支持 RollPig？{" "}
            <a
              href="https://github.com/Felis2026/nonebot-plugin-rollpig-plus#-快速开始"
              className="font-bold text-[var(--pink-500)] transition hover:text-[var(--pink-600)] active:opacity-70"
            >
              查看安装说明 →
            </a>
            {"　"}
            <a
              href="https://github.com/Felis2026/nonebot-plugin-rollpig-plus"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[var(--pink-500)] transition hover:text-[var(--pink-600)] active:opacity-70"
            >
              GitHub ↗
            </a>
          </p>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mt-20">
        <p className="text-center text-sm font-bold uppercase tracking-widest text-[var(--pink-400)]">
          常见问题
        </p>
        <h2 className="mt-2 text-center font-display text-3xl text-[var(--ink)]">
          你可能想问
        </h2>
        <div className="mx-auto mt-8 max-w-2xl divide-y divide-[var(--pink-100)] overflow-hidden rounded-3xl border border-[var(--pink-100)] bg-white shadow-sm">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-[var(--ink)]">
                {f.q}
                <span className="shrink-0 text-[var(--pink-400)] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-soft)]">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Footer destinations ---------- */}
      <section className="mt-20 mb-20">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => navigate("/pigs")}
            className="rounded-full border border-[var(--pink-100)] bg-white/60 px-6 py-2.5 text-sm font-bold text-[var(--ink-soft)] transition hover:border-[var(--pink-300)] hover:text-[var(--pink-500)]"
          >
            猪猪图鉴
          </button>
          <button
            onClick={() => navigate("/submissions")}
            className="rounded-full border-2 border-[var(--pink-300)] bg-white px-6 py-2.5 text-sm font-bold text-[var(--pink-500)] transition hover:bg-[var(--pink-50)] active:scale-95"
          >
            大家的小猪
          </button>
          <button
            onClick={() => navigate("/submit")}
            className="rounded-full bg-[var(--pink-500)] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-pink-200 transition hover:bg-[var(--pink-600)] active:scale-95"
          >
            投稿小猪
          </button>
        </div>
      </section>
    </>
  )
}
