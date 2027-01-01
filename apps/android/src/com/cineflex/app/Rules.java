package com.cineflex.app;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Which servers to block and which outside links may open in the browser. They come from the
 * site, so they can be changed without a new app; the copy in the app is for the first start.
 */
final class Rules {
    private final Set<String> block;
    private final Set<String> open;

    private Rules(String json) throws JSONException {
        JSONObject object = new JSONObject(json);
        block = toSet(object.getJSONArray("block"));
        open = toSet(object.getJSONArray("open"));
    }

    boolean blocks(String host) { return matches(host, block); }
    boolean mayOpen(String host) { return matches(host, open); }

    static Rules load(Context context) {
        try {
            return new Rules(read(new FileInputStream(saved(context))));
        } catch (IOException | JSONException missing) {
            try {
                return new Rules(read(context.getAssets().open("rules.json")));
            } catch (IOException | JSONException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    /** Null when there is nothing usable to get. Not for the main thread. */
    static Rules refresh(Context context) {
        try {
            String json = read(fetch(BuildInfo.SITE + "app/rules.json"));
            Rules rules = new Rules(json);
            try (FileOutputStream out = new FileOutputStream(saved(context))) {
                out.write(json.getBytes(StandardCharsets.UTF_8));
            }
            return rules;
        } catch (IOException | JSONException e) {
            return null;
        }
    }

    static InputStream fetch(String address) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setUseCaches(false);
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        if (connection.getResponseCode() != 200) throw new IOException("HTTP " + connection.getResponseCode());
        return connection.getInputStream();
    }

    static String read(InputStream in) throws IOException {
        try (InputStream input = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            for (int n; (n = input.read(buffer)) > 0; ) out.write(buffer, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static File saved(Context context) { return new File(context.getFilesDir(), "rules.json"); }

    private static Set<String> toSet(JSONArray array) throws JSONException {
        Set<String> set = new HashSet<>();
        for (int i = 0; i < array.length(); i++) set.add(array.getString(i));
        return set;
    }

    /** True for a listed domain and everything under it. */
    private static boolean matches(String host, Set<String> domains) {
        if (host == null) return false;
        host = host.toLowerCase(Locale.ROOT);
        while (true) {
            if (domains.contains(host)) return true;
            int dot = host.indexOf('.');
            if (dot < 0) return false;
            host = host.substring(dot + 1);
        }
    }
}
