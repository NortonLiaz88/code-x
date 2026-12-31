package com.river.codex

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here.
          add(FeedbackSoundPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    createNewsChannel()
  }

  /**
   * The one channel for notices from the team: low importance, so a notice
   * never makes a sound, never vibrates and never pops over the screen.
   * Made at start-up, before any notice can arrive, and only in a build
   * with Firebase (the google-services plugin adds google_app_id).
   */
  private fun createNewsChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    if (resources.getIdentifier("google_app_id", "string", packageName) == 0) return
    val channel =
      NotificationChannel(
        "codex_news",
        getString(R.string.news_channel_name),
        NotificationManager.IMPORTANCE_LOW,
      )
    channel.description = getString(R.string.news_channel_description)
    channel.setSound(null, null)
    channel.enableVibration(false)
    channel.setShowBadge(false)
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }
}
