use pinyin::ToPinyin;
use serde_json::{json, Value};
use spellbook::Dictionary;
use std::sync::OnceLock;
fn sound(s: &str, tones: bool) -> String {
    s.to_pinyin()
        .flatten()
        .map(|p| if tones { p.with_tone() } else { p.plain() })
        .collect::<Vec<_>>()
        .join(if tones { " " } else { "" })
}
pub fn handle(v: &Value) -> Value {
    static EN: OnceLock<Dictionary> = OnceLock::new();
    let en = EN.get_or_init(|| {
        Dictionary::new(
            include_str!("../assets/en.aff"),
            include_str!("../assets/en.dic"),
        )
        .expect("English dictionary")
    });
    if let Some(words) = v["words"].as_array() {
        return json!(words
            .iter()
            .filter_map(Value::as_str)
            .take(1000)
            .filter(|s| s.len() <= 40 && !en.check(s))
            .collect::<Vec<_>>());
    }
    let w = v["word"].as_str().unwrap_or("").trim();
    if w.chars().count() > 40 {
        return Value::Null;
    }
    let mut english = Vec::new();
    let han = !w.is_ascii();
    if !han && !en.check(w) {
        en.suggest(w, &mut english);
        english.truncate(6)
    }
    let key = if han {
        sound(w, false)
    } else {
        w.to_ascii_lowercase().replace([' ', '\''], "")
    };
    let mut cn = vec![];
    if (2..=30).contains(&key.len()) {
        for entry in include_str!("../assets/words.txt").lines() {
            if entry != w && sound(entry, false) == key {
                cn.push(json!([entry, sound(entry, true)]));
                if cn.len() >= 8 {
                    break;
                }
            }
        }
    }
    json!({"english":english,"cn":cn,"tone":sound(w,true)})
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn suggestions() {
        let test = handle(&json!({"words":["hello","speling"]}));
        assert_eq!(test, json!(["speling"]));
        assert!(handle(&json!({"word":"speling"}))
            .to_string()
            .contains("spelling"));
        assert!(handle(&json!({"word":"nihao"}))
            .to_string()
            .contains("你好"));
    }
}
