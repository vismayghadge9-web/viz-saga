plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
val webAppUrl = (project.findProperty("webAppUrl") as String?) ?: "https://playvizsaga.in/"
android {
    namespace = "com.vizsaga.nexus"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.vizsaga.nexus"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "WEB_APP_URL", "\"" + webAppUrl + "\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
