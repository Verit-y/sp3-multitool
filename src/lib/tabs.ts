import { lazy, type ComponentType } from "react";
import {
  Home,
  Store,
  Package,
  Settings,
  Globe,
  Search,
  Wrench,
  FolderOpen,
  Palette,
  KeyRound,
  Fingerprint,
  QrCode,
  Binary,
  ShieldCheck,
  ScrollText,
  HardDrive,
  Usb,
  Clock,
  FileJson,
  StickyNote,
  Gauge,
  Flame,
  Power,
  Network as NetIcon,
  ListTree,
  FileCode2,
  type LucideIcon,
} from "lucide-react";

/** Build-time target OS — the excluded OS's tabs never enter this bundle. */
export const TARGET_OS: "linux" | "windows" = __TARGET_OS__;

export type TabOs = "linux" | "windows" | "both";

export interface TabDef {
  id: string;
  path: string;
  label: string;
  group: string;
  icon: LucideIcon;
  os: TabOs;
  component: ComponentType;
}

// Lazy imports so excluded-OS pages are code-split out of the bundle.
const p = {
  Home: lazy(() => import("../pages/Home").then((m) => ({ default: m.Home }))),
  Store: lazy(() => import("../pages/Store").then((m) => ({ default: m.Store }))),
  Packages: lazy(() => import("../pages/Packages").then((m) => ({ default: m.Packages }))),
  Settings: lazy(() => import("../pages/Settings").then((m) => ({ default: m.Settings }))),
  Network: lazy(() => import("../pages/Network").then((m) => ({ default: m.Network }))),
  Osint: lazy(() => import("../pages/Osint").then((m) => ({ default: m.Osint }))),
  Tools: lazy(() => import("../pages/Tools").then((m) => ({ default: m.Tools }))),
  Files: lazy(() => import("../pages/Files").then((m) => ({ default: m.Files }))),
  Appearance: lazy(() => import("../pages/Appearance").then((m) => ({ default: m.Appearance }))),
  Password: lazy(() => import("../pages/tools/Password").then((m) => ({ default: m.Password }))),
  Uuid: lazy(() => import("../pages/tools/Uuid").then((m) => ({ default: m.Uuid }))),
  Qr: lazy(() => import("../pages/tools/Qr").then((m) => ({ default: m.Qr }))),
  Encoder: lazy(() => import("../pages/tools/Encoder").then((m) => ({ default: m.Encoder }))),
  Ssl: lazy(() => import("../pages/tools/Ssl").then((m) => ({ default: m.Ssl }))),
  Whois: lazy(() => import("../pages/tools/Whois").then((m) => ({ default: m.Whois }))),
  Hosts: lazy(() => import("../pages/tools/Hosts").then((m) => ({ default: m.Hosts }))),
  Usb: lazy(() => import("../pages/tools/UsbDevices").then((m) => ({ default: m.UsbDevices }))),
  Crontab: lazy(() => import("../pages/tools/Crontab").then((m) => ({ default: m.Crontab }))),
  Disk: lazy(() => import("../pages/tools/DiskAnalyzer").then((m) => ({ default: m.DiskAnalyzer }))),
  Smart: lazy(() => import("../pages/tools/Smart").then((m) => ({ default: m.Smart }))),
  Logs: lazy(() => import("../pages/tools/Logs").then((m) => ({ default: m.Logs }))),
  Firewall: lazy(() => import("../pages/tools/Firewall").then((m) => ({ default: m.Firewall }))),
  Wol: lazy(() => import("../pages/tools/Wol").then((m) => ({ default: m.Wol }))),
  JsonFmt: lazy(() => import("../pages/tools/JsonFormatter").then((m) => ({ default: m.JsonFormatter }))),
  Notes: lazy(() => import("../pages/tools/Notes").then((m) => ({ default: m.Notes }))),
  Bandwidth: lazy(() => import("../pages/tools/Bandwidth").then((m) => ({ default: m.Bandwidth }))),
};

