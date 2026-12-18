"use client";

import { RenderIcon } from "@/components/ui";
import { Link, usePathname } from "@/i18n/navigation";
import { locales } from "@/i18n/locales";
import {
  DEFAULT_TEXT_SIZE,
  getNextTextSize,
  isTextSize,
  TEXT_SIZE_STORAGE_KEY,
  type TextSize,
} from "@/lib/text-size";
import { useEffect, useRef, useState } from "react";

const endpoints = [
  { link: "/o-nas", label: "O nas" },
  { link: "/co-nowego", label: "Co nowego" },
  { link: "/co-robimy", label: "Co robimy" },
  { link: "/dla-rodzicow", label: "Dla rodziców" },
  { link: "/volunteer-with-us", label: "Volunteer with us" },
  { link: "/wspolpraca", label: "Współpraca" },
  { link: "/wesprzyj", label: "Wesprzyj nas" },
];

const normalizePath = (path: string) =>
  path !== "/" && path.endsWith("/") ? path.slice(0, -1) : path;

const stripLocalePrefix = (path: string) => {
  const [, maybeLocale, ...rest] = path.split("/");
  if (locales.includes(maybeLocale as (typeof locales)[number])) {
    return rest.length > 0 ? `/${rest.join("/")}` : "/";
  }
  return path;
};

interface TextSizeToggleProps {
  textSize: TextSize;
  nextTextSize: TextSize;
  onToggle: () => void;
}

const textSizeLabels: Record<TextSize, string> = {
  default: "standardowy",
  large: "większy",
  "extra-large": "największy",
};

