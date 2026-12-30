package com.river.codex

import android.os.Build
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "CodeX"

  override fun onCreate(savedInstanceState: Bundle?) {
    // null, as react-native-screens asks: restoring its screens' saved
    // state on a re-created activity crashes.
    super.onCreate(null)
    // Android 12+ fades its start-up screen out when the app draws. The
    // window behind it, and then StartupSplash, already show the same
    // Logi in the same place, so remove it at once: otherwise Logi fades
    // out and straight back in.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      splashScreen.setOnExitAnimationListener { view -> view.remove() }
    }
  }

  /** Returns the instance of the [ReactActivityDelegate]. */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}
