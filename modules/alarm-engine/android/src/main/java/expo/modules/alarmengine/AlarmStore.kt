package expo.modules.alarmengine

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

internal data class StoredAlarm(
  val id: Int,
  val at: Long,
  val repeatDays: List<Int>,
  val label: String = "",
  val sound: String? = null,
  val vibration: Boolean = true,
  val snoozeOn: Boolean = false,
  val snoozeDurationMinutes: Int = 5,
  val snoozeCount: Int = 2,
  val snoozesUsed: Int = 0,
  val originalAt: Long? = null,
  val consumed: Boolean = false,
  val missionType: String? = null,
  val missionLevel: Int? = null,
  val missionCount: Int? = null,
  val missionText: String? = null,
)

internal object AlarmStore {
  private const val PREF = "wpt202_h2_alarms"
  private const val KEY = "alarms"
  private fun storage(context: Context): Context = context.createDeviceProtectedStorageContext()

  @Synchronized fun save(
    context: Context,
    id: Int,
    whenMs: Long,
    repeatDays: List<Int> = emptyList(),
    label: String = "",
    sound: String? = null,
    vibration: Boolean = true,
    snoozeOn: Boolean = false,
    snoozeDurationMinutes: Int = 5,
    snoozeCount: Int = 2,
    snoozesUsed: Int = 0,
    originalAt: Long? = null,
    consumed: Boolean = false,
    missionType: String? = null,
    missionLevel: Int? = null,
    missionCount: Int? = null,
    missionText: String? = null,
  ) {
    val data = read(context)
    val obj = JSONObject()
    obj.put("at", whenMs)
    obj.put("days", JSONArray(repeatDays))
    obj.put("label", label)
    if (sound != null) obj.put("sound", sound) else obj.remove("sound")
    obj.put("vibration", vibration)
    obj.put("snoozeOn", snoozeOn)
    obj.put("snoozeDurationMinutes", snoozeDurationMinutes)
    obj.put("snoozeCount", snoozeCount)
    obj.put("snoozesUsed", snoozesUsed)
    if (originalAt != null) obj.put("originalAt", originalAt) else obj.remove("originalAt")
    obj.put("consumed", consumed)
    if (missionType != null) obj.put("missionType", missionType) else obj.remove("missionType")
    if (missionLevel != null) obj.put("missionLevel", missionLevel) else obj.remove("missionLevel")
    if (missionCount != null) obj.put("missionCount", missionCount) else obj.remove("missionCount")
    if (missionText != null) obj.put("missionText", missionText) else obj.remove("missionText")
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

  /**
   * Updates only the consumed flag so a fired one-time alarm can be reported
   * to JavaScript without rewriting (or losing) its snooze/metadata state.
   */
  @Synchronized fun setConsumed(context: Context, id: Int, consumed: Boolean) {
    val data = read(context)
    val raw = data.opt(id.toString()) ?: return
    val entry = when (raw) {
      is JSONObject -> raw
      // Legacy entries stored only a timestamp. Upgrade them so the consumed
      // flag can survive a reboot for older installs.
      is Number -> JSONObject()
        .put("at", raw.toLong())
        .put("days", JSONArray())
      else -> return
    }
    if (consumed) entry.put("consumed", true) else entry.remove("consumed")
    data.put(id.toString(), entry)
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
        val originalAt = if (raw.has("originalAt")) raw.optLong("originalAt", -1L).takeIf { it > 0L } else null
        StoredAlarm(
          id = id,
          at = at,
          repeatDays = days.distinct().sorted(),
          label = raw.optString("label", ""),
          sound = if (raw.has("sound")) raw.optString("sound", null) else null,
          vibration = raw.optBoolean("vibration", true),
          snoozeOn = raw.optBoolean("snoozeOn", false),
          snoozeDurationMinutes = raw.optInt("snoozeDurationMinutes", 5).coerceAtLeast(1),
          snoozeCount = raw.optInt("snoozeCount", 2).coerceAtLeast(0),
          snoozesUsed = raw.optInt("snoozesUsed", 0).coerceAtLeast(0),
          originalAt = originalAt,
          consumed = raw.optBoolean("consumed", false),
          missionType = if (raw.has("missionType")) raw.optString("missionType", null) else null,
          missionLevel = if (raw.has("missionLevel")) raw.optInt("missionLevel") else null,
          missionCount = if (raw.has("missionCount")) raw.optInt("missionCount") else null,
          missionText = if (raw.has("missionText")) raw.optString("missionText", null) else null,
        )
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
