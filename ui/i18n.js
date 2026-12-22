'use strict';
// English keys double as fallback text. Each pair is [zh-Hans, zh-Hant].
const uiStrings = {
  "Scroll tabs left": ["向左卷动标签页", "向左捲動分頁"],
  "Scroll tabs right": ["向右卷动标签页", "向右捲動分頁"],
  "New tab (Ctrl+N)": ["新建标签页 (Ctrl+N)", "新增分頁 (Ctrl+N)"],
  "Minimize": ["最小化", "最小化"],
  "Maximize or restore": ["最大化或还原", "最大化或還原"],
  "Close and keep tabs": ["关闭并保留标签页", "關閉並保留分頁"],
  "File": ["文件", "檔案"],
  "Format Painter (Ctrl+Shift+C to copy, Ctrl+Shift+V to apply, double-click to repeat)": ["格式刷（Ctrl+Shift+C 复制格式，Ctrl+Shift+V 粘贴格式，按两下可连续套用）", "格式刷（Ctrl+Shift+C 複製格式，Ctrl+Shift+V 貼上格式，按兩下可連續套用）"],
  "Font size (pt)": ["字级（点）", "字級（點）"],
  "Lists": ["列表", "清單"],
  "Settings": ["设置", "設定"],
  "Find": ["寻找", "尋找"],
  "Next": ["下一个", "下一個"],
  "Replace with": ["取代为", "取代為"],
  "Replace": ["取代", "取代"],
  "Close search": ["关闭搜索", "關閉搜尋"],
  "Back": ["返回", "返回"],
  "Text formatting": ["文本格式", "文字格式"],
  "Font": ["字体", "字型"],
  "Font family": ["字体系列", "字型系列"],
  "Style": ["样式", "樣式"],
  "Regular": ["标准", "標準"],
  "Bold": ["粗体", "粗體"],
  "Italic": ["斜体", "斜體"],
  "Bold italic": ["粗斜体", "粗斜體"],
  "Size": ["大小", "大小"],
  "Font size in points": ["字体大小（点）", "字型大小（點）"],
  "The sound of the waves calms my mind.": ["海浪的声音平静了我的心灵。", "海浪的聲音平靜了我的心靈。"],
  "Recent files": ["最近使用", "最近使用"],
  "Page setup": ["版面设置", "版面設定"],
  "Paper size": ["纸张大小", "紙張大小"],
  "Orientation": ["方向", "方向"],
  "Portrait": ["直向", "直向"],
  "Landscape": ["横向", "橫向"],
  "Margins": ["边界", "邊界"],
  "OK": ["确定", "確定"],
  "Cancel": ["取消", "取消"],
  "Action failed": ["操作失败", "操作失敗"],
  "Untitled.md": ["未命名.md", "未命名.md"],
  "Untitled": ["未命名", "未命名"],
  "Wait for the file operation to finish before closing.": ["请等文件处理完成再关闭", "請等檔案處理完成再關閉"],
  "Could not save drafts": ["无法保存草稿", "無法儲存草稿"],
  "Back to note": ["返回笔记", "返回筆記"],
  "Note content": ["笔记内容", "筆記內容"],
  "Close tab (Ctrl+W)": ["关闭标签页 (Ctrl+W)", "關閉分頁 (Ctrl+W)"],
  "Save changes?": ["要保存变更吗？", "要儲存變更嗎？"],
  "Save": ["保存", "儲存"],
  "Don’t save": ["不保存", "不儲存"],
  "Ln ": ["行 ", "行 "],
  ", Col ": ["，列 ", "，列 "],
  " characters": [" 个字符", " 個字元"],
  "Rich note": ["图文笔记", "圖文筆記"],
  "Rich text": ["格式文本", "格式文字"],
  "Plain text": ["纯文本", "純文字"],
  "Save as an .rnote file to add attachments.": ["加入附件需要另存 .rnote 文件", "加入附件需要另存 .rnote 檔案"],
  "This file is open in another tab": ["此文件已在其他标签页打开", "此檔案已在其他分頁開啟"],
  "Choose another file name to avoid overwriting the other note.": ["请选择其他文件名，避免覆盖另一份笔记。", "請選擇其他檔名，避免覆蓋另一份筆記。"],
  "Replace existing file?": ["取代现有文件？", "取代現有檔案？"],
  "Text files omit images, PDFs and formatting.": ["TXT 只会保留文本，不含图片、PDF 和格式。", "TXT 只會保留文字，不含圖片、PDF 和格式。"],
  "This note has no text. The text file will be empty.": ["这份笔记没有文本，保存后会得到空白的 TXT 档。", "這份筆記沒有文字，儲存後會得到空白的 TXT 檔。"],
  "Save a plain text copy?": ["另存纯文本副本？", "另存純文字副本？"],
  "\nYour original note will be kept.": ["\n原本的图文笔记会继续保留。", "\n原本的圖文筆記會繼續保留。"],
  "Save TXT": ["保存 TXT", "儲存 TXT"],
  "Text copy saved. Original note kept.": ["已另存 TXT 副本，原笔记仍保留", "已另存 TXT 副本，原筆記仍保留"],
  "Saved": ["已保存", "已儲存"],
  "Drag to resize. Double-click to reset.": ["左右拖曳调整大小，按两下还原", "左右拖曳調整大小，按兩下還原"],
  "Resize attachment": ["调整附件宽度", "調整附件寬度"],
  "Cannot display attachment": ["无法显示附件", "無法顯示附件"],
  "Loading…": ["加载中…", "載入中…"],
  "Cannot display this page": ["无法显示此页", "無法顯示此頁"],
  "Previous page": ["上一页", "上一頁"],
  "Next page": ["下一页", "下一頁"],
  "Cannot preview PDF": ["无法预览 PDF", "無法預覽 PDF"],
  "Cannot preview ": ["无法预览 ", "無法預覽 "],
  "Remove attachment": ["移除附件", "移除附件"],
  "Each file must be 64 MB or smaller.": ["单一文件上限为 64 MB", "單一檔案上限為 64 MB"],
  "Unsupported file format": ["不支持此文件格式", "不支援此檔案格式"],
  "Image": ["图片", "圖片"],
  "Could not open recent file": ["无法打开最近使用的文件", "無法開啟最近使用的檔案"],
  "Close": ["关闭", "關閉"],
  "‹  Back to File": ["‹　返回文件菜单", "‹　返回檔案選單"],
  "No recent files": ["没有最近使用的文件", "沒有最近使用的檔案"],
  "Clear list": ["清除列表", "清除清單"],
  "Recent files cleared": ["已清除最近使用的列表", "已清除最近使用的清單"],
  "New tab": ["新建标签页", "新增分頁"],
  "New window": ["新建窗口", "新增視窗"],
  "New Markdown tab": ["新建 Markdown 标签页", "新增 Markdown 分頁"],
  "Open": ["打开", "開啟"],
  "Save as": ["另存为", "另存新檔"],
  "Save all": ["全部保存", "全部儲存"],
  "Print": ["打印", "列印"],
  "Close tab": ["关闭标签页", "關閉分頁"],
  "Close window": ["关闭窗口", "關閉視窗"],
  "Exit": ["结束", "結束"],
  "Format Painter locked. Press Esc to stop.": ["连续格式刷，按 Esc 结束", "連續格式刷，按 Esc 結束"],
  "Select the source text first.": ["请先选取来源文本", "請先選取來源文字"],
  "Bulleted list": ["项目符号", "項目符號"],
  "Numbered list": ["编号列表", "編號清單"],
  "Checklist": ["待办列表", "待辦清單"],
  "[] + Space": ["[] + 空白键", "[] + 空白鍵"],
  "Insert link": ["插入链接", "插入連結"],
  "URL": ["网址", "網址"],
  "Insert": ["插入", "插入"],
  "Enter a valid URL.": ["请输入有效的网址", "請輸入有效的網址"],
  "Select a word, Chinese phrase or pinyin.": ["请选取单字、中文词语或拼音", "請選取單字、中文詞語或拼音"],
  "Correction": ["建议更正", "建議更正"],
  "Spelling": ["拼写", "拼寫"],
  "Convert to pinyin": ["转成拼音", "轉成拼音"],
  "No other suggestions": ["没有其他建议", "沒有其他建議"],
  "Spelling and pinyin": ["拼写与拼音建议", "拼寫與拼音建議"],
  "Cut": ["剪切", "剪下"],
  "Copy": ["复制", "複製"],
  "Select all": ["全部选取", "全部選取"],
  "No matches found": ["找不到相符的文本", "找不到相符的文字"],
  "Formatting copied": ["已复制格式", "已複製格式"],
  "Press Ctrl+Shift+C to copy formatting first.": ["请先按 Ctrl+Shift+C 复制格式", "請先按 Ctrl+Shift+C 複製格式"],
  "Select text to format.": ["请选取要套用格式的文本", "請選取要套用格式的文字"],
  "Go to line": ["移至行", "移至行"],
  "Line number": ["行号", "行號"],
  "Go": ["移至", "移至"],
  "Could not load notes": ["无法加载笔记", "無法載入筆記"],
  "Language": ["语言", "語言"],
  "Keyboard shortcuts": ["快捷键", "快捷鍵"],
  " character": [" 个字符", " 個字元"],
  "Ctrl+N / T   New tab     Ctrl+Shift+N   New window\nCtrl+O   Open     Ctrl+S   Save     Ctrl+Shift+S   Save as\nCtrl+Alt+S   Save all     Ctrl+P   Print\nCtrl+W   Close tab     Ctrl+Tab   Switch tabs\nCtrl+PgUp / PgDn   Previous / next tab\nTab / Shift+Tab   Indent / outdent\nCtrl+F   Find     Ctrl+H   Replace\nCtrl+B / I / K   Bold / italic / link\nCtrl+Shift+C / V   Copy / apply formatting\nCtrl+> / <   Change font size by 1 pt\n* or a number + Space   Start a list\n[] + Space   Checklist     Ctrl+Enter   Toggle task\nPinch to zoom     Ctrl++ / - / 0   Zoom in / out / reset\nF7   Spelling and pinyin\nAlt+Y / N   Save / discard when closing a tab\n← / →   Select     Enter   Confirm     Esc   Cancel\nAlt+F4   Close and keep tabs": ["Ctrl+N / T　新建标签页　Ctrl+Shift+N　新窗口\nCtrl+O　打开文件\nCtrl+S　保存　　Ctrl+Shift+S　另存为\nCtrl+Alt+S　全部保存　　Ctrl+P　打印\nCtrl+W　关闭标签页　　Ctrl+Tab　切换标签页\nCtrl+PgUp　上一个标签页　Ctrl+PgDn　下一个标签页\nTab / Shift+Tab　增加或减少选取段落的缩进\nCtrl+F　寻找　　Ctrl+H　取代\nCtrl+B / I / K　粗体、斜体、链接\nCtrl+Shift+C / V　复制格式、粘贴格式\nCtrl+> / Ctrl+<　字级增加或减少 1 pt\n行首输入 * 或数字再按空白键　创建列表\n[] + 空白键　创建待办列表　Ctrl+Enter　切换完成状态\n触摸板双指张开或捏合　放大或缩小\nCtrl+加号 / 减号 / 0　放大、缩小、还原\nF7　拼写与拼音建议\n关闭标签页时　Alt+Y 保存　Alt+N 不保存\n← / →　选择按钮　Enter 确认　Esc 取消\nAlt+F4　关闭并保留标签页", "Ctrl+N / T　新增分頁　Ctrl+Shift+N　新視窗\nCtrl+O　開啟檔案\nCtrl+S　儲存　　Ctrl+Shift+S　另存新檔\nCtrl+Alt+S　全部儲存　　Ctrl+P　列印\nCtrl+W　關閉分頁　　Ctrl+Tab　切換分頁\nCtrl+PgUp　上一個分頁　Ctrl+PgDn　下一個分頁\nTab / Shift+Tab　增加或減少選取段落的縮排\nCtrl+F　尋找　　Ctrl+H　取代\nCtrl+B / I / K　粗體、斜體、連結\nCtrl+Shift+C / V　複製格式、貼上格式\nCtrl+> / Ctrl+<　字級增加或減少 1 pt\n行首輸入 * 或數字再按空白鍵　建立清單\n[] + 空白鍵　建立待辦清單　Ctrl+Enter　切換完成狀態\n觸控板雙指張開或捏合　放大或縮小\nCtrl+加號 / 減號 / 0　放大、縮小、還原\nF7　拼寫與拼音建議\n關閉分頁時　Alt+Y 儲存　Alt+N 不儲存\n← / →　選擇按鈕　Enter 確認　Esc 取消\nAlt+F4　關閉並保留分頁"],
  "Invalid attachment ID": ["附件识别码无效", "附件識別碼無效"],
  "Attachment missing. Keep the session folder and restore the missing file.": ["找不到笔记附件。请保留工作阶段文件夹并还原附件。", "找不到筆記附件。請保留工作階段資料夾並還原附件。"],
  "Could not save the session": ["无法保存工作阶段", "無法儲存工作階段"],
  "Invalid attachment": ["附件错误", "附件錯誤"],
  "Missing attachment. Session left unchanged.": ["附件遗失，未覆盖工作阶段", "附件遺失，未覆蓋工作階段"],
  "Choose a text or .rnote file.": ["请选择文本文件或 .rnote 文件", "請選擇文字檔或 .rnote 檔案"],
  "Incomplete UTF-16 text": ["UTF-16 文本不完整", "UTF-16 文字不完整"],
  "Could not read UTF-16 text": ["无法读取 UTF-16 文本", "無法讀取 UTF-16 文字"],
  "Choose a UTF-8 file or a UTF-16 file with a byte order mark.": ["请打开 UTF-8 或含 BOM 的 UTF-16 文本文件", "請開啟 UTF-8 或含 BOM 的 UTF-16 文字檔"],
  "Unsupported format": ["不支持此格式", "不支援此格式"],
  "Invalid RustNote file": ["图文笔记格式错误", "圖文筆記格式錯誤"],
  "Unsupported note version": ["无法读取此版本的笔记", "無法讀取此版本的筆記"],
  "Could not open as text": ["无法当作文本打开", "無法當作文字開啟"],
  "Could not clear recent files": ["无法清除最近使用的列表", "無法清除最近使用的清單"],
  "Select a file": ["请选择文件", "請選擇檔案"],
  "Recent files changed. Select the file again.": ["最近使用的列表已变更，请重新选取。", "最近使用的清單已變更，請重新選取。"],
  "Image.tiff": ["图片.tiff", "圖片.tiff"],
  "Could not read image": ["无法读取图片", "無法讀取圖片"],
  "Choose a save location": ["请选择保存位置", "請選擇儲存位置"],
  "Choose a file type and location again": ["请重新选择文件格式及位置", "請重新選擇檔案格式及位置"],
  "No content": ["没有内容", "沒有內容"],
  "Application data folder missing": ["找不到应用程序文件夹", "找不到應用程式資料夾"],
  "Cannot open another window": ["目前无法再开新窗口", "目前無法再開新視窗"],
  "Cannot read session. Original file kept.": ["工作阶段无法读取，已保留原档。", "工作階段無法讀取，已保留原檔。"],
  "Invalid session. Original file kept.": ["工作阶段格式错误，已保留原档。", "工作階段格式錯誤，已保留原檔。"],
  "RustNote could not start. Check that Microsoft Edge WebView2 Runtime is installed.\n{e}": ["无法启动 RustNote，请检查 Microsoft Edge WebView2 Runtime 是否已安装。\n{e}", "無法啟動 RustNote，請檢查 Microsoft Edge WebView2 Runtime 是否已安裝。\n{e}"],
  "Could not restore session": ["无法还原工作阶段", "無法還原工作階段"],
};
let uiLanguage='en';
function savedLanguage(){
 try{return localStorage.getItem('rustnote.language')}catch{return null}
}
function tr(key){
 if(uiLanguage==='en'||!Object.hasOwn(uiStrings,key))return key;
 return uiStrings[key][uiLanguage==='zh-Hans'?0:1];
}
// Bind only the app shell at startup, before any user documents are mounted.
const chromeBindings=[];
const shellText=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(shellText.nextNode()){
 const node=shellText.currentNode, key=node.data.trim();
 if(Object.hasOwn(uiStrings,key))chromeBindings.push(()=>node.data=tr(key));
}
for(const node of document.querySelectorAll('[title],[aria-label],[placeholder]')){
 for(const attr of ['title','aria-label','placeholder']){
  const key=node.getAttribute(attr);
  if(key)chromeBindings.push(()=>node.setAttribute(attr,tr(key)));
 }
}
function translateChrome(){
 for(const render of chromeBindings)render();
 document.querySelectorAll('button[title]').forEach(n=>n.setAttribute('aria-label',n.title));
}
function translateControl(node){
 for(const attr of ['title','aria-label']){
  const value=node.getAttribute(attr);
  if(!value)continue;
  const key=Object.keys(uiStrings).find(k=>k===value||uiStrings[k].includes(value));
  if(key)node.setAttribute(attr,tr(key));
 }
}
