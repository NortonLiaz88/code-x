package com.river.codex

import android.content.ActivityNotFoundException
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * Opens Google's, GitHub's or Facebook's sign-in page in the phone's own
 * browser, over the app (a Custom Tab). The app can't see what is typed
 * there, and the tab closes when the codex:// link comes back.
 */
class BrowserModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  override fun getName() = "Browser"

  @ReactMethod
  fun open(url: String, promise: Promise) {
    val uri = Uri.parse(url)
    val activity = context.currentActivity
    if (uri.scheme != "https" || activity == null) {
      promise.reject("BROWSER", "The page can't be opened")
      return
    }
    UiThreadUtil.runOnUiThread {
      try {
        CustomTabsIntent.Builder()
            .setShowTitle(true)
            .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
            .build()
            .launchUrl(activity, uri)
        promise.resolve(null)
      } catch (e: ActivityNotFoundException) {
        promise.reject("BROWSER", "The phone has no browser")
      }
    }
  }
}
