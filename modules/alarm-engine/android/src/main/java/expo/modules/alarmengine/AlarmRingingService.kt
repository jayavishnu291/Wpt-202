package expo.modules.alarmengine

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.*
import android.util.Log
import androidx.core.app.NotificationCompat

class AlarmRingingService : Service() {

    private var player: MediaPlayer? = null
    private var vibrator: Vibrator? = null
    private val rampHandler = Handler(Looper.getMainLooper())
    private var rampStep = 0




private val rampStartFraction
    get() = AlarmEngineConfig.rampStart(this) / 100f

private val rampEndFraction
    get() = AlarmEngineConfig.rampEnd(this) / 100f

private val rampSteps
    get() = AlarmEngineConfig.rampSeconds(this).coerceAtLeast(1)

private val rampRunnable = object : Runnable {
    override fun run() {
        val p = player ?: return

        val progress = rampStep / rampSteps.toFloat()

        val volume = (
            rampStartFraction +
            (rampEndFraction - rampStartFraction) * progress
        ).coerceIn(0f, 1f)

        p.setVolume(volume, volume)

        if (rampStep < rampSteps) {
            rampStep++
            rampHandler.postDelayed(this, 1000L)
        }
    }
}
    private var usedServiceType = "none"
    private val channelId = "wpt202_h2_ringing_v3"
    private val notificationId = 4001

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()

        val channel = NotificationChannel(
            channelId,
            AlarmEngineConfig.text(this, "channelName", "Alarms"),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = AlarmEngineConfig.text(this@AlarmRingingService, "channelName", "Alarms")
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            // Vibration is controlled per alarm by the service, not the channel.
            enableVibration(false)
            setSound(null, null)
        }

