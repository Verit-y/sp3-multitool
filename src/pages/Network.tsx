import { useEffect, useState } from "react";
import { Loader2, Wifi, Radar, Network as NetIcon, Globe2, Calculator } from "lucide-react";
import {
  api,
  type NetworkInterface,
  type PingResult,
  type DnsRecord,
  type PortResult,
  type WifiNetwork,
  type SubnetInfo,
  type TracerouteHop,
} from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Tabs } from "../components/ui/Tabs";
import { useAppStore } from "../stores/useAppStore";

type Tool = "status" | "ping" | "trace" | "dns" | "ports" | "wifi" | "subnet";

const COMMON_PORTS = [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3306, 3389, 5432, 6379, 8080];

export function Network() {
  const [tool, setTool] = useState<Tool>("status");
  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">Netzwerk-Tools</h1>
        <p className="text-sm text-[var(--text-secondary)]">Diagnose, Scanner & Rechner.</p>
      </div>
      <Tabs
        tabs={[
          { id: "status", label: "Status" },
          { id: "ping", label: "Ping" },
          { id: "trace", label: "Traceroute" },
          { id: "dns", label: "DNS" },
          { id: "ports", label: "Ports" },
          { id: "wifi", label: "WiFi" },
          { id: "subnet", label: "Subnet" },
        ]}
        active={tool}
        onChange={setTool}
      />
      {tool === "status" && <Status />}
      {tool === "ping" && <Ping />}
      {tool === "trace" && <Trace />}
      {tool === "dns" && <Dns />}
      {tool === "ports" && <Ports ports={COMMON_PORTS} />}
      {tool === "wifi" && <WifiScan />}
      {tool === "subnet" && <Subnet />}
    </div>
  );
}

function useErr() {
  const pushToast = useAppStore((s) => s.pushToast);
  return (e: unknown) => pushToast(String(e), "error");
}

