import java.util.Properties

plugins { id("com.android.application") }

// Signierdaten liegen außerhalb des Repos
val keys = Properties().apply {
    val f = File(System.getProperty("user.home"), "keystores/spacecompany-upload.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

// Das Spiel liegt in /www und muss als assets/www ins Paket: An der Adresse
// file:///android_asset/www/ hängen die Spielstände der alten Cordova-App.
abstract class SpielKopieren : Sync() {
    @get:OutputDirectory abstract val ziel: DirectoryProperty
}
val spiel = tasks.register<SpielKopieren>("spielKopieren") {
    ziel.set(layout.buildDirectory.dir("spiel"))
    into(ziel)
    into("www") {
        from(rootProject.file("www")) {
            exclude("Gruntfile.js", "package.json", "oembed.json", "README.md", "loadScreenPicKong.png",
                "js/kongregate_api.js", "js/index.js", "css/index.css",
                // Alte Oberfläche: liegt unsichtbar unter www/skin und braucht ihr Aussehen nicht mehr
                "style.css", "styles/**", "img/**", "lib/*.css", "loadScreenPic.png", "whiteLogo.png",
                "fonts/*.css", "fonts/lato*", "fonts/open-sans*", "fonts/raleway*", "fonts/ubuntu*",
                "fonts/glyphicons*", "fonts/Orbitron*", "fonts/aspace*", "fonts/source-sans-pro-latin-300*")
        }
    }
}
androidComponents.onVariants { it.sources.assets?.addGeneratedSourceDirectory(spiel, SpielKopieren::ziel) }

android {
    namespace = "com.space.company"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.pixelpirates.spacecompany" // eigene neue App, vorher com.space.company
        minSdk = 24
        targetSdk = 36
        versionCode = 2
        versionName = "1.0.0"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    if (keys.isNotEmpty()) signingConfigs.create("release") {
        val p = keys.getProperty("storeFile")
        storeFile = if (File(p).isAbsolute) File(p) else File(System.getProperty("user.home"), "keystores/$p")
        storePassword = keys.getProperty("storePassword")
        keyAlias = keys.getProperty("keyAlias")
        keyPassword = keys.getProperty("keyPassword")
    }
    buildTypes.getByName("release") {
        isMinifyEnabled = false
        signingConfig = signingConfigs.findByName("release")
    }
}
