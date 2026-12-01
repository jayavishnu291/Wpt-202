package expo.modules.alarmengine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getIntExtra("alarm_id", 1001)
    Log.i("WPT202AlarmEngine", "Alarm fired id=$id")
    AlarmEngineConfig.log(context, "fired", "id=$id")

    val stored = AlarmStore.get(context, id)
    val repeatDays = stored?.repeatDays ?: emptyList()
    if (repeatDays.isNotEmpty()) {
      try {
        val nextAt = nextTriggerMillis(stored?.at ?: System.currentTimeMillis(), repeatDays, System.currentTimeMillis())
        if (nextAt != null) {
          AlarmScheduler.schedule(context, id, nextAt)
          AlarmStore.save(context, id, nextAt, repeatDays)
          AlarmEngineConfig.log(context, "rescheduled", "id=$id next=$nextAt")
        } else {
          AlarmStore.remove(context, id)
        }
      } catch (e: Exception) {
        Log.e("WPT202AlarmEngine", "Repeat reschedule failed for $id", e)
        AlarmStore.remove(context, id)
      }
    } else {
      AlarmStore.remove(context, id)
    }

    val service = Intent(context, AlarmRingingService::class.java).putExtra("alarm_id", id)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(service)
      else context.startService(service)
    } catch (e: Exception) {
      Log.e("WPT202AlarmEngine", "Cannot start ringing service", e)
      AlarmEngineConfig.log(context, "service_start_failed", e.javaClass.simpleName)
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
    if (days.isEmpty()) return null

    val candidate = java.util.Calendar.getInstance().apply {
      timeInMillis = now
      set(java.util.Calendar.SECOND, 0)
      set(java.util.Calendar.MILLISECOND, 0)
      set(java.util.Calendar.HOUR_OF_DAY, hour)
      set(java.util.Calendar.MINUTE, minute)
    }
    for (i in 0..7) {
      val dow = candidate.get(java.util.Calendar.DAY_OF_WEEK) - 1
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
