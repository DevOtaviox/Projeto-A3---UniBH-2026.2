const token = sessionStorage.getItem('token');

// estados da pagina
const estadoCarregando = document.getElementById('estado-carregando');
const estadoCadastrado = document.getElementById('estado-cadastrado');

const botaoSair = document.getElementById('btn-sair');
const botaoEditar = document.getElementById('btn-editar');

// imagem do estabelecimento
const infoImagem = document.getElementById('info-imagem');
const imagemVazia = document.getElementById('imagem-vazia');
const botaoEnviarImagem = document.getElementById('btn-enviar-imagem');
const botaoRemoverImagem = document.getElementById('btn-remover-imagem');
const inputImagem = document.getElementById('input-imagem');
const mensagemImagem = document.getElementById('mensagem-imagem');

// mesmas regras do backend: jpeg, png ou webp de ate 2 MB
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024;


// modal de edicao
const modalEdicao = document.getElementById('modal-edicao');
const formEdicao = document.getElementById('form-edicao');
const mensagemEdicao = document.getElementById('mensagem-edicao');
const botaoSalvarEdicao = document.getElementById('btn-salvar-edicao');
const containerDias = document.getElementById('edi-dias');

const ediNome = document.getElementById('edi-nome');
const ediEndereco = document.getElementById('edi-endereco');
const ediTipoDocumento = document.getElementById('edi-tipo-documento');
const ediDocumento = document.getElementById('edi-documento');
const ediAbertura = document.getElementById('edi-abertura');
const ediFechamento = document.getElementById('edi-fechamento');
const ediInicioIntervalo = document.getElementById('edi-inicio-intervalo');
const ediFimIntervalo = document.getElementById('edi-fim-intervalo');

// modal de troca de senha
const botaoTrocarSenha = document.getElementById('btn-trocar-senha');
const modalSenha = document.getElementById('modal-senha');
const formSenha = document.getElementById('form-senha');
const mensagemSenha = document.getElementById('mensagem-senha');
const botaoSalvarSenha = document.getElementById('btn-salvar-senha');

const senhaAtual = document.getElementById('senha-atual');
const senhaNova = document.getElementById('senha-nova');
const senhaConfirmar = document.getElementById('senha-confirmar');

// dados carregados da api
let estabelecimentoAtual = null;
let horarioAtual = null;

// dias da semana (chave = nome do campo na api)
const DIAS = [
    { chave: 'segunda', nome: 'Segunda' },
    { chave: 'terca', nome: 'Terça' },
    { chave: 'quarta', nome: 'Quarta' },
    { chave: 'quinta', nome: 'Quinta' },
    { chave: 'sexta', nome: 'Sexta' },
    { chave: 'sabado', nome: 'Sábado' },
    { chave: 'domingo', nome: 'Domingo' }
];

// verifica se existe um token de autenticacao
if (!token) {
    window.location.href = 'index.html';
}

// realiza o logout
botaoSair.addEventListener('click', () => {
    sessionStorage.removeItem('token');
    window.location.href = 'index.html';
});

// trata respostas que podem nao estar em json
async function obterDados(resposta) {
    try {
        return await resposta.json();
    } catch {
        return {};
    }
}

// verifica se a sessao ainda e valida
function verificarAutenticacao(resposta) {
    if (resposta.status === 401) {
        sessionStorage.removeItem('token');
        window.location.href = 'index.html';
        return false;
    }

    return true;
}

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

// ---------- estados da pagina ----------

// mostra as informacoes do estabelecimento
function mostrarConteudo() {
    estadoCarregando.hidden = true;
    estadoCadastrado.hidden = false;
    botaoEditar.hidden = false;
}

// mostra uma mensagem de erro no lugar do conteudo
function mostrarErroPagina(texto) {
    estadoCadastrado.hidden = true;
    botaoEditar.hidden = true;

    estadoCarregando.hidden = false;
    estadoCarregando.textContent = texto;
}

