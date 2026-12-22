import UIKit
import WebKit
import LocalAuthentication
import UserNotifications

/// Hosts the same offline web app as the Android build, and answers the same native calls
/// (NativeSecurity, NativePermissions, NativeTheme, NativeStore, NativeKeys) that the page already makes.
final class MainViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
  private var webView: WKWebView!
  private var bottomSafe: NSLayoutConstraint!
  private var bottomKeyboard: NSLayoutConstraint!
  private var isLight = false
  private var leftAt: Date?
  private let store = UserDefaults(suiteName: "iafk-store") ?? .standard
  private let relockAfter: TimeInterval = 30

  override var preferredStatusBarStyle: UIStatusBarStyle { isLight ? .darkContent : .lightContent }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    overrideUserInterfaceStyle = .dark

    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    config.mediaTypesRequiringUserActionForPlayback = []
    config.userContentController.add(self, name: "native")
    config.userContentController.addUserScript(WKUserScript(source: bridgeScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))

    webView = WKWebView(frame: .zero, configuration: config)
    webView.translatesAutoresizingMaskIntoConstraints = false
    webView.navigationDelegate = self
    webView.isOpaque = false
    webView.backgroundColor = .black
    webView.scrollView.backgroundColor = .black
    webView.scrollView.bounces = false
    webView.scrollView.contentInsetAdjustmentBehavior = .never
    webView.scrollView.minimumZoomScale = 1
    webView.scrollView.maximumZoomScale = 1
    webView.allowsLinkPreview = false
    view.addSubview(webView)

    // Same as Android: the page stays clear of the notch and home bar; on Search it shrinks above the keyboard.
    bottomSafe = webView.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
    bottomKeyboard = webView.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)
    NSLayoutConstraint.activate([
      webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
      webView.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
      webView.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
      bottomSafe
    ])

    // Swiping in from the left edge is iPhone's Back; the page decides what it closes.
    let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(edgeSwipe(_:)))
    edge.edges = .left
    view.addGestureRecognizer(edge)

    NotificationCenter.default.addObserver(self, selector: #selector(wentAway), name: UIApplication.didEnterBackgroundNotification, object: nil)
    NotificationCenter.default.addObserver(self, selector: #selector(cameBack), name: UIApplication.willEnterForegroundNotification, object: nil)

    guard let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "assets") else { return }
    webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
    Reminders.refresh()
  }

  // MARK: Script handed to the page before it starts

  private func bridgeScript() -> String {
    var saved: [String: String] = [:]
    for (key, value) in store.dictionaryRepresentation() { if let text = value as? String { saved[key] = text } }
    let data = (try? JSONSerialization.data(withJSONObject: saved)) ?? Data("{}".utf8)
    let json = String(data: data, encoding: .utf8) ?? "{}"
    return """
    (function () {
      var saved = \(json);
      function send(name, args) { window.webkit.messageHandlers.native.postMessage({ n: name, a: args || [] }); }
      window.__ios = true;
      window.__notifAllowed = false;
      window.NativeStore = { get: function (k) { return saved[k] || ''; }, put: function (k, v) { saved[k] = String(v); send('store', [k, String(v)]); } };
      window.NativeSecurity = { authenticate: function (mode) { send('auth', [mode]); } };
      window.NativePermissions = {
        notificationsAllowed: function () { return !!window.__notifAllowed; },
        requestNotifications: function () { send('askNotifications'); },
        notify: function (title, text) { send('notify', [title, text]); },
        setReminders: function (on) { send('reminders', [!!on]); }
      };
      window.NativeTheme = { set: function (light) { send('theme', [!!light]); } };
      window.NativeKeys = { fit: function (on) { send('keys', [!!on]); } };
      try { Object.defineProperty(navigator, 'vibrate', { value: function (ms) { send('haptic', [Array.isArray(ms) ? ms[0] : ms]); return true; } }); } catch (e) {}
      var css = document.createElement('style');
      css.textContent = '*{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}input,textarea{-webkit-user-select:text;user-select:text}';
      document.addEventListener('DOMContentLoaded', function () { document.head.appendChild(css); });
    })();
    """
  }

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard let body = message.body as? [String: Any], let name = body["n"] as? String else { return }
    let args = body["a"] as? [Any] ?? []
    switch name {
    case "store":
      if args.count == 2, let key = args[0] as? String, let value = args[1] as? String { store.set(value, forKey: key) }
    case "auth":
      authenticate(mode: (args.first as? String) == "device" ? "device" : "biometric")
    case "askNotifications":
      askNotifications()
    case "notify":
      if args.count == 2, let title = args[0] as? String, let text = args[1] as? String { Reminders.post(title: title, text: text) }
    case "reminders":
      let on = (args.first as? Bool) ?? false
      UNUserNotificationCenter.current().getNotificationSettings { settings in
        let allowed = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
        DispatchQueue.main.async { Reminders.enable(on && allowed) }
      }
    case "theme":
      applyTheme(light: (args.first as? Bool) ?? false)
    case "keys":
      let on = (args.first as? Bool) ?? false
      bottomSafe.isActive = !on
      bottomKeyboard.isActive = on
      UIView.animate(withDuration: 0.25) { self.view.layoutIfNeeded() }
    case "haptic":
      let ms = (args.first as? Double) ?? 10
      if ms <= 6 { UISelectionFeedbackGenerator().selectionChanged() }
      else { UIImpactFeedbackGenerator(style: ms < 16 ? .light : .medium).impactOccurred() }
    default: break
    }
  }

  // MARK: Theme

  private func applyTheme(light: Bool) {
    isLight = light
    let color: UIColor = light ? .white : .black
    overrideUserInterfaceStyle = light ? .light : .dark
    view.backgroundColor = color
    webView.backgroundColor = color
    webView.scrollView.backgroundColor = color
    setNeedsStatusBarAppearanceUpdate()
  }

  // MARK: Notifications

  private func askNotifications() {
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { granted, _ in
      DispatchQueue.main.async {
        self.webView.evaluateJavaScript("window.__notifAllowed=\(granted);window.onNotificationsAnswer&&window.onNotificationsAnswer(\(granted))")
      }
    }
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    UNUserNotificationCenter.current().getNotificationSettings { settings in
      let allowed = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
      DispatchQueue.main.async { webView.evaluateJavaScript("window.__notifAllowed=\(allowed)") }
    }
  }

  // MARK: Face ID, Touch ID and passcode

  private func authenticate(mode: String) {
    let context = LAContext()
    context.localizedFallbackTitle = "Use passcode"
    let policy: LAPolicy = mode == "device" ? .deviceOwnerAuthentication : .deviceOwnerAuthenticationWithBiometrics
    var error: NSError?
    guard context.canEvaluatePolicy(policy, error: &error) else {
      var message = "Biometric unlock is not available. Add Face ID or Touch ID in Settings."
      if let raw = error?.code, let code = LAError.Code(rawValue: raw) {
        switch code {
        case .biometryNotEnrolled: message = "No Face ID or Touch ID is set up. Add one in Settings, then try again."
        case .passcodeNotSet: message = "Set a passcode in Settings, then try again."
        case .biometryNotAvailable: message = "This iPhone does not have biometric unlock. Use the passcode instead."
        default: break
        }
      }
      report(false, mode, message)
      return
    }
    context.evaluatePolicy(policy, localizedReason: "Verify your identity to continue") { ok, err in
      DispatchQueue.main.async {
        if ok { self.report(true, mode, ""); return }
        switch (err as NSError?).flatMap({ LAError.Code(rawValue: $0.code) }) {
        case .userCancel?, .systemCancel?, .appCancel?: break          // the person backed out: say nothing, like Android
        case .userFallback?: self.authenticate(mode: "device")
        default: self.report(false, mode, mode == "device" ? "Passcode verification was canceled." : (err?.localizedDescription ?? "Verification failed."))
        }
      }
    }
  }

  private func report(_ success: Bool, _ mode: String, _ message: String) {
    func quote(_ text: String) -> String {
      let data = (try? JSONSerialization.data(withJSONObject: [text])) ?? Data("[\"\"]".utf8)
      let array = String(data: data, encoding: .utf8) ?? "[\"\"]"
      return String(array.dropFirst().dropLast())
    }
    webView.evaluateJavaScript("window.onNativeAuthResult && window.onNativeAuthResult(\(success),\(quote(mode)),\(quote(message)))")
  }

  // MARK: Back swipe, links and locking

  @objc private func edgeSwipe(_ gesture: UIScreenEdgePanGestureRecognizer) {
    guard gesture.state == .ended else { return }
    webView.evaluateJavaScript("window.handleBack ? window.handleBack() : false")
  }

  // Web links leave the app: WhatsApp links open WhatsApp, the rest open in Safari.
  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    if let url = action.request.url, url.scheme == "https" {
      UIApplication.shared.open(url)
      decisionHandler(.cancel)
    } else {
      decisionHandler(.allow)
    }
  }

  @objc private func wentAway() { leftAt = Date() }

  @objc private func cameBack() {
    guard let left = leftAt, Date().timeIntervalSince(left) >= relockAfter else { return }
    leftAt = nil
    webView.isHidden = true          // hidden until the lock screen is up, so account details do not flash
    webView.evaluateJavaScript("window.lockApp && window.lockApp()") { _, _ in self.webView.isHidden = false }
  }
}
