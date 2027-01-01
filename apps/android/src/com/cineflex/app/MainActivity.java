package com.cineflex.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Objects;

/** Cineflex for Android: the website in its own window, without ads or pop-ups. */
public final class MainActivity extends Activity {
    private static final int OPEN_FILE = 1;
    private static final int SAVE_FILE = 2;
    private static final long UPDATE_EVERY_MS = 6 * 3600 * 1000;

    /** Set while on screen, so that an update knows where to ask. */
    static Activity visible;

    private final String siteHost = Uri.parse(BuildInfo.SITE).getHost();
    private FrameLayout root;
    private WebView web;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback fullscreenCallback;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] fileToSave;
    private long lastUpdateCheck;
    private volatile Rules rules;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        rules = Rules.load(this);
        new Thread(() -> {
            Rules fresh = Rules.refresh(this);
            if (fresh != null) rules = fresh;
        }).start();

        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.black));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.black));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        // Keeps the site clear of the clock, the camera and the keyboard.
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (fullscreen != null) view.setPadding(0, 0, 0, 0);
            else if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
        });

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        // With this on, every new window goes through onCreateWindow, which refuses it.
        settings.setSupportMultipleWindows(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUserAgentString(settings.getUserAgentString() + " CineflexApp/" + BuildInfo.VERSION);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        WebView.setWebContentsDebuggingEnabled(BuildInfo.DEBUG);

        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Windows());
        web.setDownloadListener((url, agent, disposition, type, length) -> {
            // Only the site's own backup file; anything a player offers is an ad.
            if (url.startsWith("blob:" + BuildInfo.SITE)) saveBlob(url);
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(BuildInfo.SITE);
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = this;
        web.onResume();
        if (System.currentTimeMillis() - lastUpdateCheck > UPDATE_EVERY_MS) {
            lastUpdateCheck = System.currentTimeMillis();
            Updater.check(this);
        }
    }

    @Override
    protected void onPause() {
        visible = null;
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Not while choosing a file, which the update would interrupt.
        if (fileCallback == null && fileToSave == null && !isChangingConfigurations()) Updater.installWaiting(this);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (fullscreen != null) leaveFullscreen();
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void openOutside(Uri url) {
        if (!"https".equals(url.getScheme()) || !rules.mayOpen(url.getHost())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException ignored) {
            // No browser
        }
    }

    private final class Pages extends WebViewClient {
        /** Called for every request of every page and player, not on the main thread. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String host = request.getUrl().getHost();
            boolean blocked = rules.blocks(host);
            if (BuildInfo.DEBUG) Log.d("CineflexNet", (blocked ? "BLOCK " : "allow ") + host + " " + request.getUrl().getPath());
            return blocked ? new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0])) : null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String scheme = url.getScheme();
            if (request.isForMainFrame()) {
                // The window always stays on the site, whatever a player tries.
                if (Objects.equals(url.getHost(), siteHost)) return false;
                if (request.hasGesture()) openOutside(url);
                return true;
            }
            // Ads use other kinds of addresses to open app stores.
            return !"https".equals(scheme) && !"http".equals(scheme) && !"about".equals(scheme) && !"blob".equals(scheme) && !"data".equals(scheme);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            view.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='background:#141414;color:#fff;font:16px sans-serif;"
                + "display:grid;place-content:center;height:90vh;text-align:center'><h2>You're offline</h2><p>Cineflex needs an internet connection.</p>"
                + "<p><a style='color:#fff' href='" + BuildInfo.SITE + "'>Try again</a>", "text/html", "utf-8", BuildInfo.SITE);
        }

        /** Android may end the page's process to free memory. */
        @Override
        public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
            recreate();
            return true;
        }
    }

    private final class Windows extends WebChromeClient {
        /** No window is ever opened. To learn where one would go, its first address is caught and then dropped. */
        @Override
        public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message result) {
            if (!isUserGesture) return false;
            WebView catcher = new WebView(MainActivity.this);
            catcher.setWebViewClient(new WebViewClient() {
                private boolean done;

                @Override
                public boolean shouldOverrideUrlLoading(WebView popup, WebResourceRequest request) {
                    if (!done) {
                        done = true;
                        openOutside(request.getUrl());
                    }
                    return true;
                }

                @Override
                public WebResourceResponse shouldInterceptRequest(WebView popup, WebResourceRequest request) {
                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                }
            });
            ((WebView.WebViewTransport) result.obj).setWebView(catcher);
            result.sendToTarget();
            web.postDelayed(catcher::destroy, 1000);
            return true;
        }

        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            if (fullscreen != null) leaveFullscreen();
            fullscreen = view;
            fullscreenCallback = callback;
            view.setBackgroundColor(0xFF000000);
            root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            web.setVisibility(View.INVISIBLE);
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            showBars(false);
        }

        @Override
        public void onHideCustomView() { leaveFullscreen(); }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            return start(intent, OPEN_FILE);
        }

        /** Ads use these boxes as well, so only the site may show one. */
        @Override
        public boolean onJsAlert(WebView view, String url, String message, JsResult result) { return dismissIfForeign(url, result); }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, JsResult result) { return dismissIfForeign(url, result); }

        @Override
        public boolean onJsBeforeUnload(WebView view, String url, String message, JsResult result) {
            result.confirm();
            return true;
        }

        private boolean dismissIfForeign(String url, JsResult result) {
            if (Objects.equals(Uri.parse(url).getHost(), siteHost)) return false;
            result.cancel();
            return true;
        }
    }

    private void leaveFullscreen() {
        if (fullscreen == null) return;
        root.removeView(fullscreen);
        fullscreen = null;
        web.setVisibility(View.VISIBLE);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        showBars(true);
        fullscreenCallback.onCustomViewHidden();
    }

    private void showBars(boolean show) {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = show
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setDecorFitsSystemWindows(show);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (show) bars.show(WindowInsets.Type.systemBars());
            else {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(show ? 0 : View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        root.requestApplyInsets();
    }

    /** Android can't download a file the page made itself, so the page is asked for its contents. */
    private void saveBlob(String url) {
        web.evaluateJavascript("window.__file=null;fetch(" + org.json.JSONObject.quote(url) + ").then(r=>r.blob()).then(b=>{const f=new FileReader();"
            + "f.onload=()=>{window.__file=f.result.split(',')[1]};f.readAsDataURL(b)})", null);
        web.postDelayed(() -> web.evaluateJavascript("window.__file", value -> {
            if (value == null || value.equals("null")) return;
            fileToSave = Base64.decode(value.substring(1, value.length() - 1), Base64.DEFAULT);
            start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json").putExtra(Intent.EXTRA_TITLE, "cineflex-backup.json"), SAVE_FILE);
        }), 500);
    }

    private boolean start(Intent intent, int request) {
        try {
            startActivityForResult(intent, request);
            return true;
        } catch (ActivityNotFoundException e) {
            fileCallback = null;
            return false;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        Uri file = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == OPEN_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(file == null ? null : new Uri[] { file });
            fileCallback = null;
        } else if (request == SAVE_FILE && file != null && fileToSave != null) {
            try (OutputStream out = getContentResolver().openOutputStream(file, "wt")) {
                out.write(fileToSave);
            } catch (IOException e) {
                Log.w("Cineflex", "Could not save the file", e);
            }
            fileToSave = null;
        }
    }
}