// busca o horario de funcionamento (retorna null se nao houver)
async function buscarHorario() {
    try {
        const resposta = await fetch(`${API_BASE_URL}/horario-funcionamento`, {
            method: 'GET',
            cache: 'no-cache',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!verificarAutenticacao(resposta)) {
            return null;
        }

        // 404 = horario ainda nao configurado
        if (!resposta.ok) {
            return null;
        }

        return await obterDados(resposta);

    } catch (erro) {
        console.error('Erro ao carregar horario:', erro);
        return null;
    }
}

// converte 09:00:00 para 09:00
function formatarHora(valor) {
    return valor ? valor.slice(0, 5) : '';
}

// preenche a tela de leitura com os dados carregados
function exibirInformacoes() {
    document.getElementById('info-nome').textContent = estabelecimentoAtual.nome || '-';
    document.getElementById('info-endereco').textContent = estabelecimentoAtual.endereco || '-';
    document.getElementById('info-documento').textContent =
        `${estabelecimentoAtual.tipo_documento}: ${estabelecimentoAtual.documento}`;
    document.getElementById('info-email').textContent = estabelecimentoAtual.email || '-';
    document.getElementById('info-identificador').textContent = estabelecimentoAtual.identificador || '-';

    const infoDias = document.getElementById('info-dias');
    const infoHorario = document.getElementById('info-horario');
    const infoIntervalo = document.getElementById('info-intervalo');

    // horario ainda nao configurado
    if (!horarioAtual) {
        infoDias.textContent = 'Horário ainda não configurado. Use o botão "Alterar informações e horário".';
        infoHorario.textContent = '-';
        infoIntervalo.textContent = '-';
        return;
    }

    const diasAtivos = DIAS
        .filter(dia => horarioAtual[dia.chave])
        .map(dia => dia.nome);

    infoDias.textContent = diasAtivos.length > 0 ? diasAtivos.join(', ') : '-';

    infoHorario.textContent =
        `${formatarHora(horarioAtual.hora_abertura)} às ${formatarHora(horarioAtual.hora_fechamento)}`;

    infoIntervalo.textContent = horarioAtual.inicio_intervalo
        ? `${formatarHora(horarioAtual.inicio_intervalo)} às ${formatarHora(horarioAtual.fim_intervalo)}`
        : 'Sem intervalo';
}

// carrega o estabelecimento do usuario logado (identificado pelo token)
async function carregarPagina() {
    try {
        const resposta = await fetch(`${API_BASE_URL}/estabelecimentos/me`, {
            method: 'GET',
            cache: 'no-cache',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!verificarAutenticacao(resposta)) {
            return;
        }

        const dados = await obterDados(resposta);

        if (!resposta.ok) {
            mostrarErroPagina('Nao foi possivel carregar os dados do estabelecimento.');
            return;
        }

        estabelecimentoAtual = dados;
        horarioAtual = await buscarHorario();

        exibirInformacoes();
        exibirImagem();
        mostrarConteudo();

    } catch (erro) {
        mostrarErroPagina('Erro ao conectar com o servidor.');
        console.error('Erro ao carregar estabelecimento:', erro);
    }
}

// ---------- alteracao de informacoes e horario ----------

// cria um checkbox para cada dia da semana
function montarDias() {
    DIAS.forEach(dia => {
        const rotulo = document.createElement('label');
        rotulo.className = 'dia-opcao';

        const caixa = document.createElement('input');
        caixa.type = 'checkbox';
        caixa.id = `edi-dia-${dia.chave}`;

        const texto = document.createElement('span');
        texto.textContent = dia.nome;

        rotulo.appendChild(caixa);
        rotulo.appendChild(texto);
        containerDias.appendChild(rotulo);
    });
}

// converte 09:00 para 09:00:00 (formato enviado para a api)
// campo vazio vira null
function paraHoraApi(valor) {
    return valor ? `${valor}:00` : null;
}

// abre o formulario de edicao ja preenchido
botaoEditar.addEventListener('click', () => {
    mensagemEdicao.textContent = '';

    ediNome.value = estabelecimentoAtual.nome || '';
    ediEndereco.value = estabelecimentoAtual.endereco || '';
    ediTipoDocumento.value = estabelecimentoAtual.tipo_documento || 'CPF';
    ediDocumento.value = estabelecimentoAtual.documento || '';

    // se nao houver horario configurado, os campos ficam vazios
    const horario = horarioAtual || {};

    DIAS.forEach(dia => {
        document.getElementById(`edi-dia-${dia.chave}`).checked = Boolean(horario[dia.chave]);
    });

    ediAbertura.value = formatarHora(horario.hora_abertura);
    ediFechamento.value = formatarHora(horario.hora_fechamento);
    ediInicioIntervalo.value = formatarHora(horario.inicio_intervalo);
    ediFimIntervalo.value = formatarHora(horario.fim_intervalo);

    modalEdicao.classList.add('aberto');
});

// fecha o formulario de edicao
function fecharModalEdicao() {
    modalEdicao.classList.remove('aberto');
    mensagemEdicao.textContent = '';
}

document.getElementById('btn-fechar-edicao').addEventListener('click', fecharModalEdicao);
document.getElementById('btn-cancelar-edicao').addEventListener('click', fecharModalEdicao);

// fecha ao clicar fora do formulario
modalEdicao.addEventListener('click', (event) => {
    if (event.target === modalEdicao) {
        fecharModalEdicao();
    }
});

// valida o horario antes de enviar
// retorna o texto do erro ou '' se estiver tudo certo
function validarHorario(horario) {
    const algumDia = DIAS.some(dia => horario[dia.chave]);

    if (!algumDia) {
        return 'Selecione pelo menos um dia de atendimento.';
    }

    if (!ediAbertura.value || !ediFechamento.value) {
        return 'Informe o horario de abertura e de fechamento.';
    }

    if (ediAbertura.value >= ediFechamento.value) {
        return 'A abertura deve ser antes do fechamento.';
    }

    // o intervalo e opcional, mas precisa ter inicio e fim juntos
    const temInicio = Boolean(ediInicioIntervalo.value);
    const temFim = Boolean(ediFimIntervalo.value);

    if (temInicio !== temFim) {
        return 'Informe o inicio e o fim do intervalo, ou deixe os dois vazios.';
    }

    if (temInicio && temFim) {
        if (ediInicioIntervalo.value >= ediFimIntervalo.value) {
            return 'O inicio do intervalo deve ser antes do fim.';
        }

        if (ediInicioIntervalo.value < ediAbertura.value ||
            ediFimIntervalo.value > ediFechamento.value) {
            return 'O intervalo deve estar dentro do horario de atendimento.';
        }
    }

    return '';
}

// salva as informacoes e o horario
formEdicao.addEventListener('submit', async (event) => {
    event.preventDefault();

    mensagemEdicao.textContent = '';

    const nome = ediNome.value.trim();
    const endereco = ediEndereco.value.trim();
    const tipoDocumento = ediTipoDocumento.value;
    const documento = ediDocumento.value.replace(/\D/g, '');

    const tamanhoEsperado = tipoDocumento === 'CPF' ? 11 : 14;

    if (documento.length !== tamanhoEsperado) {
        mensagemEdicao.textContent = `O ${tipoDocumento} deve ter ${tamanhoEsperado} numeros.`;
        return;
    }

    // monta o horario a partir dos campos
    const horario = {};

    DIAS.forEach(dia => {
        horario[dia.chave] = document.getElementById(`edi-dia-${dia.chave}`).checked;
    });

    // se nada do horario foi preenchido, so as informacoes sao salvas
    const horarioPreenchido =
        DIAS.some(dia => horario[dia.chave]) ||
        ediAbertura.value || ediFechamento.value ||
        ediInicioIntervalo.value || ediFimIntervalo.value;

    if (horarioPreenchido) {
        const erroHorario = validarHorario(horario);

        if (erroHorario) {
            mensagemEdicao.textContent = erroHorario;
            return;
        }

        horario.hora_abertura = paraHoraApi(ediAbertura.value);
        horario.hora_fechamento = paraHoraApi(ediFechamento.value);
        horario.inicio_intervalo = paraHoraApi(ediInicioIntervalo.value);
        horario.fim_intervalo = paraHoraApi(ediFimIntervalo.value);
    }

    botaoSalvarEdicao.disabled = true;

    try {
        // 1) altera as informacoes do estabelecimento
        const respostaDados = await fetch(`${API_BASE_URL}/estabelecimentos/me`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                nome: nome,
                endereco: endereco,
                tipo_documento: tipoDocumento,
                documento: documento
            })
        });

        if (!verificarAutenticacao(respostaDados)) {
            return;
        }

        if (!respostaDados.ok) {
            const dadosErro = await obterDados(respostaDados);

            mensagemEdicao.textContent =
                obterMensagemErro(dadosErro, 'Nao foi possivel salvar as informacoes.');
            return;
        }

        // 2) configura o horario de funcionamento (put cria ou substitui)
        if (horarioPreenchido) {
            const respostaHorario = await fetch(`${API_BASE_URL}/horario-funcionamento`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(horario)
            });

            if (!verificarAutenticacao(respostaHorario)) {
                return;
            }

            if (!respostaHorario.ok) {
                const dadosErro = await obterDados(respostaHorario);

                mensagemEdicao.textContent =
                    'As informacoes foram salvas, mas o horario nao: ' +
                    obterMensagemErro(dadosErro, 'erro ao salvar o horario.');

                // atualiza a tela por tras com as informacoes ja salvas
                await carregarPagina();
                return;
            }
        }

        fecharModalEdicao();
        await carregarPagina();

    } catch (erro) {
        mensagemEdicao.textContent = 'Erro ao conectar com o servidor.';
        console.error('Erro ao salvar alteracoes:', erro);

    } finally {
        botaoSalvarEdicao.disabled = false;
    }
});

