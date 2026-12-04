'use strict';

const $ = (seletor, base = document) => base.querySelector(seletor);
const $$ = (seletor, base = document) => [...base.querySelectorAll(seletor)];

/* ---------- Armazenamento: tudo fica somente neste aparelho ---------- */
const memoria = {};
function ler(chave, padrao) {
  try { return JSON.parse(localStorage.getItem('guia-' + chave)) ?? padrao; }
  catch { return memoria[chave] ?? padrao; }
}
function gravar(chave, valor) {
  memoria[chave] = valor;
  try { localStorage.setItem('guia-' + chave, JSON.stringify(valor)); } catch { /* navegação privada */ }
}

function criar(tag, texto, classe) {
  const el = document.createElement(tag);
  if (texto) el.textContent = texto;
  if (classe) el.className = classe;
  return el;
}

/* ---------- Tamanho da letra ---------- */
const TAMANHOS = [100, 118.75, 137.5, 156.25];
function aplicarLetra(indice) {
  const i = Math.min(TAMANHOS.length - 1, Math.max(0, indice));
  document.documentElement.style.fontSize = TAMANHOS[i] + '%';
  gravar('letra', i);
}
aplicarLetra(ler('letra', 1));
$$('[data-letra]').forEach(b => b.addEventListener('click', () => aplicarLetra(ler('letra', 1) + Number(b.dataset.letra))));

/* ---------- Ouvir a página ---------- */
const voz = window.speechSynthesis;
function pararVoz() {
  if (voz) voz.cancel();
  $$('.ouvir').forEach(b => { b.textContent = 'Ouvir esta página'; b.dataset.lendo = ''; });
}
function ouvir(botao, tela) {
  if (botao.dataset.lendo) return pararVoz();
  pararVoz();
  botao.textContent = 'Parar de ouvir';
  botao.dataset.lendo = '1';
  const trechos = $$('h1, h2, h3, p, li, blockquote, figcaption', tela);
  trechos.forEach((el, i) => {
    const fala = new SpeechSynthesisUtterance(el.textContent);
    fala.lang = 'pt-BR';
    fala.rate = 0.9;
    if (i === trechos.length - 1) fala.onend = pararVoz;
    voz.speak(fala);
  });
}

$$('.tela').forEach(tela => {
  if (tela.id === 'inicio') return;
  const volta = criar('a', '← Voltar ao início', 'volta');
  volta.href = '#inicio';
  tela.prepend(volta);
  if (voz && tela.classList.contains('modulo')) {
    const botao = criar('button', 'Ouvir esta página', 'ouvir');
    botao.type = 'button';
    botao.addEventListener('click', () => ouvir(botao, tela));
    $('h1', tela).after(botao);
  }
});

/* ---------- Navegação entre as telas ---------- */
function mostrar(primeira) {
  const id = location.hash.slice(1);
  if (id === 'conteudo') return;
  const tela = $$('.tela').find(t => t.id === id) || $('#inicio');
  pararVoz();
  $$('.tela').forEach(t => t.classList.toggle('ativa', t === tela));
  const atual = ler('atual', null);
  if (atual && tela.classList.contains('modulo')) {
    const titulo = $('h1', tela).textContent;
    if (!atual.paginas.includes(titulo)) { atual.paginas.push(titulo); gravar('atual', atual); }
  }
  if (tela.id === 'participar') prepararParticipacao();
  if (tela.id === 'registros') listarRegistros();
  if (primeira !== true) {
    window.scrollTo(0, 0);
    const titulo = $('h1', tela);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  }
}
window.addEventListener('hashchange', mostrar);

/* ---------- Teste: é golpe ou não? ---------- */
const PERGUNTAS = [
  { texto: 'Seu pacote está retido. Pague a taxa de R$ 18,90 hoje ou ele será devolvido: entrega-taxa.example', golpe: true,
    motivo: 'Cobra com pressa e usa um link desconhecido. Consulte a encomenda no site oficial, digitando o endereço.' },
  { texto: 'Compra aprovada no seu cartão: R$ 52,30 no mercado. Se não reconhece, ligue para o número no verso do cartão.', golpe: false,
    motivo: 'Não pede senha nem traz link, e manda usar o número do seu próprio cartão. Na dúvida, confira no aplicativo do banco.' },
  { texto: 'Oi! Mandei um código para o seu celular por engano. Pode me passar os 6 números?', golpe: true,
    motivo: 'Com esse código, a pessoa pode entrar na sua conta do WhatsApp. Nunca passe códigos.' },
  { texto: 'Aqui é do setor de segurança do banco. Faça um Pix de teste para cancelar a compra suspeita.', golpe: true,
    motivo: 'Não existe Pix para cancelar compra. Desligue e ligue para o número atrás do cartão.' },
  { texto: 'Lembrete: sua consulta no posto é amanhã, às 9h. Leve seu documento e o cartão do SUS.', golpe: false,
    motivo: 'Só lembra uma consulta que você já marcou, sem link e sem pedir dados ou dinheiro.' }
];
let indice = 0;
let acertos = 0;

