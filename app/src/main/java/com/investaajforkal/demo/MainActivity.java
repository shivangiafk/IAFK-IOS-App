package com.investaajforkal.demo;

import android.Manifest;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;
import android.widget.FrameLayout;
import android.graphics.Insets;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.net.Uri;
import android.content.ActivityNotFoundException;
import android.webkit.WebViewClient;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import java.util.concurrent.Executor;

public final class MainActivity extends FragmentActivity {
    private static final int REQUEST_BIOMETRIC_ENROLL = 4101;
    private static final int REQUEST_DEVICE_SETTINGS = 4102;
    private static final int REQUEST_DEVICE_CREDENTIAL = 4103;
    private static final int REQUEST_NOTIFICATIONS = 4104;
    private static final String ORDER_CHANNEL = "orders";
    private static final long RELOCK_AFTER_MS = 30_000;
    private long stoppedAt;
    private WebView webView;
    private FrameLayout screen;
    private String pendingMode = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(Color.BLACK);
        window.setNavigationBarColor(Color.BLACK);
        window.getDecorView().setSystemUiVisibility(0);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        // a fixed window: no pinch or double-tap zoom, the phone's text size does not resize the app, nothing to copy
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        webView.setLongClickable(false);
        webView.setHapticFeedbackEnabled(false);
        webView.setOnLongClickListener(view -> true);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        webView.addJavascriptInterface(new NativeSecurityBridge(), "NativeSecurity");
        webView.addJavascriptInterface(new NativePermissionsBridge(), "NativePermissions");
        webView.addJavascriptInterface(new NativeThemeBridge(), "NativeTheme");
        webView.addJavascriptInterface(new NativeStoreBridge(), "NativeStore");
        webView.addJavascriptInterface(new NativeKeysBridge(), "NativeKeys");
        webView.setWebViewClient(new WebViewClient() {
            // Web links leave the app: WhatsApp links go to WhatsApp, the rest to Chrome.
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"https".equals(url.getScheme())) return false;
                if ("api.whatsapp.com".equals(url.getHost())) {
                    // The regular app first, then WhatsApp Business.
                    openLink(url, "com.whatsapp", "com.whatsapp.w4b");
                } else {
                    openLink(url, "com.android.chrome");
                }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        // Keep every screen clear of the camera notch or punch hole and the system bars. From Android 15,
        // apps with a newer target are drawn edge to edge, so the space has to be reserved here.
        screen = new FrameLayout(this);
        screen.setBackgroundColor(Color.BLACK);
        screen.addView(webView);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            screen.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                int bottom = fitKeyboard ? Math.max(safe.bottom, insets.getInsets(WindowInsets.Type.ime()).bottom) : safe.bottom;
                view.setPadding(safe.left, safe.top, safe.right, bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(screen);
        webView.loadUrl("file:///android_asset/index.html");
    }

    // Opens the link in the first of these apps the phone has; otherwise in whatever can open it.
    private void openLink(Uri url, String... apps) {
        for (String app : apps) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url).setPackage(app));
                return;
            } catch (ActivityNotFoundException ignored) {
                // Not installed or switched off: try the next one.
            }
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app can open this link.", Toast.LENGTH_SHORT).show();
        }
    }

    // Light or dark: the bars and the page backing follow the app's theme so no black edge shows in light mode.
    private final class NativeThemeBridge {
        @JavascriptInterface
        public void set(boolean light) {
            runOnUiThread(() -> {
                int color = light ? Color.WHITE : Color.BLACK;
                Window window = getWindow();
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
                int flags = 0;
                if (light) {
                    flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
                window.getDecorView().setSystemUiVisibility(flags);
                webView.setBackgroundColor(color);
                screen.setBackgroundColor(color);
            });
        }
    }

    // A few small settings are also kept in the phone's own storage, because the page's storage can be lost
    // when the app is swiped away before it is written out.
    // Search shrinks the page to the space above the keyboard, so results stay in view. Other screens keep panning.
    private boolean fitKeyboard;

    private final class NativeKeysBridge {
        @JavascriptInterface
        public void fit(boolean on) {
            runOnUiThread(() -> {
                fitKeyboard = on;
                getWindow().setSoftInputMode(on ? android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                        : android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN);
                if (screen != null) screen.requestApplyInsets();
            });
        }
    }

    private final class NativeStoreBridge {
        @JavascriptInterface
        public String get(String key) {
            return getSharedPreferences("iafk-store", MODE_PRIVATE).getString(key, "");
        }

        @JavascriptInterface
        public void put(String key, String value) {
            getSharedPreferences("iafk-store", MODE_PRIVATE).edit().putString(key, value).commit();
        }
    }

    private final class NativeSecurityBridge {
        @JavascriptInterface
        public void authenticate(String mode) {
            runOnUiThread(() -> beginAuthentication("device".equals(mode) ? "device" : "biometric"));
        }
    }

    /** Notifications are the one permission the app can ask for. The page shows its own screen first, then calls this. */
    private final class NativePermissionsBridge {
        @JavascriptInterface
        public boolean notificationsAllowed() {
            return notificationsGranted();
        }

        @JavascriptInterface
        public void requestNotifications() {
            runOnUiThread(() -> {
                if (notificationsGranted()) { reportNotifications(true); return; }
                if (Build.VERSION.SDK_INT >= 33) {
                    requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, REQUEST_NOTIFICATIONS);
                } else {
                    reportNotifications(false);   // switched off in Android settings; nothing to ask here
                }
            });
        }

        @JavascriptInterface
        public void notify(String title, String text) {
            Reminders.post(MainActivity.this, ORDER_CHANNEL, "Orders and account", title, text);
        }

        /** Switches the 9:00 and 19:00 motivational notes on or off. */
        @JavascriptInterface
        public void setReminders(boolean on) {
            Reminders.enable(MainActivity.this, on && notificationsGranted());
        }
    }

    private boolean notificationsGranted() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        return manager == null || manager.areNotificationsEnabled();
    }

    private void reportNotifications(boolean granted) {
        webView.evaluateJavascript("window.onNotificationsAnswer && window.onNotificationsAnswer(" + granted + ")", null);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_NOTIFICATIONS) {
            reportNotifications(grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED);
        }
    }

    private void beginAuthentication(@NonNull String mode) {
        pendingMode = mode;
        if ("device".equals(mode)) {
            authenticateDeviceCredential();
        } else {
            authenticateBiometric();
        }
    }

    private void authenticateBiometric() {
        BiometricManager manager = BiometricManager.from(this);
        int availability = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
        if (availability == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) {
            openBiometricEnrollment();
            return;
        }
        if (availability != BiometricManager.BIOMETRIC_SUCCESS) {
            notifyWeb(false, "biometric", biometricAvailabilityMessage(availability));
            return;
        }

        Executor executor = ContextCompat.getMainExecutor(this);
        BiometricPrompt prompt = new BiometricPrompt(this, executor, new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                notifyWeb(true, "biometric", "");
            }

            @Override
            public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                if (errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON) {
                    authenticateDeviceCredential();
                } else if (errorCode != BiometricPrompt.ERROR_USER_CANCELED && errorCode != BiometricPrompt.ERROR_CANCELED) {
                    notifyWeb(false, "biometric", errString.toString());
                }
            }
        });
        BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                .setTitle("Invest Aaj For Kal")
                .setSubtitle("Verify your identity to continue")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                .setNegativeButtonText("Use device screen lock")
                .build();
        prompt.authenticate(promptInfo);
    }

    private void openBiometricEnrollment() {
        Intent intent;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            intent = new Intent(Settings.ACTION_BIOMETRIC_ENROLL);
            intent.putExtra(Settings.EXTRA_BIOMETRIC_AUTHENTICATORS_ALLOWED,
                    BiometricManager.Authenticators.BIOMETRIC_WEAK);
        } else {
            intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
        }
        if (intent.resolveActivity(getPackageManager()) == null) {
            notifyWeb(false, "biometric", "Open Android Settings and add a fingerprint or face unlock, then try again.");
            return;
        }
        startActivityForResult(intent, REQUEST_BIOMETRIC_ENROLL);
    }

    private void authenticateDeviceCredential() {
        KeyguardManager keyguard = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        if (keyguard == null || !keyguard.isDeviceSecure()) {
            Intent intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            if (intent.resolveActivity(getPackageManager()) == null) {
                notifyWeb(false, "device", "Set a PIN, pattern, or password in Android Settings, then try again.");
                return;
            }
            startActivityForResult(intent, REQUEST_DEVICE_SETTINGS);
            return;
        }
        Intent confirm = keyguard.createConfirmDeviceCredentialIntent(
                "Confirm your screen lock", "Verify your phone PIN, pattern, or password");
        if (confirm == null) {
            notifyWeb(false, "device", "Android could not open the screen-lock prompt. Please try again.");
            return;
        }
        startActivityForResult(confirm, REQUEST_DEVICE_CREDENTIAL);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_BIOMETRIC_ENROLL || requestCode == REQUEST_DEVICE_SETTINGS) {
            if (requestCode == REQUEST_BIOMETRIC_ENROLL) {
                int availability = BiometricManager.from(this).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                if (availability == BiometricManager.BIOMETRIC_SUCCESS) {
                    authenticateBiometric();
                } else {
                    notifyWeb(false, "biometric", "No fingerprint or face was enrolled. Add one in Android Settings, then try again.");
                }
            } else {
                // Without this check, leaving Settings with no lock set would reopen Settings forever.
                KeyguardManager keyguard = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
                if (keyguard != null && keyguard.isDeviceSecure()) {
                    authenticateDeviceCredential();
                } else {
                    notifyWeb(false, "device", "No screen lock was set. Add a PIN, pattern, or password, then try again.");
                }
            }
        } else if (requestCode == REQUEST_DEVICE_CREDENTIAL) {
            if (resultCode == RESULT_OK) {
                notifyWeb(true, "device", "");
            } else {
                notifyWeb(false, "device", "Screen-lock verification was canceled.");
            }
        }
    }

    private String biometricAvailabilityMessage(int availability) {
        if (availability == BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE) {
            return "This phone does not have biometric hardware. Use device screen lock instead.";
        }
        if (availability == BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE) {
            return "Biometric hardware is temporarily unavailable. Try again or use device screen lock.";
        }
        return "Biometric unlock is not available. Add a fingerprint or face unlock in Android Settings.";
    }

    private void notifyWeb(boolean success, String mode, String message) {
        if (webView == null) return;
        String js = "window.onNativeAuthResult && window.onNativeAuthResult(" + success + "," +
                JSONObjectQuote(mode) + "," + JSONObjectQuote(message) + ");";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private String JSONObjectQuote(String value) {
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", "\\n").replace("\r", "\\r") + "\"";
    }

    @Override
    public void onBackPressed() {
        // The app is a single page, so the page decides what Back closes.
        webView.evaluateJavascript("window.handleBack ? window.handleBack() : false", handled -> {
            // Keep the activity alive, so returning does not mean signing in again.
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onStop() {
        super.onStop();
        stoppedAt = SystemClock.elapsedRealtime();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (stoppedAt == 0 || SystemClock.elapsedRealtime() - stoppedAt < RELOCK_AFTER_MS) return;
        stoppedAt = 0;
        // Hide the page until the lock screen is up so account details do not flash.
        webView.setVisibility(View.INVISIBLE);
        webView.evaluateJavascript("window.lockApp && window.lockApp()",
                ignored -> webView.setVisibility(View.VISIBLE));
    }
}
