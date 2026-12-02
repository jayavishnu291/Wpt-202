
package expo.modules.alarmengine

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AlarmEngineModule : Module() {

    private val context: Context
        get() = requireNotNull(appContext.reactContext)

    override fun definition() = ModuleDefinition {

        Name("AlarmEngine")

        Function("configure") {
            texts: Map<String, Any?>,
            rampStartPercent: Int,
            rampEndPercent: Int,
            rampSeconds: Int ->

            AlarmEngineConfig.saveTexts(context, texts)

            AlarmEngineConfig.saveRamp(
                context,
                rampStartPercent,
                rampEndPercent,
                rampSeconds
            )

            true
        }

        Function("canScheduleExactAlarms") {
            AlarmScheduler.canScheduleExact(context)
        }

        Function("getStatus") {

            val nm = context.getSystemService(
                NotificationManager::class.java
            )

            mapOf(
                "androidVersion" to Build.VERSION.RELEASE,
                "sdk" to Build.VERSION.SDK_INT,
                "brand" to Build.BRAND,
                "model" to Build.MODEL,

                "exactAlarmsAllowed" to
                    AlarmScheduler.canScheduleExact(context),

                "notificationsAllowed" to
                    nm.areNotificationsEnabled(),

                "fullScreenAllowed" to
                    (Build.VERSION.SDK_INT < 34 ||
                        nm.canUseFullScreenIntent()),

                "ringingId" to (AlarmEngineConfig.ringingId(context) ?: 0),
                "ringingSince" to AlarmEngineConfig.ringingSince(context).toDouble(),

                "scheduled" to AlarmStore.all(context).map { alarm ->
                    mapOf(
                        "id" to alarm.id,
                        "at" to alarm.at.toDouble(),
                        "repeatDays" to alarm.repeatDays,
                        "consumed" to alarm.consumed,
                        "scheduleFailed" to alarm.scheduleFailed
                    )
                }
            )
        }

        Function("openExactAlarmSettings") {

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {

                context.startActivity(
                    Intent(
                        Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM
                    ).apply {
                        data = Uri.parse(
                            "package:${context.packageName}"
                        )

                        addFlags(
                            Intent.FLAG_ACTIVITY_NEW_TASK
                        )
                    }
                )
            }

            true
        }

        Function("openFullScreenSettings") {

            if (Build.VERSION.SDK_INT >= 34) {

                context.startActivity(
                    Intent(
                        Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT
                    ).apply {

                        data = Uri.parse(
                            "package:${context.packageName}"
                        )

                        addFlags(
                            Intent.FLAG_ACTIVITY_NEW_TASK
                        )
                    }
                )
            }

            true
        }

        AsyncFunction("scheduleTestAlarm") { timeMs: Double ->
            val id = 1001
            val whenMs = timeMs.toLong()
            val result = AlarmScheduler.schedule(context, id, whenMs)
            AlarmStore.save(context, id, whenMs)
            AlarmEngineConfig.log(context, "scheduled", "id=$id result=$result when=$whenMs")
            result
        }

        AsyncFunction("scheduleAlarm") { id: Int, timeMs: Double, repeatDays: List<Int>, config: Map<String, Any?> ->
            val whenMs = timeMs.toLong()
            val days = repeatDays.map { it.toInt() }.filter { it in 0..6 }.distinct().sorted()
            val label = config["label"]?.toString() ?: ""
            val sound = config["sound"]?.toString()
            val vibration = config["vibration"] as? Boolean ?: true
            val snoozeOn = config["snoozeOn"] as? Boolean ?: false
            val snoozeDurationMinutes = (config["snoozeDurationMinutes"] as? Number)?.toInt()?.coerceAtLeast(1) ?: 5
            val snoozeCount = (config["snoozeCount"] as? Number)?.toInt()?.coerceAtLeast(0) ?: 2
            val snoozesUsed = (config["snoozesUsed"] as? Number)?.toInt()?.coerceAtLeast(0) ?: 0
            val missionType = config["missionType"]?.toString()
            val missionLevel = (config["missionLevel"] as? Number)?.toInt()
            val missionCount = (config["missionCount"] as? Number)?.toInt()
            val missionText = config["missionText"]?.toString()
            val result = AlarmScheduler.schedule(context, id, whenMs)
            AlarmStore.save(
                context = context,
                id = id,
                whenMs = whenMs,
                repeatDays = days,
                label = label,
                sound = sound,
                vibration = vibration,
                snoozeOn = snoozeOn,
                snoozeDurationMinutes = snoozeDurationMinutes,
                snoozeCount = snoozeCount,
                snoozesUsed = snoozesUsed,
                originalAt = null,
                missionType = missionType,
                missionLevel = missionLevel,
                missionCount = missionCount,
                missionText = missionText,
            )
            AlarmEngineConfig.log(context, "scheduled", "id=$id result=$result when=$whenMs days=$days")
            result
        }

        AsyncFunction("snoozeAlarm") { id: Int ->
            AlarmActions.snooze(context, id)
        }

        AsyncFunction("dismissAlarm") { id: Int ->
            AlarmActions.dismiss(context, id)
        }

        Function("getStoredAlarm") { id: Int ->
            val a = AlarmStore.get(context, id) ?: return@Function null
            mapOf(
                "id" to a.id,
                "at" to a.at.toDouble(),
                "repeatDays" to a.repeatDays,
                "snoozesUsed" to a.snoozesUsed,
                "originalAt" to a.originalAt?.toDouble(),
                "consumed" to a.consumed,
                "snoozeOn" to a.snoozeOn
            )
        }

        AsyncFunction("cancelAlarm") { id: Int ->
            AlarmScheduler.cancel(context, id)
            AlarmStore.remove(context, id)
            AlarmEngineConfig.log(context, "canceled", "id=$id")
            true
        }

        AsyncFunction("cancelTestAlarm") {
            AlarmScheduler.cancel(context, 1001)
            AlarmStore.remove(context, 1001)
            AlarmEngineConfig.log(context, "canceled", "id=1001")
            true
        }

        Function("readLog") {

            AlarmEngineConfig.readLog(context).toString()
        }

        Function("clearLog") {

            AlarmEngineConfig.clearLog(context)

            true
        }

        Function("readEvents") {
            AlarmEngineConfig.readEvents(context).toString()
        }

        Function("readSchedules") {
            val schedules = org.json.JSONArray()

            AlarmStore.all(context).forEach { alarm ->
                schedules.put(
                    org.json.JSONObject()
                        .put("id", alarm.id)
                        .put("at", alarm.at)
                        .put("repeatDays", org.json.JSONArray(alarm.repeatDays))
                        .put("label", alarm.label)
                        .put("sound", alarm.sound)
                        .put("vibration", alarm.vibration)
                        .put("snoozeOn", alarm.snoozeOn)
                        .put("snoozeDurationMinutes", alarm.snoozeDurationMinutes)
                        .put("snoozeCount", alarm.snoozeCount)
                        .put("snoozesUsed", alarm.snoozesUsed)
                        .put("originalAt", alarm.originalAt)
                        .put("consumed", alarm.consumed)
                        .put("scheduleFailed", alarm.scheduleFailed)
                        .put("missionType", alarm.missionType)
                        .put("missionLevel", alarm.missionLevel)
                        .put("missionCount", alarm.missionCount)
                        .put("missionText", alarm.missionText)
                )
            }

            schedules.toString()
        }

        Function("clearEvents") {
            AlarmEngineConfig.clearEvents(context)
            true
        }
    }
}
