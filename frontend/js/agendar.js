// tela publica: nao usa token nem login

// o identificador vem no link, por exemplo: agendar.html?e=barbearia-do-joao
const parametros = new URLSearchParams(window.location.search);
const identificador = parametros.get('e');

const logoImagem = document.getElementById('logo-imagem');
const logoVazio = document.getElementById('logo-vazio');
const nomeEstabelecimento = document.getElementById('nome-estabelecimento');
const enderecoEstabelecimento = document.getElementById('endereco-estabelecimento');

const mensagemGeral = document.getElementById('mensagem-geral');

const passoServico = document.getElementById('passo-servico');
const passoData = document.getElementById('passo-data');
const passoDados = document.getElementById('passo-dados');
const telaSucesso = document.getElementById('tela-sucesso');

const listaServicos = document.getElementById('lista-servicos');
const campoData = document.getElementById('data-agendamento');
const mensagemHorarios = document.getElementById('mensagem-horarios');
const listaHorarios = document.getElementById('lista-horarios');

const resumo = document.getElementById('resumo');
const formAgendamento = document.getElementById('form-agendamento');
const campoNome = document.getElementById('nome-cliente');
const campoTelefone = document.getElementById('telefone-cliente');
const mensagemAgendamento = document.getElementById('mensagem-agendamento');
const botaoConfirmar = document.getElementById('btn-confirmar');

const sucessoResumo = document.getElementById('sucesso-resumo');
const botaoNovoAgendamento = document.getElementById('btn-novo-agendamento');

// escolhas do cliente
let servicoSelecionado = null;
let horarioSelecionado = null;

// evita que uma consulta antiga de horarios sobrescreva a mais nova
let consultaAtual = 0;

// endereco base das rotas publicas deste estabelecimento
const urlBase = identificador
    ? `${API_BASE_URL}/estabelecimentos/${encodeURIComponent(identificador)}`
    : '';

// extrai a mensagem de erro da resposta da api
function obterMensagemErro(dados, mensagemPadrao) {
    if (typeof dados.detail === 'string') {
        return dados.detail;
    }

    // erros de validacao do fastapi vem em uma lista
    if (Array.isArray(dados.detail) && dados.detail.length > 0 && dados.detail[0].msg) {
        return dados.detail[0].msg;
    }

    return mensagemPadrao;
}

// trata respostas que podem nao estar em json
async function obterDados(resposta) {
    try {
        return await resposta.json();
    } catch {
        return {};
    }
}

// mostra uma mensagem no lugar do conteudo
function mostrarMensagemGeral(texto) {
    passoServico.hidden = true;
    passoData.hidden = true;
    passoDados.hidden = true;

    mensagemGeral.hidden = false;
    mensagemGeral.textContent = texto;
}

// converte 2026-11-29 para 29/11/2026
function formatarData(data) {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
}

// converte 09:00:00 para 09:00
function formatarHora(hora) {
    return hora.slice(0, 5);
}

// data de hoje no formato yyyy-mm-dd (horario local)
function dataDeHoje() {
    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}

// aplica a mascara (31) 99999-9999 enquanto digita
function formatarTelefone(valor) {
    const numeros = valor.replace(/\D/g, '').slice(0, 11);

    if (numeros.length <= 2) {
        return numeros;
    }

    if (numeros.length <= 6) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
    }

    if (numeros.length <= 10) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
    }

    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

campoTelefone.addEventListener('input', () => {
    campoTelefone.value = formatarTelefone(campoTelefone.value);
});

// ---------- dados do estabelecimento ----------

// o backend guarda um caminho como /uploads/estabelecimentos/arquivo.jpg
function montarUrlImagem(caminho) {
    try {
        return new URL(caminho, API_BASE_URL).href;
    } catch {
        return `${API_BASE_URL}${caminho}`;
    }
}

function exibirEstabelecimento(estabelecimento) {
    nomeEstabelecimento.textContent = estabelecimento.nome || '';
    enderecoEstabelecimento.textContent = estabelecimento.endereco || '';
    document.title = `${estabelecimento.nome} - Agendar horário`;

    if (estabelecimento.imagem) {
        logoImagem.src = montarUrlImagem(estabelecimento.imagem);
        logoImagem.hidden = false;
        logoVazio.hidden = true;
    } else {
        logoVazio.textContent = (estabelecimento.nome || 'A').charAt(0).toUpperCase();
    }
}

