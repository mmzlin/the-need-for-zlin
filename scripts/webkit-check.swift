// Otevře hru ve WebKitu (jádro Safari na iPhonu, iPadu i Macu) a spustí v ní kontrolu. Jen macOS, bez Xcode.
// Použití: webkit-check <adresa> <soubor.js> <výraz vracející pole chyb> [snímek.png šířka výška]
import Cocoa
import WebKit

let args = CommandLine.arguments
if args.count < 4 {
  print("použití: webkit-check <adresa> <soubor.js> <výraz> [snímek.png šířka výška]")
  exit(2)
}
let script = (try? String(contentsOfFile: args[2], encoding: .utf8)) ?? ""
let size = args.count >= 7 ? NSSize(width: Double(args[5]) ?? 1320, height: Double(args[6]) ?? 1320) : NSSize(width: 1320, height: 1320)

final class Runner: NSObject, WKNavigationDelegate {
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
    view.callAsyncJavaScript(script + "\nconst out = await (" + args[3] + ");\nreturn JSON.stringify(out);", arguments: [:], in: nil, in: .page) { result in
      switch result {
      case .failure(let error):
        print("chyba: \((error as NSError).userInfo)")
        exit(1)
      case .success(let value):
        print(value as? String ?? "nic")
        guard args.count >= 7 else { exit((value as? String) == "[]" ? 0 : 1) }
        view.takeSnapshot(with: nil) { image, _ in
          if let data = image?.tiffRepresentation, let png = NSBitmapImageRep(data: data)?.representation(using: .png, properties: [:]) {
            try? png.write(to: URL(fileURLWithPath: args[4]))
          }
          exit(0)
        }
      }
    }
  }
  func webView(_ view: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { print("chyba: \(error)"); exit(1) }
  func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { print("chyba: \(error)"); exit(1) }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let view = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: config)
let runner = Runner()
view.navigationDelegate = runner
// Zakryté okno WebKit uspí a hra by stála. Proto leží nad ostatními, ale je neviditelné a myš jím prochází.
let window = NSWindow(contentRect: NSRect(origin: .zero, size: size), styleMask: [.borderless], backing: .buffered, defer: false)
window.contentView = view
window.level = .floating
window.isOpaque = false
window.alphaValue = 0.01
window.ignoresMouseEvents = true
window.orderFrontRegardless()
view.load(URLRequest(url: URL(string: args[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + 100) { print("chyba: nestihlo se za 100 s"); exit(1) }
app.run()
