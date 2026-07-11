use crate::utils::command_runner::{self, has_program};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Serialize;
use sha2::Digest;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HashResults {
    pub md5: String,
    pub sha1: String,
    pub sha256: String,
    pub sha512: String,
    pub blake2b: String,
    pub blake3: String,
}

#[tauri::command]
pub async fn generate_hashes(input: String) -> Result<HashResults, String> {
    let bytes = input.as_bytes();
    Ok(HashResults {
        md5: hex::encode(md5::Md5::digest(bytes)),
        sha1: hex::encode(sha1::Sha1::digest(bytes)),
        sha256: hex::encode(sha2::Sha256::digest(bytes)),
        sha512: hex::encode(sha2::Sha512::digest(bytes)),
        blake2b: hex::encode(blake2::Blake2b512::digest(bytes)),
        blake3: blake3::hash(bytes).to_hex().to_string(),
    })
}

#[tauri::command]
pub async fn identify_hash(hash: String) -> Result<Vec<String>, String> {
    let h = hash.trim();
    if !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return Ok(vec!["Unbekannt (keine Hex-Zeichenkette)".into()]);
    }
    let out = match h.len() {
        32 => vec!["MD5", "MD4", "NTLM"],
        40 => vec!["SHA-1", "RIPEMD-160"],
        56 => vec!["SHA-224", "SHA3-224"],
        64 => vec!["SHA-256", "SHA3-256", "BLAKE2s"],
        96 => vec!["SHA-384", "SHA3-384"],
        128 => vec!["SHA-512", "SHA3-512", "BLAKE2b"],
        _ => vec![],
    };
    if out.is_empty() {
        Ok(vec![format!("Unbekannt (Länge {})", h.len())])
    } else {
        Ok(out.into_iter().map(String::from).collect())
    }
}

#[tauri::command]
pub async fn base64_transform(input: String, encode: bool) -> Result<String, String> {
    if encode {
        Ok(STANDARD.encode(input.as_bytes()))
    } else {
        let decoded = STANDARD
            .decode(input.trim())
            .map_err(|e| format!("Ungültiges Base64: {e}"))?;
        String::from_utf8(decoded).map_err(|_| "Dekodierte Bytes sind kein gültiges UTF-8".into())
    }
}

#[tauri::command]
pub async fn url_transform(input: String, encode: bool) -> Result<String, String> {
    if encode {
        Ok(urlencoding::encode(&input).into_owned())
    } else {
        urlencoding::decode(&input)
            .map(|s| s.into_owned())
            .map_err(|e| format!("Ungültige URL-Kodierung: {e}"))
    }
}

#[derive(Serialize)]
pub struct JwtParts {
    pub header: String,
    pub payload: String,
    pub signature: String,
}

fn b64url_decode_pretty(part: &str) -> String {
    use base64::engine::general_purpose::URL_SAFE_NO_PAD;
    match URL_SAFE_NO_PAD.decode(part) {
        Ok(bytes) => match serde_json::from_slice::<serde_json::Value>(&bytes) {
            Ok(v) => serde_json::to_string_pretty(&v).unwrap_or_default(),
            Err(_) => String::from_utf8_lossy(&bytes).to_string(),
        },
        Err(e) => format!("<decode error: {e}>"),
    }
}

