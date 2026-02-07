import Foundation
import React

/// Manages the action queue between keyboard extension and main app
/// Uses Darwin notifications for signaling + App Group UserDefaults for data
@objc(ActionQueueManager)
class ActionQueueManager: NSObject {
    static let shared = ActionQueueManager()

    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")
    private let darwin = DarwinNotificationCenter.shared

    // Queue keys
    private let queueKey = "aivoActionQueue"
    private let resultKey = "aivoActionResults"

    // Callback for when actions are received
    var onActionReceived: ((_ action: ActionItem) -> Void)?

    // Track processed action IDs to avoid duplicates
    private var processedIds = Set<String>()

    override init() {
        super.init()
    }

    /// Start listening for action notifications from keyboard
    func startListening() {
        darwin.addObserver(for: DarwinNotifications.actionReady) { [weak self] in
            self?.drainQueue()
        }
        print("📬 ActionQueueManager started listening")
    }

    /// Stop listening
    func stopListening() {
        darwin.removeObserver(for: DarwinNotifications.actionReady)
        print("📬 ActionQueueManager stopped listening")
    }

    /// Process all pending actions in the queue
    func drainQueue() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }

            guard let queueJson = self.sharedDefaults?.string(forKey: self.queueKey),
                  let data = queueJson.data(using: .utf8),
                  let actions = try? JSONDecoder().decode([ActionItem].self, from: data) else {
                return
            }

            if actions.isEmpty { return }

            print("📬 Draining action queue: \(actions.count) items")

            // Process each action
            for action in actions {
                if self.processedIds.contains(action.id) {
                    continue // Already processed
                }

                self.processedIds.insert(action.id)
                print("📬 Processing action: \(action.type) (id: \(action.id))")

                // Call handler
                self.onActionReceived?(action)
            }

            // Clear processed actions from queue
            let remainingActions = actions.filter { !self.processedIds.contains($0.id) }
            if let encoded = try? JSONEncoder().encode(remainingActions),
               let json = String(data: encoded, encoding: .utf8) {
                self.sharedDefaults?.set(json, forKey: self.queueKey)
            }

            // Limit memory of processed IDs
            if self.processedIds.count > 100 {
                self.processedIds.removeAll()
            }
        }
    }

    /// Write a result for an action (called after transcription completes)
    func writeResult(actionId: String, text: String?, error: String?) {
        var results = getResults()
        results[actionId] = ActionResult(
            text: text,
            error: error,
            completedAtMs: Date().timeIntervalSince1970 * 1000
        )

        if let encoded = try? JSONEncoder().encode(results),
           let json = String(data: encoded, encoding: .utf8) {
            sharedDefaults?.set(json, forKey: resultKey)
        }

        // Signal keyboard that result is ready
        darwin.post(DarwinNotifications.resultReady)
        print("📬 Result written for action \(actionId), notified keyboard")
    }

    /// Get all results
    private func getResults() -> [String: ActionResult] {
        guard let json = sharedDefaults?.string(forKey: resultKey),
              let data = json.data(using: .utf8),
              let results = try? JSONDecoder().decode([String: ActionResult].self, from: data) else {
            return [:]
        }
        return results
    }

    /// Clear old results (call periodically)
    func cleanupOldResults() {
        var results = getResults()
        let now = Date().timeIntervalSince1970 * 1000
        let maxAge: Double = 60000 // 1 minute

        results = results.filter { _, result in
            now - result.completedAtMs < maxAge
        }

        if let encoded = try? JSONEncoder().encode(results),
           let json = String(data: encoded, encoding: .utf8) {
            sharedDefaults?.set(json, forKey: resultKey)
        }
    }
}

// MARK: - Data Models

struct ActionItem: Codable {
    let id: String
    let type: String // "transcribe", "cancel", "newSegment", "start"
    let createdAtMs: Double
    let payload: [String: String]?
}

struct ActionResult: Codable {
    let text: String?
    let error: String?
    let completedAtMs: Double
}

// MARK: - React Native Bridge

extension ActionQueueManager {
    @objc
    static func requiresMainQueueSetup() -> Bool {
        return true
    }
}
