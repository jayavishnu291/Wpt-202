package expo.modules.alarmengine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(
        context: Context,
        intent: Intent
    ) {
        val accepted = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED
        )

        if (intent.action !in accepted) return

        val now = System.currentTimeMillis()
        val zone = ZoneId.systemDefault()

        for ((id, time) in AlarmStore.all(context)) {
            try {
                val localTime =
                    AlarmStore.getLocalTime(context, id)

                val repeatDays =
                    AlarmStore.getRepeatDays(context, id)

                val savedZone =
                    AlarmStore.getTimeZone(context, id)

                var triggerTime = time

                if (savedZone != null && id != 1001) {
                    val original = Instant.ofEpochMilli(time)
                        .atZone(ZoneId.of(savedZone))

                    val clockTime = localTime?.let {
                        LocalTime.parse(it)
                    } ?: original.toLocalTime()

                    triggerTime = original.toLocalDate()
                        .atTime(clockTime)
                        .atZone(zone)
                        .toInstant()
                        .toEpochMilli()
                }

                if (triggerTime <= now) {
                    recordMissed(context, id, time)

                    if (localTime == null ||
                        repeatDays.isEmpty()
                    ) {
                        AlarmScheduler.cancel(context, id)
                        continue
                    }
                }

                if (localTime != null &&
                    repeatDays.isNotEmpty()
                ) {
                    triggerTime = nextRepeat(
                        localTime,
                        repeatDays,
                        now,
                        zone
                    )
                }

                AlarmScheduler.schedule(
                    context,
                    id,
                    triggerTime
                )

            } catch (e: Exception) {
                Log.e(
                    "WPT202AlarmEngine",
                    "Reschedule failed for $id",
                    e
                )
            }
        }
    }

    private fun nextRepeat(
        localTime: String,
        repeatDays: List<Int>,
        now: Long,
        zone: ZoneId
    ): Long {
        val today = Instant.ofEpochMilli(now)
            .atZone(zone)
            .toLocalDate()

        val clockTime = LocalTime.parse(localTime)

        for (offset in 0L..7L) {
            val date = today.plusDays(offset)
            val day = date.dayOfWeek.value % 7

            if (day !in repeatDays) continue

            val candidate = date.atTime(clockTime)
                .atZone(zone)
                .toInstant()
                .toEpochMilli()

            if (candidate > now) {
                return candidate
            }
        }

        error("Unable to calculate next alarm")
    }

    private fun recordMissed(
        context: Context,
        id: Int,
        due: Long
    ) {
        val prefs = context
            .createDeviceProtectedStorageContext()
            .getSharedPreferences(
                "wpt202_missed_alarms",
                Context.MODE_PRIVATE
            )

        val key = id.toString()

        if (prefs.getLong(key, -1L) == due) return

        check(
            prefs.edit()
                .putLong(key, due)
                .commit()
        )

        AlarmEngineConfig.log(
            context,
            "missed",
            "id=$id due=$due"
        )
    }
}