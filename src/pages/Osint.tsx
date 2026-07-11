import { useState } from "react";
import { Loader2, Copy, Hash, FileDigit, Braces, Globe, ShieldCheck } from "lucide-react";
import { api, type HashResults, type JwtParts, type IpInfo, type HeaderAnalysis } from "../lib/tauri";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Tabs } from "../components/ui/Tabs";
import { useAppStore } from "../stores/useAppStore";

type Tool = "hash" | "hashid" | "base64" | "url" | "jwt" | "ip" | "headers";

export function Osint() {
  const [tool, setTool] = useState<Tool>("hash");
  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">OSINT Tools</h1>
        <p className="text-sm text-[var(--text-secondary)]">Hashing, Encoding, JWT & Lookups.</p>
      </div>
      <Tabs
        tabs={[
          { id: "hash", label: "Hashes" },
          { id: "hashid", label: "Hash-ID" },
          { id: "base64", label: "Base64" },
          { id: "url", label: "URL" },
          { id: "jwt", label: "JWT" },
          { id: "ip", label: "IP-Lookup" },
          { id: "headers", label: "Header" },
        ]}
        active={tool}
        onChange={setTool}
      />
      {tool === "hash" && <Hashes />}
      {tool === "hashid" && <HashId />}
      {tool === "base64" && <Transform kind="base64" />}
      {tool === "url" && <Transform kind="url" />}
      {tool === "jwt" && <Jwt />}
      {tool === "ip" && <IpLookup />}
      {tool === "headers" && <Headers />}
    </div>
  );
}

function useCopy() {
  const pushToast = useAppStore((s) => s.pushToast);
  return (text: string) => {
    navigator.clipboard.writeText(text);
    pushToast("Kopiert", "success");
  };
}
function useErr() {
  const pushToast = useAppStore((s) => s.pushToast);
  return (e: unknown) => pushToast(String(e), "error");
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const copy = useCopy();
  return (
    <div className="flex items-center gap-2 border-b border-[var(--border-glass)] py-1.5 last:border-0">
      <span className="w-20 shrink-0 text-xs text-[var(--text-tertiary)]">{label}</span>
      <span className="selectable min-w-0 flex-1 truncate font-mono text-xs text-[var(--text-secondary)]" title={value}>
        {value}
      </span>
      <button onClick={() => copy(value)} className="text-[var(--text-tertiary)] hover:text-accent-light">
        <Copy size={13} />
      </button>
    </div>
  );
}

function Hashes() {
  const [input, setInput] = useState("");
  const [res, setRes] = useState<HashResults | null>(null);
  const err = useErr();
  return (
    <div className="space-y-3">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Text eingeben…"
        rows={3}
        className="selectable w-full rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] p-3 font-mono text-sm outline-none focus:border-[var(--border-glass-hover)]"
      />
      <Button onClick={() => api.generateHashes(input).then(setRes).catch(err)}>
        <Hash size={14} /> Hashes berechnen
      </Button>
      {res && (
        <GlassCard>
          <CopyRow label="MD5" value={res.md5} />
          <CopyRow label="SHA-1" value={res.sha1} />
          <CopyRow label="SHA-256" value={res.sha256} />
          <CopyRow label="SHA-512" value={res.sha512} />
          <CopyRow label="BLAKE2b" value={res.blake2b} />
          <CopyRow label="BLAKE3" value={res.blake3} />
        </GlassCard>
      )}
    </div>
  );
}

