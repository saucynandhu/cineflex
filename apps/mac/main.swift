import AppKit
import CryptoKit
import WebKit

// Cineflex for Mac: the website in its own window, without ads or pop-ups.
// The site itself updates on its own; Updater replaces this shell when a new one is released.

let environment = ProcessInfo.processInfo.environment
let site = URL(string: environment["CINEFLEX_SITE"] ?? "https://netflixdupe.vercel.app/")!
let appVersion = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
let black = NSColor(red: 0x14 / 255, green: 0x14 / 255, blue: 0x14 / 255, alpha: 1)

// MARK: - Rules

/// Which servers to block and which outside links may open in the browser. They come from the
/// site, so they can be changed without a new app; the copy in the app is for the first start.
struct Rules: Codable {
    var open: [String]
    var block: [String]

    static let saved = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Cineflex/rules.json")

    static func load() -> Rules {
        for url in [saved, Bundle.main.url(forResource: "rules", withExtension: "json")].compactMap({ $0 }) {
            if let data = try? Data(contentsOf: url), let rules = try? JSONDecoder().decode(Rules.self, from: data) { return rules }
        }
        return Rules(open: [], block: [])
    }

    static func refresh() async -> Rules? {
        let request = URLRequest(url: site.appendingPathComponent("app/rules.json"), cachePolicy: .reloadIgnoringLocalCacheData)
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200,
              let rules = try? JSONDecoder().decode(Rules.self, from: data) else { return nil }
        try? FileManager.default.createDirectory(at: saved.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? data.write(to: saved, options: .atomic)
        return rules
    }

    static func matches(_ host: String?, _ domains: [String]) -> Bool {
        guard let host = host?.lowercased() else { return false }
        return domains.contains { host == $0 || host.hasSuffix("." + $0) }
    }

    /// WebKit's own content blocker format.
    var contentRules: String {
        let list = block.map { domain -> [String: Any] in
            let pattern = "^[a-z]+://([^/:]+\\.)?" + domain.replacingOccurrences(of: ".", with: "\\.") + "[:/]"
            return ["trigger": ["url-filter": pattern], "action": ["type": "block"]]
        }
        return String(data: try! JSONSerialization.data(withJSONObject: list), encoding: .utf8)!
    }
}

// MARK: - Updates

/// Downloads a newer release, checks that it was signed with our key, and swaps the app for it.
@MainActor
final class Updater {
    private struct Release: Codable {
        struct File: Codable { var url: URL; var sha256: String; var signature: String }
        var version: String
        var mac: File
    }

    private static let feed = URL(string: environment["CINEFLEX_UPDATES"]
        ?? "https://github.com/saucynandhu/cineflex/releases/latest/download/latest.json")!
    private var busy = false
    private var ready: (app: URL, version: String)?
    private var offered = false

    func check(userAsked: Bool) async {
        if ready != nil {
            if userAsked { offerRestart() }
            return
        }
        guard !busy else { return }
        busy = true
        defer { busy = false; offered = true }
        do {
            let request = URLRequest(url: Self.feed, cachePolicy: .reloadIgnoringLocalCacheData)
            let release = try JSONDecoder().decode(Release.self, from: try await download(request))
            guard release.version.compare(appVersion, options: .numeric) == .orderedDescending else {
                if userAsked { show("Cineflex is up to date", "You have version \(appVersion).") }
                return
            }
            let data = try await download(URLRequest(url: release.mac.url))
            ready = (try unpack(data, release), release.version)
            // Later on someone may be watching; then it just goes in when they quit.
            if userAsked || !offered { offerRestart() }
        } catch {
            NSLog("Update check failed: \(error)")
            if userAsked { show("Couldn't check for updates", "Check your connection and try again.") }
        }
    }

    private struct Invalid: Error { var reason: String }

    private func download(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw Invalid(reason: "download") }
        return data
    }