// se a imagem nao carregar, volta para a inicial do nome
logoImagem.addEventListener('error', () => {
    logoImagem.hidden = true;
    logoVazio.hidden = false;
});

async function carregarEstabelecimento() {
    try {
        const resposta = await fetch(urlBase, {
            method: 'GET',
            cache: 'no-store'
        });

        if (resposta.status === 404) {
            nomeEstabelecimento.textContent = 'AgendaAi';
            mostrarMensagemGeral('Estabelecimento não encontrado. Confira o link recebido.');
            return false;
        }

        const dados = await obterDados(resposta);

        if (!resposta.ok) {
            mostrarMensagemGeral('Nao foi possivel carregar o estabelecimento.');
            return false;
        }

        exibirEstabelecimento(dados);
        return true;

    } catch (erro) {
        mostrarMensagemGeral('Erro ao conectar com o servidor.');
        console.error('Erro ao carregar estabelecimento:', erro);
        return false;
    }
}

// ---------- passo 1: servicos ----------

// cria o cartao de um servico
function criarCartaoServico(servico) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'servico-opcao';

    const nome = document.createElement('span');
    nome.className = 'servico-nome';
    nome.textContent = servico.nome;
    botao.appendChild(nome);

    if (servico.descricao) {
        const descricao = document.createElement('span');
        descricao.className = 'servico-descricao';
        descricao.textContent = servico.descricao;
        botao.appendChild(descricao);
    }

    const meta = document.createElement('span');
    meta.className = 'servico-meta';

    const preco = document.createElement('span');
    preco.textContent = Number(servico.preco).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    const duracao = document.createElement('span');
    duracao.textContent = `${servico.duracao_minutos} min`;

    meta.appendChild(preco);
    meta.appendChild(duracao);
    botao.appendChild(meta);

    botao.addEventListener('click', () => selecionarServico(servico, botao));

    return botao;
}

async function carregarServicos() {
    try {
        const resposta = await fetch(`${urlBase}/servicos`, {
            method: 'GET',
            cache: 'no-store'
        });

        const dados = await obterDados(resposta);

        if (!resposta.ok || !Array.isArray(dados)) {
            mostrarMensagemGeral('Nao foi possivel carregar os servicos.');
            return;
        }

        // mostra somente os servicos ativos
        const servicos = dados.filter(servico => servico.ativo !== false);

        if (servicos.length === 0) {
            mostrarMensagemGeral('Este estabelecimento ainda não tem serviços disponíveis.');
            return;
        }

        listaServicos.textContent = '';

        servicos.forEach(servico => {
            listaServicos.appendChild(criarCartaoServico(servico));
        });

        passoServico.hidden = false;

    } catch (erro) {
        mostrarMensagemGeral('Erro ao conectar com o servidor.');
        console.error('Erro ao carregar servicos:', erro);
    }
}

