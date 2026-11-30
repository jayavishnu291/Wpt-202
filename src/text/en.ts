/**
 * Every sentence and word shown in the app lives here (BR-AC-05). Screens never type text.
 *
 * How to read this file
 *  - Keys are grouped by screen. Use them as t("group.key"), e.g. t("focus.resultBloom").
 *  - Wording is copied word for word from the PRD (section 17, 9.1.1, 9.11, section 9).
 *  - A line marked  // PROPOSED  is NOT written in the PRD (the PRD only describes it).
 *    The Product Owner must approve those. Never change PRD wording without asking the PO.
 *  - {appName}, {count}, {time} ... are filled in by the screen: t("key", { count: 3 }).
 *    The app name is never typed here; screens pass it from config/app.ts.
 *  - Tone (PRD 8.5): kind, short, never shaming; no medical words; at most one "!" per screen.
 *  - Plurals: if a key has a sibling ending in "One" (e.g. streak / streakOne), t() uses it when count is 1.
 */
export const en = {
  common: {
    back: "Back", // PROPOSED
    close: "Close",
    cancel: "Cancel", // PROPOSED
    estimate: "(estimate)",
    done: "Done", // PROPOSED
    continue: "Continue", // PROPOSED
    fix: "Fix", // PRD AC-ON-3
    later: "Later", // PRD FR-ON-10
    next: "Next", // PRD FR-ON-03
    save: "Save", // PRD FR-ON-04
    error: "Error",
    databaseInitFailed: "Unable to initialize the database.",
    yes: "Yes",
    no: "No",
    minutes: "{minutes} min",
    hoursMinutes: "{hours} h {minutes} m", // PRD FR-MR-03 style: "6 h 10 m"
    minutesOnly: "{minutes} m",
    day: { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" },
  },

  // Bottom tabs (PRD 7.1)
  nav: { home: "Home", history: "History", alarms: "Alarms", settings: "Settings" },

  // Developer-only tools
  developer: {
    devTools: "Developer tools", // DEV ONLY, never in a store build
    sessionMonitorTestTools: "Session monitor test tools",
    gardenTest: "FC-6 Garden Test",
    openGardenTest: "Open FC-6 Garden Test",
  },

  // ---- S-01 to S-05 -------------------------------------------------------
  onboarding: {
    // S-01 Welcome
    welcomeTitle: "Grow flowers by day. Collect stars by night.", // PRD 17 S01
    getStarted: "Get started",
    welcomeSubtitle: "Welcome! Let's build a healthy focus and sleep routine.",
    welcomeMessage: "Put your phone down and watch your garden and night sky grow. Free, with no account needed.",
    welcomeButtonHint: "Goes to the next screen, How it works",
    // S-02 How it works
    howTitle: "How it works",
    howPoint1: "Focus to grow flowers", // PRD 17 S02
    howPoint2: "Put your phone down at night to collect stars",
    howPoint3: "Wake up with a small mission",
    howNext: "Next",
    howBack: "Go back",
    howSubtitle: "Small steps during the day and night help your garden grow.",
    howPoint1Description: "Stay focused on what matters. Each completed focus session helps your garden grow.",
    howPoint2Description: "Give yourself a break from your phone at night and collect stars for your garden.",
    howPoint3Description: "Begin your morning with a gentle reminder and enjoy the garden you have grown.",
    continueButton: "Continue",
    // S-03 Set your times
    timesTitle: "Set your times",
    bedtimeLabel: "Bedtime",
    wakeTimeLabel: "Wake-up time",
    bedtimeReminder: "Remind me at bedtime",
    timesSave: "Save",
    tapToChange: "Tap to change",
    timesSubtitle: "Choose when your day ends and when your morning begins. You can change these later.",
    earlier: "Earlier",
    later: "Later",
    adjustTimeHint: "Adjust in 30-minute steps",
    timeAm: "AM",
    timePm: "PM",
    reminderHint: "Get a gentle reminder when bedtime arrives.",
    loadError: "Unable to load your settings. Please restart the app.",
    saveError: "Unable to save your settings. Please try again.",
    finishError: "Unable to finish setup. Please try again.",
    // S-04 Brand guide [Android]
    brandGuideTitle: "Phone setup", // PROPOSED (PRD names the screen "Brand guide")
    brandGuideIntro: "Some phones close apps to save battery. A few quick settings keep your alarm ringing.", // PROPOSED
    brandGuideOpenSettings: "Open settings", // PRD 9.1.2
    brandGuideLater: "Later", // PRD FR-ON-10
    brandGuideDone: "Done", // PROPOSED
    brands: {
      xiaomi: "Xiaomi, Redmi, POCO", oppo: "Oppo", realme: "Realme", oneplus: "OnePlus", vivo: "Vivo",
      samsung: "Samsung", huawei: "Huawei, Honor", tecno: "Tecno", infinix: "Infinix", // PRD 9.1.2 brand list
    },
    // Example steps from PRD 9.1.2. Quality squad replaces with verified per-brand steps.
    stepAutostart: "Allow autostart",
    stepBattery: "Set battery to No restrictions",
    stepPopup: "Allow display pop-up windows while running in the background",
    stepLock: "Lock the app in recent apps",
    // S-05 Permission explainer sheet (text per permission is in "permissions")
    permissionSheetTitle: "Why we ask", // PROPOSED
    permissionContinue: "Continue", // PROPOSED
    permissionNotNow: "Not now", // PROPOSED
    permissionNote: "You can make this choice later in your settings.",
    permissionContent: {
      notifications: {
        title: "Allow notifications",
        message: "Notifications can gently remind you when bedtime arrives and help you stay connected with your daily routine.",
      },
      alarms: {
        title: "Allow alarms",
        message: "Alarm access helps the app remind you when it is time to wake up.",
      },
      exactAlarms: {
        title: "Allow exact alarms",
        message: "Exact alarm access helps schedule your wake-up alarm at the time you choose.",
      },
      fullScreenAlarm: {
        title: "Allow full-screen alarms",
        message: "Full-screen alarm access helps your wake-up alarm appear clearly when it is time to wake up.",
      },
      usageAccess: {
        title: "Allow usage access",
        message: "Usage access helps the app understand when your phone is being used so it can support your nighttime routine.",
      },
      displayOverApps: {
        title: "Allow display over other apps",
        message: "This access can help important alarm screens appear above other apps when needed.",
      },
    },
    oemGuide: {
      title: "Phone settings guide",
      subtitle: "Some Android phones limit background activity to save battery. Choose your phone brand to see where these settings may be found.",
      disclaimer: "Settings names and availability vary by phone model and Android version. You can skip these steps and review them later.",
      continueToGarden: "Continue to garden",
      xiaomi: {
        brand: "Xiaomi / Redmi / POCO",
        step1: "Open Settings and select Apps.",
        step2: "Find your app under Manage apps.",
        step3: "Open Battery saver and choose No restrictions, if available.",
        step4: "Check Autostart and allow it if your device provides that option.",
      },
      samsung: {
        brand: "Samsung",
        step1: "Open Settings and select Battery.",
        step2: "Open Background usage limits.",
        step3: "Check Sleeping apps and Deep sleeping apps.",
        step4: "If needed, add your app to Never sleeping apps.",
      },
      oneplus: {
        brand: "OnePlus / OPPO / realme",
        step1: "Open Settings and find Battery settings.",
        step2: "Look for App battery management or Background activity.",
        step3: "Allow background activity for your app, if available.",
        step4: "Check Auto launch or Startup manager if your device provides it.",
      },
      vivo: {
        brand: "Vivo / iQOO",
        step1: "Open Settings and find Battery.",
        step2: "Look for Background power consumption management.",
        step3: "Allow background activity for your app, if available.",
        step4: "Check Autostart settings if your device provides them.",
      },
      huawei: {
        brand: "Huawei / HONOR",
        step1: "Open Settings and select Apps.",
        step2: "Find your app and open App launch settings.",
        step3: "If available, manage automatic launch and background activity manually.",
        step4: "Allow the background activity needed by your app.",
      },
      pixel: {
        brand: "Pixel / Stock Android",
        step1: "Open Settings and select Apps.",
        step2: "Choose your app and open App battery usage.",
        step3: "Review the background usage setting.",
        step4: "Allow background usage if required by your device.",
      },
    },
  },

  brandGuide: {
    xiaomi: {
      brands: "Xiaomi / Redmi / POCO",
      status: "public",
      version: "MIUI 14 / HyperOS 1.0 (Android 13-14)",
      step1: "Open Settings → Apps → Manage apps → the app, then turn on Autostart.",
      step2: 'Open Battery saver for the app and choose "No restrictions".',
      step3: 'Allow "Display pop-up windows while running in the background" under Other permissions.',
      step4: "Lock the app in Recent apps by pulling its card down.",
    },
    oppo: {
      brands: "Oppo",
      status: "public",
      version: "ColorOS 13-14 (Android 13-14)",
      step1: "Open Settings → Apps → App management → the app → Battery usage.",
      step2: 'Turn on "Allow auto launch" and "Allow background activity".',
      step3: 'Choose "Don\'t optimise" if battery optimisation is shown.',
      step4: "Lock the app in Recent apps by tapping its lock icon.",
    },
    realme: {
      brands: "Realme",
      status: "public",
      version: "Realme UI 4.0-5.0 (Android 13-14)",
      step1: "Open Settings → App management → App list → the app → Battery usage.",
      step2: 'Turn on "Allow auto launch" and "Allow background activity".',
      step3: 'Choose "Don\'t optimise" if battery optimisation is shown.',
      step4: "Lock the app in Recent apps by tapping its lock icon.",
    },
    oneplus: {
      brands: "OnePlus",
      status: "public",
      version: "OxygenOS 13-14 (Android 13-14)",
      step1: "Open Settings → Apps → App management → the app → Battery usage.",
      step2: 'Turn on "Allow background activity" and "Allow auto launch".',
      step3: 'Choose "Don\'t optimise" under Settings → Battery → Battery optimisation.',
      step4: "Lock the app in Recent apps from the menu on its card.",
    },
    vivo: {
      brands: "Vivo",
      status: "public",
      version: "Funtouch OS 13-14 (Android 13-14)",
      step1: "Open Settings → Apps → Autostart, then allow the app.",
      step2: "Open Settings → Battery → Background power consumption management → the app.",
      step3: 'Choose "Allow high background power consumption".',
      step4: "Lock the app in Recent apps by pulling its card down.",
    },
    samsung: {
      brands: "Samsung",
      status: "public",
      version: "One UI 5.1-6.1 (Android 13-14)",
      step1: 'Open Settings → Apps → the app → Battery, then choose "Unrestricted".',
      step2: "Open Settings → Battery → Background usage limits → Never auto sleeping apps.",
      step3: 'Add the app to "Never auto sleeping apps".',
      step4: 'Tap the app icon in Recent apps and choose "Keep open".',
    },
    huawei: {
      brands: "Huawei / Honor",
      status: "public",
      version: "EMUI 12 / HarmonyOS 3 / MagicOS 7-8 (Android 12-14)",
      step1: "Open Settings → Battery → App launch → the app.",
      step2: 'Turn off "Manage automatically".',
      step3: 'Turn on "Auto-launch", "Secondary launch" and "Run in background".',
      step4: "Lock the app in Recent apps by tapping its lock icon.",
    },
    tecno: {
      brands: "Tecno",
      status: "public",
      version: "HiOS 13-14 (Android 13-14)",
      step1: 'Open Settings → Apps → the app → Battery, then choose "No restrictions".',
      step2: "Allow the app in Autostart management under Settings → App management.",
      step3: "Lock the app in Recent apps by tapping its lock icon.",
    },
    infinix: {
      brands: "Infinix",
      status: "public",
      version: "XOS 13-14 (Android 13-14)",
      step1: 'Open Settings → Apps → the app → Battery, then choose "No restrictions".',
      step2: "Allow the app in Autostart management under Settings → App management.",
      step3: "Lock the app in Recent apps by tapping its lock icon.",
    },
  },

  // ---- PRD 9.1.1 permission explainers (word for word) ---------------------
  permissions: {
    notifications: {
      explainer: "So we can tell you when your flower blooms and remind you at bedtime.",
      refused: "Reminders and leave messages are off.", // PROPOSED (PRD: "No reminders or leave messages; banner in Settings")
    },
    // iPhone alarm permission (AlarmKit usage description). Also goes into the iOS Info.plist.
    alarmsIphone: {
      explainer: "So your alarm can ring even in silent mode.",
      refused: "Alarms are off. Allow alarms so yours can ring.", // PROPOSED (PRD: red banner on the Alarms tab)
    },
    exactAlarms: {
      explainer: "So your alarm rings exactly on time.",
      refused: "Alarms may be late", // PRD 9.1.1
    },
    fullScreenAlarm: {
      explainer: "So the alarm can appear on your lock screen.",
      refused: "Your alarm will ring as a notification instead.", // PROPOSED (PRD: rings with a high-priority notification; banner shown)
    },
    usageAccess: {
      explainer: "So we can see which app is open, never what is inside it. Used only to block apps and count night phone use.",
      refused: "Blocking is off: permissions needed", // PRD FR-BL-07
    },
    overlay: {
      explainer: "So we can show the 'resting' screen when you open a blocked app.",
      refused: "Blocking is off: permissions needed", // PRD FR-BL-07
    },
    // Ad consent form: text comes from the certified consent tool (no text here).
    // Tracking (ATT) prompt: PRD says "standard explanation string" but gives no words.
    trackingIphone: {
      explainer: "This helps show ads that suit you better. You can say no.", // PROPOSED, also needed in Info.plist
    },
  },

  // ---- S-10 Home -----------------------------------------------------------
  home: {
    title: "Home",
    subtitle: "Grow flowers by day. Collect stars by night.",
    focusToday: "Focus today", // PROPOSED label for "today's focus minutes"
    startFocusHint: "Starts a focus session to grow a flower",
    startNightHint: "Starts night mode to collect stars",
    lastNightTapHint: "Opens morning report",
    starEarned: "Star earned",
    faintStarEarned: "Faint star earned",
    blockingDescription: "Block distracting apps during focus and sleep.",
    blockingSetup: "Set up",
    blockingSetupHint: "Opens app blocking setup",
    scoreEstimateLabel: "Sleep score (estimate)",
    morningReportTitle: "Morning Report (S-40)",
    morningReportSubtitle: "Sleep summary and star reveal",
    focusSetupTitle: "Focus Setup (S-11)",
    focusSetupSubtitle: "Choose duration and start session",
    nightModeTitle: "Night Mode (S-21)",
    nightModeSubtitle: "Night session in progress",
    appBlockingTitle: "App Blocking Setup (S-61)",
    appBlockingSubtitle: "Choose apps to block during focus and sleep",
    nextAlarm: "Next alarm",
    nightStreak: "Night streak",
    streak: "{count} nights", // PROPOSED
    streakOne: "{count} night",
    noAlarm: "No alarm set", // PROPOSED
    startFocus: "Start focus", // PRD FR-HM-03
    startNight: "Start night",
    lastNight: "Last night", // PRD FR-HM-04
    noNight: "No night recorded. Tonight's a fresh start.", // PRD 17
    blockingCard: "Set up app blocking", // PRD FR-ON-08
  },

  // ---- S-11 to S-16 Focus --------------------------------------------------
  focus: {
    setupScreenTitle: "Focus Setup",
    setupSubtitle: "Choose how long you want to focus.",
    decreaseDuration: "Decrease focus duration",
    increaseDuration: "Increase focus duration",
    minutes: "minutes",
    runScreenTitle: "Focus in Progress",
    runMessage: "Stay focused. You are doing great.",
    complete: "Complete Focus",
    resultScreenTitle: "Focus Completed",
    resultSubtitle: "Great job. You completed your focus session.",
    rewardStar: "⭐ +1 Star",
    resultHome: "Back to Home",
    // S-11 Focus setup
    setupTitle: "Focus", // PROPOSED
    howLong: "How long?", // W2 design pack S-11
    custom: "Custom",
    blockingCount: "Blocking: {count} apps", // PRD FR-FO-02 "Blocking: N apps"
    blockingCountOne: "Blocking: {count} app",
    blockingEdit: "Edit", // PROPOSED ("an edit link")
    blockingHint: "App blocking list can be configured in Settings.",
    stepperLess: "Less time",
    stepperMore: "More time",
    labelStudy: "Study",
    labelWork: "Work",
    labelReading: "Reading",
    labelOther: "Other",
    iphoneLockWarning: "Keep the app open. Locking your phone will count as leaving.", // PRD FR-FO-11b
    start: "Start", // PRD FR-FO-03
    // S-12 Focus in progress
    runTitle: "Focus in progress", // PRD N-06
    timeLeft: "{time} left", // PROPOSED
    growing: "Your flower is growing", // W2 design pack S-12
    passUsed: "Pass used", // W2 design pack S-12
    devSpeedUp: "x60 (dev)", // W2 design pack S-12
    devSpeedUpActive: "x60 (ON)",
    stageSeed: "Seed", stageSprout: "Sprout", stageBud: "Bud", stageBloom: "Bloom", // PRD FR-FO-05 stage names
    takePass: "Take a pass", // PRD FR-FO-04
    giveUp: "Give up",
    giveUpConfirm: "End now? Your flower will stay a bud.", // PRD FR-FO-10
    giveUpYes: "End session", // PROPOSED
    giveUpNo: "Keep going", // PROPOSED
    endNow: "End now", // W2 design pack S-12
    reminderDuringFocus: "Finish or end your focus to start your night.",
    // S-13 Focus result
    resultTitle: "Focus result", // PROPOSED
    resultBloom: "A new flower bloomed. Added to your garden.", // PRD 17
    resultBud: "Your flower stayed a bud this time. Ready for another?", // PRD 17
    resultAgain: "Start another", // PROPOSED
    resultGarden: "Back to garden", // PROPOSED
    // S-15 Pass active (focus)
    passTitle: "Pass active",
    passBody: "Take a short break. Your timer is paused.", // PROPOSED
    passBack: "Back to focus", // PRD FR-FO-11
    passTimeLeft: "{time} left", // PROPOSED
    // S-16 Focus question
    questionTitle: "Quick question", // PROPOSED
    questionBody: "{appName} was closed while you were away. Did you use other apps during your session?", // PRD 17 S16
    questionNo: "No",
    questionYes: "Yes",
    questionNote: "Your answer can't be changed.", // PROPOSED (PRD FR-FO-19: cannot be changed)
  },

  // ---- S-14 Blocked-app screen [Android] -----------------------------------
  blockedApp: {
    title: "Resting", // PROPOSED
    bodyFocus: "This app is resting while you focus.", // PRD 17 S14
    bodyNight: "This app is resting while you sleep.", // PRD 17 S14 ("...while you sleep.")
    goBack: "Go back", // PRD FR-BL-06
    usePass: "Use pass",
  },

  // ---- S-20 to S-22 Night --------------------------------------------------
  night: {
    // S-20
    outsideTitle: "Outside night window", // PRD 7.2 screen name
    outsideBody: "It's outside your night window.", // PRD 17 S20
    startNap: "Start as a nap (no star)", // PRD FR-NI-02
    changeBedtime: "Change bedtime",
    // Screen rule: in the late-start period S-20 shows "Start my night anyway", "Start as a nap (no star)" and "Cancel".
    // At other times it shows only "Start as a nap (no star)" and "Cancel".
    startAnyway: "Start my night anyway",
    // S-21
    runTitle: "Night in progress", // PRD N-06
    nextAlarm: "Next alarm {time}", // PROPOSED
    nightPass: "Night pass", // PRD FR-NI-03
    passTimeLeft: "Night pass: {time} left", // PROPOSED
    awake: "I'm awake",
    alarmsLink: "Alarms",
    settingsLink: "Settings",
    noAlarm: "No alarm set. Add one?", // PRD FR-NI-18
    addAlarm: "Add alarm", // PROPOSED button for the line above
    iphoneLockHint: "Lock your phone on this screen.",
    napLabel: "Nap",
    reminderDuringNap: "End your nap to start your night.",
    stillRunning: "Your night is still running. Tap ‘I’m awake’ if you’re up.",
    passActiveTitle: "Night pass active", // PROPOSED
    passActiveBody: "Your night clock keeps running.", // PROPOSED
    passBack: "Back to night", // PROPOSED
    // S-22 "I'm awake" confirmation
    awakeTitle: "I'm awake",
    awakeBody: "End your night now?", // PROPOSED (normal case, night of 3 hours or more)
    awakeShortWarning: "Nights under 3 hours don't earn a star. End anyway?", // PRD 17 S22
    awakeConfirm: "End night", // PROPOSED
    awakeConfirmShort: "End anyway", // PROPOSED
    awakeCancel: "Not yet", // PROPOSED
  },

  // ---- S-30 Alarm ringing --------------------------------------------------
  // Android uses these on our own screen. iPhone sends the three "ios" words to Apple's alarm system.
  alarmRinging: {
    title: "Alarm", // PROPOSED
    startMission: "Start mission", // PRD FR-AL-10
    snooze: "Snooze ({count} left)", // PRD FR-AL-10 "Snooze (N left)"
    iosStop: "Stop", // PRD 9.7.3
    iosOpen: "Open",
    iosSnooze: "Snooze",
  },

  // ---- S-31 / S-32 Missions ------------------------------------------------
  mission: {
    mathsTitle: "Solve to stop the alarm", // PROPOSED
    mathsProgress: "Problem {current} of {total}", // PROPOSED
    mathsCheck: "Check", // PROPOSED
    mathsClear: "Clear", // PROPOSED
    mathsWrong: "Not quite. Try again.", // PROPOSED
    shakeTitle: "Shake to stop the alarm", // PROPOSED
    shakeProgress: "{current} of {total} shakes", // PROPOSED
    shakeSwitch: "Can't shake? Solve maths instead", // PRD FR-AL-22
  },

  // ---- S-33 / S-34 Alarms --------------------------------------------------
  alarmList: {
    title: "Alarms",
    add: "Add alarm", // PRD FR-AL-01
    empty: "No alarms yet. Add one to wake up on time.", // PROPOSED
    locked: "Alarms can't be edited while one is ringing.", // PROPOSED (PRD FR-AL-05)
    repeatOnce: "Once", // PROPOSED
    repeatEveryDay: "Every day",
    on: "On",
    off: "Off",
    bannerLate: "Alarms may be late", // PRD 9.1.1
    bannerOff: "Alarms are off. Tap Fix to allow them.", // PROPOSED
    lowVolume: "Your alarm volume is very low.", // the button uses common.fix ("Fix")
    permissionFixTitle: "Alarm permissions",
    permissionFixMessage: "Open your device settings to allow alarms.",
    volumeFixTitle: "Alarm volume",
    volumeFixMessage: "Raise your device's alarm volume in settings.",
    showPermissionBanner: "Show permission banner",
    hidePermissionBanner: "Hide permission banner",
    showVolumeBanner: "Show low-volume banner",
    hideVolumeBanner: "Hide low-volume banner",
    deleteTitle: "Delete alarm",
    deleteMessage: "Delete the {time} alarm?",
    deleteFailed: "Could not delete this alarm.",
    loadFailed: "Could not load alarms.",
    updateFailed: "Could not update this alarm.",
    alarmLabel: "Alarm",
    missionSummary: "{mission} mission",
    alarmCount: "{count} / {maximum} alarms",
    toggleAlarm: "Toggle alarm",
    editAlarm: "Edit alarm",
    loading: "Loading alarms",
    limitReachedTitle: "Alarm limit reached",
    limitReachedMessage: "You can create a maximum of {count} alarms.",
  },
  alarmEdit: {
    title: "Edit alarm", // PROPOSED
    titleNew: "New alarm", // PROPOSED
    time: "Time", // field names from PRD FR-AL-02
    repeat: "Repeat",
    label: "Label",
    labelHint: "Label (optional)", // PROPOSED
    mission: "Mission",
    missionMaths: "Maths",
    missionShake: "Shake",
    selectedMark: "✓",
    unselectedMark: "○",
    level: "Level",
    levelEasy: "Easy",
    levelMedium: "Medium",
    levelHard: "Hard",
    problems: "{count} problems", // PROPOSED
    problemsOne: "{count} problem",
    sound: "Sound",
    soundMorningBell: "Morning Bell", // PRD FR-AL-03 default sound
    soundSoftChimes: "Soft Chimes",
    soundBirdsong: "Birdsong",
    soundRisingTone: "Rising Tone",
    soundClassicBeep: "Classic Beep",
    soundStrongBell: "Strong Bell",
    previewSound: "Preview {sound}",
    preview: "Preview",
    timeHint: "Use 24-hour time (HH:mm).",
    invalidTimeTitle: "Invalid time",
    invalidTimeMessage: "Enter a time in 24-hour format, for example 07:30.",
    duplicateAlarmMessage: "An alarm with this time and repeat days already exists.",
    labelTitle: "Label too long",
    labelLimitMessage: "Use 30 characters or fewer.",
    labelCharacters: "{count}/{maximum} characters",
    mathsDifficulty: "Difficulty",
    mathsProblems: "Number of problems",
    shakeLevel: "Shake level",
    shakeLevelOption: "{difficulty} · {count} shakes",
    once: "Alarm rings once.",
    everyDay: "Alarm repeats every day.",
    noSnoozeOnIphone: "Snooze is unavailable on this iPhone.",
    snoozeLimit: "Up to {count} times, {minutes} minutes each.",
    saveFailed: "Could not save this alarm.",
    shakeUnavailableTitle: "Unavailable",
    shakeUnavailableMessage: "The Shake mission is currently disabled.",
    previewFailed: "Could not play this sound preview.",
    saving: "Saving...",
    vibration: "Vibration",
    snooze: "Snooze",
    skipNext: "Skip next alarm", // PRD FR-AL-13
    save: "Save",
    delete: "Delete alarm", // PROPOSED
  },

  // ---- Time picker (G3): labels read by screen readers ---------------------
  timePicker: {
    hour: "Hour", // PROPOSED
    minute: "Minute", // PROPOSED
    hourUp: "Increase hour", // PROPOSED
    hourDown: "Decrease hour", // PROPOSED
    minuteUp: "Increase minute", // PROPOSED
    minuteDown: "Decrease minute", // PROPOSED
  },

  // ---- Component gallery (G3, developer-only screen) -----------------------
  devGallery: {
    screenTitle: "Component gallery", // PROPOSED
    devOnly: "Developer tool. Users never see this screen.", // PROPOSED
    nightSwitch: "Night theme", // PROPOSED
    bothSwitch: "Show Day and Night together", // PROPOSED
    dayHeading: "Day theme", // PROPOSED
    nightHeading: "Night theme", // PROPOSED
    sectionText: "Text styles", // PROPOSED
    sectionButtons: "Buttons", // PROPOSED
    sectionCard: "Card", // PROPOSED
    sectionToggle: "Toggle", // PROPOSED
    sectionTime: "Time picker", // PROPOSED
    sectionBanner: "Banner", // PROPOSED
    sectionSheet: "Bottom sheet", // PROPOSED
    sampleDisplay: "Display: big headline", // PROPOSED
    sampleTitle: "Title: screen title", // PROPOSED
    sampleHeading: "Heading: section heading", // PROPOSED
    sampleBody: "Body: normal reading text in Nunito.", // PROPOSED
    sampleBodyStrong: "Body strong: emphasised text", // PROPOSED
    sampleSmall: "Small: compact secondary text", // PROPOSED
    sampleCaption: "Caption: hints and small notes", // PROPOSED
    sampleButton: "Button: label style", // PROPOSED
    sampleTimer: "00:25:00", // PROPOSED
    primary: "Primary button", // PROPOSED
    primaryDisabled: "Primary, disabled", // PROPOSED
    secondary: "Secondary button", // PROPOSED
    secondaryDisabled: "Secondary, disabled", // PROPOSED
    continueBtn: "Continue", // PROPOSED
    cardTitle: "Card title", // PROPOSED
    cardBody: "A card groups related things on a surface.", // PROPOSED
    toggleOff: "Toggle, off", // PROPOSED
    toggleOn: "Toggle, on", // PROPOSED
    toggleDisabled: "Toggle, on and disabled", // PROPOSED
    timeValue: "Chosen time: {time}", // PROPOSED
    fixPressed: "Fix pressed {count} times", // PROPOSED
    fixPressedOne: "Fix pressed once", // PROPOSED
    openSheet: "Open permission sheet", // PROPOSED
  },

  // ---- S-40 to S-42 Morning ------------------------------------------------
  report: {
    title: "Morning report",
    scoreLabel: "Sleep score (estimate)", // PRD 17
    starFull: "A new star tonight.", // PROPOSED
    starFaint: "A faint star tonight. Tomorrow's a fresh sky.", // PRD 17
    starNone: "No star this time. Tomorrow's a fresh sky.", // PROPOSED
    sentenceGreat: "Great night.", // PRD FR-MR-03
    sentenceGood: "Good night.",
    sentenceOkay: "Okay night.",
    sentenceRough: "A rough night. Be kind to yourself.",
    lowestDuration: "You slept {slept}, below your {goal} goal.", // PRD FR-MR-03 / AC-MR-3
    lowestRegularity: "You started earlier or later than your usual bedtime.", // PROPOSED
    lowestPhone: "You used your phone {count} times during the night.", // PROPOSED
    lowestPhoneOne: "You used your phone once during the night.",
    lowestWake: "You needed a snooze or woke without the mission.", // PROPOSED
    estimatedSleep: "Estimated sleep", // PROPOSED label
    pickups: "Pickups",
    streak: "Night streak",
    details: "Details", // PROPOSED
    done: "Done", // PROPOSED
    napTitle: "Nap", // PROPOSED
    napDuration: "Nap: {duration}", // PROPOSED (a nap length is measured, not estimated)
  },
  reportDetails: {
    title: "Night details", // PROPOSED
    duration: "Duration", // score parts, PRD 11.2
    regularity: "Regularity",
    phoneFree: "Phone-free",
    wakeUp: "Wake-up",
    points: "{points} of {max}", // PROPOSED
    onset: "Estimated fall-asleep time", // PROPOSED
    wakeTime: "Estimated wake time", // PROPOSED
    pickupTimes: "Pickup times",
    unknownPeriods: "Unknown periods",
    none: "None",
    endReasonLabel: "How the night ended",
    endAlarm: "Alarm mission completed",
    endAwake: "I'm awake",
    endAuto: "Ended automatically",
    endWakePoint: "Ended after your wake-up time",
    endStopNoMission: "Alarm stopped without the mission",
    edit: "Correct my times",
    save: "Save",
  },
  morningQuestion: {
    title: "Quick question", // PROPOSED
    body: "Did you use your phone after starting your night?", // PRD 17 S42
    no: "No",
    yes: "Yes",
    note: "Your answer can't be changed.", // PROPOSED
  },

  // ---- Protected alarm change (used on both S-33 and S-34) -------------------
  alarm: {
    protectedChange: "This alarm rings within 12 hours. Complete its mission to make this change.",
  },

  // ---- S-50 History ----------------------------------------------------------
  history: {
    title: "History",
    empty: "Your week will appear here.",
    loading: "Loading history",
    loadFailed: "Could not load history.",
    focus: "Focus session",
    night: "Night",
    nap: "Nap",
    bloom: "Bloomed",
    bud: "Bud",
    star: "Star collected",
    faintStar: "Faint star",
    noStar: "No star",
    plannedDuration: "Planned: {minutes} min",
    estimatedSleep: "Estimated sleep: {duration}",
    pickups: "Pickups: {count}",
    napRow: "Nap · {duration}",
    focusMinutes: "{minutes} min focus",
    flowers: "{count} flowers",
    flowersOne: "{count} flower",
    buds: "{count} buds",
    budsOne: "{count} bud",
    nightDuration: "{duration} (estimate)",
    nightStreak: "Night streak",
    focusStreak: "Focus streak",
    current: "Current",
    best: "Best",
  },

  // ---- S-70 Celebration and constellations -----------------------------------
  celebration: { keepGoing: "Keep going" },
  constellation: { sprout: "The Sprout", lantern: "The Lantern", great: "The Great Garden" },

  // ---- Notifications (PRD 9.11) --------------------------------------------
  notifications: {
    n01: "Your flower is still growing. Come back within 10 seconds.",
    n02: "Focus complete. A new flower bloomed.",
    n03: "Time to start your night.",
    n04: "Your night is still running. Come back to keep your star.",
    n05: "Alarm",
    n06Focus: "Focus in progress",
    n06Night: "Night in progress",
    n06Nap: "Nap in progress",
    n07: "Still awake?",
    // Android notification channel names (FR-NO-05)
    channelAlarms: "Alarms",
    channelSessions: "Sessions",
    channelReminders: "Reminders",
    channelStatus: "Status",
  },

  // ---- S-60 Settings: section names ------------------------------------------
  settings: {
    title: "Settings",
    subtitle: "Manage your app preferences here.",
    nightSleep: "Night and sleep",
    focus: "Focus",
    alarms: "Alarms",
    blocking: "App blocking",
    phoneSetup: "Phone setup",
    privacy: "Privacy and data",
    help: "Help",
    about: "About",
    iphoneBlocking: "App blocking is coming to iPhone soon.", // PRD 17
  },
  // ---- S-62 Night and sleep ---------------------------------------------------
  nightSettings: {
    bedtime: "Bedtime",
    windowStart: "Night window start",
    sleepGoal: "Sleep goal",
    allowance: "Falling-asleep allowance",
    reminder: "Bedtime reminder",
    reminderOffset: "Remind me",
    offsetValue: "{minutes} min before",
    offsetZero: "At bedtime",
  },
  // ---- S-63 Focus -------------------------------------------------------------
  focusSettings: {
    defaultLength: "Default length",
    dailyGoal: "Daily focus goal",
    sessionSound: "Session sound",
  },
  // ---- Alarms (in Settings) ---------------------------------------------------
  alarmSettings: {
    defaultWake: "Default wake-up time",
  },
  // ---- S-61 Blocked and allowed apps (Android only) ----------------------------
  blocking: {
    focusList: "Focus list",
    nightList: "Night list",
    sameList: "Use the same list for both",
    allowedApps: "Allowed apps",
    search: "Search apps",
    offBanner: "Blocking is off: permissions needed",
  },
  // ---- Phone setup (Android only) ---------------------------------------------
  phoneSetup: {
    reopen: "Phone setup guide",
  },
  // ---- S-64 Privacy and data ---------------------------------------------------
  privacy: {
    adConsent: "Ad consent",
    crashReports: "Crash reports",
    policy: "Privacy policy",
    terms: "Terms of use",
    deleteAll: "Delete all data",
    deletePrompt: "Delete everything? This can't be undone.", // PRD 17
    deleteConfirm: "Yes, delete everything", // PROPOSED (PRD FR-PR-04: second confirm button)
    deleteCancel: "Keep my data", // PROPOSED
  },
  // ---- S-65 Help and FAQ -------------------------------------------------------
  help: {
    faqTitle: "FAQ",
    sendFeedback: "Send feedback",
    copy: "Copy",
    noEmailApp: "No email app found. Copy our address:", // PROPOSED
    faq1: "Why didn’t my alarm ring?",
    faq1Answer:
      "Please check three things. First, your phone's alarm volume is up and the alarm is on. Second, on Android open Settings → Phone setup and follow the steps for your phone brand. Third, fix any permission banner on the Alarms screen. The alarm may stay quiet if the app was force-stopped or Do Not Disturb blocks alarms. Still stuck? Write to contactus@whitepixeltechnologies.in and we'll help.",
    faq2: "Why can’t I stop or switch off my alarm without the mission?",
    faq2Answer:
      "The alarm stops only after you finish its mission, and skipping the next alarm needs that mission too. This helps you really wake up. You are never locked in: \"Delete all data\" and uninstalling the app are never blocked.",
    faq3: "How does app blocking work? Is it on iPhone?",
    faq3Answer:
      "On Android, the apps you choose show a calm \"resting\" screen when opened during focus or night. Phone, emergency calls, clock, Settings and the home screen always stay open. It needs the permissions the app asks for.",
    faq4: "What counts as using my phone at night?",
    faq4Answer:
      "On Android, it counts when you use an app that isn't allowed,for more than 30 seconds in a row. On iPhone, it counts when you leave the app for more than 30 seconds. Calls, the alarm and its mission, the app itself, allowed apps (Android), locking your phone and passes never count.",
    faq5: "What is a pass?",
    faq5Answer:
      "A pass lets you step away without losing your session. In focus, you get one pass of up to 3 minutes; your timer pauses. At night, you get one pass of up to 5 minutes; nothing you do in that time counts as phone use.",
    faq6: "What are rest nights?",
    faq6Answer:
      "Rest nights are a gentle safety net. If a night ends with a faint star, or a day has no night, the app uses a rest night, so your streak stays the same. You get two rest nights in any seven sleep days. They start once your streak is at least 1.",
    faq7: "Why did I get a bud or a faint star?",
    faq7Answer:
      "A bud is a focus flower that ended early, for example you left the app, gave up, or said you used other apps. A faint star means you slept 3 hours or more (estimate) but used your phone. Under 3 hours doesn't earn a star. Tomorrow is a fresh sky.",
    faq8: "Why was I asked a question this morning?",
    faq8Answer:
      "Sometimes the app can't see what happened, for example when the phone closed it while you slept or focused. So it asks one simple question to keep your result fair. There's no blame, and a quick honest answer is all it needs.",
    faq9: "How is my sleep score worked out?",
    faq9Answer:
      "Your sleep score is an estimate from 0 to 100, not a medical measurement. It looks at four things: how long you slept compared with your goal (estimate), how close you started to your usual bedtime, how phone-free your night was, and how you woke up. It's just a gentle guide.",
    faq10: "Is my data private, and how do I delete it?",
    faq10Answer:
      "Yes. Your data stays on your phone. No account is needed, nothing is backed up elsewhere, and nothing is sent to us unless you choose to email. To delete it, open Settings → Privacy and data → \"Delete all data\" and confirm twice.",
    feedbackSubject: "{appName} feedback", // PRD FR-SU-02 (the app name is allowed here; passed from config/app.ts)
  },
  // ---- S-66 About --------------------------------------------------------------
  about: {
    title: "About", // PROPOSED (S-66: name, version, licences, email, website)
    version: "Version {version}", // PROPOSED
    licences: "Open-source licences", // PROPOSED
    email: "contactus@whitepixeltechnologies.in",
    website: "www.whitepixeltechnologies.in",
  },
  // ---- Alarm sounds (I10: the 6 free sounds in assets/sounds/) --------------------
  sounds: {
    morningBell: "Morning Bell", // PROPOSED
    softChimes: "Soft Chimes", // PROPOSED
    birdsong: "Birdsong", // PROPOSED
    risingTone: "Rising Tone", // PROPOSED
    classicBeep: "Classic Beep", // PROPOSED
    strongBell: "Strong Bell", // PROPOSED
  },
} as const;
