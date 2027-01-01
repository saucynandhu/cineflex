package com.cineflex.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import org.json.JSONObject;

/**
 * Downloads a newer release and hands it to Android, which only accepts it when it is signed with
 * the same key as this app. Android asks the user the first time. After that it updates silently,
 * which closes the app, so that waits until the app is out of sight.
 */
final class Updater {
    private static final String TAG = "CineflexUpdate";
    private static boolean busy;
    /** A downloaded update that can go in without asking, or 0. */
    private static int waiting;

    static void check(Context context) {
        synchronized (Updater.class) {
            if (busy || waiting != 0) return;
            busy = true;
        }
        Context app = context.getApplicationContext();
        new Thread(() -> {
            try {
                JSONObject release = new JSONObject(Rules.read(Rules.fetch(BuildInfo.UPDATES)));
                JSONObject file = release.getJSONObject("android");
                if (file.getInt("code") > BuildInfo.CODE) install(app, file);
            } catch (Exception e) {
                Log.i(TAG, "No update: " + e);
            } finally {
                busy = false;
            }
        }).start();
    }

    private static void install(Context context, JSONObject file) throws Exception {
        PackageInstaller installer = context.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : installer.getMySessions()) installer.abandonSession(old.getSessionId());

        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(context.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream in = Rules.fetch(file.getString("url")); OutputStream out = session.openWrite("app", 0, -1)) {
                byte[] buffer = new byte[65536];
                for (int n; (n = in.read(buffer)) > 0; ) {
                    digest.update(buffer, 0, n);
                    out.write(buffer, 0, n);
                }
                session.fsync(out);
            }
            StringBuilder hash = new StringBuilder();
            for (byte b : digest.digest()) hash.append(String.format("%02x", b));
            if (!hash.toString().equals(file.getString("sha256"))) {
                session.abandon();
                throw new IOException("The download is damaged");
            }
            boolean silent = Build.VERSION.SDK_INT >= 31
                && context.getPackageName().equals(context.getPackageManager().getInstallSourceInfo(context.getPackageName()).getInstallingPackageName());
            if (silent && MainActivity.visible != null) waiting = id;
            else commit(context, session, id);
        }
    }

    /** For when the app goes out of sight. */
    static void installWaiting(Context context) {
        int id = waiting;
        if (id == 0) return;
        waiting = 0;
        try (PackageInstaller.Session session = context.getPackageManager().getPackageInstaller().openSession(id)) {
            commit(context, session, id);
        } catch (IOException | RuntimeException e) {
            Log.i(TAG, "Not installed: " + e);
        }
    }

    private static void commit(Context context, PackageInstaller.Session session, int id) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        session.commit(PendingIntent.getBroadcast(context, id, new Intent(context, Result.class), flags).getIntentSender());
    }

    /** Hears back from Android, which may want the user to agree first. */
    public static final class Result extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent question = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                Activity activity = MainActivity.visible;
                if (question != null && activity != null) activity.startActivity(question);
            } else {
                Log.i(TAG, "Install status " + status + ": " + intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            }
        }
    }
}
