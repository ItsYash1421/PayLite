package com.genzpay.update

import com.facebook.react.ReactApplication
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class AppUpdateModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName() = "AppUpdate"

  @ReactMethod
  fun launchInfo(promise: Promise) {
    val info = Arguments.createMap().apply {
      putString("runtimeVersion", UpdateBoot.RUNTIME_VERSION)
      putString("binaryStamp", UpdateBoot.binaryStamp(context))
      putString("launchedReleaseId", UpdateBoot.launchedReleaseId)
      UpdateBoot.launchedLabel?.let { putInt("launchedLabel", it) } ?: putNull("launchedLabel")
    }
    promise.resolve(info)
  }

  @ReactMethod
  fun restart() {
    val host = (context.applicationContext as ReactApplication).reactHost ?: return
    UiThreadUtil.runOnUiThread { host.reload("app update") }
  }
}
