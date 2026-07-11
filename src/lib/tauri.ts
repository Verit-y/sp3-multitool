import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

/* ---- Backend types (mirror the Rust serde structs) -------------------- */
export interface SystemInfo {
  hostname: string;
  osName: string;
  kernel: string;
  desktopEnv: string;
  shell: string;
  username: string;
  uptimeSecs: number;
}

export interface CpuInfo {
  brand: string;
  cores: number;
  frequencyMhz: number;
}
export interface RamInfo {
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
}
export interface DiskInfo {
  name: string;
  mountPoint: string;
  totalBytes: number;
  usedBytes: number;
  fileSystem: string;
}
export interface GpuInfo {
  name: string;
  driver: string;
}
export interface HardwareInfo {
  cpu: CpuInfo;
  ram: RamInfo;
  gpus: GpuInfo[];
  disks: DiskInfo[];
}
export interface BandwidthStats {
  interface: string;
  rxBytes: number;
  txBytes: number;
}

export type PackageSource = "pacman" | "aur" | "flatpak";

export interface Package {
  name: string;
  version: string;
  description: string;
  source: PackageSource;
  installed: boolean;
  appId: string | null;
}
export interface InstalledPackage {
  name: string;
  version: string;
  sizeBytes: number;
  source: PackageSource;
}
export interface UpdateInfo {
  name: string;
  currentVersion: string;
  newVersion: string;
  source: PackageSource;
}

/* ---- Network types ---------------------------------------------------- */
export interface NetworkInterface {
  name: string;
  ipv4: string[];
  ipv6: string[];
  mac: string;
  up: boolean;
}
export interface PingResult {
  seq: number;
  timeMs: number;
}
export interface TracerouteHop {
  hop: number;
  host: string;
  timeMs: string;
}
export interface DnsRecord {
  recordType: string;
  value: string;
}
export interface PortResult {
  port: number;
  open: boolean;
  service: string;
}
export interface WifiNetwork {
  ssid: string;
  signal: string;
  security: string;
  channel: string;
}
export interface SubnetInfo {
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  numHosts: number;
  cidr: number;
  netmask: string;
}

/* ---- OSINT types ------------------------------------------------------ */
export interface HashResults {
  md5: string;
  sha1: string;
  sha256: string;
  sha512: string;
  blake2b: string;
  blake3: string;
}
export interface JwtParts {
  header: string;
  payload: string;
  signature: string;
}
export interface IpInfo {
  ip: string;
  country: string;
  region: string;
  city: string;
  isp: string;
  org: string;
  asName: string;
  lat: number;
  lon: number;
  reverse: string;
}
export interface HeaderCheck {
  name: string;
  value: string | null;
  present: boolean;
}
export interface HeaderAnalysis {
  status: number;
  security: HeaderCheck[];
  all: [string, string][];
}

/* ---- Settings / process / files types --------------------------------- */
export interface ThemeInfo {
  name: string;
  path: string;
}
export interface SystemdUnit {
  name: string;
  load: string;
  active: string;
  sub: string;
  description: string;
}
export interface KernelInfo {
  current: string;
  installed: string[];
  governor: string;
}
export interface ProcessInfo {
  pid: number;
  name: string;
  cpu: number;
  memoryBytes: number;
  status: string;
  command: string;
}
export interface EnvVar {
  key: string;
  value: string;
}
export interface FileHashes {
  md5: string;
  sha1: string;
  sha256: string;
  blake3: string;
  sizeBytes: number;
}
export interface InstallerInfo {
  kind: string;
  filename: string;
  description: string;
  installable: boolean;
}