// ---------- imagem do estabelecimento ----------

// exibe uma mensagem de erro ou sucesso da imagem
function mostrarMensagemImagem(texto, tipo) {
    mensagemImagem.textContent = texto;
    mensagemImagem.className = `mensagem-imagem ${tipo || ''}`;
}

// o backend guarda um caminho como /uploads/estabelecimentos/arquivo.jpg
// entao o endereco completo usa o servidor da api (sem o prefixo de rota, se houver)
function montarUrlImagem(caminho) {
    try {
        return new URL(caminho, API_BASE_URL).href;
    } catch {
        return `${API_BASE_URL}${caminho}`;
    }
}

// mostra a imagem atual ou o espaco vazio
function exibirImagem() {
    const temImagem = Boolean(estabelecimentoAtual.imagem);

    infoImagem.hidden = !temImagem;
    imagemVazia.hidden = temImagem;
    botaoRemoverImagem.hidden = !temImagem;

    botaoEnviarImagem.textContent = temImagem ? 'Trocar imagem' : 'Enviar imagem';

    if (temImagem) {
        infoImagem.src = montarUrlImagem(estabelecimentoAtual.imagem);
    }
}

// avisa se o navegador nao conseguiu carregar a imagem
infoImagem.addEventListener('error', () => {
    mostrarMensagemImagem(
        'Nao foi possivel exibir a imagem. Verifique se o backend serve a pasta /uploads.',
        'erro'
    );
});

