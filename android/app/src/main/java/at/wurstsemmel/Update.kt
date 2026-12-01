package at.wurstsemmel

import android.app.Activity
import android.app.AlertDialog
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

// Eingebautes Update: schaut beim Start (höchstens alle 6 Stunden) auf GitHub nach einer neueren App,
// lädt sie herunter und gibt sie an Androids Installer. Ohne Play Store fragt Android dabei einmal nach.
// Das Spiel selbst braucht kein Update: die App zeigt immer die aktuelle Website.
class Update(private val a: Activity) {
    private val prefs = a.getSharedPreferences("app", Context.MODE_PRIVATE)
    private var empfaenger: BroadcastReceiver? = null
    private var wartet: String? = null // Download-Link, falls erst die Erlaubnis fehlt

    fun pruefen(immer: Boolean = false) {
        val jetzt = System.currentTimeMillis()
        if (!immer && jetzt - prefs.getLong("geprueft", 0) < 6 * 3600_000L) return
        thread {
            runCatching {
                val c = URL(RELEASES).openConnection() as HttpURLConnection
                c.connectTimeout = 8000; c.readTimeout = 8000
                c.setRequestProperty("Accept", "application/vnd.github+json")
                val j = JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                prefs.edit().putLong("geprueft", jetzt).apply()
                val neu = j.getString("tag_name").removePrefix("app-")
                val alt = a.packageManager.getPackageInfo(a.packageName, 0).versionName ?: "0"
                if (!neuer(neu, alt)) return@thread
                val assets = j.getJSONArray("assets")
                val link = (0 until assets.length()).map { assets.getJSONObject(it) }
                    .firstOrNull { it.getString("name").endsWith(".apk") }?.getString("browser_download_url") ?: return@thread
                a.runOnUiThread { fragen(neu, link) }
            }
        }
    }

    // nach der Erlaubnis aus den Einstellungen zurück: gleich weitermachen
    fun zurueck() {
        val link = wartet ?: return
        if (darf()) { wartet = null; installieren(link) }
    }

    private fun fragen(version: String, link: String) {
        if (a.isFinishing) return
        AlertDialog.Builder(a)
            .setTitle("Neue App-Version $version")
            .setMessage("Jetzt aktualisieren? Das dauert nur ein paar Sekunden, dein Spielstand bleibt.")
            .setPositiveButton("Aktualisieren") { _, _ -> installieren(link) }
            .setNegativeButton("Später", null)
            .show()
    }

    private fun darf() = Build.VERSION.SDK_INT < 26 || a.packageManager.canRequestPackageInstalls()

    private fun installieren(link: String) {
        if (!darf()) {
            wartet = link
            Toast.makeText(a, "Erlaube „Apps aus dieser Quelle installieren“ und komm zurück.", Toast.LENGTH_LONG).show()
            a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName)))
            return
        }
        anmelden()
        Toast.makeText(a, "Update wird geladen …", Toast.LENGTH_SHORT).show()
        thread {
            runCatching {
                val inst = a.packageManager.packageInstaller
                val id = inst.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL))
                inst.openSession(id).use { s ->
                    URL(link).openStream().use { ein ->
                        s.openWrite("wurstsemmel.apk", 0, -1).use { aus -> ein.copyTo(aus); s.fsync(aus) }
                    }
                    val flags = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                    val pi = PendingIntent.getBroadcast(a, id, Intent(AKTION).setPackage(a.packageName), flags)
                    s.commit(pi.intentSender)
                }
            }.onFailure { a.runOnUiThread { Toast.makeText(a, "Update hat nicht geklappt. Später noch einmal.", Toast.LENGTH_LONG).show() } }
        }
    }

    // Antwort des Installers: Android will eine Bestätigung, dann den Dialog zeigen
    private fun anmelden() {
        if (empfaenger != null) return
        empfaenger = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1)) {
                    PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                        @Suppress("DEPRECATION")
                        val bestaetigen: Intent? = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
                            else i.getParcelableExtra(Intent.EXTRA_INTENT)
                        bestaetigen?.let { a.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                    }
                    PackageInstaller.STATUS_SUCCESS -> Unit
                    else -> Toast.makeText(a, "Update abgebrochen.", Toast.LENGTH_SHORT).show()
                }
            }
        }
        if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(empfaenger, IntentFilter(AKTION), Context.RECEIVER_NOT_EXPORTED)
        else a.registerReceiver(empfaenger, IntentFilter(AKTION))
    }

    fun weg() { empfaenger?.let { runCatching { a.unregisterReceiver(it) } }; empfaenger = null }

    companion object {
        const val RELEASES = "https://api.github.com/repos/fordpepper/wurstsemmel/releases/latest"
        const val AKTION = "at.wurstsemmel.UPDATE"

        // "1.10" ist neuer als "1.9"
        fun neuer(neu: String, alt: String): Boolean {
            val n = neu.split('.').map { it.toIntOrNull() ?: 0 }
            val o = alt.split('.').map { it.toIntOrNull() ?: 0 }
            for (k in 0 until maxOf(n.size, o.size)) {
                val x = n.getOrElse(k) { 0 }; val y = o.getOrElse(k) { 0 }
                if (x != y) return x > y
            }
            return false
        }
    }
}
