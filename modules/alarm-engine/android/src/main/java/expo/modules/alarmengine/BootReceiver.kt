package expo.modules.alarmengine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val accepted = setOf(
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_LOCKED_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED
    )
    if (intent.action !in accepted) return
    val now = System.currentTimeMillis()
    for (alarm in AlarmStore.all(context)) {
      try {
        val nextAt = nextTriggerMillis(alarm.at, alarm.repeatDays, now)
        if (nextAt == null) {
          AlarmStore.remove(context, alarm.id)
          continue
        }
        AlarmScheduler.schedule(context, alarm.id, nextAt)
        AlarmStore.save(context, alarm.id, nextAt, alarm.repeatDays)
      } catch (e: Exception) {
        Log.e("WPT202AlarmEngine", "Reschedule failed for ${alarm.id}", e)
      }
    }
  }

  private fun nextTriggerMillis(originalAt: Long, repeatDays: List<Int>, now: Long): Long? {
    val cal = java.util.Calendar.getInstance().apply {
      timeInMillis = originalAt
      set(java.util.Calendar.SECOND, 0)
      set(java.util.Calendar.MILLISECOND, 0)
    }
    val hour = cal.get(java.util.Calendar.HOUR_OF_DAY)
    val minute = cal.get(java.util.Calendar.MINUTE)
    val days = repeatDays.filter { it in 0..6 }.distinct()

    if (days.isEmpty()) {
      var candidate = java.util.Calendar.getInstance().apply {
        timeInMillis = now
        set(java.util.Calendar.SECOND, 0)
        set(java.util.Calendar.MILLISECOND, 0)
        set(java.util.Calendar.HOUR_OF_DAY, hour)
        set(java.util.Calendar.MINUTE, minute)
      }
      if (candidate.timeInMillis <= now) candidate.add(java.util.Calendar.DAY_OF_YEAR, 1)
      return candidate.timeInMillis
    }

    val candidate = java.util.Calendar.getInstance().apply {
      timeInMillis = now
      set(java.util.Calendar.SECOND, 0)
      set(java.util.Calendar.MILLISECOND, 0)
      set(java.util.Calendar.HOUR_OF_DAY, hour)
      set(java.util.Calendar.MINUTE, minute)
    }
    for (i in 0..7) {
      val dow = candidate.get(java.util.Calendar.DAY_OF_WEEK) - 1 // Sunday=0
      if (days.contains(dow) && candidate.timeInMillis > now) return candidate.timeInMillis
      candidate.add(java.util.Calendar.DAY_OF_YEAR, 1)
      candidate.set(java.util.Calendar.HOUR_OF_DAY, hour)
      candidate.set(java.util.Calendar.MINUTE, minute)
      candidate.set(java.util.Calendar.SECOND, 0)
      candidate.set(java.util.Calendar.MILLISECOND, 0)
    }
    return null
  }
}