function Status() {
  const [ifaces, setIfaces] = useState<NetworkInterface[]>([]);
  const err = useErr();
  useEffect(() => {
    api.getNetworkInterfaces().then(setIfaces).catch(err);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {ifaces.map((i) => (
        <GlassCard key={i.name}>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium">
              <NetIcon size={16} className="text-accent-light" /> {i.name}
            </span>
            <Badge tone={i.up ? "success" : "neutral"}>{i.up ? "up" : "down"}</Badge>
          </div>
          <Field label="MAC" value={i.mac || "—"} mono />
          <Field label="IPv4" value={i.ipv4.join(", ") || "—"} mono />
          <Field label="IPv6" value={i.ipv6.join(", ") || "—"} mono />
        </GlassCard>
      ))}
    </div>
  );
}

function Ping() {
  const [target, setTarget] = useState("1.1.1.1");
  const [res, setRes] = useState<PingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setRes(await api.pingHost(target, 5));
    } catch (e) {
      err(e);
      setRes([]);
    } finally {
      setLoading(false);
    }
  };
  const avg = res.length ? (res.reduce((a, r) => a + r.timeMs, 0) / res.length).toFixed(1) : "—";
  return (
    <ToolRunner target={target} setTarget={setTarget} onRun={run} loading={loading} placeholder="Host / IP">
      {res.length > 0 && (
        <GlassCard>
          <div className="mb-2 text-sm">Durchschnitt: <span className="text-accent-light">{avg} ms</span></div>
          <div className="space-y-1">
            {res.map((r) => (
              <div key={r.seq} className="flex items-center gap-2 font-mono text-xs">
                <span className="w-8 text-[var(--text-tertiary)]">#{r.seq}</span>
                <div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(200, r.timeMs) + 10}px` }} />
                <span className="text-[var(--text-secondary)]">{r.timeMs} ms</span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </ToolRunner>
  );
}

function Trace() {
  const [target, setTarget] = useState("cloudflare.com");
  const [hops, setHops] = useState<TracerouteHop[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setHops(await api.traceroute(target));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolRunner target={target} setTarget={setTarget} onRun={run} loading={loading} placeholder="Host">
      {hops.length > 0 && (
        <GlassCard>
          <table className="w-full text-left text-xs">
            <thead className="text-[var(--text-tertiary)]">
              <tr>
                <th className="pb-1">Hop</th>
                <th className="pb-1">Host</th>
                <th className="pb-1">Zeit</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {hops.map((h) => (
                <tr key={h.hop}>
                  <td className="py-0.5 text-[var(--text-tertiary)]">{h.hop}</td>
                  <td className="text-[var(--text-primary)]">{h.host}</td>
                  <td className="text-[var(--text-secondary)]">{h.timeMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}
    </ToolRunner>
  );
}

function Dns() {
  const [domain, setDomain] = useState("example.com");
  const [type, setType] = useState("A");
  const [recs, setRecs] = useState<DnsRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setRecs(await api.dnsLookup(domain, type));
    } catch (e) {
      err(e);
      setRecs([]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="Domain"
          className="min-w-[220px] flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none focus:border-[var(--border-glass-hover)]"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none"
        >
          {["A", "AAAA", "MX", "NS", "TXT", "CNAME", "SOA"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Globe2 size={14} />} Lookup
        </Button>
      </div>
      {recs.length > 0 && (
        <GlassCard>
          <div className="space-y-1 font-mono text-xs">
            {recs.map((r, i) => (
              <div key={i} className="selectable break-all text-[var(--text-secondary)]">
                <Badge tone="accent">{r.recordType}</Badge> <span className="ml-2">{r.value}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Ports({ ports }: { ports: number[] }) {
  const [target, setTarget] = useState("127.0.0.1");
  const [res, setRes] = useState<PortResult[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setRes(await api.portScan(target, ports));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <ToolRunner target={target} setTarget={setTarget} onRun={run} loading={loading} placeholder="Host / IP" icon={<Radar size={14} />}>
      {res.length > 0 && (
        <GlassCard>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {res.map((p) => (
              <div
                key={p.port}
                className="flex items-center justify-between rounded-lg bg-[var(--bg-secondary)] px-3 py-2 text-xs"
              >
                <span className="font-mono">
                  {p.port} <span className="text-[var(--text-tertiary)]">{p.service}</span>
                </span>
                <Badge tone={p.open ? "success" : "neutral"}>{p.open ? "offen" : "zu"}</Badge>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </ToolRunner>
  );
}

function WifiScan() {
  const [nets, setNets] = useState<WifiNetwork[]>([]);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setNets(await api.wifiScan());
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <Button onClick={run} disabled={loading}>
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />} Netzwerke scannen
      </Button>
      {nets.length > 0 && (
        <GlassCard>
          <div className="space-y-1">
            {nets.map((n, i) => (
              <div key={i} className="flex items-center justify-between border-b border-[var(--border-glass)] py-1.5 text-sm last:border-0">
                <span className="font-medium">{n.ssid || "<versteckt>"}</span>
                <span className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span>CH {n.channel}</span>
                  <span>{n.security || "offen"}</span>
                  <Badge tone={Number(n.signal) > 60 ? "success" : Number(n.signal) > 35 ? "warning" : "neutral"}>
                    {n.signal}%
                  </Badge>
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Subnet() {
  const [ip, setIp] = useState("192.168.1.10");
  const [mask, setMask] = useState("24");
  const [info, setInfo] = useState<SubnetInfo | null>(null);
  const err = useErr();
  const run = async () => {
    try {
      setInfo(await api.subnetCalc(ip, mask));
    } catch (e) {
      err(e);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="IP"
          className="min-w-[160px] flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none" />
        <input value={mask} onChange={(e) => setMask(e.target.value)} placeholder="CIDR oder Maske"
          className="w-40 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none" />
        <Button onClick={run}><Calculator size={14} /> Berechnen</Button>
      </div>
      {info && (
        <GlassCard>
          <Field label="Netzwerk" value={info.network} mono />
          <Field label="Broadcast" value={info.broadcast} mono />
          <Field label="Erste Host-IP" value={info.firstHost} mono />
          <Field label="Letzte Host-IP" value={info.lastHost} mono />
          <Field label="Nutzbare Hosts" value={String(info.numHosts)} mono />
          <Field label="Netzmaske" value={`${info.netmask} (/${info.cidr})`} mono />
        </GlassCard>
      )}
    </div>
  );
}

/* ---- small shared bits ---- */
function ToolRunner({
  target,
  setTarget,
  onRun,
  loading,
  placeholder,
  icon,
  children,
}: {
  target: string;
  setTarget: (v: string) => void;
  onRun: () => void;
  loading: boolean;
  placeholder: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onRun()}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none focus:border-[var(--border-glass-hover)]"
        />
        <Button onClick={onRun} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : icon ?? <Radar size={14} />} Start
        </Button>
      </div>
      {children}
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-0.5 text-sm">
      <span className="text-[var(--text-tertiary)]">{label}</span>
      <span className={`selectable text-right text-[var(--text-primary)] ${mono ? "font-mono text-xs" : ""}`}>
        {value}
      </span>
    </div>
  );
}
