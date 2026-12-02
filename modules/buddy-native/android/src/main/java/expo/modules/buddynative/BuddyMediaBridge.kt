package expo.modules.buddynative

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioManager
import android.view.KeyEvent
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.core.content.ContextCompat

class BuddyMediaBridge(private val context: Context) {
  fun playMusic(track: String?, playerHint: String?): Map<String, Any?> {
    val playerPackage = resolvePlayerPackage(playerHint)
    val normalizedTrack = track?.trim()?.takeIf { it.isNotEmpty() }

    if (normalizedTrack != null) {
      if (!hasAudioPermission()) {
        launchPlayer(playerPackage)
        return result("permission_required", playerPackage, normalizedTrack)
      }

      val uri = findTrack(normalizedTrack)
      if (uri != null) {
        val intent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(uri, "audio/*")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
          playerPackage?.let { setPackage(it) }
        }
        return try {
          context.startActivity(intent)
          result("track_opened", playerPackage, normalizedTrack)
        } catch (_: Exception) {
          launchPlayer(playerPackage)
          result("player_opened_track_unavailable", playerPackage, normalizedTrack)
        }
      }
    }

    launchPlayer(playerPackage)
    sendMediaKey(KeyEvent.KEYCODE_MEDIA_PLAY)
    return result("play_requested", playerPackage, normalizedTrack)
  }

  fun pauseMusic(): Map<String, Any?> {
    sendMediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE)
    return result("pause_requested", null, null)
  }

  private fun result(status: String, playerPackage: String?, track: String?): Map<String, Any?> = mapOf(
    "status" to status,
    "playerPackage" to playerPackage,
    "track" to track,
  )

  private fun resolvePlayerPackage(playerHint: String?): String? {
    val hint = playerHint?.lowercase().orEmpty()
    val knownPackages = listOf("com.oto.musicoffline", "com.zerotoinfinity.otto")
    val preferred = knownPackages.firstOrNull { packageName ->
      hint.contains("oto") || hint.contains("otto")
    }
    if (preferred != null && isLaunchable(preferred)) return preferred

    val launchIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val activities = context.packageManager.queryIntentActivities(launchIntent, 0)
    val match = activities.firstOrNull { resolveInfo ->
      val label = resolveInfo.loadLabel(context.packageManager).toString().lowercase()
      (label.contains("oto") || label.contains("otto")) &&
        resolveInfo.activityInfo.packageName != context.packageName
    }
    return match?.activityInfo?.packageName
      ?: knownPackages.firstOrNull(::isLaunchable)
  }

  private fun isLaunchable(packageName: String): Boolean =
    context.packageManager.getLaunchIntentForPackage(packageName) != null

  private fun launchPlayer(packageName: String?) {
    val launchIntent = packageName?.let { context.packageManager.getLaunchIntentForPackage(it) }
    if (launchIntent != null) {
      launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(launchIntent)
    }
  }

  private fun findTrack(query: String): Uri? {
    val resolver = context.contentResolver
    val projection = arrayOf(MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.DISPLAY_NAME)
    val selection = "${MediaStore.Audio.Media.TITLE} LIKE ? OR ${MediaStore.Audio.Media.DISPLAY_NAME} LIKE ?"
    val pattern = "%${query.replace("%", "\\%").replace("_", "\\_")}%"
    resolver.query(
      MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
      projection,
      selection,
      arrayOf(pattern, pattern),
      "${MediaStore.Audio.Media.TITLE} COLLATE NOCASE ASC",
    )?.use { cursor ->
      if (cursor.moveToFirst()) {
        val id = cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID))
        return Uri.withAppendedPath(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id.toString())
      }
    }
    return null
  }

  private fun hasAudioPermission(): Boolean {
    val permission = if (Build.VERSION.SDK_INT >= 33) {
      Manifest.permission.READ_MEDIA_AUDIO
    } else {
      Manifest.permission.READ_EXTERNAL_STORAGE
    }
    return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
  }

  private fun sendMediaKey(keyCode: Int) {
    val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val down = KeyEvent(KeyEvent.ACTION_DOWN, keyCode)
    val up = KeyEvent(KeyEvent.ACTION_UP, keyCode)
    audioManager.dispatchMediaKeyEvent(down)
    audioManager.dispatchMediaKeyEvent(up)
  }
}
