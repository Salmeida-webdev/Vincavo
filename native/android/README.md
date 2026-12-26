# Android

Projeto Android nativo com WebView restrita aos arquivos empacotados, API HTTPS, SQLite local criptografado com Android Keystore, câmera e localização mediante permissão.

Requer Android SDK 35, JDK 21 e Gradle compatível com Android Gradle Plugin 8.7.3. Compile após definir a origem HTTPS da API de produção:

    gradle :app:assembleDebug -PVINCAVO_API=https://API_AUTORIZADA

O APK de debug é assinado para testes. Para distribuição, configure uma chave de assinatura própria fora do repositório e execute assembleRelease. Validar em dispositivo ou emulador antes de distribuir.
