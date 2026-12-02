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
    // The ringing service does not survive a reboot/package replace, so any
    // stored ringing marker is stale. Clearing it lets reconciliation disable
    // a consumed one-time alarm.
    AlarmEngineConfig.setRinging(context, null)
    val now = System.currentTimeMillis()
    for (alarm in AlarmStore.all(context)) {
      try {
        // A consumed one-time alarm already fired (or was missed before this
        // reboot). Keep the record so JS can disable the database row, but do
        // not schedule it again.
        if (alarm.consumed) continue

        val isOneTime = alarm.repeatDays.isEmpty()
        if (isOneTime && alarm.at <= now) {
          AlarmStore.setConsumed(context, alarm.id, true)
          AlarmEngineConfig.log(
            context,
            "consumed_missed",
            "id=${alarm.id} at=${alarm.at}"
          )
          continue
        }

        // A snooze is stored as the exact next instant. Restore it as-is so a
        // reboot during the snooze window does not skip the snooze and jump to
        // the next regular occurrence.
        val pendingSnooze = alarm.originalAt != null && alarm.at > now
        val nextAt = when {
          pendingSnooze -> alarm.at
          // Future one-time alarm: keep its exact instant, never roll to the
          // next day.
          isOneTime -> alarm.at
          else -> AlarmActions.nextTriggerMillis(
            alarm.originalAt ?: alarm.at,
            alarm.repeatDays,
            now
          )
        }
        if (nextAt == null) {
          AlarmActions.markScheduleFailure(context, alarm.id, "boot", null)
          continue
        }
        try {
          val result = AlarmScheduler.schedule(context, alarm.id, nextAt)
          AlarmEngineConfig.log(context, "rescheduled", "id=${alarm.id} result=$result next=$nextAt")
        } catch (e: Exception) {
          // Keep the full record intact for a later retry; do not remove it.
          AlarmActions.markScheduleFailure(context, alarm.id, "boot", e)
          Log.e("WPT202AlarmEngine", "Reschedule failed for ${alarm.id}", e)
          continue
        }
        val keepSnoozeCycle = pendingSnooze ||
          (alarm.originalAt != null && isOneTime)
        AlarmStore.save(
          context = context,
          id = alarm.id,
          whenMs = nextAt,
          repeatDays = alarm.repeatDays,
          label = alarm.label,
          sound = alarm.sound,
          vibration = alarm.vibration,
          snoozeOn = alarm.snoozeOn,
          snoozeDurationMinutes = alarm.snoozeDurationMinutes,
          snoozeCount = alarm.snoozeCount,
          snoozesUsed = if (keepSnoozeCycle) alarm.snoozesUsed else 0,
          originalAt = if (keepSnoozeCycle) alarm.originalAt else null,
          consumed = false,
          missionType = alarm.missionType,
          missionLevel = alarm.missionLevel,
          missionCount = alarm.missionCount,
          missionText = alarm.missionText,
        )
      } catch (e: Exception) {
        Log.e("WPT202AlarmEngine", "Reschedule failed for ${alarm.id}", e)
      }
    }
  }

}
