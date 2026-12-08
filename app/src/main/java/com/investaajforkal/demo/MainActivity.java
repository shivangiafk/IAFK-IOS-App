package com.investaajforkal.demo;

import android.app.KeyguardManager;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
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
    private WebView webView;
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
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        webView.addJavascriptInterface(new NativeSecurityBridge(), "NativeSecurity");
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
    }

    private final class NativeSecurityBridge {
        @JavascriptInterface
        public void authenticate(String mode) {
            runOnUiThread(() -> beginAuthentication("device".equals(mode) ? "device" : "biometric"));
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
                authenticateDeviceCredential();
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
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
