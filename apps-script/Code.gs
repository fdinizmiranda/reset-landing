/**
 * Reset Leader · formulários do site (versão 3)
 *
 * Origens tratadas (campo "origem" enviado pelo site):
 *   - site-capitulo-1     -> aba "Leads": grava e envia o PDF do Capítulo 1 por e-mail
 *   - convite-palestra    -> aba "Convites": grava, avisa o Fernando e confirma para quem convidou
 *   - mentoria-interesse  -> aba "Mentoria": grava, avisa o Fernando e confirma para o interessado
 *
 * Sempre responde ao site com {"ok": true} ou {"ok": false, "erro": "..."}.
 *
 * Para publicar: cole este código, preencha CAPITULO_FILE_ID, salve e vá em
 * Implantar > Gerenciar implantações > editar > Versão: "Nova versão" > Implantar.
 * Editando a implantação existente, a URL /exec continua a mesma.
 */

// ID do PDF no Google Drive (o trecho entre /d/ e /view no link do arquivo).
const CAPITULO_FILE_ID = 'COLE_AQUI_O_ID_DO_PDF';

// Deixe vazio se o script estiver vinculado à planilha (Extensões > Apps Script).
const PLANILHA_ID = '';

const REMETENTE_NOME = 'Fernando Miranda | Reset Leader';
const EMAIL_FERNANDO = 'fdinizmiranda@gmail.com';
const LINK_SUBSTACK = 'https://fdinizmiranda.substack.com/';
const LINK_AMAZON = 'https://www.amazon.com.br/dp/B0FH7H2XQV';
const LINK_SITE = 'https://resetleader.com.br';

const ABAS = {
  'site-capitulo-1': {
    nome: 'Leads',
    colunas: ['Data', 'Nome', 'E-mail', 'WhatsApp', 'Origem', 'Página',
      'Consentimento', 'Texto do consentimento', 'Data do consentimento', 'E-mail enviado'],
    campos: ['nome', 'email', 'whatsapp', 'origem', 'pagina']
  },
  'convite-palestra': {
    nome: 'Convites',
    colunas: ['Data', 'Nome', 'Função', 'Igreja', 'Cidade', 'Tipo de evento', 'Data prevista', 'Público',
      'WhatsApp', 'E-mail', 'Mensagem', 'Página', 'Consentimento', 'Texto do consentimento',
      'Data do consentimento', 'E-mail enviado'],
    campos: ['nome', 'funcao', 'igreja', 'cidade', 'tipo', 'data', 'publico', 'whatsapp', 'email', 'mensagem', 'pagina']
  },
  'mentoria-interesse': {
    nome: 'Mentoria',
    colunas: ['Data', 'Nome', 'E-mail', 'WhatsApp', 'Onde lidera', 'Igreja e cidade', 'Maior desafio',
      'Página', 'Consentimento', 'Texto do consentimento', 'Data do consentimento', 'E-mail enviado'],
    campos: ['nome', 'email', 'whatsapp', 'ministerio', 'cidade', 'desafio', 'pagina']
  }
};

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Honeypot: bots preenchem o campo invisível. Fingimos sucesso e descartamos.
    if (d.website) return json_({ ok: true });

    const cfg = ABAS[d.origem || 'site-capitulo-1'];
    if (!cfg) return json_({ ok: false, erro: 'origem desconhecida' });

    const nome = limpar_(d.nome, 120);
    const email = limpar_(d.email, 160).toLowerCase();
    if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return json_({ ok: false, erro: 'dados inválidos' });
    }
    if (d.consentimento !== 'Aceito') return json_({ ok: false, erro: 'sem consentimento' });

    const tamanhos = { mensagem: 1500, pagina: 300 };
    const linhaDados = [new Date()].concat(cfg.campos.map(function (c) {
      return limpar_(d[c], tamanhos[c] || 160);
    })).concat(['Aceito', limpar_(d.consentimentoTexto, 500), limpar_(d.consentimentoData, 40), 'pendente']);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let aba, linha;
    try {
      aba = obterAba_(cfg);
      aba.appendRow(linhaDados);
      linha = aba.getLastRow();
    } finally {
      lock.releaseLock();
    }

    if (d.origem === 'convite-palestra') {
      avisarFernando_('Novo convite para ministrar: ' + limpar_(d.igreja, 120), cfg, linhaDados);
      confirmarConvite_(nome, email);
    } else if (d.origem === 'mentoria-interesse') {
      avisarFernando_('Novo interessado na mentoria: ' + nome, cfg, linhaDados);
      confirmarMentoria_(nome, email);
    } else {
      enviarCapitulo_(nome, email);
    }
    aba.getRange(linha, cfg.colunas.length).setValue('sim');

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erro: 'falha interna' });
  }
}

// Permite abrir a URL /exec no navegador para conferir se está no ar.
function doGet() {
  return json_({ ok: true, servico: 'reset-leader-captura', versao: 3 });
}

// ---------- E-mails ----------
function moldura_(conteudo) {
  return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;max-width:560px">' +
    conteudo +
    '<p>Um abraço,<br><b>Fernando Miranda</b><br>Reset Leader · <a href="' + LINK_SITE + '">resetleader.com.br</a></p></div>';
}

