package expo.modules.alarmengine

import android.content.Context
import org.json.JSONObject

internal object AlarmStore {
    private const val PREF = "wpt202_h2_alarms"
    private const val KEY = "alarms"
    private const val ID_PREF = "wpt202_alarm_ids"
    private const val ZONE_PREF = "wpt202_alarm_zones"
    private const val SCHEDULE_PREF = "wpt202_alarm_schedule"

fun saveScheduleDetails(
    context: Context,
    id: Int,
    localTime: String,
    repeatDays: List<Int>
) {
    require(localTime.matches(Regex("([01]\\d|2[0-3]):[0-5]\\d")))
    require(repeatDays.all { it in 0..6 })

    val prefs = storage(context)
        .getSharedPreferences(
            SCHEDULE_PREF,
            Context.MODE_PRIVATE
        )

    check(
        prefs.edit()
            .putString("time:$id", localTime)
            .putString(
                "days:$id",
                repeatDays.joinToString(",")
            )
            .commit()
    ) {
        "Unable to save alarm schedule"
    }
}
fun removeScheduleDetails(context: Context, id: Int) {
    check(
        storage(context)
            .getSharedPreferences(
                SCHEDULE_PREF,
                Context.MODE_PRIVATE
            )
            .edit()
            .remove("time:$id")
            .remove("days:$id")
            .commit()
    ) {
        "Unable to remove alarm schedule"
    }
}
    fun getRecoveryState(
        context: Context,
        alarmId: String
    ): String {
        val prefs = storage(context)
            .getSharedPreferences(ID_PREF, Context.MODE_PRIVATE)

        val id = prefs.getInt("id:$alarmId", -1)

        if (id < 0) return "null"

        val nextTrigger = all(context)[id]

        val missedAt = storage(context)
            .getSharedPreferences(
                "wpt202_missed_alarms",
                Context.MODE_PRIVATE
            )
            .getLong(id.toString(), -1L)

        return JSONObject()
            .put(
                "nextTriggerAt",
                nextTrigger ?: JSONObject.NULL
            )
            .put(
                "missedAt",
                if (missedAt > 0) missedAt else JSONObject.NULL
            )
            .toString()
    }
fun getLocalTime(context: Context, id: Int): String? {
    return storage(context)
        .getSharedPreferences(
            SCHEDULE_PREF,
            Context.MODE_PRIVATE
        )
        .getString("time:$id", null)
}

fun getRepeatDays(context: Context, id: Int): List<Int> {
    return storage(context)
        .getSharedPreferences(
            SCHEDULE_PREF,
            Context.MODE_PRIVATE
        )
        .getString("days:$id", "")
        .orEmpty()
        .split(",")
        .mapNotNull { it.toIntOrNull() }
        .filter { it in 0..6 }
}

    fun saveTimeZone(context: Context, id: Int) {
        val zone = java.util.TimeZone.getDefault().id

        check(
            storage(context)
                .getSharedPreferences(
                    ZONE_PREF,
                    Context.MODE_PRIVATE
                )
                .edit()
                .putString(id.toString(), zone)
                .commit()
        ) {
            "Unable to save alarm time zone"
        }
    }

    fun getTimeZone(context: Context, id: Int): String? {
        return storage(context)
            .getSharedPreferences(
                ZONE_PREF,
                Context.MODE_PRIVATE
            )
            .getString(id.toString(), null)
    }

    @Synchronized
    fun nativeId(context: Context, alarmId: String): Int {
        require(alarmId.isNotBlank())

        val prefs = storage(context)
            .getSharedPreferences(ID_PREF, Context.MODE_PRIVATE)

        val existing = prefs.getInt("id:$alarmId", -1)

        if (existing > 0) {
            return existing
        }

        val nextId = prefs.getInt("next_id", 2000)

        require(nextId in 2000 until Int.MAX_VALUE)

        check(
            prefs.edit()
                .putInt("id:$alarmId", nextId)
                .putInt("next_id", nextId + 1)
                .commit()
        ) {
            "Unable to save native alarm ID"
        }

        return nextId
    }

    private fun storage(context: Context): Context = context.createDeviceProtectedStorageContext()
    @Synchronized
    fun save(context: Context, id: Int, whenMs: Long) {
        val data = read(context)
        data.put(id.toString(), whenMs)
        storage(context).getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putString(KEY, data.toString()).commit()
    }

    @Synchronized
    fun remove(context: Context, id: Int) {
        val data = read(context)
        data.remove(id.toString())
        storage(context).getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putString(KEY, data.toString()).commit()
    }

    fun all(context: Context): Map<Int, Long> {
        val data = read(context)
        return data.keys().asSequence().mapNotNull { key ->
            val id = key.toIntOrNull() ?: return@mapNotNull null
            id to data.optLong(key)
        }.toMap()
    }

    private fun read(context: Context): JSONObject = try {
        val deviceContext = storage(context)
        // One-time migration from credential-protected preferences after unlock.
        if (android.os.Build.VERSION.SDK_INT >= 24) {
            val userManager =
                context.getSystemService(Context.USER_SERVICE) as android.os.UserManager
            if (userManager.isUserUnlocked) {
                val old = context.getSharedPreferences(PREF, Context.MODE_PRIVATE)
                val newPrefs = deviceContext.getSharedPreferences(PREF, Context.MODE_PRIVATE)
                if (old.contains(KEY)) {
                    val oldData = JSONObject(old.getString(KEY, "{}") ?: "{}")
                    val merged = JSONObject(newPrefs.getString(KEY, "{}") ?: "{}")
                    oldData.keys().forEach { key ->
                        if (!merged.has(key)) merged.put(
                            key,
                            oldData.optLong(key)
                        )
                    }
                    if (newPrefs.edit().putString(KEY, merged.toString()).commit()) old.edit()
                        .remove(KEY).commit()
                }
            }
        }
        JSONObject(
            deviceContext.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(KEY, "{}")
                ?: "{}"
        )
    } catch (_: Exception) {
        JSONObject()
    }
}