const all: TabDef[] = [
  { id: "home", path: "/", label: "Home", group: "Übersicht", icon: Home, os: "both", component: p.Home },
  { id: "store", path: "/store", label: "App Store", group: "Pakete", icon: Store, os: "both", component: p.Store },
  { id: "packages", path: "/packages", label: "Paketmanager", group: "Pakete", icon: Package, os: "both", component: p.Packages },
  { id: "settings", path: "/settings", label: "System", group: "System", icon: Settings, os: "both", component: p.Settings },
  { id: "tools", path: "/tools", label: "Prozesse", group: "System", icon: Wrench, os: "both", component: p.Tools },
  { id: "hosts", path: "/hosts", label: "Hosts-Editor", group: "System", icon: FileCode2, os: "both", component: p.Hosts },
  { id: "usb", path: "/usb", label: "USB-Geräte", group: "System", icon: Usb, os: "linux", component: p.Usb },
  { id: "crontab", path: "/crontab", label: "Crontab", group: "System", icon: Clock, os: "linux", component: p.Crontab },
  { id: "disk", path: "/disk", label: "Disk-Analyzer", group: "System", icon: HardDrive, os: "both", component: p.Disk },
  { id: "smart", path: "/smart", label: "SMART", group: "System", icon: Gauge, os: "linux", component: p.Smart },
  { id: "logs", path: "/logs", label: "Log-Viewer", group: "System", icon: ScrollText, os: "linux", component: p.Logs },
  { id: "network", path: "/network", label: "Netzwerk", group: "Netzwerk", icon: Globe, os: "both", component: p.Network },
  { id: "bandwidth", path: "/bandwidth", label: "Bandbreite", group: "Netzwerk", icon: NetIcon, os: "both", component: p.Bandwidth },
  { id: "firewall", path: "/firewall", label: "Firewall", group: "Netzwerk", icon: Flame, os: "both", component: p.Firewall },
  { id: "wol", path: "/wol", label: "Wake-on-LAN", group: "Netzwerk", icon: Power, os: "both", component: p.Wol },
  { id: "osint", path: "/osint", label: "OSINT", group: "Security", icon: Search, os: "both", component: p.Osint },
  { id: "whois", path: "/whois", label: "Whois", group: "Security", icon: ListTree, os: "both", component: p.Whois },
  { id: "ssl", path: "/ssl", label: "SSL-Check", group: "Security", icon: ShieldCheck, os: "both", component: p.Ssl },
  { id: "password", path: "/password", label: "Passwort-Gen", group: "Security", icon: KeyRound, os: "both", component: p.Password },
  { id: "uuid", path: "/uuid", label: "UUID-Gen", group: "Security", icon: Fingerprint, os: "both", component: p.Uuid },
  { id: "qr", path: "/qr", label: "QR-Code", group: "Security", icon: QrCode, os: "both", component: p.Qr },
  { id: "encoder", path: "/encoder", label: "Encoder", group: "Security", icon: Binary, os: "both", component: p.Encoder },
  { id: "json", path: "/json", label: "JSON-Formatter", group: "Produktivität", icon: FileJson, os: "both", component: p.JsonFmt },
  { id: "notes", path: "/notes", label: "Notizen", group: "Produktivität", icon: StickyNote, os: "both", component: p.Notes },
  { id: "files", path: "/files", label: "Datei-Tools", group: "Produktivität", icon: FolderOpen, os: "both", component: p.Files },
  { id: "appearance", path: "/appearance", label: "Themes", group: "Aussehen", icon: Palette, os: "linux", component: p.Appearance },
];

/** Tabs visible in this build (current OS + cross-platform). */
export const tabs: TabDef[] = all.filter((t) => t.os === "both" || t.os === TARGET_OS);

export const groupOrder = ["Übersicht", "Pakete", "System", "Netzwerk", "Security", "Produktivität", "Aussehen"];
