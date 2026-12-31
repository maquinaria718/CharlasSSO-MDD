package gt.maquinaria.charlassso;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends Activity {
    static final String APP_URL = "https://maquinaria718.github.io/CharlasSSO-MDD/";
    static final String APP_HOST = "maquinaria718.github.io";
    static final String APP_PATH = "/CharlasSSO-MDD";
    static final int REQ_ARCHIVO = 10, REQ_CAMARA = 11;

    WebView web;
    ValueCallback<Uri[]> archivoCallback;
    WebChromeClient.FileChooserParams archivoParams;
    Uri fotoUri;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " CharlasSSOApp/1");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new Puente(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return abrirFuera(r.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (archivoCallback != null) archivoCallback.onReceiveValue(null);
                archivoCallback = cb;
                archivoParams = p;
                if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMARA);
                } else {
                    abrirSelector(true);
                }
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest req) {
                runOnUiThread(() -> req.grant(req.getResources()));
            }
        });

        if (b != null) web.restoreState(b);
        else web.loadUrl(APP_URL);
    }

    /** Los links de la app se abren adentro; los demás (WhatsApp, Drive, etc.) en su propia app. */
    boolean abrirFuera(Uri u) {
        String esq = u.getScheme() == null ? "" : u.getScheme();
        String host = u.getHost() == null ? "" : u.getHost();
        String ruta = u.getPath() == null ? "" : u.getPath();
        if ((esq.equals("https") || esq.equals("http")) && host.equals(APP_HOST) && ruta.startsWith(APP_PATH)) return false;
        try {
            Intent i;
            if (esq.equals("intent")) {
                i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                try { startActivity(i); }
                catch (ActivityNotFoundException e) {
                    String fb = i.getStringExtra("browser_fallback_url");
                    if (fb != null) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(fb)));
                }
                return true;
            }
            i = new Intent(Intent.ACTION_VIEW, u);
            startActivity(i);
        } catch (Exception e) {
            Toast.makeText(this, "No hay una app para abrir este enlace.", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    void abrirSelector(boolean conCamara) {
        ArrayList<Intent> extra = new ArrayList<>();
        if (conCamara) {
            try {
                File dir = new File(getExternalFilesDir(Environment.DIRECTORY_PICTURES), "");
                dir.mkdirs();
                File f = new File(dir, "foto_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".jpg");
                fotoUri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
                Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                cam.putExtra(MediaStore.EXTRA_OUTPUT, fotoUri);
                cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                extra.add(cam);
            } catch (Exception e) { fotoUri = null; }
        }
        Intent gal = new Intent(Intent.ACTION_GET_CONTENT);
        gal.addCategory(Intent.CATEGORY_OPENABLE);
        String[] tipos = archivoParams != null ? archivoParams.getAcceptTypes() : null;
        String tipo = (tipos != null && tipos.length > 0 && tipos[0] != null && !tipos[0].isEmpty()) ? tipos[0] : "*/*";
        gal.setType(tipo);
        if (archivoParams != null && archivoParams.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)
            gal.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        Intent sel = Intent.createChooser(gal, "Elegir foto");
        sel.putExtra(Intent.EXTRA_INITIAL_INTENTS, extra.toArray(new Intent[0]));
        try { startActivityForResult(sel, REQ_ARCHIVO); }
        catch (Exception e) { if (archivoCallback != null) archivoCallback.onReceiveValue(null); archivoCallback = null; }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == REQ_CAMARA) abrirSelector(res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED);
    }

    @Override
    protected void onActivityResult(int req, int code, Intent data) {
        super.onActivityResult(req, code, data);
        if (req != REQ_ARCHIVO || archivoCallback == null) return;
        Uri[] r = null;
        if (code == RESULT_OK) {
            if (data != null && data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                r = new Uri[n];
                for (int k = 0; k < n; k++) r[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data != null && data.getData() != null) {
                r = new Uri[]{data.getData()};
            } else if (fotoUri != null) {
                r = new Uri[]{fotoUri};
            }
        }
        archivoCallback.onReceiveValue(r);
        archivoCallback = null;
    }

    /** Regresar dentro de la app: primero cierra ventanas o vuelve a la pestaña principal; nunca cierra la app. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__atras&&window.__atras())?'1':'0'", v -> {
            if (v != null && v.contains("1")) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override
    protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }

    class Puente {
        @JavascriptInterface
        public void shareFile(String b64, String mime, String nombre, String texto) {
            try {
                File f = new File(getCacheDir(), limpiar(nombre));
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime == null || mime.isEmpty() ? "image/jpeg" : mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                if (texto != null && !texto.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, texto);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, "Compartir"));
            } catch (Exception e) { aviso("No se pudo compartir."); }
        }

        @JavascriptInterface
        public void shareText(String texto) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, texto);
            startActivity(Intent.createChooser(i, "Compartir"));
        }

        @JavascriptInterface
        public void saveFile(String b64, String mime, String nombre) {
            try {
                byte[] datos = Base64.decode(b64, Base64.DEFAULT);
                String n = limpiar(nombre);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Downloads.DISPLAY_NAME, n);
                    cv.put(MediaStore.Downloads.MIME_TYPE, mime);
                    cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(datos); }
                } else {
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 12));
                        aviso("Da permiso y vuelve a intentarlo.");
                        return;
                    }
                    File d = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    d.mkdirs();
                    try (FileOutputStream o = new FileOutputStream(new File(d, n))) { o.write(datos); }
                }
                aviso("Guardado en Descargas: " + n);
            } catch (Exception e) { aviso("No se pudo guardar el archivo."); }
        }

        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                String nombre = "Minuta MDD";
                pm.print(nombre, web.createPrintDocumentAdapter(nombre),
                        new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.NA_LETTER).build());
            });
        }
    }

    static String limpiar(String n) {
        if (n == null || n.isEmpty()) n = "archivo";
        return n.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    void aviso(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }
}
