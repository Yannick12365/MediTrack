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
    const val ACTION_COMPLETE = "MEDITRACK_COMPLETE"
    const val EXTRA_TITLE = "title"
    const val EXTRA_MESSAGE = "message"
    const val EXTRA_CURRENT = "current"
    const val EXTRA_TOTAL = "total"
    const val EXTRA_COMPLETED = "completed"
    const val EXTRA_FAILED = "failed"
  }

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START -> {
        val title = intent.getStringExtra(EXTRA_TITLE)
          ?: "MediTrack – Franchise-Daten werden geladen"
        val message = intent.getStringExtra(EXTRA_MESSAGE)
          ?: "Deine persönliche Anime-Liste ist bereits verfügbar."
        startForegroundCompat(buildProgressNotification(title, message))
      }
      ACTION_UPDATE -> {
        val current = intent.getIntExtra(EXTRA_CURRENT, 0)
        val total = intent.getIntExtra(EXTRA_TOTAL, 0)
        val safeCurrent = if (total > 0) current.coerceIn(0, total) else 0
        val percentage = if (total > 0) safeCurrent * 100 / total else 0
        val message =
          "CSV-Import abgeschlossen. Deine Liste ist verfügbar. " +
          "$safeCurrent von $total Franchise-Aufträgen verarbeitet · $percentage %"
        getSystemService(NotificationManager::class.java).notify(
          NOTIFICATION_ID,
          buildProgressNotification(
            "MediTrack – Franchise-Daten werden geladen",
            message,
            safeCurrent,
            total
          )
        )
      }
      ACTION_COMPLETE -> {
        val completed = intent.getIntExtra(EXTRA_COMPLETED, 0)
        val failed = intent.getIntExtra(EXTRA_FAILED, 0)
        val total = intent.getIntExtra(EXTRA_TOTAL, 0)
        val message = "$completed erfolgreich verarbeitet\n$failed fehlgeschlagen\n$total Franchise-Aufträge insgesamt"
        stopForeground(STOP_FOREGROUND_DETACH)
        getSystemService(NotificationManager::class.java).notify(
          NOTIFICATION_ID,
          buildCompletionNotification(
            "MediTrack – Franchise-Verarbeitung abgeschlossen",
            message
          )
        )
        stopSelf()
      }
      ACTION_STOP -> {
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
      null -> {
        startForegroundCompat(
          buildProgressNotification(
            "MediTrack – Franchise-Verarbeitung pausiert",
            "Deine persönliche Liste bleibt verfügbar. Öffne MediTrack, um offene Aufträge fortzusetzen."
          )
        )
      }
    }

    // Ein aus der Übersicht gewischtes Activity beendet diesen Service nicht.
    // Die Queue bleibt in SQLite erhalten und wird beim nächsten App-Start fortgesetzt.
    // Der Service führt selbst keine JavaScript-Aufträge aus und wird daher nicht
    // ohne aktiven Worker als vermeintlich laufende Verarbeitung neu gestartet.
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

  private fun buildProgressNotification(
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
      .setStyle(Notification.BigTextStyle().bigText(message))
      .setSmallIcon(android.R.drawable.stat_sys_download)
      .setOngoing(true)
      .setOnlyAlertOnce(true)

    if (total > 0) {
      val percentage = current.coerceIn(0, total) * 100 / total
      builder.setProgress(100, percentage, false)
    }
    return builder.build()
  }

  private fun buildCompletionNotification(title: String, message: String): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    return builder
      .setContentTitle(title)
      .setContentText(message.replace("\n", " · "))
      .setStyle(Notification.BigTextStyle().bigText(message))
      .setSmallIcon(android.R.drawable.stat_sys_download_done)
      .setOngoing(false)
      .setAutoCancel(true)
      .setProgress(0, 0, false)
      .build()
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "Franchise-Hintergrundverarbeitung",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Zeigt Fortschritt und Abschluss der Franchise-Verarbeitung an"
      }
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null
}
