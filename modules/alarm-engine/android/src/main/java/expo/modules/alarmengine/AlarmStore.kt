package expo.modules.alarmengine

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

internal data class StoredAlarm(
  val id: Int,
  val at: Long,
  val repeatDays: List<Int>,
)

internal object AlarmStore {
  private const val PREF = "wpt202_h2_alarms"
  private const val KEY = "alarms"
  private fun storage(context: Context): Context = context.createDeviceProtectedStorageContext()

  @Synchronized fun save(context: Context, id: Int, whenMs: Long, repeatDays: List<Int> = emptyList()) {
    val data = read(context)
    val obj = JSONObject()
    obj.put("at", whenMs)
    obj.put("days", JSONArray(repeatDays))
    data.put(id.toString(), obj)
    storage(context).getSharedPreferences(PREF, Context.MODE_PRIVATE)
      .edit().putString(KEY, data.toString()).commit()
  }

  @Synchronized fun remove(context: Context, id: Int) {
    val data = read(context)
    data.remove(id.toString())
    storage(context).getSharedPreferences(PREF, Context.MODE_PRIVATE)
      .edit().putString(KEY, data.toString()).commit()
  }

  fun get(context: Context, id: Int): StoredAlarm? {
    val data = read(context)
    val raw = data.opt(id.toString()) ?: return null
    return parseEntry(id, raw)
  }

  fun all(context: Context): List<StoredAlarm> {
    val data = read(context)
    return data.keys().asSequence().mapNotNull { key ->
      val id = key.toIntOrNull() ?: return@mapNotNull null
      parseEntry(id, data.opt(key))
    }.toList()
  }

  fun allMap(context: Context): Map<Int, Long> = all(context).associate { it.id to it.at }

  private fun parseEntry(id: Int, raw: Any?): StoredAlarm? {
    return when (raw) {
      is JSONObject -> {
        val at = raw.optLong("at", -1L)
        if (at <= 0L) return null
        val daysJson = raw.optJSONArray("days") ?: JSONArray()
        val days = mutableListOf<Int>()
        for (i in 0 until daysJson.length()) {
          val day = daysJson.optInt(i, -1)
          if (day in 0..6) days.add(day)
        }
        StoredAlarm(id, at, days.distinct().sorted())
      }
      is Number -> {
        val at = raw.toLong()
        if (at <= 0L) return null
        StoredAlarm(id, at, emptyList())
      }
      else -> null
    }
  }

  private fun read(context: Context): JSONObject = try {
    val deviceContext = storage(context)
    // One-time migration from credential-protected preferences after unlock.
    try {
      val oldPrefs = context.getSharedPreferences(PREF, Context.MODE_PRIVATE)
      val oldData = oldPrefs.getString(KEY, null)
      val devicePrefs = deviceContext.getSharedPreferences(PREF, Context.MODE_PRIVATE)
      if (oldData != null && !devicePrefs.contains(KEY)) {
        devicePrefs.edit().putString(KEY, oldData).commit()
        oldPrefs.edit().remove(KEY).commit()
      }
    } catch (_: Exception) {}
    val raw = deviceContext.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(KEY, null)
    if (raw == null) JSONObject() else JSONObject(raw)
  } catch (_: Exception) { JSONObject() }
}
