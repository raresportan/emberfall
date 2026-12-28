import Cocoa
import WebKit
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let m = NSMenu(), item = NSMenuItem(), sub = NSMenu()
m.addItem(item)
item.submenu = sub
sub.addItem(withTitle:"Full Screen",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f").keyEquivalentModifierMask = [.control,.command]
sub.addItem(withTitle:"Minimize",action:#selector(NSWindow.miniaturize(_:)),keyEquivalent:"m")
sub.addItem(withTitle:"Quit Emberfall",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
app.mainMenu = m
let frame = NSScreen.main!.visibleFrame
let width = min(frame.width*0.94, (frame.height-38)*1.6, 1600)
let window = NSWindow(contentRect:NSMakeRect(0,0,width,width/1.6),styleMask:[.titled,.closable,.miniaturizable,.resizable,.fullSizeContentView],backing:.buffered,defer:false)
window.titleVisibility = .hidden
window.titlebarAppearsTransparent = true
window.backgroundColor = .black
window.minSize = NSMakeSize(780,490)
window.isReleasedWhenClosed = false
window.center()
let config = WKWebViewConfiguration()
#if !TEST
class Save:NSObject,WKScriptMessageHandler {
 func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
 if let n = message.body as? Int, (0...7).contains(n){ UserDefaults.standard.set(n,forKey:"garden") }
 }
}
config.userContentController.add(Save(),name:"save")
config.userContentController.addUserScript(WKUserScript(source:"window.savedGarden = \(UserDefaults.standard.integer(forKey:"garden"))",injectionTime:.atDocumentStart,forMainFrameOnly:true))
#endif
config.mediaTypesRequiringUserActionForPlayback = .all
let web = WKWebView(frame:window.contentView!.bounds,configuration:config)
window.contentView = web
let url = Bundle.main.url(forResource:"garden",withExtension:"html")!
web.loadFileURL(url,allowingReadAccessTo:url)
window.makeKeyAndOrderFront(nil)
window.makeFirstResponder(web)
app.activate(ignoringOtherApps:true)
class Delegate:NSObject,NSApplicationDelegate {
 func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
}
let delegate = Delegate()
app.delegate = delegate
#if TEST
DispatchQueue.main.asyncAfter(deadline:.now()+2){
 web.evaluateJavaScript("testGame()"){ v,e in print(v as Any,e as Any)
 let cfg = WKSnapshotConfiguration()
 cfg.snapshotWidth = 540
 web.takeSnapshot(with:cfg){ im,_ in
 try! NSBitmapImageRep(data:im!.tiffRepresentation!)!.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"work/check.png"))
 exit(0)
 }
 }
}
#endif
app.run()
