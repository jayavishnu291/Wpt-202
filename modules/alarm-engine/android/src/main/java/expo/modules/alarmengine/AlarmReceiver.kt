package expo.modules.alarmengine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getIntExtra("alarm_id", 1001)
        val due = AlarmStore.all(context)[id] ?: return

        if (due > System.currentTimeMillis()) return

        Log.i("WPT202AlarmEngine", "Alarm fired id=$id")
        AlarmEngineConfig.log(context, "fired", "id=$id")

        val service = Intent(
            context,
            AlarmRingingService::class.java
        ).putExtra("alarm_id", id)

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(service)
            } else {
                context.startService(service)
            }
        } catch (e: Exception) {
            Log.e("WPT202AlarmEngine", "Cannot start ringing service", e)
            AlarmEngineConfig.log(
                context,
                "service_start_failed",
                e.javaClass.simpleName
            )
            return
        }

        try {
            val localTime = AlarmStore.getLocalTime(context, id)
            val repeatDays = AlarmStore.getRepeatDays(context, id)

            if (localTime != null && repeatDays.isNotEmpty()) {
                val now = System.currentTimeMillis()
                val zone = ZoneId.systemDefault()
                val today = Instant.ofEpochMilli(now)
                    .atZone(zone)
                    .toLocalDate()

                for (offset in 0L..7L) {
                    val date = today.plusDays(offset)

                    if (date.dayOfWeek.value % 7 !in repeatDays) {
                        continue
                    }

                    val next = date
                        .atTime(LocalTime.parse(localTime))
                        .atZone(zone)
                        .toInstant()
                        .toEpochMilli()

                    if (next > now) {
                        AlarmScheduler.schedule(context, id, next)
                        AlarmEngineConfig.log(
                            context,
                            "repeat_scheduled",
                            "id=$id at=$next"
                        )
                        return
                    }
                }

                error("Unable to schedule next repeat")
            } else {
                AlarmStore.remove(context, id)
                AlarmStore.removeScheduleDetails(context, id)
            }
        } catch (e: Exception) {
            Log.e("WPT202AlarmEngine", "Repeat scheduling failed", e)
        }
    }
}