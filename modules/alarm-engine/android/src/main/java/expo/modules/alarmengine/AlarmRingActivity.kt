package expo.modules.alarmengine

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class AlarmRingActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            )
        }

        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        )

        val alarmId = intent?.getIntExtra("alarm_id", 1001) ?: 1001
        val stored = AlarmStore.get(this, alarmId)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(40, 40, 40, 40)
        }

        val title = TextView(this).apply {
            text = stored?.label?.takeIf { it.isNotBlank() }
                ?: AlarmEngineConfig.text(this@AlarmRingActivity, "title", "Alarm")
            textSize = 30f
            gravity = Gravity.CENTER
        }

        val message = TextView(this).apply {
            text = AlarmEngineConfig.text(this@AlarmRingActivity, "body", "")
            textSize = 20f
            gravity = Gravity.CENTER
        }

        val stopButton = Button(this).apply {
            text = AlarmEngineConfig.text(this@AlarmRingActivity, "stop", "Stop")
            textSize = 22f
            setOnClickListener {
                AlarmActions.dismiss(this@AlarmRingActivity, alarmId)
                finish()
            }
        }

        layout.addView(title)
        layout.addView(message)

        val missionText = stored?.missionText
        if (!missionText.isNullOrBlank()) {
            val mission = TextView(this).apply {
                text = missionText
                textSize = 18f
                gravity = Gravity.CENTER
            }
            layout.addView(mission)
        }

        val canSnooze = stored?.snoozeOn == true && stored.snoozesUsed < stored.snoozeCount
        if (canSnooze) {
            val snoozeButton = Button(this).apply {
                text = AlarmEngineConfig.text(this@AlarmRingActivity, "snooze", "Snooze")
                textSize = 20f
                setOnClickListener {
                    // Only close the ringing screen after snooze scheduling is
                    // confirmed; on failure the alarm stays ringing.
                    if (AlarmActions.snooze(this@AlarmRingActivity, alarmId)) finish()
                }
            }
            layout.addView(snoozeButton)
        }

        layout.addView(stopButton)
        setContentView(layout)
    }
}
