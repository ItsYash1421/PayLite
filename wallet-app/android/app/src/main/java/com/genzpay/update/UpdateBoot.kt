package com.genzpay.update

import android.content.Context
import com.genzpay.BuildConfig
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

object UpdateBoot {

  const val RUNTIME_VERSION: String = BuildConfig.VERSION_NAME

  @Volatile
  var launchedReleaseId: String? = null
    private set

  @Volatile
  var launchedLabel: Int? = null
    private set

  fun binaryStamp(context: Context): String =
    context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime.toString()

  fun launchPath(context: Context): String? {
    launchedReleaseId = null
    launchedLabel = null
    val root = context.filesDir
    val stateFile = File(root, "ota/state.json")
    val state = runCatching { JSONObject(stateFile.readText()) }.getOrNull() ?: return null
    if (state.optString("runtimeVersion") != RUNTIME_VERSION || state.optString("binaryStamp") != binaryStamp(context)) {
      return null
    }
    val launch = pickRelease(state)
    runCatching { stateFile.writeText(state.toString()) }
    if (launch == null) {
      return null
    }
    val bundle = File(root, launch.getString("entryPath"))
    if (!bundle.isFile) {
      return null
    }
    launchedReleaseId = launch.getString("releaseId")
    launchedLabel = launch.getInt("label")
    return bundle.absolutePath
  }

  private fun pickRelease(state: JSONObject): JSONObject? {
    val pending = state.optJSONObject("pending")
    if (pending != null) {
      if (state.optInt("pendingAttempts") >= 1) {
        val failed = state.optJSONArray("failed") ?: JSONArray()
        failed.put(pending.getString("releaseId"))
        state.put("failed", failed)
        state.put("pending", JSONObject.NULL)
        state.put("pendingAttempts", 0)
      } else {
        state.put("pendingAttempts", 1)
        return pending
      }
    }
    return state.optJSONObject("current")
  }
}
