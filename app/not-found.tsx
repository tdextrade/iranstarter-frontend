import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-14 md:px-8 md:py-24">
      <section className="relative w-full overflow-hidden rounded-[2rem] border border-[#e7e2d6] bg-white px-6 py-14 text-center shadow-[0_18px_55px_rgba(37,35,29,0.07)] sm:px-12 md:py-20">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#e8f5f1]" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#faf1dc]" />
        <div className="relative">
          <p className="text-7xl font-black tracking-tight text-[#067362] md:text-9xl">۴۰۴</p>
          <div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-[#f2f8f6] text-2xl text-[#067362]">⌁</div>
          <h1 className="mt-5 text-2xl font-black md:text-3xl">این صفحه پیدا نشد</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#6f6a61]">
            احتمالاً آدرس تغییر کرده یا صفحه‌ای که دنبالش هستید وجود ندارد.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-xl bg-[#111] px-5 py-3 text-sm font-bold text-white! transition hover:bg-[#067362]">
              رفتن به خانه
            </Link>
            <Link href="/discover" className="rounded-xl border border-[#dcd6c8] bg-white px-5 py-3 text-sm font-bold transition hover:border-[#111]">
              دیدن پروژه‌ها
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
