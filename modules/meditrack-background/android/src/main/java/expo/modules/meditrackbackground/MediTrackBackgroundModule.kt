
package expo.modules.meditrackbackground

import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MediTrackBackgroundModule : Module() {

  override fun definition() = ModuleDefinition {
    Name("MediTrackBackground")

    AsyncFunction("startService") { title: String, message: String ->
      val context = appContext.reactContext
        ?: throw Exception("Android-Kontext nicht verfügbar")

      val intent = Intent(
        context,
        MediTrackBackgroundService::class.java
      ).apply {
        action = MediTrackBackgroundService.ACTION_START
        putExtra(MediTrackBackgroundService.EXTRA_TITLE, title)
        putExtra(MediTrackBackgroundService.EXTRA_MESSAGE, message)
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }

      Unit
    }

    AsyncFunction("updateProgress") { current: Int, total: Int ->
      val context = appContext.reactContext
        ?: throw Exception("Android-Kontext nicht verfügbar")

      val intent = Intent(
        context,
        MediTrackBackgroundService::class.java
      ).apply {
        action = MediTrackBackgroundService.ACTION_UPDATE
        putExtra(MediTrackBackgroundService.EXTRA_CURRENT, current)
        putExtra(MediTrackBackgroundService.EXTRA_TOTAL, total)
      }

      context.startService(intent)

      Unit
    }

    AsyncFunction("completeService") {
      completed: Int,
      failed: Int,
      total: Int ->

      val context = appContext.reactContext
        ?: throw Exception("Android-Kontext nicht verfügbar")

      val intent = Intent(
        context,
        MediTrackBackgroundService::class.java
      ).apply {
        action = MediTrackBackgroundService.ACTION_COMPLETE
        putExtra(MediTrackBackgroundService.EXTRA_COMPLETED, completed)
        putExtra(MediTrackBackgroundService.EXTRA_FAILED, failed)
        putExtra(MediTrackBackgroundService.EXTRA_TOTAL, total)
      }

      context.startService(intent)

      Unit
    }

    AsyncFunction("stopService") {
      val context = appContext.reactContext
        ?: throw Exception("Android-Kontext nicht verfügbar")

      val intent = Intent(
        context,
        MediTrackBackgroundService::class.java
      ).apply {
        action = MediTrackBackgroundService.ACTION_STOP
      }

      context.startService(intent)

      Unit
    }
  }
}
