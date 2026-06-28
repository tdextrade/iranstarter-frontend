"use client";

import { useCallback, useEffect, useState, type Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Dropdown, Label } from "@heroui/react";
import { apiBaseUrl, getMeClient, getNotificationsClient } from "../lib/api";
import { AUTH_CHANGE_EVENT, clearToken, withAuthHeaders } from "../lib/auth";
import type { CurrentUser } from "../lib/types";
import CommandPalette from "./command-palette";
import { useSavedProjects } from "../lib/saves";

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationCount, setNotificationCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { saved } = useSavedProjects();

  const loadUser = useCallback(async () => {
    setLoading(true);
    const me = await getMeClient(withAuthHeaders());
    setUser(me);

    if (me) {
      const notifications = await getNotificationsClient(withAuthHeaders());
      setNotificationCount(notifications?.unread ?? notifications?.total ?? 0);
    } else {
      setNotificationCount(0);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadUser();
    }, 0);

    window.addEventListener(AUTH_CHANGE_EVENT, loadUser);
    window.addEventListener("storage", loadUser);

    return () => {
      window.clearTimeout(id);
      window.removeEventListener(AUTH_CHANGE_EVENT, loadUser);
      window.removeEventListener("storage", loadUser);
    };
  }, [loadUser]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const logout = async () => {
    await fetch(`${apiBaseUrl}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: withAuthHeaders(),
    });

    clearToken();
    setUser(null);
    setNotificationCount(0);
    setMobileOpen(false);
    router.push("/");
  };

  const handleProfileAction = async (key: Key) => {
    const value = String(key);
    if (value === "logout") {
      await logout();
      return;
    }

    if (value === "dashboard") {
      setMobileOpen(false);
      router.push("/dashboard");
      return;
    }

    if (value === "created") {
      setMobileOpen(false);
      router.push("/dashboard/created");
      return;
    }

    if (value === "backed") {
      setMobileOpen(false);
      router.push("/dashboard/backed");
      return;
    }

    if (value === "saved") {
      setMobileOpen(false);
      router.push("/dashboard/saved");
      return;
    }

    if (value === "notifications") {
      setMobileOpen(false);
      router.push("/dashboard/notifications");
      return;
    }

    if (value === "profile") {
      setMobileOpen(false);
      router.push("/dashboard/profile");
      return;
    }

    if (value === "admin") {
      setMobileOpen(false);
      router.push("/studio");
      return;
    }

    if (value === "terms") {
      setMobileOpen(false);
      router.push("/terms");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#e8e8e8] bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 md:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex items-center gap-3 text-xl font-black text-[#037362]"
            >
              <Image
                src={`/logo/logo.webp`}
                width={48}
                height={48}
                alt="Logo"
                className="h-8 w-auto"
              />
              <span className="pt-2">ایران‌استارتر</span>
            </Link>

            {/* <button
              type="button"
              aria-label="باز و بسته کردن منو"
              className="rounded-lg border border-[#d9d9d9] px-3 py-1 text-sm font-black md:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              منو
            </button> */}

            <nav className="hidden items-center gap-2 text-sm font-bold md:flex md:gap-3">
              <CommandPalette />
              <Link
                href="/discover"
                className="rounded-full px-3 py-2 text-[#1f1f1f] transition hover:bg-[#f4f4f4]"
              >
                پروژه‌ها
              </Link>
              <Link
                href="/start-project"
                className="rounded-full px-3 py-2 text-[#1f1f1f] transition hover:bg-[#f4f4f4]"
              >
                ساخت پروژه
              </Link>
              <Link
                href="/dashboard/saved"
                className="relative rounded-full px-3 py-2 text-[#1f1f1f] transition hover:bg-[#f4f4f4]"
              >
                ذخیره‌شده
                {saved.length > 0 ? (
                  <span className="mr-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#fff8e1] px-1.5 py-0.5 text-[10px] font-black text-[#7a5b00]">
                    {saved.length > 99 ? "99+" : saved.length}
                  </span>
                ) : null}
              </Link>

              {loading ? (
                <span className="h-9 w-9 animate-pulse rounded-full bg-[#f1efea]" />
              ) : user ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/dashboard/notifications"
                    aria-label="نوتیفیکیشن‌ها"
                    className="relative grid h-9 w-9 place-items-center rounded-full text-[#1f1f1f] transition hover:bg-[#f4f4f4]"
                  >
                    <BellIcon />
                    {notificationCount > 0 ? (
                      <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#067362] px-1 text-[10px] font-black text-white">
                        {notificationCount > 99 ? "99+" : notificationCount}
                      </span>
                    ) : null}
                  </Link>

                  <Dropdown>
                    <Button
                      aria-label="پروفایل کاربر"
                      variant="secondary"
                      className={"w-fit p-2 h-fit"}
                    >
                      {user.avatar ? (
                        <Image
                          src={user.avatar}
                          alt="avatar"
                          width={28}
                          height={28}
                          className="rounded-full"
                        />
                      ) : (
                        <span className="rounded-full bg-[#e8f8f4] px-2 py-1 text-xs text-[#067362]">
                          {user.fullName ? user.fullName.slice(0, 2) : "?"}
                        </span>
                      )}
                    </Button>
                    <Dropdown.Popover>
                      <Dropdown.Menu onAction={handleProfileAction} dir="rtl">
                        <Dropdown.Item id="dashboard" textValue="داشبورد">
                          <Label>داشبورد من</Label>
                        </Dropdown.Item>
                        <Dropdown.Item id="created" textValue="پروژه‌های من">
                          <Label>پروژه‌های من</Label>
                        </Dropdown.Item>
                        <Dropdown.Item id="backed" textValue="حمایت‌های من">
                          <Label>حمایت‌های من</Label>
                        </Dropdown.Item>
                        <Dropdown.Item id="saved" textValue="ذخیره‌شده‌ها">
                          <Label>ذخیره‌شده‌ها</Label>
                        </Dropdown.Item>
                        <Dropdown.Item id="profile" textValue="ویرایش پروفایل">
                          <Label>ویرایش پروفایل</Label>
                        </Dropdown.Item>
                        {user.role === "admin" ? (
                          <Dropdown.Item id="admin" textValue="پنل مدیریت">
                            <Label className="text-[#067362]">پنل مدیریت</Label>
                          </Dropdown.Item>
                        ) : null}
                        <Dropdown.Item id="terms" textValue="قوانین">
                          <Label>قوانین</Label>
                        </Dropdown.Item>
                        <Dropdown.Item id="logout" textValue="خروج">
                          <Label className="text-[#b42318]">خروج از حساب</Label>
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown.Popover>
                  </Dropdown>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-full bg-[#111] px-5 py-2 font-bold text-white! transition hover:bg-[#067362]"
                >
                  ورود
                </Link>
              )}
            </nav>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-[64px] bottom-0 z-40 bg-[#111]/24 md:hidden">
          <div className="mx-auto h-full max-w-7xl px-4 pb-4">
            <div className="max-h-full overflow-y-auto rounded-[24px] border border-[#e7dfd2] bg-white p-4 shadow-[0_24px_60px_rgba(0,0,0,0.12)]">
              <div className="space-y-2">
                <Link
                  href="/discover"
                  className="block rounded-xl border border-[#ececec] px-3 py-2.5 text-sm font-bold"
                  onClick={() => setMobileOpen(false)}
                >
                  پروژه‌ها
                </Link>
                <Link
                  href="/start-project"
                  className="block rounded-xl border border-[#ececec] px-3 py-2.5 text-sm font-bold"
                  onClick={() => setMobileOpen(false)}
                >
                  ساخت پروژه
                </Link>
                <Link
                  href="/dashboard/saved"
                  className="flex items-center justify-between rounded-xl border border-[#ececec] px-3 py-2.5 text-sm font-bold"
                  onClick={() => setMobileOpen(false)}
                >
                  <span>ذخیره‌شده‌ها</span>
                  {saved.length > 0 ? (
                    <span className="rounded-full bg-[#fff8e1] px-2 py-0.5 text-[10px] font-black text-[#7a5b00]">
                      {saved.length}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href="/terms"
                  className="block rounded-xl border border-[#ececec] px-3 py-2.5 text-sm font-bold"
                  onClick={() => setMobileOpen(false)}
                >
                  قوانین
                </Link>
              </div>

              <div className="mt-4 border-t border-[#efe7da] pt-4">
                {loading ? (
                  <span className="block h-6 w-20 animate-pulse rounded-full bg-[#f1efea]" />
                ) : user ? (
                  <div className="space-y-2 rounded-xl border border-[#ececec] p-2">
                    <Link
                      href="/dashboard/notifications"
                      className="flex items-center justify-between rounded-lg px-2 py-2 text-sm font-bold hover:bg-[#f7f7f7]"
                      onClick={() => setMobileOpen(false)}
                    >
                      <span>نوتیفیکیشن‌ها</span>
                      {notificationCount > 0 ? (
                        <span className="rounded-full bg-[#067362] px-2 py-0.5 text-[10px] font-black text-white">
                          {notificationCount > 99 ? "99+" : notificationCount}
                        </span>
                      ) : null}
                    </Link>
                    <button
                      type="button"
                      className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold hover:bg-[#f7f7f7]"
                      onClick={() => void handleProfileAction("dashboard")}
                    >
                      داشبورد من
                    </button>
                    <button
                      type="button"
                      className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold hover:bg-[#f7f7f7]"
                      onClick={() => void handleProfileAction("created")}
                    >
                      پروژه‌های من
                    </button>
                    <button
                      type="button"
                      className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold hover:bg-[#f7f7f7]"
                      onClick={() => void handleProfileAction("backed")}
                    >
                      حمایت‌های من
                    </button>
                    <button
                      type="button"
                      className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold hover:bg-[#f7f7f7]"
                      onClick={() => void handleProfileAction("profile")}
                    >
                      ویرایش پروفایل
                    </button>
                    {user.role === "admin" ? (
                      <button
                        type="button"
                        className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold text-[#067362] hover:bg-[#f7f7f7]"
                        onClick={() => void handleProfileAction("admin")}
                      >
                        پنل مدیریت
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="block w-full rounded-lg px-2 py-2 text-right text-sm font-bold text-[#b42318] hover:bg-[#fff3f3]"
                      onClick={() => void handleProfileAction("logout")}
                    >
                      خروج از حساب
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-full bg-[#111] py-2.5 text-center text-sm font-bold text-white!"
                  >
                    ورود
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function BellIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
