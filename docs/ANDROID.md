# Port para APK (Android)

O Metas 2027 é um app web. O APK é esse mesmo app empacotado numa WebView nativa, sem Gradle e sem Android Studio.

## Visão geral

```
gerar-apk.sh                  acha SDK e JDK, lê a versão do CHANGELOG e chama o build
android/build-apk.sh          monta o APK (aapt2 → javac → d8 → zipalign → apksigner)
android/app/
├── AndroidManifest.xml       package com.hernandes.metas2027, permissão INTERNET
├── java/.../MainActivity.java WebView + ponte window.AndroidBridge
└── res/                      ícones (adaptativo + legado), strings e tema
android/keystore/             chave de assinatura (fora do git)
android/build/                saída do build (fora do git)
```

## Como funciona

1. **Cópia dos arquivos web.** `build-apk.sh` copia `index.html`, `css/`, `js/`, `icons/`, `icon.svg` e `manifest.webmanifest` para `assets/www/` dentro do APK.
2. **Recursos.** `aapt2` compila `android/app/res` e gera o manifest final com `versionName` e `versionCode`. O `versionCode` vem da versão: `1.2.3` → `10203`.
3. **Código Java.** `javac` compila a `MainActivity` contra o `android.jar` da plataforma.
4. **Dex.** `d8` gera `classes.dex`.
5. **Alinhamento e assinatura.** `zipalign` alinha o pacote e `apksigner` assina com a chave `android/keystore/metas2027.jks`, depois verifica a assinatura.

### Execução no aparelho

- A `MainActivity` cria uma WebView e carrega `https://appassets.androidplatform.net/index.html`.
- O `AssetClient` intercepta as requisições desse domínio e serve os arquivos de `assets/www/`. Assim a página roda num contexto seguro e o `localStorage` persiste.
- Links externos abrem no navegador do aparelho.
- O botão Voltar volta no histórico da WebView; sem histórico, minimiza o app.
- O `ChromeClient` abre o seletor de arquivos do Android quando o `<input type="file">` é usado (importar JSON).

### Ponte `window.AndroidBridge`

| Método | Uso no app | Por quê |
|---|---|---|
| `saveFile(nome, texto)` | Exportar JSON | Em Android 10+ salva em **Downloads** via MediaStore. Em versões antigas abre o compartilhamento. O `<a download>` não funciona na WebView. |
| `setDarkMode(bool)` | Trocar o tema | Pinta a barra de status e a de navegação de preto (escuro) ou branco (claro). |
| `version()` | Disponível, não usado | Devolve a versão instalada. |

O JavaScript detecta a ponte com `if (window.AndroidBridge)`. No navegador, cai no comportamento normal (download comum, sem mudança na barra de status).

## Requisitos

- JDK 17+ (`sudo apt install openjdk-17-jdk` no Ubuntu/Debian).
- Android SDK com **build-tools** e uma **plataforma** (ex.: `android-36`). Por padrão o script usa `~/Android/Sdk`; para outro caminho, defina `ANDROID_HOME`.
- Android 8.0 ou mais novo (`minSdkVersion` 26).

## Gerar o APK

```bash
cd Metas
NOVA_CHAVE=1 ./gerar-apk.sh   # primeira vez: cria a chave de assinatura
./gerar-apk.sh                # próximas vezes: usa a mesma chave
./gerar-apk.sh 1.1.0          # versão explícita
```

A saída é `android/build/Metas2027-v<versão>.apk`.

- Sem `NOVA_CHAVE=1`, o script recusa rodar se a chave não existir. Isso evita gerar uma assinatura diferente por engano.
- A primeira geração cria `android/keystore/metas2027.jks` e `android/keystore/keystore.properties`. Guarde os dois em local seguro.

## Instalar

```bash
adb install -r android/build/Metas2027-v1.0.0.apk
```

- `-r` atualiza mantendo os dados.
- Desinstalar o app apaga o `localStorage`. Exporte o JSON antes.
- O APK atualiza uma instalação anterior só se for assinado com a **mesma chave**.

## Assinatura

O Android só aceita atualizar um app se a assinatura for a mesma. Se a chave for perdida, a próxima versão só instala após desinstalar a anterior, e os dados locais se perdem. Mantenha uma cópia de `metas2027.jks` e `keystore.properties` fora do projeto.

Para usar a mesma chave no GitHub Actions, cadastre em **Settings → Secrets and variables → Actions**:

| Secret | Valor |
|---|---|
| `KEYSTORE_BASE64` | `base64 -w0 android/keystore/metas2027.jks` |
| `KEYSTORE_PASS` | `KEYSTORE_PASS` de `keystore.properties` |
| `KEY_PASS` | `KEY_PASS` de `keystore.properties` |

## Limitações conhecidas

- A barra de status e a de navegação são ajustadas pelo tema salvo ao abrir o app. Antes de a página carregar, o Android usa o tema claro do `styles.xml`, então pode haver um breve flash branco no modo escuro.
- O app não usa notificações nem alarmes, então não pede permissão extra.
- Os dados ficam só no aparelho. Não há sincronização: use o backup JSON para levar as metas a outro lugar.