        getSystemService(NotificationManager::class.java)
            .createNotificationChannel(channel)
    }

    override fun onStartCommand(
        intent: Intent?,
        flags: Int,
        startId: Int
    ): Int {

        val alarmId =
            intent?.getIntExtra("alarm_id", 1001) ?: 1001

        if (intent?.action == "STOP") {
            val skipStateUpdate = intent.getBooleanExtra("skip_state_update", false)
            if (!skipStateUpdate) {
                AlarmActions.dismiss(this, alarmId)
            }
            stopRinging()
            return START_NOT_STICKY
        }

        if (intent?.action == "SNOOZE") {
            AlarmEngineConfig.log(this, "snooze_requested", "id=$alarmId")
            val ok = AlarmActions.snooze(this, alarmId)
            if (!ok) {
                // A failed snooze or reached limit must leave the alarm ringing.
                AlarmEngineConfig.log(this, "snooze_not_stopped", "id=$alarmId")
                return START_NOT_STICKY
            }
            // AlarmActions.snooze stops ringing only after scheduling succeeds.
            stopRinging()
            return START_NOT_STICKY
        }

        val ringIntent = Intent(
            this,
            AlarmRingActivity::class.java
        ).apply {
            putExtra("alarm_id", alarmId)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }

        val fullScreenPendingIntent =
            PendingIntent.getActivity(
                this,
                alarmId,
                ringIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
            )

        val stopIntent = Intent(
            this,
            AlarmRingingService::class.java
        ).apply {
            action = "STOP"
            putExtra("alarm_id", alarmId)
        }

        val stopPendingIntent =
            PendingIntent.getService(
                this,
                alarmId * 10 + 1,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
            )

        val snoozeIntent = Intent(
            this,
            AlarmRingingService::class.java
        ).apply {
            action = "SNOOZE"
            putExtra("alarm_id", alarmId)
        }

        val snoozePendingIntent =
            PendingIntent.getService(
                this,
                alarmId * 10 + 2,
                snoozeIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
            )

        val storedForTitle = AlarmStore.get(this, alarmId)
        val titleText = storedForTitle?.label?.takeIf { it.isNotBlank() }
            ?: AlarmEngineConfig.text(this, "title", "Alarm")
        val builder = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(
                android.R.drawable.ic_lock_idle_alarm
            )
            .setContentTitle(titleText)
            .setContentText(AlarmEngineConfig.text(this, "body", ""))
            .setCategory(
                NotificationCompat.CATEGORY_ALARM
            )
            .setPriority(
                NotificationCompat.PRIORITY_MAX
            )
            .setVisibility(
                NotificationCompat.VISIBILITY_PUBLIC
            )
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(
                fullScreenPendingIntent
            )
            .setFullScreenIntent(
                fullScreenPendingIntent,
                true
            )
            .addAction(
                android.R.drawable.ic_media_pause,
                AlarmEngineConfig.text(this, "stop", "Stop"),
                stopPendingIntent
            )
        val stored = storedForTitle
        val canSnooze = stored?.snoozeOn == true && stored.snoozesUsed < stored.snoozeCount
        if (canSnooze) {
            builder.addAction(
                android.R.drawable.ic_popup_reminder,
                AlarmEngineConfig.text(this, "snooze", "Snooze"),
                snoozePendingIntent
            )
        }
        val notification = builder.build()

        try {

if (Build.VERSION.SDK_INT >= 34) {

    usedServiceType = try {

        startForeground(
            notificationId,
            notification,
            ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED
        )

        "systemExempted"

    } catch (e: Exception) {

        Log.w(
            "WPT202AlarmEngine",
            "systemExempted refused, using mediaPlayback",
            e
        )

        startForeground(
            notificationId,
            notification,
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        )

        "mediaPlayback"
    }

} else if (Build.VERSION.SDK_INT >= 29) {

    startForeground(
        notificationId,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
    )

    usedServiceType = "mediaPlayback"

} else {

                startForeground(
                    notificationId,
                    notification
                )
            }

            startSoundAndVibration(stored)
            AlarmEngineConfig.log(this, "ringing", "service=$usedServiceType")

            Log.i(
                "WPT202AlarmEngine",
                "Alarm ringing service started"
            )

        } catch (e: Exception) {
    Log.e(
        "WPT202AlarmEngine",
        "Alarm ringing failed",
        e
    )

    AlarmEngineConfig.log(
        this,
        "ring_failed",
        e.javaClass.simpleName
    )

    stopRinging()
}

        return START_NOT_STICKY
    }

    private fun startSoundAndVibration(stored: StoredAlarm?) {

        if (player == null) {
            val alarmUri =
                RingtoneManager.getDefaultUri(
                    RingtoneManager.TYPE_ALARM
                ) ?: RingtoneManager.getDefaultUri(
                    RingtoneManager.TYPE_NOTIFICATION
                )

            val soundResourceId = stored?.sound
                ?.replace('-', '_')
                ?.let { name ->
                    resources.getIdentifier(
                        name,
                        "raw",
                        packageName
                    )
                } ?: 0

            player = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(
                            AudioAttributes.USAGE_ALARM
                        )
                        .setContentType(
                            AudioAttributes.CONTENT_TYPE_SONIFICATION
                        )
                        .build()
                )

                if (soundResourceId != 0) {
                    setDataSource(
                        this@AlarmRingingService,
                        Uri.parse(
                            "android.resource://$packageName/$soundResourceId"
                        )
                    )
                } else {
                    setDataSource(
                        this@AlarmRingingService,
                        alarmUri
                    )
                }

                isLooping = true
                prepare()
                setVolume(rampStartFraction, rampStartFraction)
                start()
            }
            rampStep = 0
            rampHandler.removeCallbacks(rampRunnable)
            rampHandler.post(rampRunnable)
        }

        if (stored?.vibration == false) {
            vibrator?.cancel()
            vibrator = null
            return
        }

        if (vibrator == null) {

            vibrator =
                if (Build.VERSION.SDK_INT >= 31) {
                    getSystemService(
                        VibratorManager::class.java
                    ).defaultVibrator
                } else {
                    getSystemService(
                        Context.VIBRATOR_SERVICE
                    ) as Vibrator
                }

            val pattern = longArrayOf(
                0, 500, 500
            )

            if (Build.VERSION.SDK_INT >= 26) {
                vibrator?.vibrate(
                    VibrationEffect.createWaveform(
                        pattern,
                        0
                    )
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(pattern, 0)
            }
        }
    }

    private fun stopRinging() {
        AlarmEngineConfig.log(this, "stopped")
        AlarmEngineConfig.setRinging(this, null)
        rampHandler.removeCallbacks(rampRunnable)

        Log.i(
            "WPT202AlarmEngine",
            "STOP alarm requested"
        )

        player?.run {
            try {
                stop()
            } catch (_: Exception) {
            }
            release()
        }

        player = null

        vibrator?.cancel()
        vibrator = null

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        AlarmEngineConfig.setRinging(this, null)
        rampHandler.removeCallbacks(rampRunnable)

        player?.run {
            try {
                stop()
            } catch (_: Exception) {
            }
            release()
        }

        player = null

        vibrator?.cancel()
        vibrator = null

        super.onDestroy()
    }
}
