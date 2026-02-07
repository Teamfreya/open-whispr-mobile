//
//  ToggleAivoSessionIntent.swift
//  AivoLiveActivity
//
//  App Intent for toggling the Aivo recording session from the lock screen
//

import AppIntents
import ActivityKit

struct ToggleAivoSessionIntent: AppIntent {
    static var title: LocalizedStringResource = "Toggle Aivo Session"
    static var description = IntentDescription("Start or stop the Aivo voice recording session")

    func perform() async throws -> some IntentResult {
        // Write toggle action to SharedDefaults for the main app to pick up
        let defaults = UserDefaults(suiteName: "group.com.caroloom.aivo")

        // Set the action for the main app to handle
        defaults?.set("toggleFromLiveActivity", forKey: "aivoAction")
        defaults?.synchronize()

        return .result()
    }
}
