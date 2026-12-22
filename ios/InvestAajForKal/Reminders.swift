import Foundation
import UserNotifications

/// Two motivational notes a day, at 9:00 and 19:00, while notifications are switched on.
/// iOS cannot change the text of a repeating notification, so the next 30 days are scheduled and topped up on every launch.
enum Reminders {
  private static let hours = [9, 19]
  private static let prefix = "iafk-quote-"
  private static let defaults = UserDefaults.standard

  /// A fixed shuffled order, made once per install, so the same day always gets the same note.
  private static var order: [Int] {
    if let saved = defaults.array(forKey: "reminder-order") as? [Int], saved.count == Quotes.all.count { return saved }
    let fresh = Array(0..<Quotes.all.count).shuffled()
    defaults.set(fresh, forKey: "reminder-order")
    return fresh
  }

  static func enable(_ on: Bool) {
    defaults.set(on, forKey: "reminders-on")
    if on { schedule() } else { cancel() }
  }

  static func refresh() { if defaults.bool(forKey: "reminders-on") { schedule() } }

  private static func cancel() {
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { requests in
      center.removePendingNotificationRequests(withIdentifiers: requests.map(\.identifier).filter { $0.hasPrefix(prefix) })
    }
  }

  private static func schedule() {
    cancel()
    let calendar = Calendar.current
    let center = UNUserNotificationCenter.current()
    let order = self.order
    let now = Date()
    for day in 0..<31 {
      guard let date = calendar.date(byAdding: .day, value: day, to: now) else { continue }
      let dayNumber = Int(calendar.startOfDay(for: date).timeIntervalSince1970 / 86_400)
      for (slot, hour) in hours.enumerated() {
        var parts = calendar.dateComponents([.year, .month, .day], from: date)
        parts.hour = hour
        parts.minute = 0
        guard let fire = calendar.date(from: parts), fire > now else { continue }
        let content = UNMutableNotificationContent()
        content.title = slot == 0 ? "Good morning" : "Good evening"
        content.body = Quotes.all[order[(dayNumber * 2 + slot) % order.count]]
        content.sound = .default
        let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
        center.add(UNNotificationRequest(identifier: "\(prefix)\(dayNumber)-\(slot)", content: content, trigger: trigger))
      }
    }
  }

  /// One notification right now (order and account alerts).
  static func post(title: String, text: String) {
    let content = UNMutableNotificationContent()
    content.title = title
    content.body = text
    content.sound = .default
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
    UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: trigger))
  }
}
