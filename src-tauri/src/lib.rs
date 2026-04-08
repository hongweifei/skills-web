use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Skill {
    pub name: String,
    pub installs: String,
    pub url: String,
    pub path: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CommandResult {
    pub success: bool,
    pub message: String,
}

fn strip_ansi(text: &str) -> String {
    let mut result = String::new();
    let mut chars = text.chars().peekable();

    while let Some(c) = chars.next() {
        if c == '\x1b' {
            if chars.next() == Some('[') {
                while let Some(&ch) = chars.peek() {
                    if ch.is_ascii_alphabetic() {
                        chars.next();
                        break;
                    }
                    chars.next();
                }
            }
        } else {
            result.push(c);
        }
    }
    result
}

#[tauri::command]
async fn find_skills(query: String) -> Result<Vec<Skill>, String> {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "find", &query])
        .output()
        .map_err(|e| format!("Failed to execute npx skills: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Command failed: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let skills = parse_skills_output(&stdout);
    Ok(skills)
}

fn parse_skills_output(output: &str) -> Vec<Skill> {
    let mut skills = Vec::new();
    let lines: Vec<&str> = output.lines().collect();

    let mut i = 0;
    while i < lines.len() {
        let line = strip_ansi(lines[i].trim());

        if line.contains("@") && (line.contains("installs") || line.contains("K ")) {
            if let Some(skill) = parse_skill_line(&line, &lines, i) {
                skills.push(skill);
            }
        }
        i += 1;
    }

    skills
}

fn parse_skill_line(line: &str, all_lines: &[&str], idx: usize) -> Option<Skill> {
    let clean_line = strip_ansi(line);
    let parts: Vec<&str> = clean_line.split_whitespace().collect();
    if parts.is_empty() {
        return None;
    }

    let name = parts[0].to_string();

    let installs = parts
        .get(1)?
        .replace("K", "K")
        .replace("installs", "")
        .trim()
        .to_string();

    let url = if idx + 1 < all_lines.len() {
        let next_line = strip_ansi(all_lines[idx + 1])
            .trim()
            .trim_start_matches(|c: char| c == '└' || c == '├' || c == '│' || c == ' ')
            .replace("https://skills.sh/", "");
        if next_line.starts_with("http") || next_line.starts_with("skills.sh") {
            format!("https://skills.sh/{}", next_line)
        } else {
            format!("https://skills.sh/{}", next_line)
        }
    } else {
        String::new()
    };

    Some(Skill {
        name,
        installs,
        url,
        path: String::new(),
    })
}

#[tauri::command]
async fn add_skill(skill_name: String) -> CommandResult {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "add", "-g", "-y", &skill_name])
        .output()
        .map_err(|e| CommandResult {
            success: false,
            message: format!("Failed to execute: {}", e),
        })
        .unwrap();

    let stdout = strip_ansi(&String::from_utf8_lossy(&output.stdout));
    let stderr = strip_ansi(&String::from_utf8_lossy(&output.stderr));

    if output.status.success() {
        CommandResult {
            success: true,
            message: stdout,
        }
    } else {
        CommandResult {
            success: false,
            message: if stderr.is_empty() { stdout } else { stderr },
        }
    }
}

#[tauri::command]
async fn check_skills() -> CommandResult {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "check"])
        .output()
        .map_err(|e| CommandResult {
            success: false,
            message: format!("Failed to execute: {}", e),
        })
        .unwrap();

    let stdout = strip_ansi(&String::from_utf8_lossy(&output.stdout));
    let stderr = strip_ansi(&String::from_utf8_lossy(&output.stderr));

    if output.status.success() {
        CommandResult {
            success: true,
            message: stdout,
        }
    } else {
        CommandResult {
            success: false,
            message: if stderr.is_empty() { stdout } else { stderr },
        }
    }
}

#[tauri::command]
async fn update_skills() -> CommandResult {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "update"])
        .output()
        .map_err(|e| CommandResult {
            success: false,
            message: format!("Failed to execute: {}", e),
        })
        .unwrap();

    let stdout = strip_ansi(&String::from_utf8_lossy(&output.stdout));
    let stderr = strip_ansi(&String::from_utf8_lossy(&output.stderr));

    if output.status.success() {
        CommandResult {
            success: true,
            message: stdout,
        }
    } else {
        CommandResult {
            success: false,
            message: if stderr.is_empty() { stdout } else { stderr },
        }
    }
}

#[tauri::command]
async fn list_installed() -> Result<Vec<Skill>, String> {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "list", "-g"])
        .output()
        .map_err(|e| format!("Failed to execute npx skills list: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Command failed: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let skills = parse_installed_output(&stdout);
    Ok(skills)
}

#[tauri::command]
async fn uninstall_skill(skill_name: String) -> CommandResult {
    let output = Command::new("cmd")
        .args(["/C", "npx.cmd", "skills", "remove", "-g", "-y", &skill_name])
        .output()
        .map_err(|e| CommandResult {
            success: false,
            message: format!("Failed to execute: {}", e),
        })
        .unwrap();

    let stdout = strip_ansi(&String::from_utf8_lossy(&output.stdout));
    let stderr = strip_ansi(&String::from_utf8_lossy(&output.stderr));

    if output.status.success() {
        CommandResult {
            success: true,
            message: stdout,
        }
    } else {
        CommandResult {
            success: false,
            message: if stderr.is_empty() { stdout } else { stderr },
        }
    }
}

fn parse_installed_output(output: &str) -> Vec<Skill> {
    let mut skills = Vec::new();
    let lines: Vec<&str> = output.lines().collect();

    let mut i = 0;
    while i < lines.len() {
        let line = strip_ansi(lines[i].trim());
        if !line.is_empty() && !line.starts_with("Global Skills") && !line.starts_with("Agents:") && !line.starts_with("~") && !line.starts_with(".") {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 2 {
                skills.push(Skill {
                    name: parts[0].to_string(),
                    installs: "installed".to_string(),
                    url: "".to_string(),
                    path: parts[1..].join(" "),
                });
            }
        }
        i += 1;
    }

    skills
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            find_skills,
            add_skill,
            check_skills,
            update_skills,
            list_installed,
            uninstall_skill
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
