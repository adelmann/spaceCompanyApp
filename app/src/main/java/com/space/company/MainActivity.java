package com.space.company;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

/** Hülle um das Spiel in assets/www. */
public class MainActivity extends Activity {
    // Nicht ändern: Die Spielstände im localStorage hängen an dieser Adresse.
    private static final String START = "file:///android_asset/www/index.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(0x10, 0x21, 0x2b));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x10, 0x21, 0x2b));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        // Ab Android 15 zeichnen Apps bis unter die Systemleisten, dort Platz lassen
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, all) -> {
                Insets i = all.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (r.getUrl().toString().startsWith("file:///android_asset/www/")) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException ignored) {
                    // Kein Browser oder Mailprogramm vorhanden
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                event("deviceready");
            }
        });
        web.loadUrl(START);

        // Ab Android 13 kommt die Zurück-Geste hier an, davor in onBackPressed
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
    }

    /** Erst Karten und Bereiche im Spiel schließen, dann die App verlassen. */
    private void back() {
        web.evaluateJavascript("window.skinBack ? skinBack() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    public void onBackPressed() {
        back();
    }

    /** Ereignisse wie bei Cordova, das Spiel hört darauf (game.js). */
    private void event(String name) {
        web.evaluateJavascript("document.dispatchEvent(new Event('" + name + "'))", null);
    }

    @Override
    protected void onPause() {
        event("pause");
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        event("resume");
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
