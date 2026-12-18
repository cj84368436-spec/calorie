package qa

import android.content.Intent
import android.os.SystemClock
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import org.junit.Test
import java.io.File

class AndroidSmokeTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val device = UiDevice.getInstance(instrumentation)

    // React Native exposes button labels as content descriptions or child text.
    private fun find(label: String): UiObject2? =
        device.findObject(By.descContains(label)) ?: device.findObject(By.textContains(label))

    private fun see(label: String, scroll: Boolean = false): UiObject2 {
        val deadline = SystemClock.elapsedRealtime() + 25000
        var nextSwipe = SystemClock.elapsedRealtime() + 2200
        var swipes = 0
        while (SystemClock.elapsedRealtime() < deadline) {
            find(label)?.let { return it }
            if (scroll && swipes < 6 && SystemClock.elapsedRealtime() >= nextSwipe) {
                val x = device.displayWidth / 2
                device.swipe(x, device.displayHeight * 7 / 10, x, device.displayHeight / 3, 30)
                nextSwipe = SystemClock.elapsedRealtime() + 1400
                swipes++
            }
            SystemClock.sleep(250)
        }
        error("Missing UI: $label")
    }

    private fun tap(label: String, scroll: Boolean = false) {
        see(label, scroll).click()
        SystemClock.sleep(650)
    }

    private fun capture(name: String) {
        val dir = context.getExternalFilesDir(null) ?: return
        device.takeScreenshot(File(dir, "$name.png"))
        device.dumpWindowHierarchy(File(dir, "$name.xml"))
    }

    @Test fun firstSession() {
        val intent = checkNotNull(context.packageManager.getLaunchIntentForPackage(context.packageName))
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
        try {
            exerciseApp()
        } catch (failure: Throwable) {
            runCatching { capture("failure") }
            throw failure
        }
    }

    private fun exerciseApp() {
        tap("마라탕")
        tap("현재 0보로 첫 접시 시작하기", true)
        tap("걸음 입력")
        see("오늘 걸음 수").text = "8200"
        tap("걸음 수 저장", true)
        see("8,200보", true)
        see("305 kcal")
        capture("burn")
        tap("처음 양 보기")
        see("처음 담은 양")
        tap("현재 양 보기")
        see("345 kcal 남음")
        tap("7일 · 30일 보기", true)
        see("피자 약 1조각")
        tap("최근 30일")
        see("활동 1일")
        capture("month")
        tap("Pro 위젯 살펴보기", true)
        see("7일 무료체험")
        capture("paywall")
        tap("홈 화면 위젯 미리보기")
        see("태우기 47%")
        tap("중형")
        see("태울 칼로리 345 kcal")
        capture("widget")
    }
}
