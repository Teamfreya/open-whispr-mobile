import Foundation

/// Native transcription client that uploads audio directly to the backend
/// This eliminates dependency on JS for transcription - works even when JS is suspended
class NativeTranscriptionClient {
    static let shared = NativeTranscriptionClient()

    #if DEBUG
    private let baseURL = "http://localhost:3000"
    #else
    private let baseURL = "https://aivo-server-production.up.railway.app"
    #endif

    private let session: URLSession

    // Track in-flight request to prevent overlapping
    private var inFlightActionId: String?
    private let queue = DispatchQueue(label: "com.caroloom.aivo.transcription", qos: .userInitiated)

    private init() {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 30 // 30s network timeout
        config.timeoutIntervalForResource = 35 // 35s total timeout
        config.waitsForConnectivity = false // Don't wait, fail fast
        self.session = URLSession(configuration: config)
    }

    /// Transcription settings passed from keyboard/native
    struct TranscriptionSettings {
        let primaryLanguage: String
        let selectedLanguages: String // comma-separated
        let promptHint: String?

        init(primaryLanguage: String = "no",
             selectedLanguages: String = "no,sv,da,fi,en",
             promptHint: String? = nil) {
            self.primaryLanguage = primaryLanguage
            self.selectedLanguages = selectedLanguages
            self.promptHint = promptHint
        }
    }

    enum TranscriptionError: Error, LocalizedError {
        case fileNotFound
        case fileTooSmall
        case alreadyInFlight
        case networkError(String)
        case serverError(Int, String?)
        case invalidResponse
        case timeout

        var errorDescription: String? {
            switch self {
            case .fileNotFound: return "Recording file not found"
            case .fileTooSmall: return "Recording too short"
            case .alreadyInFlight: return "Transcription already in progress"
            case .networkError(let msg): return "Network error: \(msg)"
            case .serverError(let code, let msg): return "Server error \(code): \(msg ?? "unknown")"
            case .invalidResponse: return "Invalid server response"
            case .timeout: return "Request timed out"
            }
        }
    }

