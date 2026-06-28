import Link from "next/link";

const groups = [
  {
    title: "ایران‌استارتر",
    links: [
      { href: "/discover", label: "همه پروژه‌ها" },
      { href: "/start-project", label: "ساخت پروژه" },
      { href: "/terms", label: "قوانین" },
    ],
  },
  {
    title: "حساب من",
    links: [
      { href: "/dashboard", label: "داشبورد" },
      { href: "/dashboard/created", label: "پروژه‌های من" },
      { href: "/dashboard/backed", label: "حمایت‌های من" },
      { href: "/dashboard/saved", label: "ذخیره‌شده‌ها" },
    ],
  },
];

export default function Footer() {
  return (
    <>
      <footer className="mt-20 bg-[#111] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="text-2xl font-black text-[#daab64]">
                ایران‌استارتر
              </p>
              <p className="mt-3 max-w-md text-sm leading-7 text-white/60">
                یه پلتفرم ایرانی برای جمع کردن حمایت از پروژه‌های خلاق. اگه ایده
                داری، شروع کن. اگه از یه ایده خوشت اومد، حمایت کن.
              </p>
            </div>

            {groups.map((group) => (
              <div key={group.title}>
                <p className="font-black text-white/90">
                  {group.title.toUpperCase()}
                </p>
                <div className="mt-4 flex flex-col gap-3 text-sm text-white/80">
                  {group.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="w-fit transition hover:text-[#7ce0ca]"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/80">
            <p>© {new Date().getFullYear()} ایران‌استارتر</p>
            <p>ساخته شده با ❤️ برای بچه های ایران</p>
          </div>
        </div>
      </footer>
      <a
        referrerPolicy="origin"
        target="_blank"
        href="https://trustseal.enamad.ir/?id=6322026&Code=UIPKF1Fn9HxsNn25wTbuRbGmPIhoaGug"
      >
        <img
          referrerPolicy="origin"
          src="https://trustseal.enamad.ir/logo.aspx?id=6322026&Code=UIPKF1Fn9HxsNn25wTbuRbGmPIhoaGug"
          alt="enamad"
          style={{ cursor: "pointer" }}
        />
      </a>
    </>
  );
}
