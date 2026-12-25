package vn.qbquy.lixitet;

import android.app.Activity;
import android.graphics.Insets;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import java.io.IOException;

public final class MainActivity extends Activity implements SensorEventListener {
    private WebView web;
    private SensorManager sensors;
    private Sensor sensor;
    private boolean foreground;
    private int motionId;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LocalContent content;
        try {
            content = new LocalContent(getAssets());
        } catch (IOException | JSONException error) {
            TextView warning = new TextView(this);
            warning.setText("Không đọc được dữ liệu trò chơi. Vui lòng cài lại APK.");
            setContentView(warning);
            return;
        }
        sensors = getSystemService(SensorManager.class);
        sensor = sensors.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION);
        if (sensor == null) sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);

        getWindow().setDecorFitsSystemWindows(false);
        FrameLayout root = new FrameLayout(this);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return WindowInsets.CONSUMED;
        });
        web = new WebView(this);
        root.addView(web);
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        web.setBackgroundColor(0xffffedbc);
        web.setWebViewClient(content);
        web.addJavascriptInterface(new MotionControl(), "TetMotion");
        web.loadUrl(LocalContent.HOME);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    // Chỉ nhận lệnh bật, tắt theo mã lượt, không cho trang truy cập các API Android khác.
    public final class MotionControl {
        @JavascriptInterface public void watch(int id) {
            runOnUiThread(() -> {
                motionId = id;
                updateSensor();
            });
        }
    }

    private void updateSensor() {
        sensors.unregisterListener(this);
        if (sensor != null && foreground && motionId > 0) {
            sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_GAME);
        }
    }

    @Override public void onSensorChanged(SensorEvent event) {
        if (!foreground || motionId <= 0 || web == null) return;
        float[] v = event.values;
        if (!Float.isFinite(v[0]) || !Float.isFinite(v[1]) || !Float.isFinite(v[2])) return;
        String field = sensor.getType() == Sensor.TYPE_LINEAR_ACCELERATION
                ? "acceleration" : "accelerationIncludingGravity";
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('tet-motion',{detail:{id:"
                + motionId + "," + field + ":{x:" + v[0] + ",y:" + v[1] + ",z:" + v[2] + "}}}))", null);
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    @Override protected void onResume() {
        super.onResume();
        if (web == null) return;
        foreground = true;
        web.onResume();
        updateSensor();
    }

    @Override protected void onPause() {
        foreground = false;
        if (web != null) {
            updateSensor();
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onDestroy() {
        if (web != null) {
            ((FrameLayout) web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');"
            + "if(d){d.close();return true;}"
            + "if(document.querySelector('.fortune-mode')){document.getElementById('mode').click();return true;}"
            + "return false;})()", handled -> { if (!"true".equals(handled)) finish(); });
    }
}
