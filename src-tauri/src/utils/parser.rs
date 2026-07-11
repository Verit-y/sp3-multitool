use crate::models::package::{InstalledPackage, Package, UpdateInfo};

/// Parse `pacman -Ss` / `paru -Ss` search output.
///
/// Header lines look like:
///   `extra/firefox 128.0-1 [installed]`
///   `aur/google-chrome 127.0.6533.88-1 [+5000 ~50.00]`
/// followed by one or more indented description lines.
pub fn parse_search(output: &str, source: &str) -> Vec<Package> {
    let mut packages: Vec<Package> = Vec::new();

    for line in output.lines() {
        if line.starts_with(char::is_whitespace) {
            // Description line for the previous package.
            if let Some(last) = packages.last_mut() {
                if last.description.is_empty() {
                    last.description = line.trim().to_string();
                }
            }
            continue;
        }
        if line.trim().is_empty() {
            continue;
        }

        // Header line: "repo/name version [extra...]"
        let mut parts = line.split_whitespace();
        let repo_name = match parts.next() {
            Some(rn) => rn,
            None => continue,
        };
        let version = parts.next().unwrap_or("").to_string();

        let name = match repo_name.split_once('/') {
            Some((_repo, n)) => n.to_string(),
            None => repo_name.to_string(),
        };
        let lower = line.to_lowercase();
        let installed = lower.contains("[installed]") || lower.contains("(installed)");

        packages.push(Package {
            name,
            version,
            description: String::new(),
            source: source.to_string(),
            installed,
            app_id: None,
        });
    }

    packages
}

/// Parse `flatpak search <query>` output (tab-separated columns):
///   Name \t Description \t Application ID \t Version \t Branch \t Remotes
pub fn parse_flatpak_search(output: &str) -> Vec<Package> {
    let mut packages = Vec::new();
    for line in output.lines() {
        if line.trim().is_empty() {
            continue;
        }
        let cols: Vec<&str> = line.split('\t').collect();
        if cols.len() < 3 {
            continue;
        }
        let name = cols[0].trim().to_string();
        let description = cols
            .get(1)
            .map(|s| s.trim().to_string())
            .unwrap_or_default();
        let app_id = cols[2].trim().to_string();
        let version = cols
            .get(3)
            .map(|s| s.trim().to_string())
            .unwrap_or_default();
        // Skip a header row if flatpak ever emits one.
        if name.eq_ignore_ascii_case("Name") && app_id.eq_ignore_ascii_case("Application ID") {
            continue;
        }
        packages.push(Package {
            name,
            version,
            description,
            source: "flatpak".to_string(),
            installed: false,
            app_id: Some(app_id),
        });
    }
    packages
}

/// Parse `pacman -Q` / `pacman -Qm` output: "name version" per line.
/// `foreign` marks AUR/foreign packages as source "aur".
pub fn parse_installed(output: &str, foreign: bool) -> Vec<InstalledPackage> {
    output
        .lines()
        .filter_map(|line| {
            let mut parts = line.split_whitespace();
            let name = parts.next()?.to_string();
            let version = parts.next().unwrap_or("").to_string();
            Some(InstalledPackage {
                name,
                version,
                size_bytes: 0,
                source: if foreign {
                    "aur".into()
                } else {
                    "pacman".into()
                },
            })
        })
        .collect()
}

/// Parse `checkupdates` / `paru -Qua` output:
///   "name oldver -> newver"
pub fn parse_updates(output: &str, source: &str) -> Vec<UpdateInfo> {
    output
        .lines()
        .filter_map(|line| {
            let parts: Vec<&str> = line.split_whitespace().collect();
            // name old -> new
            if parts.len() >= 4 && parts[2] == "->" {
                Some(UpdateInfo {
                    name: parts[0].to_string(),
                    current_version: parts[1].to_string(),
                    new_version: parts[3].to_string(),
                    source: source.to_string(),
                })
            } else {
                None
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_pacman_search_with_installed_marker() {
        let out = "\
extra/firefox 128.0-1 [installed]
    Standalone web browser from mozilla.org
extra/chromium 127.0-1
    Web browser";
        let pkgs = parse_search(out, "pacman");
        assert_eq!(pkgs.len(), 2);
        assert_eq!(pkgs[0].name, "firefox");
        assert_eq!(pkgs[0].version, "128.0-1");
        assert!(pkgs[0].installed);
        assert_eq!(
            pkgs[0].description,
            "Standalone web browser from mozilla.org"
        );
        assert_eq!(pkgs[1].name, "chromium");
        assert!(!pkgs[1].installed);
    }

    #[test]
    fn parses_aur_search_with_votes() {
        let out = "\
aur/google-chrome 127.0.6533.88-1 [+5000 ~50.00]
    The popular web browser by Google";
        let pkgs = parse_search(out, "aur");
        assert_eq!(pkgs.len(), 1);
        assert_eq!(pkgs[0].name, "google-chrome");
        assert_eq!(pkgs[0].source, "aur");
        assert!(!pkgs[0].installed);
    }

    #[test]
    fn parses_flatpak_search_tab_separated() {
        let out = "Firefox\tWeb browser\torg.mozilla.firefox\t128.0\tstable\tflathub";
        let pkgs = parse_flatpak_search(out);
        assert_eq!(pkgs.len(), 1);
        assert_eq!(pkgs[0].name, "Firefox");
        assert_eq!(pkgs[0].app_id.as_deref(), Some("org.mozilla.firefox"));
        assert_eq!(pkgs[0].source, "flatpak");
    }

    #[test]
    fn parses_installed_list() {
        let out = "firefox 128.0-1\nlinux 6.10-1";
        let pkgs = parse_installed(out, false);
        assert_eq!(pkgs.len(), 2);
        assert_eq!(pkgs[0].name, "firefox");
        assert_eq!(pkgs[1].source, "pacman");
    }

    #[test]
    fn parses_updates() {
        let out = "firefox 127.0-1 -> 128.0-1\nlinux 6.9-1 -> 6.10-1";
        let ups = parse_updates(out, "pacman");
        assert_eq!(ups.len(), 2);
        assert_eq!(ups[0].name, "firefox");
        assert_eq!(ups[0].current_version, "127.0-1");
        assert_eq!(ups[0].new_version, "128.0-1");
    }
}
