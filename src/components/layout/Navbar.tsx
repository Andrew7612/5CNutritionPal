"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/menu", label: "Menu", icon: "🍽" },
  { href: "/history", label: "History", icon: "📅" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 sm:relative sm:border-t-0 sm:border-b">
      <div className="max-w-2xl mx-auto flex justify-around sm:justify-center sm:gap-8">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center py-2 px-3 text-xs sm:text-sm transition-colors ${
                active
                  ? "text-primary font-semibold"
                  : "text-text-muted hover:text-text"
              }`}
            >
              <span className="text-lg sm:text-base">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
