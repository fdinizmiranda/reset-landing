# Reset Leader

Site oficial de Fernando Miranda e do livro **RESET: Reiniciando sua visão para impactar uma geração**.
Publicado em https://resetleader.com.br via GitHub Pages.

## Estrutura

| Arquivo | Função |
|---|---|
| `index.html` | Página principal do livro e captura do Capítulo 1 |
| `obrigado.html` | Página após o cadastro (não indexada) |
| `politica-de-privacidade.html` | Política de privacidade (LGPD) |
| `404.html` | Página de erro |
| `apps-script/Code.gs` | Script do Google que grava o lead e envia o capítulo por e-mail |
| `assets/` | Fontes locais e imagem de compartilhamento |
| `robots.txt`, `sitemap.xml`, `llms.txt` | SEO e descoberta por buscadores e IAs |

## Configurações pendentes

- `GA_ID` em `index.html`: ID do Google Analytics 4 da propriedade resetleader.com.br.
- `CAPITULO_FILE_ID` em `apps-script/Code.gs`: definido só no editor do Apps Script (não commitar).
