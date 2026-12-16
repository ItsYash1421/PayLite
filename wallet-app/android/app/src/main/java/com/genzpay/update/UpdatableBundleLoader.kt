package com.genzpay.update

import android.content.Context
import com.facebook.react.bridge.JSBundleLoader
import com.facebook.react.bridge.JSBundleLoaderDelegate

class UpdatableBundleLoader(private val context: Context) : JSBundleLoader() {

  override fun loadScript(delegate: JSBundleLoaderDelegate): String {
    val updated = UpdateBoot.launchPath(context)
    if (updated != null) {
      delegate.loadScriptFromFile(updated, updated, false)
      return updated
    }
    delegate.loadScriptFromAssets(context.assets, EMBEDDED_BUNDLE, false)
    return EMBEDDED_BUNDLE
  }

  private companion object {
    const val EMBEDDED_BUNDLE = "assets://index.android.bundle"
  }
}
