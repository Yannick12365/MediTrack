package expo.modules.meditrackbackground

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

class MediTrackBackgroundService : Service() {

  companion object {
    const val CHANNEL_ID = "meditrack_background_import"
    const val NOTIFICATION_ID = 1001

    const val ACTION_START = "MEDITRACK_START"
    const val ACTION_UPDATE = "MEDITRACK_UPDATE"
    const val ACTION_STOP = "MEDITRACK_STOP"

    const val EXTRA_TITLE = "title"
    const val EXTRA_MESSAGE = "message"
    const val EXTRA_CURRENT = "current"
    const val EXTRA_TOTAL = "total"
  }

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
  }

  override fun onStartCommand(
    intent: Intent?,
    flags: Int,
    startId: Int
  ): Int {
    when (intent?.action) {
      ACTION_START -> {
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "MediTrack"
        val message = intent.getStringExtra(EXTRA_MESSAGE) ?: "Import läuft"

        startForegroundCompat(buildNotification(title, message))
      }

      ACTION_UPDATE -> {
        val current = intent.getIntExtra(EXTRA_CURRENT, 0)
        val total = intent.getIntExtra(EXTRA_TOTAL, 0)

        val notification = buildNotification(
          "MediTrack",
          "Import: $current von $total",
          current,
          total
        )

        getSystemService(NotificationManager::class.java)
          .notify(NOTIFICATION_ID, notification)
      }

      ACTION_STOP -> {
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
    }

    return START_NOT_STICKY
  }

  private fun startForegroundCompat(notification: Notification) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun buildNotification(
    title: String,
    message: String,
    current: Int = 0,
    total: Int = 0
  ): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    builder
      .setContentTitle(title)
      .setContentText(message)
      .setSmallIcon(android.R.drawable.stat_sys_download)
      .setOngoing(true)
      .setOnlyAlertOnce(true)

    if (total > 0) {
      builder.setProgress(total, current.coerceIn(0, total), false)
    }

    return builder.build()
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "Hintergrund-Import",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Zeigt den Fortschritt des MediTrack-Imports an"
      }

      getSystemService(NotificationManager::class.java)
        .createNotificationChannel(channel)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null
}