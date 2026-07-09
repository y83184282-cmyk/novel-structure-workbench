"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  GitCompareArrows,
  Lightbulb,
  Network,
  Settings,
  UserRound
} from "lucide-react";

const navItems = [
  { label: "灵感箱", href: "/ideas", icon: Lightbulb },
  { label: "大纲", href: "/outlines", icon: BookOpenText },
  { label: "角色", href: "/characters", icon: UserRound },
  { label: "伏笔", href: "/foreshadowing", icon: Network },
  { label: "版本对比", href: "/versions", icon: GitCompareArrows },
  { label: "设置", href: "/settings", icon: Settings }
];

export function WorkbenchNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition ${
              active ? "bg-white text-accent shadow-sm" : "text-slate-700 hover:bg-white/70"
            }`}
          >
            <item.icon size={17} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