// marca o servico escolhido e libera o passo da data
function selecionarServico(servico, botao) {
    servicoSelecionado = servico;

    listaServicos.querySelectorAll('.servico-opcao').forEach(item => {
        item.classList.remove('selecionado');
    });

    botao.classList.add('selecionado');

    passoData.hidden = false;

    // se a data ja estava escolhida, atualiza os horarios para o novo servico
    if (campoData.value) {
        carregarHorarios();
    } else {
        passoData.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ---------- passo 2: data e horarios ----------

// busca os horarios livres para o servico e a data escolhidos
async function carregarHorarios() {
    if (!servicoSelecionado || !campoData.value) {
        return;
    }

    const consulta = ++consultaAtual;

    // limpa a escolha anterior
    horarioSelecionado = null;
    passoDados.hidden = true;
    listaHorarios.textContent = '';
    mensagemHorarios.className = 'mensagem-passo';
    mensagemHorarios.textContent = 'Buscando horários...';

    try {
        const consultaUrl =
            `${urlBase}/disponibilidade` +
            `?id_servico=${servicoSelecionado.id_servico}` +
            `&data=${campoData.value}`;

        const resposta = await fetch(consultaUrl, {
            method: 'GET',
            cache: 'no-store'
        });

        const dados = await obterDados(resposta);

        // ignora a resposta se o cliente ja mudou a escolha
        if (consulta !== consultaAtual) {
            return;
        }

        if (!resposta.ok) {
            mensagemHorarios.className = 'mensagem-passo erro';
            mensagemHorarios.textContent =
                obterMensagemErro(dados, 'Nao foi possivel buscar os horarios.');
            return;
        }

        const horarios = Array.isArray(dados.horarios) ? dados.horarios : [];

        if (horarios.length === 0) {
            mensagemHorarios.textContent = 'Não há horários disponíveis nesta data. Escolha outro dia.';
            return;
        }

        mensagemHorarios.textContent = 'Toque em um horário disponível:';

        horarios.forEach(horario => {
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'horario-opcao';
            botao.textContent = formatarHora(horario);

            botao.addEventListener('click', () => selecionarHorario(horario, botao));

            listaHorarios.appendChild(botao);
        });

    } catch (erro) {
        if (consulta !== consultaAtual) {
            return;
        }

        mensagemHorarios.className = 'mensagem-passo erro';
        mensagemHorarios.textContent = 'Erro ao conectar com o servidor.';
        console.error('Erro ao buscar horarios:', erro);
    }
}

campoData.addEventListener('change', carregarHorarios);

// marca o horario escolhido e libera o passo dos dados
function selecionarHorario(horario, botao) {
    horarioSelecionado = horario;

    listaHorarios.querySelectorAll('.horario-opcao').forEach(item => {
        item.classList.remove('selecionado');
    });

    botao.classList.add('selecionado');

    resumo.textContent =
        `${servicoSelecionado.nome} - ${formatarData(campoData.value)} às ${formatarHora(horario)}`;

    mensagemAgendamento.textContent = '';
    passoDados.hidden = false;
    passoDados.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- passo 3: confirmar ----------

formAgendamento.addEventListener('submit', async (event) => {
    event.preventDefault();

    mensagemAgendamento.textContent = '';

    const nome = campoNome.value.trim();
    const telefone = campoTelefone.value.replace(/\D/g, '');

    if (nome.length < 2) {
        mensagemAgendamento.textContent = 'Informe o seu nome.';
        return;
    }

    // telefone brasileiro: 10 digitos (fixo) ou 11 (celular)
    if (telefone.length < 10 || telefone.length > 11) {
        mensagemAgendamento.textContent = 'Informe um telefone com DDD.';
        return;
    }

    botaoConfirmar.disabled = true;
    botaoConfirmar.textContent = 'Confirmando...';

    try {
        const resposta = await fetch(`${urlBase}/agendamentos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_servico: servicoSelecionado.id_servico,
                nome_cliente: nome,
                telefone_cliente: telefone,
                data_agendamento: campoData.value,
                horario_inicio: horarioSelecionado
            })
        });

        const dados = await obterDados(resposta);

        if (!resposta.ok) {
            mensagemAgendamento.textContent =
                obterMensagemErro(dados, 'Nao foi possivel concluir o agendamento.');

            // o horario pode ter sido ocupado por outra pessoa: atualiza a lista
            if (resposta.status === 409) {
                carregarHorarios();
            }

            return;
        }

        // mostra a confirmacao no lugar das etapas
        passoServico.hidden = true;
        passoData.hidden = true;
        passoDados.hidden = true;

        sucessoResumo.textContent =
            `${servicoSelecionado.nome}, ${formatarData(campoData.value)} às ` +
            `${formatarHora(horarioSelecionado)}. Cliente: ${nome}.`;

        telaSucesso.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (erro) {
        mensagemAgendamento.textContent = 'Erro ao conectar com o servidor.';
        console.error('Erro ao criar agendamento:', erro);

    } finally {
        botaoConfirmar.disabled = false;
        botaoConfirmar.textContent = 'Confirmar agendamento';
    }
});

// recarrega a pagina para um novo agendamento
botaoNovoAgendamento.addEventListener('click', () => {
    window.location.reload();
});

// ---------- inicio ----------

async function iniciar() {
    if (!identificador) {
        nomeEstabelecimento.textContent = 'AgendaAi';
        mostrarMensagemGeral('Link inválido. Peça ao estabelecimento o link correto de agendamento.');
        return;
    }

    // nao permite escolher datas passadas
    campoData.min = dataDeHoje();

    const encontrou = await carregarEstabelecimento();

    if (encontrou) {
        carregarServicos();
    }
}

iniciar();