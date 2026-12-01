package expo.modules.buddynative

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import androidx.core.app.NotificationCompat
import java.util.Locale

class BuddyForegroundService : Service(), RecognitionListener, TextToSpeech.OnInitListener {
  private var recognizer: SpeechRecognizer? = null
  private var textToSpeech: TextToSpeech? = null
  private var listening = false

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
    startForeground(NOTIFICATION_ID, buildNotification("Listening is off"))
    textToSpeech = TextToSpeech(this, this)
    broadcastState("starting")
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_SPEAK) {
      val text = intent.getStringExtra(EXTRA_TEXT).orEmpty()
      if (text.isNotBlank()) textToSpeech?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "buddy-reply")
      return START_STICKY
    }
    startListening()
    return START_STICKY
  }

  private fun startListening() {
    if (!SpeechRecognizer.isRecognitionAvailable(this)) {
      updateNotification("Speech recognition unavailable")
      broadcastState("unavailable")
      return
    }
    if (recognizer == null) {
      recognizer = SpeechRecognizer.createSpeechRecognizer(this).also { it.setRecognitionListener(this) }
    }
    if (listening) return
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
      putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
      putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
    }
    listening = true
    updateNotification("Listening for Hey Buddy")
    broadcastState("listening")
    recognizer?.startListening(intent)
  }

  private fun restartListening() {
    listening = false
    recognizer?.cancel()
    if (!isDestroyed) startListening()
  }

  override fun onResults(results: Bundle?) {
    val phrases = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
    val phrase = phrases.firstOrNull().orEmpty()
    val normalized = phrase.lowercase(Locale.getDefault()).trim()
    val wakeIndex = normalized.indexOf("hey buddy")
    if (wakeIndex >= 0) {
      val command = phrase.substring(wakeIndex + "hey buddy".length).trim().trim(',', '.', ':', ';')
      if (command.isNotBlank()) broadcastCommand(command)
      else speak("Yes?")
    }
    restartListening()
  }

  override fun onPartialResults(partialResults: Bundle?) {
    val phrases = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
    val phrase = phrases.firstOrNull().orEmpty()
    if (phrase.lowercase(Locale.getDefault()).contains("hey buddy")) {
      updateNotification("Buddy heard the wake phrase")
    }
  }

  override fun onError(error: Int) {
    broadcastState("recognition_error_$error")
    restartListening()
  }

  override fun onReadyForSpeech(params: Bundle?) = Unit
  override fun onBeginningOfSpeech() = Unit
  override fun onRmsChanged(rmsdB: Float) = Unit
  override fun onBufferReceived(buffer: ByteArray?) = Unit
  override fun onEndOfSpeech() = Unit

  private fun speak(text: String) {
    textToSpeech?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "buddy-reply")
  }

  override fun onInit(status: Int) {
    if (status == TextToSpeech.SUCCESS) textToSpeech?.language = Locale.getDefault()
  }

  private fun broadcastCommand(command: String) {
    sendBroadcast(Intent(ACTION_COMMAND).setPackage(packageName).putExtra(EXTRA_COMMAND, command))
  }

  private fun broadcastState(state: String) {
    sendBroadcast(Intent(ACTION_STATE).setPackage(packageName).putExtra(EXTRA_STATE, state))
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= 26) {
      val channel = NotificationChannel(CHANNEL_ID, "Buddy hands-free", NotificationManager.IMPORTANCE_LOW)
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
  }

  private fun buildNotification(text: String): Notification {
    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val pendingIntent = launchIntent?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setContentTitle("Buddy")
      .setContentText(text)
      .setOngoing(true)
      .setContentIntent(pendingIntent)
      .build()
  }

  private fun updateNotification(text: String) {
    getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, buildNotification(text))
  }

  override fun onDestroy() {
    listening = false
    recognizer?.destroy()
    recognizer = null
    textToSpeech?.stop()
    textToSpeech?.shutdown()
    broadcastState("stopped")
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    const val ACTION_COMMAND = "expo.modules.buddynative.COMMAND"
    const val ACTION_STATE = "expo.modules.buddynative.STATE"
    const val ACTION_SPEAK = "expo.modules.buddynative.SPEAK"
    const val EXTRA_COMMAND = "command"
    const val EXTRA_STATE = "state"
    const val EXTRA_TEXT = "text"
    private const val CHANNEL_ID = "buddy-hands-free"
    private const val NOTIFICATION_ID = 4201
  }
}
