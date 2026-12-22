use crate::placement::Placement;
use std::time::{Duration, Instant};
use tao::{platform::windows::WindowExtWindows, window::Window};
use windows_sys::{
    core::w,
    Win32::{
        Graphics::{Dwm::*, Gdi::*},
        UI::WindowsAndMessaging::*,
    },
};

pub const PAPER: (u8, u8, u8, u8) = (30, 30, 30, 255);

fn attr(window: &Window, key: DWMWINDOWATTRIBUTE, enabled: bool) -> bool {
    let flag = i32::from(enabled);
    unsafe {
        DwmSetWindowAttribute(
            window.hwnd() as _,
            key as u32,
            (&flag as *const i32).cast(),
            size_of::<i32>() as u32,
        ) >= 0
    }
}

pub struct Launch {
    pub maximized: bool,
    cloaked: bool,
    shown: bool,
    pub deadline: Option<Instant>,
}

impl Launch {
    pub fn prepare(window: &Window, bounds: Option<Placement>) -> Self {
        attr(window, DWMWA_USE_IMMERSIVE_DARK_MODE, true);
        attr(window, DWMWA_TRANSITIONS_FORCEDISABLED, true);
        let maximized = bounds.is_some_and(|b| b.restore_hidden(window.hwnd() as _) && b.maximized);
        Self {
            maximized,
            cloaked: false,
            shown: false,
            deadline: None,
        }
    }
    // Tao paints the frame, WebView2 paints the page. Wry's intervening
    // child HWND has no class brush, so also cover its first WM_ERASEBKGND.
    pub fn prepare_host(&self, window: &Window) {
        unsafe {
            let child = FindWindowExW(
                window.hwnd() as _,
                std::ptr::null_mut(),
                w!("WRY_WEBVIEW"),
                std::ptr::null(),
            );
            if !child.is_null() && GetClassLongPtrW(child, GCLP_HBRBACKGROUND) == 0 {
                let brush = CreateSolidBrush(0x001e1e1e);
                if !brush.is_null() {
                    // A class brush lives until the window class is unregistered.
                    SetClassLongPtrW(child, GCLP_HBRBACKGROUND, brush as isize);
                    if GetClassLongPtrW(child, GCLP_HBRBACKGROUND) != brush as usize {
                        DeleteObject(brush);
                    }
                }
            }
        }
    }
    fn display(&self, window: &Window) {
        window.set_visible(true);
        if self.maximized {
            window.set_maximized(true)
        }
        unsafe {
            RedrawWindow(
                window.hwnd() as _,
                std::ptr::null(),
                std::ptr::null_mut(),
                RDW_INVALIDATE | RDW_ERASE | RDW_ALLCHILDREN | RDW_UPDATENOW,
            );
        }
    }
    // Let the renderer lay out at the final size behind the compositor.
    // If cloaking is unavailable, keep the window hidden until reveal.
    pub fn stage(&mut self, window: &Window) {
        if self.shown || self.deadline.is_some() {
            return;
        }
        // WebView2 can throttle both timers and frame callbacks when occluded.
        // Keep a native wakeup so this window cannot wait on the renderer forever.
        self.deadline = Some(Instant::now() + Duration::from_millis(100));
        if attr(window, DWMWA_CLOAK, true) {
            self.cloaked = true;
            self.display(window);
        }
    }
    pub fn reveal(&mut self, window: &Window) {
        if self.shown {
            return;
        }
        self.shown = true;
        self.deadline = None;
        if self.cloaked {
            attr(window, DWMWA_CLOAK, false);
            self.cloaked = false;
        } else {
            self.display(window);
        }
        window.set_focus();
    }
}
