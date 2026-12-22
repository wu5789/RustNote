#![windows_subsystem = "windows"]
mod drafts;
mod export;
mod files;
mod placement;
mod recent;
mod spell;
mod startup;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use std::{borrow::Cow, collections::HashSet, fs, path::PathBuf};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    platform::windows::{WindowBuilderExtWindows, WindowExtWindows},
    window::{Icon, ResizeDirection::*, Window, WindowBuilder},
};
use windows_sys::{core::w, Win32::UI::WindowsAndMessaging::*};
use wry::{http::Response, WebContext, WebViewBuilder, WebViewBuilderExtWindows};

enum Msg {
    Request(String),
    Answer(Value),
    DropFiles(Vec<PathBuf>, (i32, i32)),
}
fn resource(path: &str) -> Response<Cow<'static, [u8]>> {
    let (mime, bytes): (&str, &'static [u8]) = match path {
        "/" | "/index.html" => (
            "text/html; charset=utf-8",
            include_bytes!("../ui/index.html"),
        ),
        "/style.css" => ("text/css", include_bytes!("../ui/style.css")),
        "/lists.js" => ("text/javascript", include_bytes!("../ui/lists.js")),
        "/i18n.js" => ("text/javascript", include_bytes!("../ui/i18n.js")),
        "/export.js" => ("text/javascript", include_bytes!("../ui/export.js")),
        "/fflate.min.js" => ("text/javascript", include_bytes!("../ui/fflate.min.js")),
        "/app.js" => ("text/javascript", include_bytes!("../ui/app.js")),
        "/purify.min.js" => ("text/javascript", include_bytes!("../ui/purify.min.js")),
        "/pdf.min.mjs" => ("text/javascript", include_bytes!("../ui/pdf.min.mjs")),
        "/pdf.worker.min.mjs" => (
            "text/javascript",
            include_bytes!("../ui/pdf.worker.min.mjs"),
        ),
        "/icon.svg" => ("image/svg+xml", include_bytes!("../assets/rustnote.svg")),
        _ => {
            return Response::builder()
                .status(404)
                .body(Cow::Borrowed(&[][..]))
                .unwrap()
        }
    };
    Response::builder()
        .header("Content-Type", mime)
        .header("Cache-Control", "no-store")
        .body(Cow::Borrowed(bytes))
        .unwrap()
}
struct App {
    session: PathBuf,
    allowed: HashSet<PathBuf>,
    initial: Value,
    pending: Option<PathBuf>,
    launch: startup::Launch,
}
// Request normal shutdown in each RustNote window; each saves its own tabs.
unsafe extern "system" fn close_note(hwnd: windows_sys::Win32::Foundation::HWND, _: isize) -> i32 {
    if !GetPropW(hwnd, w!("RustNote.SessionWindow.v1")).is_null() {
        PostMessageW(hwnd, WM_CLOSE, 0, 0);
    }
    1
}
impl App {
    fn command(&mut self, w: &Window, v: &mut Value) -> Result<Value, String> {
        let h = w.hwnd() as _;
        match v["cmd"].as_str().unwrap_or("") {
            "init" => {
                let mut result = json!({"max":self.launch.maximized || w.is_maximized()});
                result["session"] = self.initial.take();
                return Ok(result);
            }
            "fonts" => return Ok(json!(files::fonts())),
            "staged" => self.launch.stage(w),
            "show" => self.launch.reveal(w),
            "min" => w.set_minimized(true),
            "max" => w.set_maximized(!w.is_maximized()),
            "drag" => {
                let _ = w.drag_window();
            }
            "resize" => {
                let _ = w.drag_resize_window(match v["d"].as_str().unwrap_or("") {
                    "n" => North,
                    "s" => South,
                    "e" => East,
                    "w" => West,
                    "ne" => NorthEast,
                    "nw" => NorthWest,
                    "se" => SouthEast,
                    _ => SouthWest,
                });
            }
            "window" => {
                std::process::Command::new(std::env::current_exe().map_err(|e| e.to_string())?)
                    .arg("--window")
                    .spawn()
                    .map_err(|e| e.to_string())?;
            }
            "persist" => {
                let exit = v["exit"] == true;
                if let Some(bounds) = placement::Placement::capture(h) {
                    v["session"]["placement"] = json!(bounds);
                }
                return drafts::persist(&self.session, &mut v["session"], exit);
            }
            "exitAll" => unsafe {
                EnumWindows(Some(close_note), 0);
            },
            "recent" => return Ok(json!(recent::list(&self.session))),
            "clearRecent" => {
                recent::update(&self.session, None).map_err(|_| "Could not clear recent files")?
            }
            "open" | "openRecent" => {
                let chosen = if v["cmd"] == "openRecent" {
                    let path = PathBuf::from(v["path"].as_str().ok_or("Select a file")?);
                    if !recent::list(&self.session).contains(&path) {
                        return Err("Recent files changed. Select the file again.".into());
                    }
                    Some(path)
                } else {
                    files::choose_open(h, v["language"].as_str().unwrap_or("en"))
                };
                if let Some(path) = chosen {
                    let res = files::read(&path)?;
                    let _ = recent::update(&self.session, Some(&path));
                    if res["path"].is_string() {
                        self.allowed.insert(path);
                    }
                    return Ok(res);
                }
            }
            "clipboard" => return files::clipboard(h).map(Value::from),
            "convert" => {
                return files::media(
                    "Image.tiff",
                    STANDARD
                        .decode(v["data"].as_str().unwrap_or(""))
                        .map_err(|_| "Could not read image")?,
                )
            }
            "saveTarget" => {
                self.pending = None;
                let kind = if v["convert"] == true {
                    "convert"
                } else if v["rich"] == true {
                    "rich"
                } else if v["markdown"] == true {
                    "markdown"
                } else {
                    "text"
                };
                let initial = v["path"]
                    .as_str()
                    .map(PathBuf::from)
                    .filter(|p| self.allowed.contains(p));
                if let Some((path, overwrite)) = files::choose_save(
                    v["language"].as_str().unwrap_or("en"),
                    h,
                    kind,
                    initial.as_deref(),
                )? {
                    self.pending = Some(path.clone());
                    return Ok(
                        json!({"path":path,"rich":files::ext(&path)=="rnote","overwrite":overwrite}),
                    );
                }
            }
            "save" => {
                let path = PathBuf::from(v["path"].as_str().ok_or("Choose a save location")?);
                let rich = v["rich"] == true;
                let permitted = if v["chosen"] == true {
                    self.pending.take().as_ref() == Some(&path)
                } else {
                    self.allowed.contains(&path)
                };
                if !permitted || (files::ext(&path) == "rnote") != rich {
                    return Err("Choose a file type and location again".into());
                }
                let data = v["data"].as_str().ok_or("No content")?;
                if !rich && matches!(v["encoding"].as_str(), Some("utf16le" | "utf16be")) {
                    files::write(
                        &path,
                        &files::encode_text(data, v["encoding"].as_str().unwrap()),
                    )
                } else {
                    files::write(&path, data.as_bytes())
                }
                .map_err(|e| e.to_string())?;
                let _ = recent::update(&self.session, Some(&path));
                self.allowed.insert(path.clone());
                return Ok(json!(path));
            }
            _ => {}
        }
        Ok(Value::Null)
    }
}
fn main() {
    std::env::set_var("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "FF1E1E1E");
    if let Err(e) = run() {
        let text: Vec<u16> = e.encode_utf16().chain([0]).collect();
        unsafe {
            MessageBoxW(
                std::ptr::null_mut(),
                text.as_ptr(),
                w!("RustNote"),
                MB_ICONERROR,
            );
        }
    }
}
fn run() -> Result<(), String> {
    let dir =
        PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("Application data folder missing")?)
            .join("RustNote");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let incoming: Vec<PathBuf> = std::env::args_os()
        .skip(1)
        .map(PathBuf::from)
        .filter(|p| p.is_file())
        .collect();
    let extra = !incoming.is_empty() || std::env::args_os().nth(1).is_some_and(|s| s == "--window");
    let restore_slot = std::env::args_os()
        .nth(1)
        .and_then(|arg| {
            arg.to_str()?
                .strip_prefix("--restore-window=")?
                .parse::<usize>()
                .ok()
        })
        .filter(|n| (1..=100).contains(n));
    let mut slot = restore_slot.unwrap_or(0);
    let (lock, file) = loop {
        let file = dir.join(if slot == 0 {
            "workspace.json".to_string()
        } else {
            format!("window-{slot}.json")
        });
        let lock = fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(false)
            .open(file.with_extension("lock"))
            .map_err(|e| e.to_string())?;
        if lock.try_lock().is_ok() {
            break (lock, file);
        }
        if restore_slot.is_some() {
            return Ok(());
        }
        if !extra {
            unsafe {
                let h = FindWindowW(std::ptr::null(), w!("RustNote"));
                if !h.is_null() {
                    if IsIconic(h) != 0 {
                        ShowWindow(h, SW_RESTORE);
                    }
                    SetForegroundWindow(h);
                }
            }
            return Ok(());
        }
        slot += 1;
        if slot > 100 {
            return Err("Cannot open another window".into());
        }
    };
    let from = if file.exists() || slot > 0 {
        file.clone()
    } else {
        dir.join("session.json")
    };
    let mut initial: Value = if from.exists() {
        serde_json::from_slice(&fs::read(from).map_err(|e| e.to_string())?)
            .map_err(|_| "Cannot read session. Original file kept.")?
    } else {
        json!({"tabs":[]})
    };
    if restore_slot.is_some()
        && !initial["tabs"].as_array().is_some_and(|tabs| {
            tabs.iter().any(|t| {
                t["path"].is_string()
                    || t["dirty"] == true
                    || t["html"].as_str().is_some_and(|html| !html.is_empty())
            })
        })
    {
        return Ok(());
    }
    if !initial["tabs"].is_array() {
        return Err("Invalid session. Original file kept.".into());
    }
    let bounds = serde_json::from_value::<placement::Placement>(initial["placement"].take()).ok();
    // Read the attachment cache in parallel with WebView2 process startup.
    let workspace = file.clone();
    let restoring = std::thread::spawn(move || {
        drafts::restore(&workspace, &mut initial)?;
        let mut allowed = HashSet::new();
        let tabs = initial["tabs"]
            .as_array_mut()
            .ok_or("Invalid session. Original file kept.")?;
        for tab in tabs.iter() {
            if let Some(path) = tab["path"].as_str() {
                allowed.insert(PathBuf::from(path));
            }
        }
        let mut picked = None;
        for p in incoming {
            if let Some(i) = tabs.iter().position(|t| {
                t["path"]
                    .as_str()
                    .is_some_and(|s| s.eq_ignore_ascii_case(&p.to_string_lossy()))
            }) {
                if tabs[i]["dirty"] != true {
                    tabs[i] = files::read(&p)?
                }
                picked = Some(i);
            } else {
                let tab = files::read(&p)?;
                if tab["path"].is_string() {
                    allowed.insert(p.clone());
                }
                tabs.push(tab);
                picked = Some(tabs.len() - 1)
            }
            let _ = recent::update(&workspace, Some(&p));
        }
        if let Some(i) = picked {
            initial["i"] = json!(i)
        }
        Ok::<_, String>((initial, allowed))
    });
    let events = EventLoopBuilder::<Msg>::with_user_event().build();
    let png = image::load_from_memory(include_bytes!("../assets/note.png"))
        .unwrap()
        .into_rgba8();
    let icon = Icon::from_rgba(png.to_vec(), png.width(), png.height()).ok();
    let window = WindowBuilder::new()
        .with_visible(false)
        .with_theme(Some(tao::window::Theme::Dark))
        .with_background_color(startup::PAPER)
        .with_title("RustNote")
        .with_drag_and_drop(false)
        .with_decorations(false)
        .with_undecorated_shadow(true)
        .with_window_icon(icon)
        .with_inner_size(LogicalSize::new(900., 660.))
        .with_min_inner_size(LogicalSize::new(240., 280.))
        .build(&events)
        .map_err(|e| e.to_string())?;
    let launch = startup::Launch::prepare(&window, bounds);
    let ipc = events.create_proxy();
    let drag = events.create_proxy();
    let mut context = WebContext::new(Some(dir.join("web")));
    let web = WebViewBuilder::new_with_web_context(&mut context)
        .with_background_color(startup::PAPER)
        .with_theme(wry::Theme::Dark)
        // Wry also uses this flag for WebView2 IsPinchZoomEnabled. The
        // editor consumes the wheel gesture and scales only note contents.
        .with_hotkeys_zoom(true)
        .with_browser_accelerator_keys(false)
        .with_drag_drop_handler(move |event| {
            if let wry::DragDropEvent::Drop { paths, position } = event {
                let _ = drag.send_event(Msg::DropFiles(paths, position));
            }
            true
        })
        .with_custom_protocol("rustnote".into(), |_, r| resource(r.uri().path()))
        .with_navigation_handler(|s| {
            matches!(
                s.as_str(),
                "http://rustnote.localhost/"
                    | "https://rustnote.localhost/"
                    | "rustnote://localhost/"
            )
        })
        .with_new_window_req_handler(|_, _| wry::NewWindowResponse::Deny)
        .with_ipc_handler(move |req| {
            let _ = ipc.send_event(Msg::Request(req.into_body()));
        })
        .with_url("rustnote://localhost/")
        .build(&window)
        .map_err(|e| {
            format!("RustNote could not start. Check that Microsoft Edge WebView2 Runtime is installed.\n{e}")
        })?;
    launch.prepare_host(&window);
    let (initial, allowed) = restoring
        .join()
        .map_err(|_| "Could not restore session")??;
    let mut app = App {
        session: file,
        allowed,
        initial,
        pending: None,
        launch,
    };
    if slot == 0 {
        if let (Ok(exe), Ok(entries)) = (std::env::current_exe(), fs::read_dir(&dir)) {
            for entry in entries.flatten() {
                let name = entry.file_name();
                let Some(slot) = name
                    .to_str()
                    .and_then(|s| {
                        s.strip_prefix("window-")?
                            .strip_suffix(".json")?
                            .parse::<usize>()
                            .ok()
                    })
                    .filter(|n| (1..=100).contains(n))
                else {
                    continue;
                };
                let _ = std::process::Command::new(&exe)
                    .arg(format!("--restore-window={slot}"))
                    .spawn();
            }
        }
    }
    let proxy = events.create_proxy();
    let (sender, receiver) = std::sync::mpsc::channel::<Value>();
    std::thread::spawn(move || {
        while let Ok(v) = receiver.recv() {
            let _ = proxy.send_event(Msg::Answer(
                json!({"id":v["id"],"result":spell::handle(&v)}),
            ));
        }
    });
    let export_proxy = events.create_proxy();
    let mut ready = false;
    events.run(move |event, _, flow| {
        let _guard = &lock;
        if app
            .launch
            .deadline
            .is_some_and(|at| std::time::Instant::now() >= at)
        {
            app.launch.reveal(&window);
        }
        *flow = app
            .launch
            .deadline
            .map_or(ControlFlow::Wait, ControlFlow::WaitUntil);
        let reply = |v: Value| {
            let _ = web.evaluate_script(&format!("window.receive({v})"));
        };
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                if ready {
                    let _ = web.evaluate_script("window.quit()");
                } else {
                    *flow = ControlFlow::Exit;
                }
            }
            Event::WindowEvent {
                event: WindowEvent::Resized(_),
                ..
            } => {
                let _ = web.evaluate_script(&format!(
                    "document.documentElement.classList.toggle('max',{})",
                    window.is_maximized()
                ));
            }
            Event::UserEvent(Msg::Answer(v)) => reply(v),
            Event::UserEvent(Msg::DropFiles(paths, position)) if ready => {
                let mut docs = Vec::new();
                for path in paths {
                    if !path.is_file() {
                        continue;
                    }
                    match files::read(&path) {
                        Ok(d) => {
                            let _ = recent::update(&app.session, Some(&path));
                            if d["path"].is_string() {
                                app.allowed.insert(path);
                            }
                            docs.push(d)
                        }
                        Err(e) => reply(json!({"error":e})),
                    }
                }
                let _ = web.evaluate_script(&format!(
                    "window.receiveDrop({},{})",
                    json!(docs),
                    json!(position)
                ));
            }
            Event::UserEvent(Msg::Request(s)) => {
                let Ok(mut v) = serde_json::from_str::<Value>(&s) else {
                    return;
                };
                if v["cmd"] == "abort" {
                    *flow = ControlFlow::Exit;
                    return;
                }
                if v["cmd"] == "export" {
                    let id = v["id"].clone();
                    let path = match export::target(window.hwnd() as _, &v) {
                        Ok(Some(path)) => path,
                        Ok(None) => {
                            reply(json!({"id":id,"result":false}));
                            return;
                        }
                        Err(e) => {
                            reply(json!({"id":id,"error":e}));
                            return;
                        }
                    };
                    if app.allowed.iter().any(|p| {
                        p.to_string_lossy().to_lowercase() == path.to_string_lossy().to_lowercase()
                    }) {
                        reply(json!({"id":id,"error":"Choose a different file name"}));
                        return;
                    }
                    let proxy = export_proxy.clone();
                    if v["format"] == "pdf" {
                        if export::pdf(&web, path, proxy, id.clone()).is_err() {
                            reply(json!({"id":id,"error":"PDF export failed"}));
                        }
                    } else {
                        std::thread::spawn(move || {
                            let result = STANDARD
                                .decode(v["bytes"].as_str().unwrap_or(""))
                                .map_err(|e| e.to_string())
                                .and_then(|bytes| {
                                    files::write(&path, &bytes).map_err(|e| e.to_string())
                                });
                            export::reply(proxy, id, result)
                        });
                    }
                    return;
                }
                if v["cmd"] == "spell" {
                    let _ = sender.send(v);
                    return;
                }
                if v["cmd"] == "init" {
                    unsafe {
                        SetPropW(
                            window.hwnd() as _,
                            w!("RustNote.SessionWindow.v1"),
                            window.hwnd() as _,
                        );
                    }
                    ready = true
                }
                match app.command(&window, &mut v) {
                    Ok(_) if v["cmd"] == "persist" && v["exit"] == true => {
                        *flow = ControlFlow::Exit
                    }
                    Ok(_) if v["cmd"] == "staged" || v["cmd"] == "show" => {
                        *flow = app
                            .launch
                            .deadline
                            .map_or(ControlFlow::Wait, ControlFlow::WaitUntil);
                    }
                    Ok(val) => {
                        if !v["id"].is_null() {
                            let mut response = json!({"id":v["id"]});
                            response["result"] = val;
                            reply(response)
                        }
                    }
                    Err(e) => reply(json!({"id":v["id"],"error":e})),
                }
            }
            _ => {}
        }
    })
}
