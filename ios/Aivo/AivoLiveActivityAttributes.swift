//
//  AivoLiveActivityAttributes.swift
//  Aivo
//
//  Shared Activity Attributes definition for Live Activity
//  This file is duplicated in both the main app and widget extension
//

import ActivityKit

public struct AivoLiveActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var wordCount: Int
        public var isActive: Bool

        public init(wordCount: Int, isActive: Bool) {
            self.wordCount = wordCount
            self.isActive = isActive
        }
    }

    public var sessionId: String

    public init(sessionId: String) {
        self.sessionId = sessionId
    }
}
