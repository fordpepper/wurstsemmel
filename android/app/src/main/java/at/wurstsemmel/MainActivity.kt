package at.wurstsemmel

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

// Die App zeigt einfach die Website: so ist immer die neueste Fassung drin, ohne die App zu aktualisieren.
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var update: Update

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(zustand: Bundle?) {
        super.onCreate(zustand)
        web = WebView(this)
        web.setBackgroundColor(Color.rgb(0xD4, 0xA4, 0x6A))
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true // Spielstand im Browser-Speicher
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = "$userAgentString WurstsemmelApp/1.0"
        }
        web.webChromeClient = WebChromeClient()
        web.webViewClient = object : WebViewClient() {
            // Links nach draußen (Bildnachweise …) im Browser öffnen
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (r.url.host == HOST) return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, r.url)) }
                return true
            }

            override fun onReceivedError(v: WebView, r: WebResourceRequest, fehler: WebResourceError) {
                if (r.isForMainFrame) v.loadDataWithBaseURL(ADRESSE, OFFLINE, "text/html", "utf-8", null)
            }
        }
        setContentView(web)
        if (zustand != null) web.restoreState(zustand) else web.loadUrl(ADRESSE)
        update = Update(this)
        update.pruefen()
    }

    override fun onDestroy() {
        update.weg()
        super.onDestroy()
    }

    override fun onSaveInstanceState(aus: Bundle) {
        super.onSaveInstanceState(aus)
        web.saveState(aus)
    }

    // Im Hintergrund anhalten, damit das Spiel speichert und keinen Akku braucht
    override fun onPause() {
        web.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        update.zurueck()
    }

    // Zurück: erst offene Fenster und Menüs im Spiel schließen, dann die App in den Hintergrund
    @Deprecated("Für Android vor 13 und ohne vorausschauendes Zurück")
    override fun onBackPressed() {
        web.evaluateJavascript(ZURUECK) { r -> if (r != "1") moveTaskToBack(true) }
    }

    companion object {
        const val HOST = "fordpepper.github.io"
        const val ADRESSE = "https://fordpepper.github.io/wurstsemmel/"
        const val ZURUECK = "(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return 1}" +
            "var a=document.querySelector('.app.menue-offen');if(a){a.classList.remove('menue-offen');return 1}" +
            "var c=document.getElementById('chat');if(c&&!c.hidden){c.hidden=true;return 1}return 0})()"
        const val OFFLINE = "<!doctype html><meta name=viewport content='width=device-width'>" +
            "<body style='margin:0;height:100vh;display:grid;place-items:center;background:#d4a46a;font-family:sans-serif;color:#2b1a0c;text-align:center'>" +
            "<div><p style='font-size:20px;font-weight:700'>Keine Verbindung</p><p>Das Spiel braucht Internet.</p>" +
            "<button onclick=\"location.href='$ADRESSE'\" style='font-size:17px;padding:12px 20px;border:0;border-radius:8px;background:#4a2911;color:#fbf1e2'>Nochmal versuchen</button></div></body>"
    }
}
