<h1 align="center">Metas 2027</h1>

<p align="center">
  Caderno de metas para 2027, em folha pautada.<br>
  Funciona no navegador (mobile first) e como APK Android.
</p>

<p align="center">
  <a href="https://github.com/Harthuz/metas-2027/releases/latest"><img alt="Última versão" src="https://img.shields.io/github/v/release/Harthuz/metas-2027?label=vers%C3%A3o&color=2b5fd9"></a>
  <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-3ddc84">
  <img alt="Sem dependências" src="https://img.shields.io/badge/depend%C3%AAncias-nenhuma-1b1b1b">
</p>

---

## Sumário

- [Recursos](#recursos)
- [Prints](#prints)
- [Como usar](#como-usar)
- [Gerar o APK](#gerar-o-apk)
- [Instalar](#instalar)
- [Dados e backup](#dados-e-backup)
- [Estrutura](#estrutura)
- [Documentação](#documentação)

## Recursos

| | Recurso | Como funciona |
|---|---|---|
| 📓 | **Folha pautada** | Categorias em destaque e metas com traço (`-`), como num caderno. |
| 📖 | **Descrição sob demanda** | A descrição fica oculta. Ao tocar na meta, ela desce e é escrita letra por letra. |
| ➕ | **Nova meta** | Botão **+**. A categoria é digitada ou escolhida na lista de sugestões e criada ao salvar. |
| ✏️ | **Editar e excluir** | Expanda a meta e toque em **editar**. Lá você altera tudo ou exclui a meta. |
| ✅ | **Riscar com o dedo** | Arraste o dedo de um lado para o outro sobre a meta, algumas vezes, e ela é riscada. |
| ↩️ | **Desmarcar concluída** | Na meta expandida, em **desmarcar como concluída**, ou no formulário de edição. |
| 🌓 | **Temas** | Claro (papel branco) e escuro (papel preto). Escolha em **data → Configurações**. |
| 💾 | **Backup** | **Exportar JSON** e **Importar JSON**. Importar substitui as metas atuais. |

> **Riscar com o dedo:** o gesto precisa de três inversões de direção, com pelo menos 28 px de amplitude em cada ida. Um movimento de rolagem vertical não risca a meta.

## Prints

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-vazio.png" width="220"><br><sub><b>Vazio</b></sub></td>
    <td align="center"><img src="docs/screenshots/02-lista.png" width="220"><br><sub><b>Lista</b></sub></td>
    <td align="center"><img src="docs/screenshots/03-nova-meta.png" width="220"><br><sub><b>Nova meta</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/04-escrevendo.png" width="220"><br><sub><b>Escrevendo a descrição</b></sub></td>
    <td align="center"><img src="docs/screenshots/05-expandida.png" width="220"><br><sub><b>Meta expandida</b></sub></td>
    <td align="center"><img src="docs/screenshots/06-configuracoes.png" width="220"><br><sub><b>Configurações</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-tema-escuro.png" width="220"><br><sub><b>Tema escuro</b></sub></td>
    <td align="center"><img src="docs/screenshots/08-riscando.png" width="220"><br><sub><b>Riscando com o dedo</b></sub></td>
    <td align="center"><img src="docs/screenshots/09-concluida.png" width="220"><br><sub><b>Meta concluída</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/10-expandida-concluida.png" width="220"><br><sub><b>Concluída expandida</b></sub></td>
    <td align="center"><img src="docs/screenshots/11-editar.png" width="220"><br><sub><b>Editar meta</b></sub></td>
    <td></td>
  </tr>
</table>

## Como usar

Abra `index.html` no navegador, ou sirva a pasta com um servidor estático:

```bash
python3 -m http.server 8000   # depois acesse http://localhost:8000
```

Não há instalação de dependências: é HTML, CSS e JavaScript puros.

## Gerar o APK

```bash
./gerar-apk.sh            # versão lida do CHANGELOG.md
./gerar-apk.sh 1.1.0      # versão explícita
```

Saída: `android/build/Metas2027-v<versão>.apk`.

**Requisitos**

- JDK 17 ou mais novo
- Android SDK com `build-tools` e uma plataforma (`ANDROID_HOME`, padrão `~/Android/Sdk`)

**Primeira geração.** Crie a chave de assinatura com:

```bash
NOVA_CHAVE=1 ./gerar-apk.sh
```

Isso cria `android/keystore/metas2027.jks` e `keystore.properties`. Guarde os dois fora do projeto. Sem a mesma chave, o Android não atualiza o app já instalado.

## Instalar

```bash
adb install -r android/build/Metas2027-v1.0.0.apk
```

O `-r` mantém os dados do app.

## Dados e backup

- Tudo fica no `localStorage` do navegador ou da WebView. Não há servidor nem sincronização.
- Desinstalar o app apaga os dados. **Exporte o JSON antes.**
- O arquivo exportado vai para **Downloads** no Android e para a pasta de downloads no navegador.

## Estrutura

```
Metas/
├── index.html                  app web
├── css/style.css               estilos, temas e animações
├── js/app.js                   dados, gestos e interface
├── manifest.webmanifest        PWA
├── icon.svg, icons/            ícones
├── gerar-apk.sh                build completo do APK
├── CHANGELOG.md                histórico de versões
├── android/                    projeto Android sem Gradle
│   ├── app/                    manifest, MainActivity e recursos
│   └── build-apk.sh            aapt2 → javac → d8 → zipalign → apksigner
└── docs/
    ├── ANDROID.md              como funciona o port para APK
    └── screenshots/            prints do app
```

## Documentação

- [docs/ANDROID.md](docs/ANDROID.md): port para APK, ponte `AndroidBridge`, assinatura e limitações.
- [CHANGELOG.md](CHANGELOG.md): mudanças por versão.