/* ---- Typed command wrappers ------------------------------------------ */
export const api = {
  getSystemInfo: () => invoke<SystemInfo>("get_system_info"),
  getHardwareInfo: () => invoke<HardwareInfo>("get_hardware_info"),
  getBandwidthStats: () => invoke<BandwidthStats[]>("get_bandwidth_stats"),

  availableSources: () => invoke<PackageSource[]>("available_sources"),
  searchPackages: (query: string, source: PackageSource) =>
    invoke<Package[]>("search_packages", { query, source }),
  installPackage: (name: string, source: PackageSource) =>
    invoke<number>("install_package", { name, source }),
  removePackage: (name: string, source: PackageSource) =>
    invoke<number>("remove_package", { name, source }),
  listInstalledPackages: () => invoke<InstalledPackage[]>("list_installed_packages"),
  getUpdatesAvailable: () => invoke<UpdateInfo[]>("get_updates_available"),
  runQuickAction: (action: string) => invoke<number>("run_quick_action", { action }),

  // Network
  getNetworkInterfaces: () => invoke<NetworkInterface[]>("get_network_interfaces"),
  pingHost: (target: string, count: number) => invoke<PingResult[]>("ping_host", { target, count }),
  traceroute: (target: string) => invoke<TracerouteHop[]>("traceroute", { target }),
  dnsLookup: (domain: string, recordType: string) =>
    invoke<DnsRecord[]>("dns_lookup", { domain, recordType }),
  portScan: (target: string, ports: number[]) => invoke<PortResult[]>("port_scan", { target, ports }),
  wifiScan: () => invoke<WifiNetwork[]>("wifi_scan"),
  subnetCalc: (ip: string, mask: string) => invoke<SubnetInfo>("subnet_calc", { ip, mask }),

  // OSINT
  generateHashes: (input: string) => invoke<HashResults>("generate_hashes", { input }),
  identifyHash: (hash: string) => invoke<string[]>("identify_hash", { hash }),
  base64Transform: (input: string, encode: boolean) =>
    invoke<string>("base64_transform", { input, encode }),
  urlTransform: (input: string, encode: boolean) => invoke<string>("url_transform", { input, encode }),
  decodeJwt: (token: string) => invoke<JwtParts>("decode_jwt", { token }),
  ipLookup: (ip: string) => invoke<IpInfo>("ip_lookup", { ip }),
  getPublicIp: () => invoke<IpInfo>("get_public_ip"),
  checkSecurityHeaders: (url: string) => invoke<HeaderAnalysis>("check_security_headers", { url }),
  macLookup: (mac: string) => invoke<string>("mac_lookup", { mac }),

  // Settings
  getGsettings: (schema: string, key: string) => invoke<string>("get_gsettings", { schema, key }),
  setGsettings: (schema: string, key: string, value: string) =>
    invoke<void>("set_gsettings", { schema, key, value }),
  listThemes: (themeType: string) => invoke<ThemeInfo[]>("list_themes", { themeType }),
  getSystemdUnits: () => invoke<SystemdUnit[]>("get_systemd_units"),
  controlSystemd: (unit: string, action: string) =>
    invoke<number>("control_systemd", { unit, action }),
  getSysctl: (key: string) => invoke<string>("get_sysctl", { key }),
  setSysctl: (key: string, value: string) => invoke<number>("set_sysctl", { key, value }),
  getKernelInfo: () => invoke<KernelInfo>("get_kernel_info"),

  // Processes
  listProcesses: () => invoke<ProcessInfo[]>("list_processes"),
  killProcess: (pid: number, force: boolean) => invoke<void>("kill_process", { pid, force }),
  listEnvVars: () => invoke<EnvVar[]>("list_env_vars"),

  // Files
  hashFile: (path: string) => invoke<FileHashes>("hash_file", { path }),
  getPermissions: (path: string) => invoke<number>("get_permissions", { path }),
  setPermissions: (path: string, mode: number) => invoke<void>("set_permissions", { path, mode }),
  detectInstaller: (path: string) => invoke<InstallerInfo>("detect_installer", { path }),
  installFile: (path: string) => invoke<number>("install_file", { path }),

  // OSINT extras
  whoisLookup: (target: string) => invoke<string>("whois_lookup", { target }),
  sslCertCheck: (host: string) => invoke<SslInfo>("ssl_cert_check", { host }),
  generatePassword: (length: number, symbols: boolean, digits: boolean) =>
    invoke<string>("generate_password", { length, symbols, digits }),
  generateUuid: (count: number) => invoke<string[]>("generate_uuid", { count }),
  generateQr: (text: string) => invoke<string>("generate_qr", { text }),
  encoderTransform: (input: string, op: string) => invoke<string>("encoder_transform", { input, op }),
  analyzeUserAgent: (ua: string) => invoke<UserAgentInfo>("analyze_user_agent", { ua }),
  wakeOnLan: (mac: string) => invoke<void>("wake_on_lan", { mac }),

  // Productivity / system extras
  readHosts: () => invoke<string>("read_hosts"),
  writeHosts: (content: string) => invoke<number>("write_hosts", { content }),
  listUsbDevices: () => invoke<UsbDevice[]>("list_usb_devices"),
  readCrontab: () => invoke<string>("read_crontab"),
  writeCrontab: (content: string) => invoke<void>("write_crontab", { content }),
  listAutostart: () => invoke<AutostartEntry[]>("list_autostart"),
  diskUsage: (path: string) => invoke<DiskEntry[]>("disk_usage", { path }),
  smartHealth: (device: string) => invoke<string>("smart_health", { device }),
  readLog: (unit: string, lines: number) => invoke<string>("read_log", { unit, lines }),
  firewallStatus: () => invoke<string>("firewall_status"),
  formatJson: (input: string) => invoke<string>("format_json", { input }),
  explainCron: (expr: string) => invoke<string>("explain_cron", { expr }),
  saveNote: (content: string) => invoke<void>("save_note", { content }),
  loadNote: () => invoke<string>("load_note"),
};

export interface SslInfo {
  subject: string;
  issuer: string;
  notBefore: string;
  notAfter: string;
}
export interface UserAgentInfo {
  browser: string;
  os: string;
  device: string;
}
export interface UsbDevice {
  bus: string;
  device: string;
  id: string;
  name: string;
}
export interface AutostartEntry {
  name: string;
  exec: string;
  path: string;
}
export interface DiskEntry {
  path: string;
  sizeBytes: number;
}
export interface SystemStats {
  cpuPercent: number;
  ramPercent: number;
  uptimeSecs: number;
  netUp: number;
  netDown: number;
}

/** Subscribe to the pushed system-stats stream (emitted every 2s by the backend). */
export function onSystemStats(cb: (s: SystemStats) => void): Promise<UnlistenFn> {
  return listen<SystemStats>("system-stats", (e) => cb(e.payload));
}

/** Subscribe to streamed command output lines. Returns an unlisten fn. */
export function onCommandOutput(cb: (line: string) => void): Promise<UnlistenFn> {
  return listen<string>("command-output", (e) => cb(e.payload));
}