#[tauri::command]
pub async fn decode_jwt(token: String) -> Result<JwtParts, String> {
    let parts: Vec<&str> = token.trim().split('.').collect();
    if parts.len() != 3 {
        return Err("Kein gültiges JWT (erwartet 3 Segmente).".into());
    }
    Ok(JwtParts {
        header: b64url_decode_pretty(parts[0]),
        payload: b64url_decode_pretty(parts[1]),
        signature: parts[2].to_string(),
    })
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IpInfo {
    pub ip: String,
    pub country: String,
    pub region: String,
    pub city: String,
    pub isp: String,
    pub org: String,
    pub as_name: String,
    pub lat: f64,
    pub lon: f64,
    pub reverse: String,
}

#[tauri::command]
pub async fn ip_lookup(ip: String) -> Result<IpInfo, String> {
    let target = ip.trim();
    let url = format!(
        "http://ip-api.com/json/{}?fields=status,message,query,country,regionName,city,isp,org,as,reverse,lat,lon",
        target
    );
    let resp: serde_json::Value = reqwest::get(&url)
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    if resp["status"] != "success" {
        return Err(resp["message"]
            .as_str()
            .unwrap_or("Lookup fehlgeschlagen")
            .to_string());
    }
    let s = |k: &str| resp[k].as_str().unwrap_or("").to_string();
    Ok(IpInfo {
        ip: s("query"),
        country: s("country"),
        region: s("regionName"),
        city: s("city"),
        isp: s("isp"),
        org: s("org"),
        as_name: s("as"),
        lat: resp["lat"].as_f64().unwrap_or(0.0),
        lon: resp["lon"].as_f64().unwrap_or(0.0),
        reverse: s("reverse"),
    })
}

#[tauri::command]
pub async fn get_public_ip() -> Result<IpInfo, String> {
    ip_lookup(String::new()).await
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderCheck {
    pub name: String,
    pub value: Option<String>,
    pub present: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderAnalysis {
    pub status: u16,
    pub security: Vec<HeaderCheck>,
    pub all: Vec<(String, String)>,
}

#[tauri::command]
pub async fn check_security_headers(url: String) -> Result<HeaderAnalysis, String> {
    let mut u = url.trim().to_string();
    if !u.starts_with("http://") && !u.starts_with("https://") {
        u = format!("https://{u}");
    }
    let client = reqwest::Client::builder()
        .danger_accept_invalid_certs(false)
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client.get(&u).send().await.map_err(|e| e.to_string())?;
    let status = resp.status().as_u16();

    let headers = resp.headers();
    let get = |k: &str| {
        headers
            .get(k)
            .and_then(|v| v.to_str().ok())
            .map(String::from)
    };

    let security_keys = [
        "strict-transport-security",
        "content-security-policy",
        "x-frame-options",
        "x-content-type-options",
        "referrer-policy",
        "permissions-policy",
    ];
    let security = security_keys
        .iter()
        .map(|k| {
            let value = get(k);
            HeaderCheck {
                name: k.to_string(),
                present: value.is_some(),
                value,
            }
        })
        .collect();

    let all = headers
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
        .collect();

    Ok(HeaderAnalysis {
        status,
        security,
        all,
    })
}

#[tauri::command]
pub async fn mac_lookup(mac: String) -> Result<String, String> {
    // Best-effort local lookup via the OUI prefix; no bundled DB in M1, so we
    // just normalise and report the OUI. A full IEEE OUI DB is a later milestone.
    let cleaned: String = mac
        .chars()
        .filter(|c| c.is_ascii_hexdigit())
        .take(6)
        .collect::<String>()
        .to_uppercase();
    if cleaned.len() < 6 {
        return Err("Ungültige MAC-Adresse".into());
    }
    Ok(format!(
        "{}:{}:{} (OUI)",
        &cleaned[0..2],
        &cleaned[2..4],
        &cleaned[4..6]
    ))
}

fn valid_host(h: &str) -> Result<(), String> {
    let ok = !h.is_empty()
        && h.len() <= 255
        && h.chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'));
    if ok {
        Ok(())
    } else {
        Err("Ungültiger Host".into())
    }
}

#[tauri::command]
pub async fn whois_lookup(target: String) -> Result<String, String> {
    valid_host(target.trim())?;
    if !has_program("whois") {
        return Err("whois ist nicht installiert".into());
    }
    let out = command_runner::run("whois", &[target.trim()]).await?;
    if out.stdout.trim().is_empty() {
        return Err(out.stderr.trim().to_string());
    }
    Ok(out.stdout)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SslInfo {
    pub subject: String,
    pub issuer: String,
    pub not_before: String,
    pub not_after: String,
}

#[tauri::command]
pub async fn ssl_cert_check(host: String) -> Result<SslInfo, String> {
    valid_host(host.trim())?;
    if !has_program("openssl") {
        return Err("openssl ist nicht installiert".into());
    }
    let connect = format!("{}:443", host.trim());
    // echo | openssl s_client -connect host:443 -servername host 2>/dev/null | openssl x509 -noout -subject -issuer -dates
    let script = format!(
        "echo | openssl s_client -connect {connect} -servername {} 2>/dev/null | openssl x509 -noout -subject -issuer -dates",
        host.trim()
    );
    let out = command_runner::run("sh", &["-c", &script]).await?;
    let mut info = SslInfo {
        subject: String::new(),
        issuer: String::new(),
        not_before: String::new(),
        not_after: String::new(),
    };
    for line in out.stdout.lines() {
        if let Some(v) = line.strip_prefix("subject=") {
            info.subject = v.trim().to_string();
        } else if let Some(v) = line.strip_prefix("issuer=") {
            info.issuer = v.trim().to_string();
        } else if let Some(v) = line.strip_prefix("notBefore=") {
            info.not_before = v.trim().to_string();
        } else if let Some(v) = line.strip_prefix("notAfter=") {
            info.not_after = v.trim().to_string();
        }
    }
    if info.not_after.is_empty() {
        return Err("Kein Zertifikat gefunden".into());
    }
    Ok(info)
}

#[tauri::command]
pub async fn generate_password(length: u32, symbols: bool, digits: bool) -> Result<String, String> {
    use rand::Rng;
    let len = length.clamp(4, 128) as usize;
    let mut charset: Vec<char> = ('a'..='z').chain('A'..='Z').collect();
    if digits {
        charset.extend('0'..='9');
    }
    if symbols {
        charset.extend("!@#$%^&*()-_=+[]{};:,.?".chars());
    }
    let mut rng = rand::thread_rng();
    let pw: String = (0..len)
        .map(|_| charset[rng.gen_range(0..charset.len())])
        .collect();
    Ok(pw)
}

#[tauri::command]
pub async fn generate_uuid(count: u32) -> Result<Vec<String>, String> {
    let n = count.clamp(1, 100);
    Ok((0..n).map(|_| uuid::Uuid::new_v4().to_string()).collect())
}

/// Returns an SVG string of the QR code for the given text.
#[tauri::command]
pub async fn generate_qr(text: String) -> Result<String, String> {
    use qrcode::render::svg;
    use qrcode::QrCode;
    if text.is_empty() || text.len() > 2000 {
        return Err("Text leer oder zu lang".into());
    }
    let code = QrCode::new(text.as_bytes()).map_err(|e| e.to_string())?;
    let svg = code
        .render::<svg::Color>()
        .min_dimensions(240, 240)
        .dark_color(svg::Color("#0c1220"))
        .light_color(svg::Color("#ffffff"))
        .build();
    Ok(svg)
}

/// op: "hex_encode" | "hex_decode" | "rot13" | "binary_encode" | "binary_decode" | "reverse" | "morse_encode"
#[tauri::command]
pub async fn encoder_transform(input: String, op: String) -> Result<String, String> {
    let out = match op.as_str() {
        "hex_encode" => hex::encode(input.as_bytes()),
        "hex_decode" => {
            let bytes = hex::decode(input.trim()).map_err(|e| e.to_string())?;
            String::from_utf8(bytes).map_err(|_| "Kein gültiges UTF-8".to_string())?
        }
        "rot13" => input
            .chars()
            .map(|c| match c {
                'a'..='z' => (((c as u8 - b'a' + 13) % 26) + b'a') as char,
                'A'..='Z' => (((c as u8 - b'A' + 13) % 26) + b'A') as char,
                _ => c,
            })
            .collect(),
        "binary_encode" => input
            .bytes()
            .map(|b| format!("{b:08b}"))
            .collect::<Vec<_>>()
            .join(" "),
        "binary_decode" => {
            let bytes: Result<Vec<u8>, _> = input
                .split_whitespace()
                .map(|s| u8::from_str_radix(s, 2))
                .collect();
            String::from_utf8(bytes.map_err(|e| e.to_string())?)
                .map_err(|_| "Kein gültiges UTF-8".to_string())?
        }
        "reverse" => input.chars().rev().collect(),
        "morse_encode" => input
            .to_uppercase()
            .chars()
            .map(morse)
            .collect::<Vec<_>>()
            .join(" "),
        other => return Err(format!("Unbekannte Operation: {other}")),
    };
    Ok(out)
}

fn morse(c: char) -> String {
    let code = match c {
        'A' => ".-",
        'B' => "-...",
        'C' => "-.-.",
        'D' => "-..",
        'E' => ".",
        'F' => "..-.",
        'G' => "--.",
        'H' => "....",
        'I' => "..",
        'J' => ".---",
        'K' => "-.-",
        'L' => ".-..",
        'M' => "--",
        'N' => "-.",
        'O' => "---",
        'P' => ".--.",
        'Q' => "--.-",
        'R' => ".-.",
        'S' => "...",
        'T' => "-",
        'U' => "..-",
        'V' => "...-",
        'W' => ".--",
        'X' => "-..-",
        'Y' => "-.--",
        'Z' => "--..",
        '0' => "-----",
        '1' => ".----",
        '2' => "..---",
        '3' => "...--",
        '4' => "....-",
        '5' => ".....",
        '6' => "-....",
        '7' => "--...",
        '8' => "---..",
        '9' => "----.",
        ' ' => "/",
        _ => "",
    };
    code.to_string()
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserAgentInfo {
    pub browser: String,
    pub os: String,
    pub device: String,
}

#[tauri::command]
pub async fn analyze_user_agent(ua: String) -> Result<UserAgentInfo, String> {
    let u = ua.to_lowercase();
    let browser = if u.contains("edg/") {
        "Microsoft Edge"
    } else if u.contains("chrome/") && !u.contains("chromium") {
        "Chrome"
    } else if u.contains("firefox/") {
        "Firefox"
    } else if u.contains("safari/") && !u.contains("chrome") {
        "Safari"
    } else {
        "Unbekannt"
    };
    let os = if u.contains("windows") {
        "Windows"
    } else if u.contains("android") {
        "Android"
    } else if u.contains("linux") {
        "Linux"
    } else if u.contains("iphone") || u.contains("ipad") {
        "iOS"
    } else if u.contains("mac os") {
        "macOS"
    } else {
        "Unbekannt"
    };
    let device = if u.contains("mobile") {
        "Mobil"
    } else {
        "Desktop"
    };
    Ok(UserAgentInfo {
        browser: browser.into(),
        os: os.into(),
        device: device.into(),
    })
}
