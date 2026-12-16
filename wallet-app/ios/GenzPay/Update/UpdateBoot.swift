import Foundation

enum UpdateBoot {
  static let runtimeVersion =
    Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"

  static let binaryStamp: String = {
    guard
      let executable = Bundle.main.executableURL,
      let modified = try? executable.resourceValues(forKeys: [.contentModificationDateKey])
        .contentModificationDate
    else {
      return "0"
    }
    return String(Int(modified.timeIntervalSince1970))
  }()

  private(set) static var launchedReleaseId: String?
  private(set) static var launchedLabel: Int?

  static func launchURL() -> URL? {
    launchedReleaseId = nil
    launchedLabel = nil
    guard
      let root = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first
    else {
      return nil
    }
    let stateURL = root.appendingPathComponent("ota/state.json")
    guard
      let data = try? Data(contentsOf: stateURL),
      var state = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
      state["runtimeVersion"] as? String == runtimeVersion,
      state["binaryStamp"] as? String == binaryStamp
    else {
      return nil
    }
    let launch = pickRelease(&state)
    if let updated = try? JSONSerialization.data(withJSONObject: state) {
      try? updated.write(to: stateURL, options: .atomic)
    }
    guard
      let release = launch,
      let entryPath = release["entryPath"] as? String,
      let releaseId = release["releaseId"] as? String
    else {
      return nil
    }
    let bundle = root.appendingPathComponent(entryPath)
    guard FileManager.default.fileExists(atPath: bundle.path) else {
      return nil
    }
    launchedReleaseId = releaseId
    launchedLabel = release["label"] as? Int
    return bundle
  }

  private static func pickRelease(_ state: inout [String: Any]) -> [String: Any]? {
    if let pending = state["pending"] as? [String: Any] {
      if (state["pendingAttempts"] as? Int ?? 0) >= 1 {
        var failed = state["failed"] as? [String] ?? []
        if let releaseId = pending["releaseId"] as? String {
          failed.append(releaseId)
        }
        state["failed"] = failed
        state["pending"] = NSNull()
        state["pendingAttempts"] = 0
      } else {
        state["pendingAttempts"] = 1
        return pending
      }
    }
    return state["current"] as? [String: Any]
  }
}