function enviarCapitulo_(nome, email) {
  const primeiroNome = nome.split(/\s+/)[0];
  const pdf = DriveApp.getFileById(CAPITULO_FILE_ID).getBlob()
    .setName('RESET - Capitulo 1 - Fernando Miranda.pdf');
  const html = moldura_(
    '<p>Olá, ' + escapar_(primeiroNome) + '!</p>' +
    '<p>Que alegria ter você por aqui. Como prometido, o <b>Capítulo 1 do RESET</b> está em anexo neste e-mail.</p>' +
    '<p>Escrevi este livro para líderes que sentem o peso e o privilégio do chamado e querem começar ' +
    '(ou recomeçar) com fundamentos que não tremem. Leia com calma e, se fizer sentido, me responda ' +
    'contando o que mais falou com você. Eu leio as respostas.</p>' +
    '<p>Toda semana publico um texto da série <b>Reset Leader</b>. ' +
    '<a href="' + LINK_SUBSTACK + '">Você pode acompanhar por aqui</a>.</p>' +
    '<p>E, se quiser ler os 13 princípios completos, o livro está na <a href="' + LINK_AMAZON + '">Amazon</a>.</p>') +
    '<p style="font-size:12px;color:#777;margin-top:28px;font-family:Arial,sans-serif">Você recebeu este e-mail porque pediu o Capítulo 1 em ' +
    'resetleader.com.br. Para não receber mais mensagens, basta responder com "SAIR".</p>';
  MailApp.sendEmail({
    to: email, subject: primeiroNome + ', aqui está o Capítulo 1 do RESET', htmlBody: html,
    name: REMETENTE_NOME, replyTo: EMAIL_FERNANDO, attachments: [pdf]
  });
}

function confirmarConvite_(nome, email) {
  const primeiroNome = nome.split(/\s+/)[0];
  MailApp.sendEmail({
    to: email, subject: 'Recebi seu convite, ' + primeiroNome, name: REMETENTE_NOME, replyTo: EMAIL_FERNANDO,
    htmlBody: moldura_('<p>Olá, ' + escapar_(primeiroNome) + '!</p>' +
      '<p>Muito obrigado pelo convite para ministrar. Já recebi os dados do evento e vou entrar em contato ' +
      'em breve para alinharmos data, formato e tema.</p>' +
      '<p>Se quiser adiantar alguma informação, é só responder este e-mail.</p>')
  });
}

function confirmarMentoria_(nome, email) {
  const primeiroNome = nome.split(/\s+/)[0];
  MailApp.sendEmail({
    to: email, subject: primeiroNome + ', você está na lista da mentoria Reset Leader', name: REMETENTE_NOME, replyTo: EMAIL_FERNANDO,
    htmlBody: moldura_('<p>Olá, ' + escapar_(primeiroNome) + '!</p>' +
      '<p>Que bom ter você na lista de interesse da mentoria para líderes. Assim que as turmas forem abertas, ' +
      'você recebe as informações sobre formato, datas e vagas antes de todo mundo.</p>' +
      '<p>Enquanto isso, se ainda não leu, comece pelo <a href="' + LINK_SITE + '/#capitulo">Capítulo 1 do RESET</a>, que é gratuito.</p>')
  });
}

function avisarFernando_(assunto, cfg, linha) {
  let tabela = '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">';
  cfg.colunas.slice(0, cfg.campos.length + 1).forEach(function (col, i) {
    const v = i === 0 ? Utilities.formatDate(linha[0], 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm') : linha[i];
    tabela += '<tr><td style="padding:6px 12px;border-bottom:1px solid #eee;color:#666">' + escapar_(col) +
      '</td><td style="padding:6px 12px;border-bottom:1px solid #eee"><b>' + escapar_(String(v || '')) + '</b></td></tr>';
  });
  tabela += '</table>';
  MailApp.sendEmail({ to: EMAIL_FERNANDO, subject: '[Reset Leader] ' + assunto, htmlBody: tabela, name: 'Site Reset Leader' });
}

// ---------- Utilitários ----------
function obterAba_(cfg) {
  const ss = PLANILHA_ID ? SpreadsheetApp.openById(PLANILHA_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let aba = ss.getSheetByName(cfg.nome);
  if (!aba) {
    aba = ss.insertSheet(cfg.nome);
    aba.appendRow(cfg.colunas);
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
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Testes pelo editor (rode cada um uma vez; os e-mails vão para você).
function testarEnvio() {
  enviarCapitulo_('Fernando Miranda', EMAIL_FERNANDO);
  console.log('E-mails restantes hoje: ' + MailApp.getRemainingDailyQuota());
}

function testarConvite() {
  const r = doPost({ postData: { contents: JSON.stringify({
    origem: 'convite-palestra', nome: 'Teste Convite', funcao: 'Pastor', igreja: 'Igreja Teste', cidade: 'Curitiba / PR',
    tipo: 'Pregação em culto', data: 'março', publico: '50 a 150 pessoas', whatsapp: '(41) 99999-9999',
    email: EMAIL_FERNANDO, mensagem: 'Teste do formulário', pagina: 'teste', consentimento: 'Aceito',
    consentimentoTexto: 'teste', consentimentoData: new Date().toISOString() }) } });
  console.log(r.getContent());
}