function HashId() {
  const [hash, setHash] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const err = useErr();
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={hash}
          onChange={(e) => setHash(e.target.value)}
          placeholder="Hash einfügen…"
          className="selectable flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 font-mono text-sm outline-none"
        />
        <Button onClick={() => api.identifyHash(hash).then(setTypes).catch(err)}>
          <FileDigit size={14} /> Erkennen
        </Button>
      </div>
      {types.length > 0 && (
        <GlassCard>
          <div className="flex flex-wrap gap-2">
            {types.map((t) => (
              <Badge key={t} tone="accent">
                {t}
              </Badge>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Transform({ kind }: { kind: "base64" | "url" }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const err = useErr();
  const copy = useCopy();
  const run = (encode: boolean) => {
    const fn = kind === "base64" ? api.base64Transform : api.urlTransform;
    fn(input, encode).then(setOutput).catch(err);
  };
  return (
    <div className="space-y-3">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Eingabe…"
        rows={3}
        className="selectable w-full rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] p-3 font-mono text-sm outline-none"
      />
      <div className="flex gap-2">
        <Button onClick={() => run(true)}>Encode</Button>
        <Button variant="ghost" onClick={() => run(false)}>
          Decode
        </Button>
      </div>
      {output && (
        <GlassCard>
          <div className="flex items-start gap-2">
            <pre className="selectable min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs text-[var(--text-secondary)]">
              {output}
            </pre>
            <button onClick={() => copy(output)} className="text-[var(--text-tertiary)] hover:text-accent-light">
              <Copy size={13} />
            </button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Jwt() {
  const [token, setToken] = useState("");
  const [parts, setParts] = useState<JwtParts | null>(null);
  const err = useErr();
  return (
    <div className="space-y-3">
      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="JWT-Token einfügen…"
        rows={3}
        className="selectable w-full rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] p-3 font-mono text-xs outline-none"
      />
      <Button onClick={() => api.decodeJwt(token).then(setParts).catch(err)}>
        <Braces size={14} /> Dekodieren
      </Button>
      {parts && (
        <div className="grid gap-3 md:grid-cols-2">
          <JwtBlock title="Header" content={parts.header} />
          <JwtBlock title="Payload" content={parts.payload} />
          <div className="md:col-span-2">
            <JwtBlock title="Signatur" content={parts.signature} />
          </div>
        </div>
      )}
    </div>
  );
}
function JwtBlock({ title, content }: { title: string; content: string }) {
  return (
    <GlassCard>
      <div className="mb-1 text-xs font-semibold text-accent-light">{title}</div>
      <pre className="selectable whitespace-pre-wrap break-all font-mono text-xs text-[var(--text-secondary)]">{content}</pre>
    </GlassCard>
  );
}

function IpLookup() {
  const [ip, setIp] = useState("");
  const [info, setInfo] = useState<IpInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async (self: boolean) => {
    setLoading(true);
    try {
      setInfo(self ? await api.getPublicIp() : await api.ipLookup(ip));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="IP-Adresse…"
          className="flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none"
        />
        <Button onClick={() => run(false)} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />} Lookup
        </Button>
        <Button variant="ghost" onClick={() => run(true)} disabled={loading}>
          Meine IP
        </Button>
      </div>
      {info && (
        <GlassCard>
          <CopyRow label="IP" value={info.ip} />
          <CopyRow label="Ort" value={`${info.city}, ${info.region}, ${info.country}`} />
          <CopyRow label="ISP" value={info.isp} />
          <CopyRow label="Org" value={info.org} />
          <CopyRow label="ASN" value={info.asName} />
          <CopyRow label="rDNS" value={info.reverse} />
          <CopyRow label="Koord." value={`${info.lat}, ${info.lon}`} />
        </GlassCard>
      )}
    </div>
  );
}

function Headers() {
  const [url, setUrl] = useState("");
  const [res, setRes] = useState<HeaderAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const err = useErr();
  const run = async () => {
    setLoading(true);
    try {
      setRes(await api.checkSecurityHeaders(url));
    } catch (e) {
      err(e);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          className="flex-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none"
        />
        <Button onClick={run} disabled={loading}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />} Prüfen
        </Button>
      </div>
      {res && (
        <GlassCard>
          <div className="mb-2 text-sm">
            HTTP-Status: <Badge tone={res.status < 400 ? "success" : "danger"}>{res.status}</Badge>
          </div>
          {res.security.map((h) => (
            <div key={h.name} className="flex items-center justify-between border-b border-[var(--border-glass)] py-1.5 text-xs last:border-0">
              <span className="font-mono">{h.name}</span>
              <Badge tone={h.present ? "success" : "danger"}>{h.present ? "gesetzt" : "fehlt"}</Badge>
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  );
}
