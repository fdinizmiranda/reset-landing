# Reset Leader

Site oficial de Fernando Miranda: livro **RESET**, palestras, mentoria e blog da série Reset Leader.
Publicado em https://resetleader.com.br via GitHub Pages.

## Estrutura

| Arquivo | Função |
|---|---|
| `index.html` | Home: livro, 13 princípios, palestras (convite), mentoria (lista de interesse), sobre, blog, FAQ, contato |
| `blog.html` | Lista de artigos da série Reset Leader |
| `artigo-*.html` | Um arquivo por artigo do blog |
| `obrigado.html` | Página após o pedido do Capítulo 1 (não indexada) |
| `politica-de-privacidade.html` | Política de privacidade (LGPD) |
| `404.html` | Página de erro |
| `assets/css/site.css` | Estilo de todas as páginas (Montserrat, azul-marinho e dourado) |
| `assets/js/site.js` | Menu, animações, FAQ, formulários, cookies. Configure `GA_ID` aqui |
| `assets/blog/` | Imagens de compartilhamento dos artigos |
| `apps-script/Code.gs` | Google Apps Script: grava os formulários e envia os e-mails |
| `robots.txt`, `sitemap.xml`, `llms.txt` | SEO e descoberta por buscadores e IAs |

## Configurações pendentes

- `GA_ID` em `assets/js/site.js`: ID do Google Analytics 4 da propriedade resetleader.com.br.
- `CAPITULO_FILE_ID` em `apps-script/Code.gs`: definido só no editor do Apps Script (não commitar).
