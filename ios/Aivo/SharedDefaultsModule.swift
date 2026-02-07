import Foundation
import React

@objc(SharedDefaultsModule)
class SharedDefaultsModule: NSObject {

    private let suiteName = "group.com.caroloom.aivo"
    private var sharedDefaults: UserDefaults?

    override init() {
        super.init()
        sharedDefaults = UserDefaults(suiteName: suiteName)
        print("📦 SharedDefaultsModule initialized with suite: \(suiteName)")
    }

    @objc
    func getValue(_ key: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        sharedDefaults?.synchronize()
        let value = sharedDefaults?.object(forKey: key)
        resolve(value)
    }

    @objc
    func setValue(_ key: String, value: Any, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("📦 setValue called - key: \(key), value type: \(type(of: value))")

        guard let defaults = sharedDefaults else {
            print("📦 ❌ setValue failed - sharedDefaults is nil!")
            resolve(false)
            return
        }

        // UserDefaults can only store property list types
        // Convert to proper type if needed
        if let stringValue = value as? String {
            defaults.set(stringValue, forKey: key)
            print("📦 Set string value for key: \(key)")
        } else if let numberValue = value as? NSNumber {
            defaults.set(numberValue, forKey: key)
            print("📦 Set number value for key: \(key)")
        } else if let boolValue = value as? Bool {
            defaults.set(boolValue, forKey: key)
            print("📦 Set bool value for key: \(key)")
        } else if let arrayValue = value as? [Any] {
            defaults.set(arrayValue, forKey: key)
            print("📦 Set array value for key: \(key)")
        } else if let dictValue = value as? [String: Any] {
            defaults.set(dictValue, forKey: key)
            print("📦 Set dict value for key: \(key)")
        } else {
            // Try setting as-is
            defaults.set(value, forKey: key)
            print("📦 Set generic value for key: \(key)")
        }

        defaults.synchronize()

        // Verify the write
        let readBack = defaults.object(forKey: key)
        let success = readBack != nil
        print("📦 setValue result - key: \(key), success: \(success), readBack: \(String(describing: readBack))")

        resolve(success)
    }

    @objc
    func removeValue(_ key: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        sharedDefaults?.removeObject(forKey: key)
        let success = sharedDefaults?.synchronize() ?? false
        resolve(success)
    }

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }
}
