import {
  Bell,
  Bug,
  Building2,
  CircleHelp,
  Clock3,
  FileText,
  Handshake,
  History,
  Images,
  Info,
  KeyRound,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Link2,
  List,
  LockKeyhole,
  MessageSquare,
  MessagesSquare,
  Newspaper,
  Palette,
  Power,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Timer,
  Users,
  Warehouse,
} from "lucide-react";
import { FEATURES } from "@/lib/features";

// The side menu, in the prototype's order (prototype/dashboard/js/shell.js). `group` -> messages
// nav.groups.<group> (none: no heading), `key` -> messages nav.items.<key>
// `permission` -> hidden unless the signed-in user has it (see useAuth().can)
// `superAdmin` -> only the super admin role sees it
// `feature` -> hidden unless the project has it (lib/features)
// `badge` -> a count next to it (see the sidebar)
// `soon` -> not built yet: the page is components/layout/coming-soon.js (BUILD-PLAN.md phase 3)
export const NAV_GROUPS = [
  {
    group: null,
    items: [{ key: "overview", href: "/dashboard", icon: LayoutGrid }],
  },
  {
    // What visitors send in
    group: "requests",
    items: [
      { key: "inquiries", href: "/inquiries", icon: MessageSquare, permission: "members.view", badge: "inquiries", soon: true },
      { key: "chat", href: "/chat", icon: MessagesSquare, permission: "members.view", badge: "chat", soon: true },
      { key: "members", href: "/members", icon: Users, permission: "members.view", feature: "appUsers" },
    ],
  },
  {
    // What tam.com.qa shows, edited by the team
    group: "websiteContent",
    items: [
      { key: "listings", href: "/website/listings", icon: Building2, permission: "website.content" },
      { key: "properties", href: "/properties", icon: Warehouse, permission: "properties.view" },
      { key: "aboutGroup", href: "/about-group", icon: Info, permission: "website.content", soon: true },
      { key: "groupCompanies", href: "/group-companies", icon: Layers, permission: "website.content", soon: true },
      { key: "fieldsOfWork", href: "/fields-of-work", icon: Palette, permission: "website.content", soon: true },
      { key: "articles", href: "/articles", icon: Newspaper, permission: "website.content", soon: true },
      { key: "partners", href: "/partners", icon: Handshake, permission: "website.content", soon: true },
      { key: "photosVideos", href: "/photos-videos", icon: Images, permission: "website.content", soon: true },
      { key: "companyProfiles", href: "/company-profiles", icon: FileText, permission: "website.content", soon: true },
    ],
  },
  {
    group: "library",
    items: [
      { key: "savedGallery", href: "/saved-gallery", icon: Images, permission: "website.content", soon: true },
      { key: "dropdownLists", href: "/dropdown-lists", icon: List, permission: "settings.manage", soon: true },
    ],
  },
  {
    group: "settings",
    items: [
      { key: "contactHours", href: "/contact-hours", icon: Clock3, permission: "website.content", soon: true },
      { key: "linkControl", href: "/link-control", icon: Link2, permission: "website.content", soon: true },
      { key: "generalSettings", href: "/general-settings", icon: SlidersHorizontal, permission: "settings.manage", soon: true },
      // Admin team (phase 3 puts Roles and Permissions on the same page)
      { key: "admins", href: "/admins", icon: ShieldCheck, permission: "users.view" },
      { key: "roles", href: "/roles", icon: KeyRound, permission: "roles.view" },
      { key: "permissions", href: "/permissions", icon: LockKeyhole, permission: "roles.view" },
      { key: "auditLog", href: "/audit-log", icon: History, permission: "auditLog.view" },
    ],
  },
  {
    // The base's own pages that the prototype doesn't show
    group: "system",
    items: [
      { key: "notifications", href: "/notifications", icon: Bell, permission: "notifications.send", feature: "pushNotifications" },
      { key: "support", href: "/support", icon: LifeBuoy, permission: "support.manage", feature: "appUsers" },
      { key: "legal", href: "/legal", icon: CircleHelp, permission: "support.manage", feature: "appUsers" },
      { key: "appVersions", href: "/app-versions", icon: Smartphone, superAdmin: true, feature: "appVersions" },
      { key: "maintenance", href: "/maintenance", icon: Power, superAdmin: true, feature: "appUsers" },
      { key: "jobs", href: "/jobs", icon: Timer, superAdmin: true },
      { key: "settings", href: "/settings", icon: Settings, permission: "settings.view" },
      { key: "errorLogs", href: "/error-logs", icon: Bug, permission: "errorLogs.view" },
    ],
  },
].map((g) => ({ ...g, items: g.items.filter((item) => !item.feature || FEATURES[item.feature]) }));

// Pages that aren't in the side menu but still get a top bar title (messages nav.titles.<key>)
const OTHER_ROUTES = [{ key: "accountSecurity", href: "/account/security", group: "account" }];

const ALL_ROUTES = [...NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.group }))), ...OTHER_ROUTES];

/** The menu entry for a path (with its `group`), or undefined. */
export function findRoute(pathname) {
  return ALL_ROUTES.find((r) => pathname === r.href || pathname.startsWith(`${r.href}/`));
}

/** The pages that aren't built yet, for their placeholder routes. */
export const SOON_KEYS = Object.fromEntries(ALL_ROUTES.filter((r) => r.soon).map((r) => [r.href.slice(1), r]));