    private func unpack(_ zip: Data, _ release: Release) throws -> URL {
        let hash = SHA256.hash(data: zip).map { String(format: "%02x", $0) }.joined()
        guard let keyText = Bundle.main.infoDictionary?["CineflexUpdateKey"] as? String,
              let keyData = Data(base64Encoded: keyText), let signature = Data(base64Encoded: release.mac.signature),
              hash == release.mac.sha256,
              // The version is part of what is signed, so an old release can't pose as a new one.
              try Curve25519.Signing.PublicKey(rawRepresentation: keyData)
                .isValidSignature(signature, for: Data("mac:\(release.version):\(hash)".utf8))
        else { throw Invalid(reason: "signature") }

        // On the same disk as the app, so that it can be swapped in one step.
        let folder = try FileManager.default.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: Bundle.main.bundleURL, create: true)
        let file = folder.appendingPathComponent("update.zip")
        try zip.write(to: file)
        let ditto = Process()
        ditto.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
        ditto.arguments = ["-xk", file.path, folder.path]
        try ditto.run()
        ditto.waitUntilExit()
        let app = folder.appendingPathComponent("Cineflex.app")
        guard ditto.terminationStatus == 0, Bundle(url: app)?.bundleIdentifier == Bundle.main.bundleIdentifier else { throw Invalid(reason: "contents") }
        return app
    }

    private func offerRestart() {
        guard let ready else { return }
        let alert = NSAlert()
        alert.messageText = "Cineflex \(ready.version) is ready"
        alert.informativeText = "Restart now, or it will be installed when you quit."
        alert.addButton(withTitle: "Restart")
        alert.addButton(withTitle: "Later")
        if environment["CINEFLEX_AUTO_RESTART"] != nil || alert.runModal() == .alertFirstButtonReturn {
            if install() { relaunch() }
        }
    }

    /// Called when quitting, too.
    @discardableResult
    func install() -> Bool {
        guard let ready else { return false }
        do {
            _ = try FileManager.default.replaceItemAt(Bundle.main.bundleURL, withItemAt: ready.app)
            self.ready = nil
            return true
        } catch {
            NSLog("Update failed: \(error)")
            show("Couldn't install the update", "Move Cineflex to your Applications folder, open it from there, and try again.")
            self.ready = nil
            return false
        }
    }

    private func relaunch() {
        let shell = Process()
        shell.executableURL = URL(fileURLWithPath: "/bin/sh")
        shell.arguments = ["-c", "while kill -0 $0 2>/dev/null; do sleep 0.2; done; /usr/bin/open \"$1\"",
                           String(ProcessInfo.processInfo.processIdentifier), Bundle.main.bundlePath]
        try? shell.run()
        NSApp.terminate(nil)
    }

    private func show(_ title: String, _ text: String) {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = text
        alert.runModal()
    }
}

