# Metas 2027

Caderno de metas para 2027 em folha pautada. Funciona no navegador (mobile first) e como APK Android (WebView).

## Recursos
- **Folha pautada:** categorias em destaque e metas com traço (`-`), como num caderno.
- **Descrição sob demanda:** a descrição fica oculta. Ao tocar na meta, ela desce empurrando as metas de baixo e é escrita letra por letra.
- **Novas metas:** botão **+** no canto inferior direito. A categoria é digitada ou escolhida na lista de sugestões e criada ao salvar a meta.
- **Temas:** claro (papel branco) e escuro (papel preto, linhas e letras em cinza e branco). Escolha em **data → Configurações**.
- **Backup:** **Exportar JSON** e **Importar JSON** (a importação substitui as metas atuais, depois de confirmar).

## Prints

| Vazio | Lista | Nova meta |
|---|---|---|
| ![Vazio](docs/screenshots/01-vazio.png) | ![Lista](docs/screenshots/02-lista.png) | ![Nova meta](docs/screenshots/03-nova-meta.png) |

| Escrevendo a descrição | Descrição expandida | Configurações |
|---|---|---|
| ![Escrevendo](docs/screenshots/04-escrevendo.png) | ![Expandida](docs/screenshots/05-expandida.png) | ![Configurações](docs/screenshots/06-configuracoes.png) |

| Tema escuro |
|---|
| ![Tema escuro](docs/screenshots/07-tema-escuro.png) |

## Uso no navegador
Abra `index.html` ou sirva a pasta com um servidor estático, por exemplo `python3 -m http.server`.

## Gerar o APK
```bash
./gerar-apk.sh            # versão lida do CHANGELOG.md
./gerar-apk.sh 1.1.0      # versão explícita
```
Saída: `android/build/Metas2027-v<versão>.apk`. Detalhes do port em [docs/ANDROID.md](docs/ANDROID.md).

Requisitos: JDK 17+ e Android SDK com build-tools e uma plataforma (`ANDROID_HOME`, padrão `~/Android/Sdk`).

## Dados
Tudo fica no `localStorage` do navegador ou da WebView. Não há servidor. Exporte o JSON antes de desinstalar o app ou trocar de aparelho.

## Estrutura
```
index.html, css/, js/          app web
manifest.webmanifest, icon.svg, icons/
gerar-apk.sh                   build completo do APK
android/                       projeto Android sem Gradle (ver docs/ANDROID.md)
docs/                          documentação e prints
CHANGELOG.md                   histórico de versões
```