    /// Transcribe audio file natively without JS involvement
    /// - Parameters:
    ///   - fileURL: Local file URL of the audio recording
    ///   - actionId: Unique action ID for tracking
    ///   - settings: Transcription settings (language, etc.)
    ///   - completion: Called with (text, error) on main thread
    func transcribe(
        fileURL: URL,
        actionId: String,
        settings: TranscriptionSettings,
        completion: @escaping (String?, TranscriptionError?) -> Void
    ) {
        queue.async { [weak self] in
            guard let self = self else { return }

            // Prevent overlapping requests
            if let existing = self.inFlightActionId {
                print("🎤 [Native] Already transcribing \(existing), rejecting \(actionId)")
                DispatchQueue.main.async {
                    completion(nil, .alreadyInFlight)
                }
                return
            }

            self.inFlightActionId = actionId
            print("🎤 [Native] Starting transcription for \(actionId)")

            // Validate file exists and has content
            let fileManager = FileManager.default
            guard fileManager.fileExists(atPath: fileURL.path) else {
                print("🎤 [Native] File not found: \(fileURL.path)")
                self.inFlightActionId = nil
                DispatchQueue.main.async {
                    completion(nil, .fileNotFound)
                }
                return
            }

            do {
                let attributes = try fileManager.attributesOfItem(atPath: fileURL.path)
                let fileSize = attributes[.size] as? Int64 ?? 0
                if fileSize < 1000 { // Less than 1KB = probably empty/corrupt
                    print("🎤 [Native] File too small: \(fileSize) bytes")
                    self.inFlightActionId = nil
                    DispatchQueue.main.async {
                        completion(nil, .fileTooSmall)
                    }
                    return
                }
                print("🎤 [Native] File size: \(fileSize) bytes")
            } catch {
                print("🎤 [Native] Can't read file attributes: \(error)")
                self.inFlightActionId = nil
                DispatchQueue.main.async {
                    completion(nil, .fileNotFound)
                }
                return
            }

            // Build multipart request
            guard let url = URL(string: "\(self.baseURL)/api/transcribe") else {
                self.inFlightActionId = nil
                DispatchQueue.main.async {
                    completion(nil, .networkError("Invalid URL"))
                }
                return
            }

            var request = URLRequest(url: url)
            request.httpMethod = "POST"

            let boundary = "Boundary-\(UUID().uuidString)"
            request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")

            // Build multipart body
            var body = Data()

            // Audio file
            do {
                let audioData = try Data(contentsOf: fileURL)
                body.append("--\(boundary)\r\n".data(using: .utf8)!)
                body.append("Content-Disposition: form-data; name=\"audio\"; filename=\"recording.m4a\"\r\n".data(using: .utf8)!)
                body.append("Content-Type: audio/m4a\r\n\r\n".data(using: .utf8)!)
                body.append(audioData)
                body.append("\r\n".data(using: .utf8)!)
            } catch {
                print("🎤 [Native] Failed to read audio file: \(error)")
                self.inFlightActionId = nil
                DispatchQueue.main.async {
                    completion(nil, .fileNotFound)
                }
                return
            }

            // Language field
            body.append("--\(boundary)\r\n".data(using: .utf8)!)
            body.append("Content-Disposition: form-data; name=\"language\"\r\n\r\n".data(using: .utf8)!)
            body.append("\(settings.primaryLanguage)\r\n".data(using: .utf8)!)

            // Languages field
            body.append("--\(boundary)\r\n".data(using: .utf8)!)
            body.append("Content-Disposition: form-data; name=\"languages\"\r\n\r\n".data(using: .utf8)!)
            body.append("\(settings.selectedLanguages)\r\n".data(using: .utf8)!)

            // Optional prompt hint
            if let prompt = settings.promptHint, !prompt.isEmpty {
                body.append("--\(boundary)\r\n".data(using: .utf8)!)
                body.append("Content-Disposition: form-data; name=\"prompt\"\r\n\r\n".data(using: .utf8)!)
                body.append("\(prompt)\r\n".data(using: .utf8)!)
            }

            // Action ID (for server logging)
            body.append("--\(boundary)\r\n".data(using: .utf8)!)
            body.append("Content-Disposition: form-data; name=\"actionId\"\r\n\r\n".data(using: .utf8)!)
            body.append("\(actionId)\r\n".data(using: .utf8)!)

            body.append("--\(boundary)--\r\n".data(using: .utf8)!)

            request.httpBody = body

            print("🎤 [Native] Uploading \(body.count) bytes to \(url)")
            let startTime = Date()

            let task = self.session.dataTask(with: request) { [weak self] data, response, error in
                guard let self = self else { return }

                let elapsed = Date().timeIntervalSince(startTime)
                print("🎤 [Native] Request completed in \(String(format: "%.2f", elapsed))s")

                // Clear in-flight flag
                self.queue.async {
                    self.inFlightActionId = nil
                }

                // Handle network error
                if let error = error {
                    print("🎤 [Native] Network error: \(error.localizedDescription)")
                    let nsError = error as NSError
                    let transcriptionError: TranscriptionError
                    if nsError.code == NSURLErrorTimedOut {
                        transcriptionError = .timeout
                    } else {
                        transcriptionError = .networkError(error.localizedDescription)
                    }
                    DispatchQueue.main.async {
                        completion(nil, transcriptionError)
                    }
                    return
                }

                // Check HTTP status
                guard let httpResponse = response as? HTTPURLResponse else {
                    print("🎤 [Native] Invalid response type")
                    DispatchQueue.main.async {
                        completion(nil, .invalidResponse)
                    }
                    return
                }

                print("🎤 [Native] HTTP status: \(httpResponse.statusCode)")

                guard httpResponse.statusCode == 200 else {
                    var errorMessage: String?
                    if let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                        errorMessage = json["error"] as? String
                    }
                    print("🎤 [Native] Server error: \(httpResponse.statusCode) - \(errorMessage ?? "unknown")")
                    DispatchQueue.main.async {
                        completion(nil, .serverError(httpResponse.statusCode, errorMessage))
                    }
                    return
                }

                // Parse JSON response
                guard let data = data else {
                    print("🎤 [Native] No response data")
                    DispatchQueue.main.async {
                        completion(nil, .invalidResponse)
                    }
                    return
                }

                do {
                    if let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                       let text = json["text"] as? String {
                        print("🎤 [Native] Transcription success: \(text.prefix(50))...")
                        DispatchQueue.main.async {
                            completion(text, nil)
                        }
                    } else {
                        print("🎤 [Native] Missing 'text' in response")
                        DispatchQueue.main.async {
                            completion(nil, .invalidResponse)
                        }
                    }
                } catch {
                    print("🎤 [Native] JSON parse error: \(error)")
                    DispatchQueue.main.async {
                        completion(nil, .invalidResponse)
                    }
                }
            }

            task.resume()
        }
    }

    /// Cancel any in-flight transcription
    func cancelInFlight() {
        queue.async { [weak self] in
            if let actionId = self?.inFlightActionId {
                print("🎤 [Native] Cancelling in-flight transcription: \(actionId)")
                self?.session.getAllTasks { tasks in
                    tasks.forEach { $0.cancel() }
                }
                self?.inFlightActionId = nil
            }
        }
    }

    /// Check if a transcription is in progress
    var isTranscribing: Bool {
        return inFlightActionId != nil
    }
}
