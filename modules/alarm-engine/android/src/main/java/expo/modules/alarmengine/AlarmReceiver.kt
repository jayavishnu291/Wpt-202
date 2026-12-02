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
        val baseAt = stored?.originalAt ?: stored?.at ?: System.currentTimeMillis()
        val nextAt = AlarmActions.nextTriggerMillis(baseAt, repeatDays, System.currentTimeMillis())
        if (nextAt != null) {
          var scheduled = false
          try {
            val result = AlarmScheduler.schedule(context, id, nextAt)
            scheduled = true
            AlarmEngineConfig.log(context, "rescheduled", "id=$id result=$result next=$nextAt")
          } catch (e: Exception) {
            Log.e("WPT202AlarmEngine", "Repeat reschedule failed for $id", e)
            if (stored != null) AlarmActions.markScheduleFailure(context, id, "fire", e)
          }

          // Only record the next occurrence when the native schedule succeeded.
          if (scheduled) {
            if (stored != null) {
              AlarmStore.save(
                context = context,
                id = id,
                whenMs = nextAt,
                repeatDays = repeatDays,
                label = stored.label,
                sound = stored.sound,
                vibration = stored.vibration,
                snoozeOn = stored.snoozeOn,
                snoozeDurationMinutes = stored.snoozeDurationMinutes,
                snoozeCount = stored.snoozeCount,
                // Keep the snooze counter for the occurrence that is ringing now.
                // It is reset when the alarm is dismissed, not at fire time, so
                // the per-occurrence snooze limit cannot be bypassed.
                snoozesUsed = stored.snoozesUsed,
                originalAt = stored.originalAt,
                missionType = stored.missionType,
                missionLevel = stored.missionLevel,
                missionCount = stored.missionCount,
                missionText = stored.missionText,
              )
            } else {
              AlarmStore.save(context, id, nextAt, repeatDays)
            }
          }
        } else {
          if (stored != null) AlarmActions.markScheduleFailure(context, id, "fire", null)
        }
      } catch (e: Exception) {
        Log.e("WPT202AlarmEngine", "Repeat reschedule failed for $id", e)
        if (stored != null) AlarmActions.markScheduleFailure(context, id, "fire", e)
      }
    } else {
      // One-time or snoozed one-time: keep the record, but mark it consumed so
      // JavaScript can disable the alarm row without deleting it. Snoozing
      // later clears the flag because a new occurrence is pending.
      if (stored != null) {
        AlarmStore.save(
          context = context,
          id = id,
          whenMs = stored.at,
          repeatDays = emptyList(),
          label = stored.label,
          sound = stored.sound,
          vibration = stored.vibration,
          snoozeOn = stored.snoozeOn,
          snoozeDurationMinutes = stored.snoozeDurationMinutes,
          snoozeCount = stored.snoozeCount,
          snoozesUsed = stored.snoozesUsed,
          originalAt = stored.originalAt ?: stored.at,
          consumed = true,
          missionType = stored.missionType,
          missionLevel = stored.missionLevel,
          missionCount = stored.missionCount,
          missionText = stored.missionText,
        )
      } else {
        AlarmStore.remove(context, id)
      }
    }

    // Publish the ringing id before starting the service so reconciliation
    // cannot consume the alarm in the gap between firing and service start.
    AlarmEngineConfig.setRinging(context, id)
    val service = Intent(context, AlarmRingingService::class.java).putExtra("alarm_id", id)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(service)
      else context.startService(service)
    } catch (e: Exception) {
      AlarmEngineConfig.setRinging(context, null)
      Log.e("WPT202AlarmEngine", "Cannot start ringing service", e)
      AlarmEngineConfig.log(context, "service_start_failed", e.javaClass.simpleName)
    }
  }
}