// o botao abre a janela de escolha de arquivo
botaoEnviarImagem.addEventListener('click', () => {
    inputImagem.click();
});

// envia a imagem escolhida
inputImagem.addEventListener('change', async () => {
    const arquivo = inputImagem.files[0];

    if (!arquivo) {
        return;
    }

    mostrarMensagemImagem('', '');

    // valida antes de enviar (o backend valida de novo)
    if (!TIPOS_IMAGEM.includes(arquivo.type)) {
        mostrarMensagemImagem('A imagem deve estar no formato JPEG, PNG ou WebP.', 'erro');
        inputImagem.value = '';
        return;
    }

    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
        mostrarMensagemImagem('A imagem deve ter no maximo 2 MB.', 'erro');
        inputImagem.value = '';
        return;
    }

    // o arquivo vai em formulario (multipart), no campo "arquivo"
    const formulario = new FormData();
    formulario.append('arquivo', arquivo);

    botaoEnviarImagem.disabled = true;

    try {
        // nao define Content-Type: o navegador monta sozinho para arquivos
        const resposta = await fetch(`${API_BASE_URL}/estabelecimentos/me/imagem`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formulario
        });

        if (!verificarAutenticacao(resposta)) {
            return;
        }

        const dados = await obterDados(resposta);

        if (!resposta.ok) {
            mostrarMensagemImagem(
                obterMensagemErro(dados, 'Nao foi possivel enviar a imagem.'),
                'erro'
            );
            return;
        }

        // a api devolve o estabelecimento com a imagem atualizada
        estabelecimentoAtual = dados;
        exibirImagem();

        mostrarMensagemImagem('Imagem salva com sucesso!', 'sucesso');

    } catch (erro) {
        mostrarMensagemImagem('Erro ao conectar com o servidor.', 'erro');
        console.error('Erro ao enviar imagem:', erro);

    } finally {
        botaoEnviarImagem.disabled = false;

        // permite escolher o mesmo arquivo de novo
        inputImagem.value = '';
    }
});