// MARK: - App

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private var rules = Rules.load()
    private let updater = Updater()

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = makeMenu()

        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsAirPlayForMediaPlayback = true
        config.preferences.isElementFullscreenEnabled = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.applicationNameForUserAgent = "Version/18.0 Safari/605.1.15 CineflexApp/\(appVersion)"

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.underPageBackgroundColor = black
        // Dark instead of white until the site has loaded
        web.setValue(false, forKey: "drawsBackground")
        if environment["CINEFLEX_INSPECT"] != nil { web.isInspectable = true }

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1320, height: 830),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Cineflex"
        window.titlebarAppearsTransparent = true
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = black
        window.minSize = NSSize(width: 420, height: 500)
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("main")
        window.isReleasedWhenClosed = false
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        Task {
            // Blocking has to be in place before the first page loads.
            await applyRules()
            web.load(URLRequest(url: site))
            if let fresh = await Rules.refresh() {
                rules = fresh
                await applyRules()
            }
            while !Task.isCancelled {
                await updater.check(userAsked: false)
                try? await Task.sleep(for: .seconds(6 * 3600))
            }
        }
    }

    private func applyRules() async {
        guard let list = try? await WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "ads", encodedContentRuleList: rules.contentRules) else { return }
        web.configuration.userContentController.removeAllContentRuleLists()
        web.configuration.userContentController.add(list)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { updater.install() }

    // MARK: Links and pop-ups

    private func openOutside(_ url: URL?) {
        guard let url, url.scheme == "https", Rules.matches(url.host, rules.open) else { return }
        NSWorkspace.shared.open(url)
    }

    /// Every attempt to open a new window ends up here. None is opened; links on the site itself go to the browser.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.sourceFrame.isMainFrame { openOutside(action.request.url) }
        return nil
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, let target = action.targetFrame else { return .allow }
        if action.shouldPerformDownload {
            // Only the site's own backup file; players have nothing to download.
            return action.sourceFrame.isMainFrame && url.absoluteString.hasPrefix("blob:\(site.scheme!)://\(site.host!)") ? .download : .cancel
        }
        // "about" is the offline page below.
        if target.isMainFrame, url.host != site.host, url.scheme != "about" {
            if action.sourceFrame.isMainFrame, action.navigationType == .linkActivated { openOutside(url) }
            return .cancel
        }
        return ["http", "https", "about", "blob", "data"].contains(url.scheme ?? "") ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        response.canShowMIMEType ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let error = error as NSError
        guard error.domain == NSURLErrorDomain, error.code != NSURLErrorCancelled else { return }
        web.loadHTMLString("""
            <body style="background:#141414;color:#fff;font:16px -apple-system;display:grid;place-content:center;height:90vh;text-align:center">
            <h2>You're offline</h2><p>Cineflex needs an internet connection.</p>
            <p><a style="color:#fff" href="\(site)">Try again</a></p></body>
            """, baseURL: nil)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: Files and dialogs

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        guard await panel.beginSheetModal(for: window) == .OK, let url = panel.url else { return nil }
        // The panel has already asked about replacing it.
        try? FileManager.default.removeItem(at: url)
        return url
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo) async -> [URL]? {
        guard frame.isMainFrame else { return nil }
        let panel = NSOpenPanel()
        return await panel.beginSheetModal(for: window) == .OK ? panel.urls : nil
    }

    /// Ads use these boxes as well, so only the site may show one.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        guard frame.isMainFrame else { return false }
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")
        return await alert.beginSheetModal(for: window) == .alertFirstButtonReturn
    }

    // MARK: Menu

    private func makeMenu() -> NSMenu {
        let bar = NSMenu()
        func menu(_ title: String, _ items: [NSMenuItem]) {
            let entry = NSMenuItem()
            entry.submenu = NSMenu(title: title)
            items.forEach { entry.submenu!.addItem($0) }
            bar.addItem(entry)
        }
        func item(_ title: String, _ action: Selector, _ key: String = "", _ modifiers: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
            item.keyEquivalentModifierMask = modifiers
            return item
        }
        menu("Cineflex", [
            item("About Cineflex", #selector(NSApplication.orderFrontStandardAboutPanel(_:))),
            item("Check for Updates…", #selector(checkForUpdates)),
            .separator(),
            item("Hide Cineflex", #selector(NSApplication.hide(_:)), "h"),
            item("Quit Cineflex", #selector(NSApplication.terminate(_:)), "q"),
        ])
        menu("Edit", [
            item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(),
            item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"),
            item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a"),
        ])
        menu("View", [
            item("Home", #selector(goHome), "h", [.command, .shift]),
            item("Back", #selector(WKWebView.goBack(_:)), "["), item("Forward", #selector(WKWebView.goForward(_:)), "]"),
            item("Reload", #selector(WKWebView.reload(_:)), "r"), .separator(),
            item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control]),
        ])
        menu("Window", [
            item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Close", #selector(NSWindow.performClose(_:)), "w"),
        ])
        return bar
    }

    @objc private func checkForUpdates() { Task { await updater.check(userAsked: true) } }
    @objc private func goHome() { web.load(URLRequest(url: site)) }
}

MainActor.assumeIsolated {
    let delegate = AppDelegate()
    NSApplication.shared.delegate = delegate
    NSApplication.shared.setActivationPolicy(.regular)
    // The app only holds its delegate weakly.
    withExtendedLifetime(delegate) { NSApplication.shared.run() }
}
