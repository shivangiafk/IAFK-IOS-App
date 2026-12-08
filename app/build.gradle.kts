plugins { id("com.android.application") }

android {
    namespace = "com.investaajforkal.demo"
    compileSdk {
        version = release(37) {
            minorApiLevel = 2
        }
    }

    defaultConfig {
        applicationId = "com.investaajforkal.demo"
        minSdk = 23
        targetSdk = 34
        versionCode = 1
        versionName = "0.1-demo"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.biometric:biometric:1.1.0")
}
