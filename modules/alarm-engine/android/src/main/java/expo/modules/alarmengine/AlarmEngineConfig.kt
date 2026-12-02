
package expo.modules.alarmengine

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

internal object AlarmEngineConfig {

    private const val PREF = "wpt202_alarm_engine_config"

    private fun prefs(context: Context) =
        context.createDeviceProtectedStorageContext()
            .getSharedPreferences(PREF, Context.MODE_PRIVATE)

    // Text configuration
    fun saveTexts(context: Context, texts: Map<String, Any?>) {
        val json = JSONObject()

        texts.forEach { (key, value) ->
            json.put(key, value?.toString() ?: "")
        }

        prefs(context).edit()
            .putString("texts", json.toString())
            .commit()
    }

    fun text(
        context: Context,
        key: String,
        fallback: String
    ): String {
        val raw = prefs(context)
            .getString("texts", null) ?: return fallback

        return try {
            JSONObject(raw).optString(key, fallback)
        } catch (_: Exception) {
            fallback
        }
    }

    // Volume ramp configuration
    fun saveRamp(
        context: Context,
        startPercent: Int,
        endPercent: Int,
        seconds: Int
    ) {
        prefs(context).edit()
            .putInt("rampStart", startPercent)
            .putInt("rampEnd", endPercent)
            .putInt("rampSeconds", seconds)
            .commit()
    }

    fun rampStart(context: Context) =
        prefs(context).getInt("rampStart", 20)

    fun rampEnd(context: Context) =
        prefs(context).getInt("rampEnd", 100)

    fun rampSeconds(context: Context) =
        prefs(context).getInt("rampSeconds", 60)

    // FC-5 test evidence
    @Synchronized
    fun log(
        context: Context,
        type: String,
        detail: String = ""
    ) {
        val list = readLog(context)

        val entry = JSONObject()
            .put("at", System.currentTimeMillis())
            .put("type", type)
            .put("detail", detail)

        list.put(entry)

        val trimmed = JSONArray()
        val start = maxOf(0, list.length() - 200)

        for (i in start until list.length()) {
            trimmed.put(list.get(i))
        }

        prefs(context).edit()
            .putString("log", trimmed.toString())
            .commit()
    }

    fun readLog(context: Context): JSONArray = try {
        JSONArray(
            prefs(context).getString("log", "[]") ?: "[]"
        )
    } catch (_: Exception) {
        JSONArray()
    }

    fun clearLog(context: Context) {
        prefs(context).edit()
            .putString("log", "[]")
            .commit()
    }

    // Runtime events consumed by JS to reconcile SQLite state.
    fun appendEvent(context: Context, type: String, alarmId: Int, payload: Map<String, Any?> = emptyMap()) {
        val arr = readEvents(context)
        val obj = JSONObject()
        obj.put("at", System.currentTimeMillis())
        obj.put("type", type)
        obj.put("alarmId", alarmId)
        val p = JSONObject()
        payload.forEach { (k, v) -> p.put(k, v) }
        obj.put("payload", p)
        arr.put(obj)
        while (arr.length() > 50) arr.remove(0)
        prefs(context).edit().putString("events", arr.toString()).commit()
    }

    fun readEvents(context: Context): JSONArray {
        val raw = prefs(context).getString("events", "[]") ?: "[]"
        return try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
    }

    fun clearEvents(context: Context) {
        prefs(context).edit().putString("events", "[]").commit()
    }

    // The alarm that is currently ringing, so JavaScript reconciliation does
    // not disable a consumed one-time alarm before the user can snooze or
    // dismiss it. 0 means nothing is ringing.
    fun setRinging(context: Context, id: Int?) {
        val edit = prefs(context).edit()
        if (id == null || id <= 0) {
            edit.remove("ringingId").remove("ringingSince")
        } else {
            edit.putInt("ringingId", id).putLong("ringingSince", System.currentTimeMillis())
        }
        edit.commit()
    }

    fun ringingId(context: Context): Int? =
        prefs(context).getInt("ringingId", -1).takeIf { it > 0 }

    fun ringingSince(context: Context): Long =
        prefs(context).getLong("ringingSince", 0L)
}
