const formCadastro = document.getElementById('form-cadastro');

const campoNome = document.getElementById('nome');
const campoEndereco = document.getElementById('endereco');
const campoTipoDocumento = document.getElementById('tipo-documento');
const campoDocumento = document.getElementById('documento');
const campoIdentificador = document.getElementById('identificador');
const campoEmail = document.getElementById('email');
const campoSenha = document.getElementById('senha');
const campoConfirmarSenha = document.getElementById('confirmar-senha');

const erroMensagem = document.getElementById('erro');
const botaoCadastrar = formCadastro.querySelector('button[type="submit"]');

// controla se a pessoa editou o identificador manualmente
let identificadorEditado = false;

// transforma o nome em um identificador (ex.: "Barbearia do João" vira "barbearia-do-joao")
function gerarIdentificador(texto) {
    return texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// sugere o identificador enquanto o nome e digitado
campoNome.addEventListener('input', () => {
    if (!identificadorEditado) {
        campoIdentificador.value = gerarIdentificador(campoNome.value);
    }
});

// se a pessoa mexer no identificador, para de sugerir
campoIdentificador.addEventListener('input', () => {
    identificadorEditado = true;
});

// extrai a mensagem de erro da resposta da api
function obterMensagemErro(dados) {
    if (typeof dados.detail === 'string') {
        return dados.detail;
    }

    // erros de validacao do fastapi vem em uma lista
    if (Array.isArray(dados.detail) && dados.detail.length > 0 && dados.detail[0].msg) {
        return dados.detail[0].msg;
    }

    return 'Nao foi possivel realizar o cadastro.';
}

// controla o envio do formulario
formCadastro.addEventListener('submit', async (event) => {

    event.preventDefault();

    // limpa mensagens anteriores
    erroMensagem.textContent = '';

    // captura os dados digitados
    const nome = campoNome.value.trim();
    const endereco = campoEndereco.value.trim();
    const tipoDocumento = campoTipoDocumento.value;
    const documento = campoDocumento.value.replace(/\D/g, '');
    const identificador = campoIdentificador.value.trim();
    const email = campoEmail.value.trim();
    const senha = campoSenha.value;

    // cpf tem 11 digitos e cnpj tem 14
    const tamanhoEsperado = tipoDocumento === 'CPF' ? 11 : 14;

    if (documento.length !== tamanhoEsperado) {
        erroMensagem.textContent = `O ${tipoDocumento} deve ter ${tamanhoEsperado} numeros.`;
        return;
    }

    // o identificador vai no link, entao so letras minusculas, numeros e hifen
    if (!/^[a-z0-9-]+$/.test(identificador)) {
        erroMensagem.textContent = 'O identificador deve ter apenas letras minusculas, numeros e hifen.';
        return;
    }

    if (senha.length < 8) {
        erroMensagem.textContent = 'A senha deve ter no minimo 8 caracteres.';
        return;
    }

    if (senha !== campoConfirmarSenha.value) {
        erroMensagem.textContent = 'As senhas nao conferem.';
        return;
    }

    // evita varios envios simultaneos
    botaoCadastrar.disabled = true;
    botaoCadastrar.textContent = 'Cadastrando...';

    try {

        // rota publica: nao precisa de token
        const resposta = await fetch(`${API_BASE_URL}/estabelecimentos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nome: nome,
                endereco: endereco,
                tipo_documento: tipoDocumento,
                documento: documento,
                identificador: identificador,
                email: email,
                senha: senha
            })
        });

        // converte a resposta da api
        let dados = {};

        try {
            dados = await resposta.json();
        } catch {
            dados = {};
        }

        if (!resposta.ok) {
            erroMensagem.textContent = obterMensagemErro(dados);
            return;
        }

        alert('Estabelecimento cadastrado com sucesso! Faça login para continuar.');

        // volta para o login
        window.location.href = 'index.html';

    } catch (erro) {

        // trata problemas de comunicacao com o backend
        erroMensagem.textContent = 'Nao foi possivel conectar ao servidor. Tente novamente.';

        console.error('Erro no cadastro:', erro);

    } finally {

        // restaura o botao
        botaoCadastrar.disabled = false;
        botaoCadastrar.textContent = 'Cadastrar';
    }
});