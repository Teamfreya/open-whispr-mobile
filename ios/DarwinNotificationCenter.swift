import Foundation

/// Darwin notification names for cross-process IPC
/// These work between main app and keyboard extension
struct DarwinNotifications {
    static let actionReady = "com.caroloom.aivo.action"
    static let resultReady = "com.caroloom.aivo.result"
    static let heartbeat = "com.caroloom.aivo.heartbeat"
}

/// Lightweight Darwin notification wrapper for cross-process signaling
/// Darwin notifications have NO payload - they just signal "something happened"
/// Use App Group UserDefaults for the actual data
class DarwinNotificationCenter {
    static let shared = DarwinNotificationCenter()

    private var observers: [String: (Int32, DispatchSourceSignal?)] = [:]
    private let queue = DispatchQueue(label: "com.caroloom.aivo.darwin", qos: .userInitiated)

    private init() {}

    /// Post a notification (fire-and-forget, no payload)
    func post(_ name: String) {
        let status = notify_post(name)
        if status != NOTIFY_STATUS_OK {
            print("⚡️ Darwin notify_post failed for \(name): \(status)")
        }
    }

    /// Register to receive a notification
    /// Handler is called on a background queue - dispatch to main if needed
    func addObserver(for name: String, handler: @escaping () -> Void) {
        queue.async { [weak self] in
            guard let self = self else { return }

            // Remove existing observer if any
            self.removeObserver(for: name)

            var token: Int32 = 0
            let status = notify_register_dispatch(
                name,
                &token,
                self.queue
            ) { _ in
                handler()
            }

            if status == NOTIFY_STATUS_OK {
                self.observers[name] = (token, nil)
                print("⚡️ Darwin observer registered for \(name)")
            } else {
                print("⚡️ Darwin notify_register_dispatch failed for \(name): \(status)")
            }
        }
    }

    /// Remove observer for a notification
    func removeObserver(for name: String) {
        if let (token, _) = observers[name] {
            notify_cancel(token)
            observers.removeValue(forKey: name)
            print("⚡️ Darwin observer removed for \(name)")
        }
    }

    /// Remove all observers
    func removeAllObservers() {
        for (name, (token, _)) in observers {
            notify_cancel(token)
            print("⚡️ Darwin observer removed for \(name)")
        }
        observers.removeAll()
    }
}
