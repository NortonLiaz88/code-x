package com.river.codex

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule

/**
 * Tells the JavaScript side which version of the app this is ("1.0",
 * "1.0-beta"), for "Relatar um problema". Read from the installed package,
 * so it is the version Google Play shows. Nothing else is exposed.
 */
class AppInfoModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  override fun getName() = "AppInfo"

  override fun getConstants(): Map<String, Any> {
    val versionName =
        try {
          context.packageManager.getPackageInfo(context.packageName, 0).versionName
        } catch (e: Exception) {
          null
        }
    return mapOf("versionName" to (versionName ?: ""))
  }
}
