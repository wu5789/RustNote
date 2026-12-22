import AppKit
import WebKit
import PDFKit
import UniformTypeIdentifiers

typealias JSON = [String:Any]
struct Failure: LocalizedError {
    let reason: String
    init(_ text:String){reason=text}
    var errorDescription:String?{reason}
}
func core(_ request:JSON, _ url:URL) throws -> Any {
    var msg=request
    msg["nativePath"]=url.path
    let data=try JSONSerialization.data(withJSONObject:msg)
    let ptr=String(decoding:data,as:UTF8.self).withCString{rustnote_call($0)}!
    defer {rustnote_free(ptr)}
    let result=try JSONSerialization.jsonObject(with:Data(String(cString:ptr).utf8)) as! JSON
    if let error=result["error"] as? String {throw Failure(error)}
    return result["result"] ?? NSNull()
}
let fm=FileManager.default
let smoke=CommandLine.arguments.contains("--smoke-test")
let root=smoke ? fm.temporaryDirectory.appendingPathComponent(UUID().uuidString) :
    fm.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("RustNote")
let assets=Bundle.main.resourceURL!.appendingPathComponent("ui")
let entry=assets.appendingPathComponent("index.html")
let app=NSApplication.shared
let host=Host()

final class Host:NSObject,NSApplicationDelegate {
    var windows:[String:Editor]=[:]
    var quitting=false
    var closingIDs=[String]()
    var pending=[URL]()
    func create(_ id:String=UUID().uuidString)->Editor {
        let w=Editor(id)
        windows[id]=w
        w.start()
        return w
    }
    func applicationDidFinishLaunching(_ note:Notification){
        do {try fm.createDirectory(at:root,withIntermediateDirectories:true)}
        catch {NSAlert(error:error).runModal();exit(1)}
        let menu=NSMenu()
        func submenu(_ title:String)->NSMenu{
            let item=NSMenuItem()
            menu.addItem(item)
            let sub=NSMenu(title:title);item.submenu=sub
            return sub
        }
        let main=submenu("RustNote")
        main.addItem(withTitle:"About RustNote",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        main.addItem(.separator())
        main.addItem(withTitle:"Hide RustNote",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        main.addItem(withTitle:"Quit RustNote",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit=submenu("Edit")
        for (name,sel,k) in [("Undo","undo:","z"),("Redo","redo:","Z"),("Cut","cut:","x"),("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")] {
            edit.addItem(withTitle:name,action:NSSelectorFromString(sel),keyEquivalent:k)
        }
        let window=submenu("Window")
        window.addItem(withTitle:"Minimize",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        window.addItem(withTitle:"Zoom",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        app.windowsMenu=window;app.mainMenu=menu
        let ids=UserDefaults.standard.stringArray(forKey:"openWindows") ?? []
        let first=create(smoke ? "smoke" : ids.first ?? "main")
        if !smoke {for id in ids.dropFirst() where UUID(uuidString:id) != nil || id=="main" {_=create(id)}}
        first.queue+=pending;pending=[]
        app.activate(ignoringOtherApps:true)
        if smoke {DispatchQueue.main.asyncAfter(deadline:.now()+35){print("Startup timeout");exit(1)}}
    }
    func application(_ application:NSApplication, open urls:[URL]){
        let files=urls.filter{$0.isFileURL}
        if let w=windows.values.first(where:{$0.win.isKeyWindow}) ?? windows.values.first{
            w.queue+=files;w.flush()
        }else{pending+=files}
    }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply{
        if windows.isEmpty{return .terminateNow}
        closingIDs=Array(windows.keys)
        quitting=true
        for w in Array(windows.values) {w.stop()}
        return .terminateCancel
    }
    func closed(_ editor:Editor){
        if !smoke && (quitting || windows.count==1) {
            UserDefaults.standard.set(quitting ? closingIDs : [editor.id],forKey:"openWindows")
        }
        editor.finished=true
        editor.web.configuration.userContentController.removeScriptMessageHandler(forName:"rustnote")
        editor.win.close()
        windows.removeValue(forKey:editor.id)
        if windows.isEmpty {app.terminate(nil)}
    }
}

final class Editor:NSObject,NSWindowDelegate,WKScriptMessageHandler,WKNavigationDelegate {
    let win:NSWindow
    let web:WKWebView
    let session:URL
    let id:String
    var ready=false,finished=false
    var queue=[URL]()
    var allowed=Set<URL>()
    var target:URL?
    init(_ id:String){
        self.id=id
        session=root.appendingPathComponent("workspace-"+id+".json")
        let config=WKWebViewConfiguration()
        let script="window.ipc=window.webkit.messageHandlers.rustnote; window.isRustNoteMac=true;"
        config.userContentController.addUserScript(WKUserScript(source:script,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        web=WKWebView(frame:NSRect(x:0,y:0,width:900,height:660),configuration:config)
        win=NSWindow(contentRect:web.frame,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        super.init()
        win.title="RustNote";win.delegate=self;win.isReleasedWhenClosed=false
        win.minSize=NSSize(width:260,height:310);win.appearance=NSAppearance(named:.darkAqua)
        win.backgroundColor=NSColor(white:0.115,alpha:1);web.underPageBackgroundColor=win.backgroundColor
        win.contentView=web;web.autoresizingMask=[.width,.height];win.center();win.setFrameAutosaveName("RustNote-"+id)
        web.navigationDelegate=self
        web.configuration.userContentController.add(self,name:"rustnote")
    }
    func start(){win.makeKeyAndOrderFront(nil);web.loadFileURL(entry,allowingReadAccessTo:assets)}
    func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url?.standardizedFileURL==entry.standardizedFileURL ? .allow:.cancel)
    }
    func windowShouldClose(_ sender:NSWindow)->Bool{stop();return false}
    func stop(){
        if !ready {host.closed(self);return}
        if !finished {web.evaluateJavaScript("if(window.quit)window.quit()")}
    }
    func send(_ function:String,_ data:JSON){
        guard let raw=try? JSONSerialization.data(withJSONObject:data) else{return}
        web.evaluateJavaScript(function+"("+String(decoding:raw,as:UTF8.self)+")")
    }
    func read(_ file:URL)throws->JSON{
        let d=try core(["cmd":"read"],file) as! JSON
        if d["path"] != nil{allowed.insert(file.standardizedFileURL)}
        _=try? core(["cmd":"remember","file":file.path],session)
        return d
    }
    func flush(){
        guard ready else{return}
        for file in queue {
            do{send("window.macOpen",try read(file))}
            catch{NSAlert(error:error).runModal()}
        }
        queue=[]
    }
    func choose(_ ext:String,_ original:String?=nil)->URL? {
        let panel=NSSavePanel()
        panel.canCreateDirectories=true;panel.isExtensionHidden=false
        if let type=UTType(filenameExtension:ext){panel.allowedContentTypes=[type]}
        var base="Untitled"
        if let path=original,allowed.contains(URL(fileURLWithPath:path).standardizedFileURL){
            let url=URL(fileURLWithPath:path)
            panel.directoryURL=url.deletingLastPathComponent()
            base=url.deletingPathExtension().lastPathComponent
        }
        panel.nameFieldStringValue=base+"."+ext
        guard panel.runModal() == .OK,let url=panel.url,url.pathExtension.lowercased()==ext else{return nil}
        return url
    }
    func printNote(_ destination:URL?)throws{
        let info=NSPrintInfo.shared.copy() as! NSPrintInfo
        info.horizontalPagination = .fit
        info.isVerticallyCentered=false
        if let url=destination{
            info.jobDisposition = .save
            info.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL]=url
        }
        let op=web.printOperation(with:info)
        op.showsPrintPanel=destination==nil
        op.view?.frame=NSRect(origin:.zero,size:info.paperSize)
        if !op.run() && destination != nil {throw Failure("PDF export failed")}
    }
    func execute(_ msg:JSON) throws -> Any {
        let cmd=msg["cmd"] as? String ?? ""
        switch cmd{
        case "init":
            let state=try core(msg,session)
            if let s=(state as? JSON)?["session"] as? JSON,let tabs=s["tabs"] as? [JSON]{
                for t in tabs {if let path=t["path"] as? String {allowed.insert(URL(fileURLWithPath:path).standardizedFileURL)}}
            }
            return state
        case "recent","clearRecent","convert","persist","spell":return try core(msg,session)
        case "fonts":return NSFontManager.shared.availableFontFamilies
        case "staged","show":
            if !ready {
                ready=true;win.makeKeyAndOrderFront(nil);win.makeFirstResponder(web);flush()
                if smoke{DispatchQueue.main.asyncAfter(deadline:.now()+0.5){self.checkEditor()}}
            }
        case "open":
            let panel=NSOpenPanel()
            guard panel.runModal() == .OK,let url=panel.url else{return NSNull()}
            return try read(url)
        case "openRecent":
            guard let path=msg["path"] as? String,let recent=try core(["cmd":"recent"],session) as? [String],recent.contains(path) else{throw Failure("Select a file")}
            return try read(URL(fileURLWithPath:path))
        case "saveTarget":
            let rich=msg["rich"] as? Bool == true || msg["convert"] as? Bool == true
            let ext=rich ? "rnote" : msg["markdown"] as? Bool == true ? "md":"txt"
            target=choose(ext,msg["path"] as? String)
            if let url=target{return ["path":url.path,"rich":rich] as JSON}
        case "save":
            guard let path=msg["path"] as? String else{throw Failure("Missing path")}
            let url=URL(fileURLWithPath:path).standardizedFileURL
            guard (msg["chosen"] as? Bool == true ? target?.standardizedFileURL==url : allowed.contains(url)),
                (url.pathExtension.lowercased()=="rnote") == (msg["rich"] as? Bool == true) else{throw Failure("Choose a save location")}
            let result=try core(msg,url)
            target=nil;allowed.insert(url)
            _=try? core(["cmd":"remember","file":path],session)
            return result
        case "export":
            guard let ext=msg["format"] as? String,["docx","png","pdf","txt","md","zip","html","rtf","rnote"].contains(ext),let url=choose(ext) else{return false}
            guard !allowed.contains(url.standardizedFileURL) else{throw Failure("Choose a different file name")}
            if ext=="pdf"{try printNote(url)}
            else if let bytes=msg["bytes"] as? String,let data=Data(base64Encoded:bytes){try data.write(to:url,options:.atomic)}
            else{throw Failure("Export failed")}
            return true
        case "pdfPage":
            guard let raw=msg["data"] as? String,let data=Data(base64Encoded:raw),
                  let doc=PDFDocument(data:data),let page=doc.page(at:(msg["page"] as? Int ?? 1)-1) else{throw Failure("Cannot preview PDF")}
            let size=page.bounds(for:.cropBox).size
            let scale=min(2.5,1600/max(1,size.width),3000/max(1,size.height))
            let image=page.thumbnail(of:NSSize(width:size.width*scale,height:size.height*scale),for:.cropBox)
            guard let tiff=image.tiffRepresentation,let png=NSBitmapImageRep(data:tiff)?.representation(using:.png,properties:[:]) else{throw Failure("Cannot preview PDF")}
            return ["count":doc.pageCount,"png":png.base64EncodedString()] as JSON
        case "clipboard":
            let board=NSPasteboard.general
            if let urls=board.readObjects(forClasses:[NSURL.self],options:[.urlReadingFileURLsOnly:true]) as? [URL],!urls.isEmpty{
                return try urls.compactMap{(try core(["cmd":"read"],$0) as? JSON)?["attachment"]}
            }
            if let data=board.data(forType:.tiff){return [try core(["cmd":"convert","data":data.base64EncodedString()],session)]}
            return []
        case "window": _=host.create()
        case "exitAll": app.terminate(nil)
        case "print":try printNote(nil)
        case "max":win.zoom(nil)
        case "drag":if let event=app.currentEvent,event.type == .leftMouseDown{win.performDrag(with:event)}
        case "abort":host.closed(self)
        default:break
        }
        return NSNull()
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,let raw=message.body as? String,
              let v=try? JSONSerialization.jsonObject(with:Data(raw.utf8)) as? JSON else{return}
        do{
            if smoke {print("IPC",v["cmd"] ?? "")};let result=try execute(v)
            if let key=v["id"]{send("window.receive",["id":key,"result":result])}
            if v["cmd"] as? String=="persist" && v["exit"] as? Bool==true {host.closed(self)}
        }catch{
            if smoke{print(error);exit(1)}
            host.quitting=false
            send("window.receive",["id":v["id"] ?? NSNull(),"error":error.localizedDescription])
        }
    }
    func checkEditor(){
        web.evaluateJavaScript("""
        (()=>{addTab({text:'Mac test'});return loaded && ed().textContent.includes('Mac test') && NoteExport.formats(current).length===8 && !!window.ipc})()
        """){result,error in
            print("WKWebView smoke test",result as Any,error as Any)
            exit(result as? Bool==true ? 0:1)
        }
    }
}
app.setActivationPolicy(.regular)
app.delegate=host
app.run()
