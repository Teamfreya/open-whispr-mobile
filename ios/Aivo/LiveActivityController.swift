import Foundation
import React
import ActivityKit

@objc(LiveActivityController)
class LiveActivityController: NSObject {

    @objc
    func startActivity(_ sessionId: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🎬 LiveActivityController.startActivity called with sessionId: \(sessionId)")

        if #available(iOS 16.2, *) {
            // Check if Live Activities are enabled
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                print("🎬 ❌ Live Activities are disabled by user")
                reject("DISABLED", "Live Activities are disabled in Settings", nil)
                return
            }

            Task {
                // End any existing activity first
                for activity in Activity<AivoLiveActivityAttributes>.activities {
                    await activity.end(dismissalPolicy: .immediate)
                }

                // Create new activity
                let attributes = AivoLiveActivityAttributes(sessionId: sessionId)
                let initialState = AivoLiveActivityAttributes.ContentState(wordCount: 0, isActive: true)

                do {
                    let staleDate = Date().addingTimeInterval(30)
                    let activity = try Activity.request(
                        attributes: attributes,
                        content: .init(state: initialState, staleDate: staleDate),
                        pushType: nil
                    )
                    print("🎬 ✅ Live Activity started with ID: \(activity.id)")
                    resolve(activity.id)
                } catch {
                    print("🎬 ❌ Failed to start Live Activity: \(error.localizedDescription)")
                    reject("START_FAILED", error.localizedDescription, error)
                }
            }
        } else {
            print("🎬 Live Activities not available on this iOS version")
            reject("UNAVAILABLE", "Live Activities require iOS 16.2 or later", nil)
        }
    }

    @objc
    func updateActivity(_ wordCount: Int, isActive: Bool, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        if #available(iOS 16.2, *) {
            Task {
                let newState = AivoLiveActivityAttributes.ContentState(wordCount: wordCount, isActive: isActive)
                let staleDate = Date().addingTimeInterval(30)

                // Update all active activities (there should only be one)
                for activity in Activity<AivoLiveActivityAttributes>.activities {
                    await activity.update(ActivityContent(state: newState, staleDate: staleDate))
                }

                resolve(true)
            }
        } else {
            resolve(false)
        }
    }

    @objc
    func endActivity(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🎬 LiveActivityController.endActivity called")

        if #available(iOS 16.2, *) {
            Task {
                // End all activities
                for activity in Activity<AivoLiveActivityAttributes>.activities {
                    await activity.end(dismissalPolicy: .immediate)
                }

                print("🎬 ✅ Live Activity ended")
                resolve(true)
            }
        } else {
            resolve(true)
        }
    }

    @objc
    func isActivityActive(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        if #available(iOS 16.2, *) {
            let hasActiveActivity = !Activity<AivoLiveActivityAttributes>.activities.isEmpty
            print("🎬 isActivityActive: \(hasActiveActivity)")
            resolve(hasActiveActivity)
        } else {
            resolve(false)
        }
    }

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }
}
