import Foundation
import React

@objc(AppUpdate)
final class AppUpdate: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc func launchInfo(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    resolve([
      "runtimeVersion": UpdateBoot.runtimeVersion,
      "binaryStamp": UpdateBoot.binaryStamp,
      "launchedReleaseId": UpdateBoot.launchedReleaseId as Any,
      "launchedLabel": UpdateBoot.launchedLabel as Any,
    ])
  }

  @objc func restart() {
    DispatchQueue.main.async {
      RCTTriggerReloadCommandListeners("app update")
    }
  }
}
