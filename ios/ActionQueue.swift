import Foundation

/// Action queue helper for keyboard extension
/// Writes actions to queue + signals via Darwin notification
class ActionQueue {
    static let shared = ActionQueue()

    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")
    private let darwin = DarwinNotificationCenter.shared

    private let queueKey = "aivoActionQueue"
    private let resultKey = "aivoActionResults"

    // Pending action IDs waiting for results
    private var pendingActions: [String: (onResult: (String?, String?) -> Void, timer: Timer?)] = [:]

    private init() {}

    /// Start listening for results from main app
    func startListening() {
        darwin.addObserver(for: DarwinNotifications.resultReady) { [weak self] in
            self?.checkResults()
        }
    }

    /// Stop listening
    func stopListening() {
        darwin.removeObserver(for: DarwinNotifications.resultReady)
        // Cancel all pending timers
        for (_, pending) in pendingActions {
            pending.timer?.invalidate()
        }
        pendingActions.removeAll()
    }

    /// Enqueue an action and wait for result
    /// - Parameters:
    ///   - type: Action type ("transcribe", "cancel", "newSegment", "start")
    ///   - payload: Optional payload data
    ///   - timeout: Max time to wait for result (default 15s)
    ///   - onResult: Callback with (text, error) - called on main thread
    func enqueue(
        type: String,
        payload: [String: String]? = nil,
        timeout: TimeInterval = 15.0,
        onResult: @escaping (String?, String?) -> Void
    ) {
        let actionId = UUID().uuidString
        let action = ActionItem(
            id: actionId,
            type: type,
            createdAtMs: Date().timeIntervalSince1970 * 1000,
            payload: payload
        )

        // Read existing queue
        var queue = getQueue()
        queue.append(action)

        // Write updated queue
        if let encoded = try? JSONEncoder().encode(queue),
           let json = String(data: encoded, encoding: .utf8) {
            sharedDefaults?.set(json, forKey: queueKey)
        }

        // Set up timeout with exponential backoff fallback
        let timer = Timer.scheduledTimer(withTimeInterval: timeout, repeats: false) { [weak self] _ in
            DispatchQueue.main.async {
                if self?.pendingActions[actionId] != nil {
                    print("⏱️ Action \(actionId) timed out")
                    self?.pendingActions.removeValue(forKey: actionId)
                    onResult(nil, "timeout")
                }
            }
        }

        pendingActions[actionId] = (onResult: onResult, timer: timer)

        // Signal main app
        darwin.post(DarwinNotifications.actionReady)
        print("📤 Action enqueued: \(type) (id: \(actionId))")
    }

    /// Enqueue without waiting for result (fire-and-forget)
    func enqueueFireAndForget(type: String, payload: [String: String]? = nil) {
        let actionId = UUID().uuidString
        let action = ActionItem(
            id: actionId,
            type: type,
            createdAtMs: Date().timeIntervalSince1970 * 1000,
            payload: payload
        )

        var queue = getQueue()
        queue.append(action)

        if let encoded = try? JSONEncoder().encode(queue),
           let json = String(data: encoded, encoding: .utf8) {
            sharedDefaults?.set(json, forKey: queueKey)
        }

        darwin.post(DarwinNotifications.actionReady)
        print("📤 Action enqueued (fire-and-forget): \(type)")
    }

    /// Check for results (called when Darwin notification received)
    private func checkResults() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }

            let results = self.getResults()

            for (actionId, pending) in self.pendingActions {
                if let result = results[actionId] {
                    print("📥 Result received for action \(actionId)")
                    pending.timer?.invalidate()
                    self.pendingActions.removeValue(forKey: actionId)

                    // Clear this result
                    self.clearResult(actionId: actionId)

                    // Call handler
                    pending.onResult(result.text, result.error)
                }
            }
        }
    }

    /// Manual poll for results (fallback if Darwin notify missed)
    func pollForResults() {
        checkResults()
    }

    // MARK: - Private Helpers

    private func getQueue() -> [ActionItem] {
        guard let json = sharedDefaults?.string(forKey: queueKey),
              let data = json.data(using: .utf8),
              let queue = try? JSONDecoder().decode([ActionItem].self, from: data) else {
            return []
        }
        return queue
    }

    private func getResults() -> [String: ActionResult] {
        guard let json = sharedDefaults?.string(forKey: resultKey),
              let data = json.data(using: .utf8),
              let results = try? JSONDecoder().decode([String: ActionResult].self, from: data) else {
            return [:]
        }
        return results
    }

    private func clearResult(actionId: String) {
        var results = getResults()
        results.removeValue(forKey: actionId)
        if let encoded = try? JSONEncoder().encode(results),
           let json = String(data: encoded, encoding: .utf8) {
            sharedDefaults?.set(json, forKey: resultKey)
        }
    }
}

// MARK: - Data Models (shared with main app)

struct ActionItem: Codable {
    let id: String
    let type: String
    let createdAtMs: Double
    let payload: [String: String]?
}

struct ActionResult: Codable {
    let text: String?
    let error: String?
    let completedAtMs: Double
}