// remove a imagem
botaoRemoverImagem.addEventListener('click', async () => {
    const confirmar = confirm('Deseja remover a imagem do estabelecimento?');

    if (!confirmar) {
        return;
    }

    mostrarMensagemImagem('', '');

    try {
        const resposta = await fetch(`${API_BASE_URL}/estabelecimentos/me/imagem`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!verificarAutenticacao(resposta)) {
            return;
        }

        const dados = await obterDados(resposta);

        if (!resposta.ok) {
            mostrarMensagemImagem(
                obterMensagemErro(dados, 'Nao foi possivel remover a imagem.'),
                'erro'
            );
            return;
        }

        estabelecimentoAtual = dados;
        exibirImagem();

        mostrarMensagemImagem('Imagem removida.', 'sucesso');

    } catch (erro) {
        mostrarMensagemImagem('Erro ao conectar com o servidor.', 'erro');
        console.error('Erro ao remover imagem:', erro);
    }
});

// ---------- troca de senha ----------

// exibe a mensagem do modal de senha (tipo: 'erro' ou 'sucesso')
function mostrarMensagemSenha(texto, tipo) {
    mensagemSenha.textContent = texto;
    mensagemSenha.className = `mensagem-modal ${tipo || ''}`;
}

// abre o formulario vazio
botaoTrocarSenha.addEventListener('click', () => {
    formSenha.reset();
    mostrarMensagemSenha('', '');
    modalSenha.classList.add('aberto');
});

// fecha o formulario
function fecharModalSenha() {
    modalSenha.classList.remove('aberto');
    formSenha.reset();
    mostrarMensagemSenha('', '');
}

document.getElementById('btn-fechar-senha').addEventListener('click', fecharModalSenha);
document.getElementById('btn-cancelar-senha').addEventListener('click', fecharModalSenha);

// fecha ao clicar fora do formulario
modalSenha.addEventListener('click', (event) => {
    if (event.target === modalSenha) {
        fecharModalSenha();
    }
});

// envia a troca de senha
formSenha.addEventListener('submit', async (event) => {
    event.preventDefault();

    mostrarMensagemSenha('', '');

    // validacoes antes de enviar (a api valida de novo)
    if (senhaNova.value.length < 8) {
        mostrarMensagemSenha('A nova senha deve ter no minimo 8 caracteres.', 'erro');
        return;
    }

    if (senhaNova.value !== senhaConfirmar.value) {
        mostrarMensagemSenha('A confirmacao nao e igual a nova senha.', 'erro');
        return;
    }

    if (senhaNova.value === senhaAtual.value) {
        mostrarMensagemSenha('A nova senha deve ser diferente da atual.', 'erro');
        return;
    }

    botaoSalvarSenha.disabled = true;

    try {
        const resposta = await fetch(`${API_BASE_URL}/auth/senha`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                senha_atual: senhaAtual.value,
                nova_senha: senhaNova.value
            })
        });

        // aqui nao usamos verificarAutenticacao: um 401 pode ser "senha atual incorreta"
        // e nao sessao expirada

        // 204 = sucesso, sem corpo
        if (resposta.status === 204) {
            formSenha.reset();
            mostrarMensagemSenha('Senha alterada com sucesso!', 'sucesso');
            botaoSalvarSenha.hidden = true;

            // fecha sozinho depois de um instante
            setTimeout(() => {
                botaoSalvarSenha.hidden = false;
                fecharModalSenha();
            }, 1500);
            return;
        }

        const dados = await obterDados(resposta);

        mostrarMensagemSenha(
            obterMensagemErro(dados, 'Nao foi possivel alterar a senha.'),
            'erro'
        );

    } catch (erro) {
        mostrarMensagemSenha('Erro ao conectar com o servidor.', 'erro');
        console.error('Erro ao trocar senha:', erro);

    } finally {
        botaoSalvarSenha.disabled = false;
    }
});

// ---------- inicio ----------

montarDias();

if (token) {
    carregarPagina();
}