//
//  AivoLiveActivityLiveActivity.swift
//  AivoLiveActivity
//
//  Live Activity for Aivo voice keyboard - shows word count on lock screen
//

import ActivityKit
import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Activity Attributes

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

// MARK: - Live Activity Widget

struct AivoLiveActivityLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: AivoLiveActivityAttributes.self) { context in
            // Lock screen / banner UI
            LockScreenView(context: context)
        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded Dynamic Island
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 6) {
                        Image(systemName: "waveform")
                            .foregroundColor(.purple)
                        Text("Aivo")
                            .font(.headline)
                            .fontWeight(.semibold)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    HStack(spacing: 4) {
                        Circle()
                            .fill(context.state.isActive ? Color.green : Color.gray)
                            .frame(width: 8, height: 8)
                        Text(context.state.isActive ? "On" : "Off")
                            .font(.caption)
                            .foregroundColor(.secondary)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("\(formatNumber(context.state.wordCount)) words")
                                .font(.title2)
                                .fontWeight(.bold)
                            Text("this session")
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
                        Spacer()
                        // Toggle button
                        Button(intent: ToggleAivoSessionIntent()) {
                            Image(systemName: "power")
                                .font(.title2)
                                .foregroundColor(context.state.isActive ? .white : .gray)
                                .frame(width: 44, height: 44)
                                .background(context.state.isActive ? Color.purple : Color.gray.opacity(0.3))
                                .clipShape(Circle())
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.top, 8)
                }
            } compactLeading: {
                // Compact leading - waveform icon
                Image(systemName: "waveform")
                    .foregroundColor(.purple)
            } compactTrailing: {
                // Compact trailing - word count
                Text("\(formatNumber(context.state.wordCount))")
                    .font(.caption)
                    .fontWeight(.semibold)
                    .monospacedDigit()
            } minimal: {
                // Minimal - just waveform
                Image(systemName: "waveform")
                    .foregroundColor(.purple)
            }
            .widgetURL(URL(string: "aivo://session"))
            .keylineTint(.purple)
        }
    }

    private func formatNumber(_ num: Int) -> String {
        if num >= 1000 {
            let thousands = Double(num) / 1000.0
            return String(format: "%.1fk", thousands)
        }
        return "\(num)"
    }
}

// MARK: - Lock Screen View

struct LockScreenView: View {
    let context: ActivityViewContext<AivoLiveActivityAttributes>

    var body: some View {
        HStack(spacing: 12) {
            // Left side: Branding + word count
            HStack(spacing: 8) {
                Image(systemName: "waveform")
                    .font(.title3)
                    .foregroundColor(.white)

                Text("Aivo")
                    .font(.headline)
                    .fontWeight(.semibold)
                    .foregroundColor(.white)
            }

            Text("\(formatNumber(context.state.wordCount)) words")
                .font(.subheadline)
                .foregroundColor(.white.opacity(0.8))

            Spacer()

            // Right side: Status + Toggle
            HStack(spacing: 12) {
                // Status indicator
                Circle()
                    .fill(context.state.isActive ? Color.green : Color.gray)
                    .frame(width: 8, height: 8)

                // Power button
                Button(intent: ToggleAivoSessionIntent()) {
                    Image(systemName: "power")
                        .font(.body)
                        .foregroundColor(context.state.isActive ? .black : .white)
                        .frame(width: 36, height: 36)
                        .background(context.state.isActive ? Color.white : Color.white.opacity(0.2))
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .activityBackgroundTint(Color.purple.opacity(0.85))
        .activitySystemActionForegroundColor(.white)
    }

    private func formatNumber(_ num: Int) -> String {
        if num >= 1000 {
            let thousands = Double(num) / 1000.0
            return String(format: "%.1fk", thousands)
        }
        return "\(num)"
    }
}

// MARK: - Previews

extension AivoLiveActivityAttributes {
    fileprivate static var preview: AivoLiveActivityAttributes {
        AivoLiveActivityAttributes(sessionId: "preview-123")
    }
}

extension AivoLiveActivityAttributes.ContentState {
    fileprivate static var active: AivoLiveActivityAttributes.ContentState {
        AivoLiveActivityAttributes.ContentState(wordCount: 1234, isActive: true)
    }

    fileprivate static var inactive: AivoLiveActivityAttributes.ContentState {
        AivoLiveActivityAttributes.ContentState(wordCount: 567, isActive: false)
    }
}

#Preview("Notification", as: .content, using: AivoLiveActivityAttributes.preview) {
    AivoLiveActivityLiveActivity()
} contentStates: {
    AivoLiveActivityAttributes.ContentState.active
    AivoLiveActivityAttributes.ContentState.inactive
}
