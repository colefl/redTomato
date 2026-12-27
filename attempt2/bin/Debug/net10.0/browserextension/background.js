// background.js (Firefox)

let checkInterval = null;

// Sounds: change these paths to match your files in wwwroot
const alarmAudio = fetch(browser.runtime.getURL("wwwroot/sounds/alarm.mp3"))
  .then(r => console.log(r.status, r.headers.get("content-type"), r.headers.get("content-length")))
  .catch(console.error);
//new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play().catch(console.error);
const breakpointAudio = new Audio(browser.runtime.getURL("wwwroot/sounds/Breakpoint.mp3"));

const ICON =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const STORAGE_KEYS = [
  "timerEndTime",
  "timerDuration",
  "isRunning",
  "remaining",
  "breakpoints",
  "triggeredBreakpoints",
];

// ---------- Messages from popup / pages ----------
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "startTimer") {
    const { duration, breakpoints } = request;

    browser.alarms.clear("pomodoroTimer");
    browser.alarms.create("pomodoroTimer", { delayInMinutes: duration / 60 });

    browser.storage.local.set({
      timerEndTime: Date.now() + duration * 1000,
      timerDuration: duration,
      isRunning: true,
      breakpoints: breakpoints || [],
      triggeredBreakpoints: [],
    });

    startBreakpointChecking();
    sendResponse({ success: true });
    return true;
  }

  if (request.action === "pauseTimer") {
    const { remaining, total, breakpoints } = request;

    browser.alarms.clear("pomodoroTimer");
    stopBreakpointChecking();

    browser.storage.local.set({
      isRunning: false,
      remaining,
      timerDuration: total,
      breakpoints: breakpoints || [],
    });

    sendResponse({ success: true });
    return true;
  }

  if (request.action === "resetTimer") {
    browser.alarms.clear("pomodoroTimer");
    stopBreakpointChecking();
    browser.storage.local.remove(STORAGE_KEYS);
    sendResponse({ success: true });
    return true;
  }

  if (request.action === "getTimeRemaining") {
    browser.storage.local.get(STORAGE_KEYS).then((result) => {
      if (result.isRunning && result.timerEndTime) {
        const remaining = Math.max(
          0,
          Math.floor((result.timerEndTime - Date.now()) / 1000)
        );
        sendResponse({
          remaining,
          isRunning: true,
          total: result.timerDuration || remaining,
          breakpoints: result.breakpoints || [],
        });
      } else if (result.remaining !== undefined) {
        sendResponse({
          remaining: result.remaining,
          isRunning: false,
          total: result.timerDuration || result.remaining,
          breakpoints: result.breakpoints || [],
        });
      } else {
        sendResponse({
          remaining: 0,
          isRunning: false,
          total: 0,
          breakpoints: [],
        });
      }
    });
    return true;
  }
});

// ---------- Breakpoint checking ----------
function startBreakpointChecking() {
  stopBreakpointChecking();

  checkInterval = setInterval(async () => {
    const result = await browser.storage.local.get(STORAGE_KEYS);

    if (!result.isRunning || !result.timerEndTime) {
      stopBreakpointChecking();
      return;
    }

    const remaining = Math.max(
      0,
      Math.floor((result.timerEndTime - Date.now()) / 1000)
    );

    if (remaining <= 0) {
      stopBreakpointChecking();
      return;
    }

    checkBreakpoints(
      remaining,
      result.timerDuration,
      result.breakpoints || [],
      result.triggeredBreakpoints || []
    );
  }, 1000);
}

function stopBreakpointChecking() {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
  }
}

function checkBreakpoints(remainingSeconds, totalSeconds, breakpoints, triggeredBreakpoints) {
  if (!breakpoints || breakpoints.length === 0) return;

  const percentRemaining = (remainingSeconds / totalSeconds) * 100;

  breakpoints.forEach((breakpointPercent) => {
    if (
      percentRemaining <= breakpointPercent &&
      !triggeredBreakpoints.includes(breakpointPercent)
    ) {
      console.log(
        `BREAKPOINT at ${breakpointPercent}% remaining (actual ${percentRemaining.toFixed(1)}%)`
      );

      triggeredBreakpoints.push(breakpointPercent);
      browser.storage.local.set({ triggeredBreakpoints });

      playBreakpointSound();
      showBreakpointNotification(breakpointPercent);
    }
  });
}

// ---------- Timer finished ----------
browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== "pomodoroTimer") return;

  console.log("Timer alarm fired!");
  stopBreakpointChecking();

  browser.storage.local.set({ isRunning: false, remaining: 0 });

  showNotification();
  playAlarmSound();
});

// ---------- Notifications ----------
function showNotification() {
  browser.notifications
    .create({
      type: "basic",
      iconUrl: ICON,
      title: "Pomodoro Timer",
      message: "Time's up! Take a break!",
    })
    .then((id) => console.log("Notification created:", id))
    .catch((e) => console.error("Notification failed:", e));

    console.log(browser.runtime.getURL("sounds/alarm.mp3"));
}

function showBreakpointNotification(percentage) {
  browser.notifications
    .create({
      type: "basic",
      iconUrl: ICON,
      title: "Breakpoint Reached!",
      message: `${percentage}% of time remaining!`,
    })
    .then(() => console.log(`Breakpoint notification: ${percentage}%`))
    .catch((e) => console.error("Breakpoint notification failed:", e));
}

// ---------- Sound (plays directly; Firefox background has a DOM) ----------
function playAlarmSound() {
  console.log("playAlarmSound called");
  alarmAudio.currentTime = 0;
  alarmAudio
    .play()
    .then(() => console.log("Alarm played"))
    .catch((e) => console.error("Alarm play failed:", e));
}

function playBreakpointSound() {
  console.log("playBreakpointSound called");
  breakpointAudio.currentTime = 0;
  breakpointAudio
    .play()
    .then(() => console.log("Breakpoint sound played"))
    .catch((e) => console.error("Breakpoint play failed:", e));
}