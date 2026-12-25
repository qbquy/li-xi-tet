package vn.qbquy.lixitet;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

// Phục vụ cùng các đường dẫn như server/app.js bên trong WebView, không mở cổng mạng.
final class LocalContent extends WebViewClient {
    static final String HOME = "https://appassets.androidplatform.net/";
    private final AssetManager assets;
    private final SecureRandom random = new SecureRandom();
    private final byte[] tickets;
    private final byte[] prizes;
    private final JSONArray fortunes;

    LocalContent(AssetManager assets) throws IOException, JSONException {
        this.assets = assets;
        tickets = read("tickets.bin");
        prizes = read("prizes.json");
        fortunes = new JSONArray(new String(read("fortunes.json"), StandardCharsets.UTF_8));
    }

    private byte[] read(String path) throws IOException {
        try (InputStream input = assets.open(path)) {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) bytes.write(buffer, 0, count);
            return bytes.toByteArray();
        }
    }

    private WebResourceResponse response(int status, String mime, byte[] data) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; "
                + "style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'; base-uri 'none'");
        String encoding = mime.startsWith("image/") || mime.startsWith("audio/") ? null : "UTF-8";
        return new WebResourceResponse(mime, encoding, status, status == 200 ? "OK" : "Not Found",
                headers, new ByteArrayInputStream(data));
    }

    @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        // Chỉ MainActivity được mở trang ban đầu. Không chuyển tới liên kết ngoài.
        return true;
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (uri.toString().startsWith(HOME)) {
            try {
                WebResourceResponse result = serve(request.getMethod(), uri.getPath());
                if (result != null) return result;
            } catch (IOException | JSONException ignored) {
                // Không chuyển yêu cầu ra mạng khi thiếu tài nguyên trong APK.
            }
        }
        return response(404, "text/plain", new byte[0]);
    }

    private WebResourceResponse serve(String method, String path) throws IOException, JSONException {
        if ("POST".equals(method)) {
            String json;
            if ("/api/spin".equals(path)) {
                int index = tickets[random.nextInt(tickets.length)];
                json = "{\"index\":" + index + "}";
            } else if ("/api/fortune".equals(path)) {
                json = fortunes.getJSONObject(random.nextInt(fortunes.length())).toString();
            } else {
                return null;
            }
            return response(200, "application/json", json.getBytes(StandardCharsets.UTF_8));
        }
        if (!"GET".equals(method) || path == null) return null;
        if ("/api/prizes".equals(path)) return response(200, "application/json", prizes);
        if ("/".equals(path)) path = "/index.html";
        if (!path.matches("/[a-zA-Z0-9_-]+\\.(html|css|js|png|jpeg|wav|mp3)")) return null;
        String mime;
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": mime = "text/html"; break;
            case "css": mime = "text/css"; break;
            case "js": mime = "text/javascript"; break;
            case "png": mime = "image/png"; break;
            case "wav": mime = "audio/wav"; break;
            case "mp3": mime = "audio/mpeg"; break;
            default: mime = "image/jpeg";
        }
        return response(200, mime, read("web" + path));
    }
}
