import Foundation
import UIKit
import React

@objc(AppMinimize)
class AppMinimize: NSObject {

    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")

    @objc
    func minimize(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("📱 AppMinimize: Attempting to minimize app...")

        DispatchQueue.main.async { [weak self] in
            // Just suspend the app - this returns user to whatever app they were in
            // Using suspend is better than sms:// because sms:// opens a NEW message
            // instead of returning to the original conversation
            self?.doSuspend(resolve: resolve)
        }
    }

    private func doSuspend(resolve: @escaping RCTPromiseResolveBlock) {
        let selector = NSSelectorFromString("suspend")

        if UIApplication.shared.responds(to: selector) {
            print("📱 AppMinimize: Using suspend method")
            UIApplication.shared.perform(selector)
            resolve(["success": true, "method": "suspend"])
        } else {
            print("📱 AppMinimize: suspend not available")
            resolve(["success": false, "method": "none", "reason": "No minimize method available"])
        }
    }

    @objc
    func openURL(_ urlString: String, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("📱 AppMinimize: Opening URL: \(urlString)")

        DispatchQueue.main.async {
            guard let url = URL(string: urlString) else {
                reject("INVALID_URL", "Invalid URL string", nil)
                return
            }

            UIApplication.shared.open(url, options: [:]) { success in
                if success {
                    print("📱 AppMinimize: URL opened successfully")
                    resolve(["success": true])
                } else {
                    print("📱 AppMinimize: Failed to open URL")
                    resolve(["success": false])
                }
            }
        }
    }

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return true
    }
}
