/**
 * Reset Leader · captura do Capítulo 1
 *
 * O que este script faz quando alguém preenche o formulário do site:
 *   1. grava o lead na aba "Leads" da planilha (com o registro do consentimento LGPD);
 *   2. envia por e-mail o PDF do Capítulo 1 como anexo;
 *   3. responde ao site com {"ok": true}, para que a tela de sucesso só apareça
 *      quando o cadastro realmente funcionou.
 *
 * Como instalar (substitui o script atual, mantendo a mesma URL):
 *   - Abra o projeto do Apps Script que o site já usa.
 *   - Cole este código no lugar do atual e preencha CAPITULO_FILE_ID abaixo.
 *   - Execute a função "testarEnvio" uma vez e autorize as permissões (Planilhas, Drive, Gmail).
 *   - Implantar > Gerenciar implantações > editar (lápis) > Versão: "Nova versão" > Implantar.
 *     Editando a implantação existente, a URL /exec continua a mesma do site.
 */

// ID do PDF no Google Drive (o trecho entre /d/ e /view no link do arquivo).
const CAPITULO_FILE_ID = 'COLE_AQUI_O_ID_DO_PDF';

// Deixe vazio se o script estiver vinculado à planilha (Extensões > Apps Script).
// Se for um script avulso, cole aqui o ID da planilha de leads.
const PLANILHA_ID = '';
const ABA_LEADS = 'Leads';

const REMETENTE_NOME = 'Fernando Miranda | Reset Leader';
const RESPONDER_PARA = 'fdinizmiranda@gmail.com';
const LINK_SUBSTACK = 'https://fdinizmiranda.substack.com/';
const LINK_AMAZON = 'https://www.amazon.com.br/dp/B0FH7H2XQV';

const CABECALHO = ['Data', 'Nome', 'E-mail', 'WhatsApp', 'Origem', 'Página',
  'Consentimento', 'Texto do consentimento', 'Data do consentimento', 'E-mail enviado'];

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Honeypot: bots preenchem o campo invisível. Fingimos sucesso e descartamos.
    if (d.website) return json_({ ok: true });

    const nome = limpar_(d.nome, 120);
    const email = limpar_(d.email, 160).toLowerCase();
    const whatsapp = limpar_(d.whatsapp, 30);
    if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return json_({ ok: false, erro: 'dados inválidos' });
    }
    if (d.consentimento !== 'Aceito') {
      return json_({ ok: false, erro: 'sem consentimento' });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let linha;
    try {
      const aba = obterAba_();
      aba.appendRow([new Date(), nome, email, whatsapp, limpar_(d.origem, 60),
        limpar_(d.pagina, 300), 'Aceito', limpar_(d.consentimentoTexto, 500),
        limpar_(d.consentimentoData, 40), 'pendente']);
      linha = aba.getLastRow();
    } finally {
      lock.releaseLock();
    }

    enviarCapitulo_(nome, email);
    obterAba_().getRange(linha, CABECALHO.length).setValue('sim');

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erro: 'falha interna' });
  }
}

// Permite abrir a URL /exec no navegador para conferir se está no ar.
function doGet() {
  return json_({ ok: true, servico: 'reset-leader-captura' });
}

function enviarCapitulo_(nome, email) {
  const primeiroNome = nome.split(/\s+/)[0];
  const pdf = DriveApp.getFileById(CAPITULO_FILE_ID).getBlob()
    .setName('RESET - Capitulo 1 - Fernando Miranda.pdf');

  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;max-width:560px">' +
    '<p>Olá, ' + escapar_(primeiroNome) + '!</p>' +
    '<p>Que alegria ter você por aqui. Como prometido, o <b>Capítulo 1 do RESET</b> está em anexo neste e-mail.</p>' +
    '<p>Escrevi este livro para líderes que sentem o peso e o privilégio do chamado e querem começar ' +
    '(ou recomeçar) com fundamentos que não tremem. Leia com calma e, se fizer sentido, me responda ' +
    'contando o que mais falou com você. Eu leio as respostas.</p>' +
    '<p>Toda semana publico um texto da série <b>Reset Leader</b> no meu Substack. ' +
    '<a href="' + LINK_SUBSTACK + '">Você pode acompanhar por aqui</a>.</p>' +
    '<p>E, se quiser ler os 13 princípios completos, o livro está na ' +
    '<a href="' + LINK_AMAZON + '">Amazon</a>.</p>' +
    '<p>Um abraço,<br><b>Fernando Miranda</b><br>Reset Leader · resetleader.com.br</p>' +
    '<p style="font-size:12px;color:#777;margin-top:28px">Você recebeu este e-mail porque pediu o Capítulo 1 em ' +
    'resetleader.com.br. Para não receber mais mensagens, basta responder com "SAIR".</p>' +
    '</div>';

  MailApp.sendEmail({
    to: email,
    subject: primeiroNome + ', aqui está o Capítulo 1 do RESET',
    htmlBody: html,
    name: REMETENTE_NOME,
    replyTo: RESPONDER_PARA,
    attachments: [pdf]
  });
}

function obterAba_() {
  const ss = PLANILHA_ID ? SpreadsheetApp.openById(PLANILHA_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let aba = ss.getSheetByName(ABA_LEADS);
  if (!aba) {
    aba = ss.insertSheet(ABA_LEADS);
    aba.appendRow(CABECALHO);
    aba.setFrozenRows(1);
  }
  return aba;
}

function limpar_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max);
  // Evita que um texto iniciado por = + - @ vire fórmula na planilha
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function escapar_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Rode uma vez pelo editor para autorizar e testar: envia o capítulo para você mesmo.
function testarEnvio() {
  enviarCapitulo_('Fernando Miranda', RESPONDER_PARA);
  console.log('E-mails restantes hoje: ' + MailApp.getRemainingDailyQuota());
}
