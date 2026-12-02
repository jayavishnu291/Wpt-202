package expo.modules.alarmengine

import android.content.Context
import android.content.Intent

internal object AlarmActions {
  @Synchronized
  fun snooze(context: Context, id: Int): Boolean {
    val stored = AlarmStore.get(context, id) ?: return false
    if (!stored.snoozeOn) return false
    if (stored.snoozesUsed >= stored.snoozeCount) return false

    val now = System.currentTimeMillis()
    val snoozeMs = stored.snoozeDurationMinutes.coerceAtLeast(1) * 60_000L
    val nextAt = now + snoozeMs
    val originalAt = stored.originalAt ?: stored.at

    // Stop current ringing first.
    stopRinging(context)

    try {
      AlarmScheduler.cancel(context, id)
      val result = AlarmScheduler.schedule(context, id, nextAt)
      AlarmStore.save(
        context = context,
        id = id,
        whenMs = nextAt,
        repeatDays = stored.repeatDays,
        label = stored.label,
        sound = stored.sound,
        vibration = stored.vibration,
        snoozeOn = stored.snoozeOn,
        snoozeDurationMinutes = stored.snoozeDurationMinutes,
        snoozeCount = stored.snoozeCount,
        snoozesUsed = stored.snoozesUsed + 1,
        originalAt = originalAt,
        // A snooze is a live occurrence, so the alarm is not consumed yet.
        consumed = false,
        missionType = stored.missionType,
        missionLevel = stored.missionLevel,
        missionCount = stored.missionCount,
        missionText = stored.missionText,
      )
      AlarmEngineConfig.log(context, "snoozed", "id=$id result=$result next=$nextAt used=${stored.snoozesUsed + 1}")
      AlarmEngineConfig.appendEvent(context, "snoozed", id, mapOf(
        "nextAt" to nextAt,
        "snoozesUsed" to stored.snoozesUsed + 1,
        "originalAt" to originalAt
      ))
      return true
    } catch (e: Exception) {
      AlarmEngineConfig.log(context, "snooze_failed", "id=$id ${e.javaClass.simpleName}")
      return false
    }
  }

  @Synchronized
  fun dismiss(context: Context, id: Int): Boolean {
    stopRinging(context)
    val stored = AlarmStore.get(context, id)
    if (stored == null) {
      AlarmScheduler.cancel(context, id)
      AlarmEngineConfig.log(context, "dismissed", "id=$id missing_store")
      return true
    }

    // Dismiss clears snooze cycle. Repeating alarms should already have next occurrence scheduled by receiver.
    if (stored.repeatDays.isNotEmpty()) {
      val baseAt = stored.originalAt ?: stored.at
      val nextAt = nextTriggerMillis(baseAt, stored.repeatDays, System.currentTimeMillis())
      if (nextAt != null) {
        try {
          AlarmScheduler.schedule(context, id, nextAt)
          AlarmStore.save(
            context = context,
            id = id,
            whenMs = nextAt,
            repeatDays = stored.repeatDays,
            label = stored.label,
            sound = stored.sound,
            vibration = stored.vibration,
            snoozeOn = stored.snoozeOn,
            snoozeDurationMinutes = stored.snoozeDurationMinutes,
            snoozeCount = stored.snoozeCount,
            snoozesUsed = 0,
            originalAt = null,
            consumed = false,
            missionType = stored.missionType,
            missionLevel = stored.missionLevel,
            missionCount = stored.missionCount,
            missionText = stored.missionText,
          )
        } catch (_: Exception) {
          AlarmStore.remove(context, id)
        }
      } else {
        AlarmStore.remove(context, id)
      }
    } else {
      AlarmScheduler.cancel(context, id)
      AlarmStore.remove(context, id)
    }

    AlarmEngineConfig.log(context, "dismissed", "id=$id")
    AlarmEngineConfig.appendEvent(context, "dismissed", id, mapOf(
      "repeat" to stored.repeatDays.isNotEmpty(),
      "at" to System.currentTimeMillis()
    ))
    return true
  }

  fun stopRinging(context: Context) {
    try {
      val stopIntent = Intent(context, AlarmRingingService::class.java).apply {
        action = "STOP"
        putExtra("skip_state_update", true)
      }
      context.startService(stopIntent)
    } catch (_: Exception) {}
  }

  fun nextTriggerMillis(originalAt: Long, repeatDays: List<Int>, now: Long): Long? {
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
