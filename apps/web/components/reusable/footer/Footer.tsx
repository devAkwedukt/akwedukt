import Link from "next/link";
import CookieSettings from "@/components/CookieSettings";
import { RenderIcon } from "../../ui";
import { getFooterData } from "@/sanity/queries/groq.example";
import FooterTooltip from "./FooterTooltip";
//import { useState } from "react";

const endpoints = [
  { link: "/o-nas", label: "O nas" },
  { link: "/co-nowego", label: "Co nowego" },
  { link: "/co-robimy", label: "Co robimy" },
  { link: "/dla-rodzicow", label: "Dla rodziców" },
  { link: "/volunteer-with-us", label: "Volunteer with us" },
  { link: "/wspolpraca", label: "Współpraca" },
  { link: "/wesprzyj", label: "Wesprzyj nas" },
];

async function Footer() {
  const { data } = await getFooterData();

  if (!data) return null;

  const { companyInfo, legalInfo, bankAccount, contact, socialMedia } = data;

  return (
    <footer className="bg-foreground text-gray-50 flex gap-8 md:gap-16 flex-col justify-between py-8 md:py-20 px-6 md:px-20 selection:text-deep-navy-blue-900! selection:bg-background!">
      <div className="max-w-480 w-full mx-auto grid gap-8 md:grid-cols-[minmax(150px,1fr)_minmax(0,3fr)]">
        <aside className="flex gap-20 md:gap-0 flex-col justify-between mb-4 md:mb-0">
          {/* Logo */}
          <Link prefetch={false} href="/" className="w-fit">
            <img
              src="/logo-akwedukt-horizontal-white.png"
              width={396}
              height={112}
              alt="Stowarzyszenie Akwedukt"
              className="h-[112px] w-[396px] object-contain cursor-pointer"
            />
          </Link>

          <div className="flex flex-row gap-4 items-center">
            {socialMedia?.map((social: any) => (
              <a key={social.platform} href={social.url} target="_blank" rel="noopener noreferrer">
                <RenderIcon
                  icon={social.platform.toLowerCase()}
                  size={48}
                  className="cursor-pointer hover:-translate-y-0.75 duration-225 delay-20 ease-in-out hover:text-deep-navy-blue-200 w-8 h-8 md:w-12 md:h-12"
                />
              </a>
            ))}
          </div>
        </aside>

        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="flex flex-col gap-2 md:gap-6">
            <div className="flex flex-col gap-1 md:gap-2">
              <p className="mb-2 font-bold">{companyInfo?.name}</p>
              <p>{companyInfo?.street}</p>
              <p>{companyInfo?.city}</p>
            </div>

            <div className="flex flex-col gap-1 md:gap-2">
              <p>NIP: {legalInfo?.nip}</p>
              <p>KRS: {legalInfo?.krs}</p>
              <p>REGON: {legalInfo?.regon}</p>
            </div>

            <div className="flex flex-col gap-1 md:gap-2">
              <p>{bankAccount?.bankName}</p>
              <p className="flex items-center gap-2">
                {bankAccount?.accountNumber}
                {bankAccount?.accountNumber && (
                  <FooterTooltip copyText={bankAccount.accountNumber} />
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-col my-0 md:my-0">
            <a
              className="pl-0 p-1 md:p-2 md:pl-2 font-bold w-fit"
              href={`mailto:${contact?.email?.trim()}`}
            >
              {contact?.email}
            </a>

            {contact?.phones?.map((phone: string) => (
              <a
                key={phone}
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="pl-0 p-1 md:pl-2 md:p-2 w-fit"
              >
                {phone}
              </a>
            ))}
          </div>

          <div>
            {/* Links */}
            <ul className="flex flex-col gap-3 md:gap-4 md:border-t-0 border-t border-gray-50 pt-4 md:pt-0">
              {endpoints.map(({ link, label }) => (
                <Link
                  prefetch={false}
                  key={link}
                  href={link}
                  className="relative font-semibold font-jakarta text-base items-center duration-150 delay-20 ease-in-out pl-0 p-1 md:pl-1 hover:text-deep-navy-blue-200 pb-px active:text-blue-200 focus:duration-0 focus:outline-2 w-fit focus:outline-pink-500 focus:rounded-sm after:absolute after:left-0 after:-bottom-0.5 after:h-0.5 after:w-full after:origin-right after:scale-x-0 after:bg-deep-navy-blue-200 after:content-[''] after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-left hover:after:scale-x-100 motion-reduce:after:transition-none"
                >
                  {label}
                </Link>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-480 w-full mx-auto flex flex-col-reverse md:flex-row justify-between items-start md:items-center border-t pt-2 md:border-deep-navy-blue-200 border-gray-50 gap-6 md:gap-0">
        <p className="text-deep-navy-blue-200 text-sm">© 2026 Stowarzyszenie Akwedukt</p>
        <div className="flex flex-col md:flex-row gap-1 md:gap-4 items-start md:items-center">
          <Link
            prefetch={false}
            className="text-deep-navy-blue-200 font-semibold py-2 md:p-2 cursor-pointer duration-150 ease-in-out hover:text-deep-navy-blue-50"
            href="/dokumenty"
          >
            Regulaminy i dokumenty
          </Link>
          <span className="hidden md:flex select-none text-deep-navy-blue-200">|</span>
          <Link
            prefetch={false}
            className="text-deep-navy-blue-200 font-semibold py-2 md:p-2 cursor-pointer duration-150 ease-in-out hover:text-deep-navy-blue-50"
            href="/polityka-prywatnosci"
          >
            Polityka prywatności
          </Link>
          <CookieSettings />
          {/*<span className="hidden md:flex select-none text-deep-navy-blue-200">|</span>*/}
          {/*<Link*/}
          {/*  className="text-deep-navy-blue-200 font-semibold py-2 md:p-2 cursor-pointer duration-150 ease-in-out hover:text-deep-navy-blue-50"*/}
          {/*  href="/cookies"*/}
          {/*>*/}
          {/*  Cookies*/}
          {/*</Link>*/}
        </div>
      </div>
    </footer>
  );
}

export default Footer;
