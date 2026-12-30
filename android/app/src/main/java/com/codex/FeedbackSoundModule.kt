package com.river.codex

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Plays the short feedback sounds in res/raw. They play as system sounds,
 * so they follow the system volume, and they stay silent when the phone
 * is on silent or vibrate.
 */
class FeedbackSoundModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  private val sounds = mapOf(
      "messageSent" to R.raw.feedback_message_sent,
      "messageReceived" to R.raw.feedback_message_received,
      "correct" to R.raw.feedback_correct,
      "wrong" to R.raw.feedback_wrong,
      "answerShown" to R.raw.feedback_answer_shown,
      "activityDone" to R.raw.feedback_activity_done,
  )

  private val pool: SoundPool =
      SoundPool.Builder()
          .setMaxStreams(2)
          .setAudioAttributes(
              AudioAttributes.Builder()
                  .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                  .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                  .build())
          .build()

  // Loaded once, up front, so the first sound is not late.
  private val loaded: Map<String, Int> = sounds.mapValues { (_, res) -> pool.load(context, res, 1) }

  override fun getName() = "FeedbackSound"

  private fun phoneIsSilent(): Boolean {
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return true
    return audio.ringerMode != AudioManager.RINGER_MODE_NORMAL
  }

  @ReactMethod
  fun play(name: String) {
    val id = loaded[name] ?: return
    if (phoneIsSilent()) {
      return
    }
    pool.play(id, 1f, 1f, 1, 0, 1f)
  }

  override fun invalidate() {
    pool.release()
    super.invalidate()
  }
}
