use serde::{Deserialize, Serialize};
use windows_sys::Win32::{
    Foundation::{HWND, RECT},
    UI::WindowsAndMessaging::*,
};

// rcNormalPosition uses workspace coordinates. Round-trip it with the same API
// so a taskbar at the left/top never shifts the window on repeated launches.
#[derive(Serialize, Deserialize, Debug, PartialEq)]
pub struct Placement {
    left: i32,
    top: i32,
    right: i32,
    bottom: i32,
    pub maximized: bool,
}

fn empty() -> WINDOWPLACEMENT {
    WINDOWPLACEMENT {
        length: size_of::<WINDOWPLACEMENT>() as u32,
        ..Default::default()
    }
}

impl Placement {
    pub fn capture(hwnd: HWND) -> Option<Self> {
        let mut info = empty();
        if unsafe { GetWindowPlacement(hwnd, &mut info) } == 0 {
            return None;
        }
        let RECT {
            left,
            top,
            right,
            bottom,
        } = info.rcNormalPosition;
        Some(Self {
            left,
            top,
            right,
            bottom,
            maximized: info.showCmd == SW_SHOWMAXIMIZED as u32
                || (info.showCmd == SW_SHOWMINIMIZED as u32
                    && info.flags & WPF_RESTORETOMAXIMIZED != 0),
        })
    }
    pub fn restore_hidden(&self, hwnd: HWND) -> bool {
        let Self {
            left,
            top,
            right,
            bottom,
            ..
        } = *self;
        if !(100..=65536).contains(&right.saturating_sub(left))
            || !(80..=65536).contains(&bottom.saturating_sub(top))
        {
            return false;
        }
        let mut info = empty();
        info.showCmd = SW_HIDE as u32;
        info.rcNormalPosition = RECT {
            left,
            top,
            right,
            bottom,
        };
        // Windows also corrects the position if the old monitor was removed.
        unsafe { SetWindowPlacement(hwnd, &info) != 0 }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::core::w;
    #[test]
    fn restores_normal_rect_on_hidden_window() {
        unsafe {
            let h = CreateWindowExW(
                0,
                w!("STATIC"),
                w!("RustNote placement test"),
                WS_POPUP,
                12,
                16,
                480,
                300,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null(),
            );
            assert!(!h.is_null());
            let saved = Placement::capture(h).unwrap();
            let json = serde_json::to_value(&saved).unwrap();
            MoveWindow(h, 20, 20, 500, 310, 0);
            assert_ne!(Placement::capture(h).unwrap(), saved);
            assert!(serde_json::from_value::<Placement>(json)
                .unwrap()
                .restore_hidden(h));
            assert_eq!(Placement::capture(h).unwrap(), saved);
            assert_eq!(IsWindowVisible(h), 0);
            DestroyWindow(h);
        }
    }
}
