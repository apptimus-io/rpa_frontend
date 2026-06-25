"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  ClipboardList,
  FileSearch,
  FileText,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LucideIcon,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users
} from "lucide-react";
import { EscalationRealtimeBadge } from "@/components/layout/escalation-realtime-badge";
import type { Permission } from "@/types/domain";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  badge?: "escalations" | "notifications";
};

type NavModule = {
  label: string;
  shortLabel: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  items: NavItem[];
};

const navModules: NavModule[] = [
  {
    label: "Dashboard",
    shortLabel: "Home",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard:view",
    items: [{ label: "Command center", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:view" }]
  },
  {
    label: "Submissions",
    shortLabel: "Submit",
    href: "/submissions",
    icon: ClipboardList,
    permission: "submissions:view",
    items: [
      { label: "Submission inventory", href: "/submissions", icon: ClipboardList, permission: "submissions:view" },
      { label: "New submission", href: "/submissions/new", icon: FileText, permission: "submissions:create" }
    ]
  },
  {
    label: "Records",
    shortLabel: "Records",
    href: "/customers",
    icon: Users,
    permission: "submissions:view",
    items: [
      { label: "Records", href: "/customers", icon: Users, permission: "submissions:view" },
      { label: "Verify records", href: "/customers/verification", icon: FileSearch, permission: "submissions:view" },
      { label: "Templates", href: "/customers/templates", icon: SlidersHorizontal, permission: "submissions:view" },
      { label: "Type config", href: "/customers/type-config", icon: Settings, permission: "submissions:view" }
    ]
  },
  {
    label: "Automation",
    shortLabel: "Browser Agent",
    href: "/jobs",
    icon: Gauge,
    permission: "dashboard:view",
    items: [
      { label: "Jobs", href: "/jobs", icon: Gauge, permission: "dashboard:view" },
      { label: "Portals", href: "/portals", icon: KeyRound, permission: "portals:view" },
      { label: "Templates", href: "/agent/templates", icon: SlidersHorizontal, permission: "portals:view" },
      { label: "Escalations", href: "/escalations", icon: Activity, permission: "escalations:view", badge: "escalations" },
      { label: "Agent activity", href: "/agent", icon: Gauge, permission: "audit:view" }
    ]
  },
  {
    label: "Governance",
    shortLabel: "Admin",
    href: "/audit",
    icon: ShieldCheck,
    permission: "audit:view",
    items: [
      { label: "Audit", href: "/audit", icon: ShieldCheck, permission: "audit:view" },
      { label: "Notifications", href: "/notifications", icon: Bell, permission: "notifications:view", badge: "notifications" },
      { label: "Users", href: "/users", icon: Users, permission: "users:manage" },
      { label: "Settings", href: "/settings", icon: Settings, permission: "settings:manage" }
    ]
  }
];

function canView(permissions: Permission[], permission: Permission) {
  return permissions.includes(permission);
}

function isPathActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pickActiveModule(modules: NavModule[], pathname: string) {
  const exactItemModule = modules.find((module) => module.items.some((item) => isPathActive(pathname, item.href)));
  return exactItemModule ?? modules[0];
}

export function AppNavigation({
  permissions,
  unreadCount,
  pendingEscalations
}: {
  permissions: Permission[];
  unreadCount: number;
  pendingEscalations: number;
}) {
  const pathname = usePathname();
  const visibleModules = navModules
    .map((module) => ({
      ...module,
      items: module.items.filter((item) => canView(permissions, item.permission))
    }))
    .filter((module) => module.items.length > 0);
  const activeModule = pickActiveModule(visibleModules, pathname);

  if (!activeModule) {
    return null;
  }

  return (
    <>
      <aside className="icon-rail" aria-label="Main modules">
        <Link className="brand-mark" href="/dashboard" aria-label="BrokerFlow AI dashboard">
          BF
        </Link>
        <nav className="rail-nav" aria-label="Main navigation">
          {visibleModules.map((module) => (
            <Link
              className={`rail-link ${module.label === activeModule.label ? "active" : ""}`}
              href={module.href}
              key={module.href}
              title={module.label}
            >
              <module.icon size={20} strokeWidth={1.9} />
              <span>{module.shortLabel}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <aside className="sidebar" aria-label={`${activeModule.label} navigation`}>
        <div className="sidebar-header">
          <div className="sidebar-kicker">BrokerFlow AI</div>
          <h2 className="sidebar-title">{activeModule.label}</h2>
        </div>
        <nav className="subnav" aria-label={`${activeModule.label} pages`}>
          {activeModule.items.map((item) => (
            <Link className={`subnav-link ${isPathActive(pathname, item.href) ? "active" : ""}`} href={item.href} key={item.href}>
              <item.icon size={17} strokeWidth={1.9} />
              <span>{item.label}</span>
              {item.badge === "escalations" ? <EscalationRealtimeBadge initialCount={pendingEscalations} /> : null}
              {item.badge === "notifications" && unreadCount > 0 ? <span className="badge warning">{unreadCount}</span> : null}
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}