function TextSizeToggle({ textSize, nextTextSize, onToggle }: TextSizeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Rozmiar tekstu: ${textSizeLabels[textSize]}. Zmień na ${textSizeLabels[nextTextSize]}`}
      className={`inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sm text-deep-navy-blue-900 transition-colors delay-25 duration-175 ease-in-out hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500 active:scale-95 active:bg-blue-200 active:duration-25 ${
        textSize !== DEFAULT_TEXT_SIZE ? "bg-blue-200 text-blue-800" : ""
      }`}
    >
      <RenderIcon icon="text-size" size={24} aria-hidden="true" focusable="false" />
    </button>
  );
}

function Navbar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>(DEFAULT_TEXT_SIZE);
  const lastScrollY = useRef(0);
  const pathname = usePathname();
  const normalizedPathname = normalizePath(stripLocalePrefix(pathname));

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      if (currentY <= 0) {
        setIsHidden(false);
      } else if (delta > 5) {
        setIsHidden(true);
      } else if (delta < -5) {
        setIsHidden(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    const initialTextSize = isTextSize(root.dataset.textSize)
      ? root.dataset.textSize
      : DEFAULT_TEXT_SIZE;

    setTextSize(initialTextSize);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== TEXT_SIZE_STORAGE_KEY && event.key !== null) return;

      const nextTextSize = isTextSize(event.newValue) ? event.newValue : DEFAULT_TEXT_SIZE;

      if (nextTextSize === DEFAULT_TEXT_SIZE) {
        delete root.dataset.textSize;
      } else {
        root.dataset.textSize = nextTextSize;
      }

      setTextSize(nextTextSize);
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleTextSize = () => {
    const root = document.documentElement;
    const currentTextSize = isTextSize(root.dataset.textSize)
      ? root.dataset.textSize
      : DEFAULT_TEXT_SIZE;
    const nextTextSize = getNextTextSize(currentTextSize);

    if (nextTextSize === DEFAULT_TEXT_SIZE) {
      delete root.dataset.textSize;
    } else {
      root.dataset.textSize = nextTextSize;
    }

    setTextSize(nextTextSize);

    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, nextTextSize);
    } catch {
      // The switch still works when browser storage is unavailable.
    }
  };

  const nextTextSize = getNextTextSize(textSize);

  return (
    <nav
      className={`fixed top-0 w-full flex flex-row items-center bg-gray-50 h-[75px] py-0 justify-between px-6 md:px-20 z-1000 transition-transform duration-300 ease-in-out ${
        isHidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="max-w-480 mx-auto flex flex-row items-center w-full justify-between">
        {/* Logo */}
        <Link
          prefetch={false}
          href="/"
          onClick={() => {
            setIsSidebarOpen(false);
          }}
        >
          <img
            src="/logo-akwedukt-horizontal.png"
            width={396}
            height={112}
            alt="Stowarzyszenie Akwedukt"
            className="h-[112px] w-[396px] object-contain cursor-pointer"
          />
        </Link>

        {/* Links */}
        <ul className="hidden xl:flex flex-row gap-6 items-center">
          {endpoints.map(({ link, label }) => {
            const normalizedLink = normalizePath(link);
            const isActive =
              normalizedPathname === normalizedLink ||
              normalizedPathname.startsWith(`${normalizedLink}/`);

            return (
              <li key={link}>
                <Link
                  prefetch={false}
                  href={link}
                  className={`relative font-semibold font-jakarta delay-25 after:delay-25 text-base items-center duration-175 ease-in-out p-1 px-0 pb-0 leading-tight active:text-blue-700 focus-visible:duration-0 focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:rounded-sm after:absolute after:left-0 after:-bottom-0.5 after:h-0.5 after:w-full after:origin-right after:scale-x-0 after:content-[''] after:transition-transform after:duration-300 after:ease-in-out motion-reduce:after:transition-none ${
                    isActive
                      ? "text-blue-800 after:origin-left! after:scale-x-100 after:bg-blue-800"
                      : "text-deep-navy-blue-900 after:bg-deep-navy-blue-900 hover:after:origin-left hover:after:scale-x-100"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}

          {/* Text size switcher */}
          <li className="flex">
            <TextSizeToggle
              textSize={textSize}
              nextTextSize={nextTextSize}
              onToggle={toggleTextSize}
            />
          </li>
        </ul>

        <RenderIcon
          icon="menu"
          size={42}
          className={`block xl:hidden ${isSidebarOpen ? "opacity-0" : "opacity-100"}`}
          onClick={() => {
            setIsSidebarOpen(true);
          }}
        />
        <RenderIcon
          icon="close"
          size={42}
          className={`block xl:hidden ${isSidebarOpen ? "opacity-100" : "hidden! opacity-0"}`}
          onClick={() => {
            setIsSidebarOpen(false);
          }}
        />

        {/* MOBILE MENU - SIDEBAR */}
        <div
          className={`absolute duration-200 ease-in-out origin-right transition right-0 p-6 top-full bg-gray-50 w-7/10 h-auto block xl:hidden ${isSidebarOpen ? "translate-x-0 duration-225" : "translate-x-full"}`}
        >
          <ul className="flex flex-col gap-6 items-start">
            {endpoints.map(({ link, label }) => {
              const normalizedLink = normalizePath(link);
              const isActive =
                normalizedPathname === normalizedLink ||
                normalizedPathname.startsWith(`${normalizedLink}/`);

              return (
                <li key={link}>
                  <Link
                    prefetch={false}
                    href={link}
                    onClick={() => {
                      setIsSidebarOpen(false);
                    }}
                    className={`relative font-semibold font-jakarta delay-20 text-base items-center duration-175 ease-in-out pt-1.5 leading-tight active:text-blue-700 focus-visible:duration-0 focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:rounded-sm after:absolute after:left-0 after:-bottom-0.5 after:h-0.5 after:w-full after:origin-right after:scale-x-0 after:content-[''] after:transition-transform after:duration-300 after:ease-in-out motion-reduce:after:transition-none ${
                      isActive
                        ? "text-blue-800 after:origin-left! after:scale-x-100 after:bg-blue-800"
                        : "text-deep-navy-blue-900 after:bg-deep-navy-blue-900 hover:after:origin-left hover:after:scale-x-100"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}

            {/* Text size switcher */}
            <li className="flex">
              <TextSizeToggle
                textSize={textSize}
                nextTextSize={nextTextSize}
                onToggle={toggleTextSize}
              />
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
