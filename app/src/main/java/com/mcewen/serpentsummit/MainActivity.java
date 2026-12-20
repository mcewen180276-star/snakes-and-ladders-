package com.mcewen.serpentsummit;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView webView;
    private boolean fullscreen = false;
    private boolean exiting = false;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        fullscreen = getPreferences(MODE_PRIVATE).getBoolean("fullscreen", false);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16,26,24));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(16,26,24));
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
            root.requestApplyInsets();
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);

        webView.addJavascriptInterface(new GameControls(), "AndroidGame");
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url=request.getUrl().toString();
                return !url.startsWith("file:///android_asset/game/");
            }
        });
        webView.loadUrl("file:///android_asset/game/index.html");
        applyFullscreen();
    }

    public final class GameControls {
        @JavascriptInterface public String loadState() {
            return getSharedPreferences("game_state", MODE_PRIVATE).getString("save", "");
        }
        @JavascriptInterface public void saveState(String json) {
            if (json != null && json.length() < 100000) {
                getSharedPreferences("game_state", MODE_PRIVATE).edit().putString("save", json).apply();
            }
        }

        @JavascriptInterface public String loadCheckers() {
            return getSharedPreferences("draughts_state", MODE_PRIVATE).getString("save", "");
        }
        @JavascriptInterface public void saveCheckers(String json) {
            if (json != null && json.length() < 100000) {
                getSharedPreferences("draughts_state", MODE_PRIVATE).edit().putString("save", json).apply();
            }
        }
        @JavascriptInterface public void toggleFullscreen() {
            runOnUiThread(() -> {
                fullscreen = !fullscreen;
                getPreferences(MODE_PRIVATE).edit().putBoolean("fullscreen", fullscreen).apply();
                applyFullscreen();
            });
        }
    }

    private void applyFullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (fullscreen) c.hide(WindowInsets.Type.systemBars());
                else c.show(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(fullscreen ?
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyFullscreen();
    }

    @Override public void onBackPressed() {
        if (webView == null || exiting) { super.onBackPressed(); return; }
        webView.evaluateJavascript("(typeof handleNativeBack==='function'&&handleNativeBack())", result -> {
            if ("true".equals(result)) return;
            if (fullscreen) {
                fullscreen=false;
                getPreferences(MODE_PRIVATE).edit().putBoolean("fullscreen",false).apply();
                applyFullscreen();
            } else {
                exiting=true;
                finish();
            }
        });
    }

    @Override protected void onPause() {
        if (webView != null) {
            webView.evaluateJavascript("typeof saveGame==='function'&&saveGame()",null);
            webView.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        applyFullscreen();
    }

    @Override protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidGame");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
