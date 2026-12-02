package expo.modules.buddynative

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BuddyNativeModule : Module() {
  private var receiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("BuddyNative")

    Events("onBuddyCommand", "onBuddyState")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
          when (intent?.action) {
            BuddyForegroundService.ACTION_COMMAND -> {
              val command = intent.getStringExtra(BuddyForegroundService.EXTRA_COMMAND) ?: return
              sendEvent("onBuddyCommand", mapOf("command" to command))
            }
            BuddyForegroundService.ACTION_STATE -> {
              val state = intent.getStringExtra(BuddyForegroundService.EXTRA_STATE) ?: return
              sendEvent("onBuddyState", mapOf("state" to state))
            }
          }
        }
      }
      val filter = IntentFilter().apply {
        addAction(BuddyForegroundService.ACTION_COMMAND)
        addAction(BuddyForegroundService.ACTION_STATE)
      }
      if (Build.VERSION.SDK_INT >= 33) {
        context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
      } else {
        @Suppress("DEPRECATION")
        context.registerReceiver(receiver, filter)
      }
    }

    OnDestroy {
      val context = appContext.reactContext
      receiver?.let { context?.unregisterReceiver(it) }
      receiver = null
    }

    AsyncFunction("startHandsFree") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      val intent = Intent(context, BuddyForegroundService::class.java)
      ContextCompat.startForegroundService(context, intent)
      true
    }

    AsyncFunction("stopHandsFree") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      context.stopService(Intent(context, BuddyForegroundService::class.java))
      true
    }

    AsyncFunction("speak") { text: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val intent = Intent(context, BuddyForegroundService::class.java).apply {
        action = BuddyForegroundService.ACTION_SPEAK
        putExtra(BuddyForegroundService.EXTRA_TEXT, text.take(500))
      }
      ContextCompat.startForegroundService(context, intent)
      true
    }

    AsyncFunction("playMusic") { track: String?, playerHint: String? ->
      val context = appContext.reactContext ?: return@AsyncFunction mapOf("status" to "unavailable")
      BuddyMediaBridge(context).playMusic(track, playerHint)
    }

    AsyncFunction("pauseMusic") {
      val context = appContext.reactContext ?: return@AsyncFunction mapOf("status" to "unavailable")
      BuddyMediaBridge(context).pauseMusic()
    }
  }
}