function pergunta() {
  const quiz = $('#quiz');
  quiz.replaceChildren();
  if (indice >= PERGUNTAS.length) {
    quiz.append(criar('p', `Você acertou ${acertos} de ${PERGUNTAS.length}.`, 'regra'));
    const denovo = criar('button', 'Fazer de novo', 'principal');
    denovo.addEventListener('click', () => { indice = acertos = 0; pergunta(); });
    quiz.append(denovo);
    return;
  }
  const item = PERGUNTAS[indice];
  const figura = criar('figure', '', 'exemplo');
  figura.append(criar('blockquote', item.texto));
  quiz.append(criar('h2', `Mensagem ${indice + 1} de ${PERGUNTAS.length}`), figura);
  [['É golpe', true], ['Parece segura', false]].forEach(([rotulo, valor]) => {
    const botao = criar('button', rotulo, 'discreto');
    botao.addEventListener('click', () => {
      const certo = valor === item.golpe;
      if (certo) acertos++;
      $$('button', quiz).forEach(b => b.remove());
      quiz.append(
        criar('p', (certo ? 'Isso mesmo. ' : 'Quase. ') + (item.golpe ? 'É golpe.' : 'Parece segura.'), 'regra'),
        criar('p', item.motivo));
      const proxima = criar('button', indice + 1 < PERGUNTAS.length ? 'Próxima mensagem' : 'Ver resultado', 'principal');
      proxima.addEventListener('click', () => { indice++; pergunta(); });
      quiz.append(proxima);
      proxima.focus();
    });
    quiz.append(botao);
  });
}
pergunta();

/* ---------- Participação e opinião ---------- */
const entrada = $('#form-entrada');
const opiniao = $('#form-opiniao');
const obrigado = $('#obrigado');
const dataHora = iso => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
let ultimo = null;

function prepararParticipacao() {
  const atual = ler('atual', null);
  entrada.hidden = Boolean(atual);
  opiniao.hidden = !atual;
  obrigado.hidden = true;
  if (atual) $('#ola').textContent = `Olá, ${atual.nome}! Quando terminar de ver o guia, responda:`;
}

entrada.addEventListener('submit', evento => {
  evento.preventDefault();
  const nome = $('#nome').value.trim();
  if (!nome) return;
  gravar('atual', { nome, inicio: new Date().toISOString(), paginas: [] });
  entrada.reset();
  location.hash = 'inicio';
});

opiniao.addEventListener('submit', evento => {
  evento.preventDefault();
  const dados = new FormData(opiniao);
  ultimo = {
    ...ler('atual', {}),
    fim: new Date().toISOString(),
    clareza: dados.get('clareza'),
    utilidade: dados.get('utilidade'),
    comentario: dados.get('comentario').trim()
  };
  gravar('registros', [...ler('registros', []), ultimo]);
  gravar('atual', null);
  opiniao.reset();
  opiniao.hidden = true;
  obrigado.hidden = false;
});

$('#cancelar').addEventListener('click', () => { gravar('atual', null); opiniao.reset(); prepararParticipacao(); });
$('#outra').addEventListener('click', prepararParticipacao);

function linhas(r) {
  return [
    `Acesso: ${dataHora(r.inicio)}. Opinião: ${dataHora(r.fim)}`,
    `Páginas vistas: ${r.paginas.join(', ') || 'nenhuma'}`,
    `Fácil de entender? ${r.clareza}. Vai ajudar? ${r.utilidade}.`,
    r.comentario && `Comentário: ${r.comentario}`
  ].filter(Boolean);
}

$('#compartilhar').addEventListener('click', async evento => {
  const texto = ['Opinião sobre o guia Celular sem golpe', ultimo.nome, ...linhas(ultimo)].join('\n');
  try {
    if (navigator.share) await navigator.share({ text: texto });
    else { await navigator.clipboard.writeText(texto); evento.target.textContent = 'Texto copiado'; }
  } catch { /* a pessoa fechou a janela de compartilhar */ }
});

function listarRegistros() {
  const registros = ler('registros', []);
  $('#resumo').textContent = registros.length
    ? `Participações registradas: ${registros.length}`
    : 'Ainda não há participações neste aparelho.';
  $('#apagar').hidden = !registros.length;
  $('#lista').replaceChildren(...registros.map(r => {
    const bloco = criar('div', '', 'registro');
    bloco.append(criar('h3', r.nome), ...linhas(r).map(t => criar('p', t)));
    return bloco;
  }));
}

$('#apagar').addEventListener('click', () => {
  if (confirm('Apagar todos os registros deste aparelho? Não dá para desfazer.')) { gravar('registros', []); listarRegistros(); }
});

mostrar(true);
