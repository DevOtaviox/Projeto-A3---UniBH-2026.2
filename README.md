# Sistema de Agendamento Online

Projeto acadêmico de uma plataforma de agendamento para estabelecimentos locais e prestadores de serviços, desenvolvido com **Python, FastAPI e SQLite**.

## Ideia central e objetivo

O sistema busca facilitar o agendamento de serviços para pequenos estabelecimentos. O proprietário pode organizar os serviços oferecidos, os horários de funcionamento e os agendamentos em um único lugar.

Cada proprietário administra um estabelecimento, que possui um identificador para acesso público. Os clientes podem consultar os serviços e agendar um horário informando nome e telefone, sem precisar criar uma conta.

As principais funcionalidades do backend são:

- Cadastro de estabelecimentos e login do proprietário.
- Consulta e atualização dos dados do estabelecimento.
- Cadastro, consulta e atualização de serviços, incluindo preço, duração e status ativo/inativo.
- Configuração dos dias e horários de funcionamento, com intervalo opcional.
- Consulta de horários disponíveis, criação e cancelamento de agendamentos.
- Envio, substituição e remoção da imagem do estabelecimento.

## Regras de negócio

- Cada proprietário administra um único estabelecimento e agenda.
- O estabelecimento deve ser cadastrado com CPF ou CNPJ, e-mail e identificador únicos.
- Apenas estabelecimentos ativos podem ser consultados pelas rotas públicas.
- Os serviços possuem preço e duração definidos pelo proprietário e podem ser ativados ou desativados.
- Os horários de funcionamento são configurados por dia da semana, com possibilidade de intervalo.
- Os horários oferecidos para agendamento seguem intervalos de 10 minutos.
- Os agendamentos devem respeitar o funcionamento do estabelecimento, a duração do serviço e os horários já ocupados.
- Não é permitido criar agendamentos com conflito de horário.
- Os agendamentos podem ser realizados com até 30 dias de antecedência.
- O cliente informa nome e telefon para agendar. Não é preciso cadastro.
- Os agendamentos utilizam os status `agendado` e `cancelado`.
- Apenas o proprietário autenticado pode gerenciar os dados, serviços, horários e imagens do próprio estabelecimento.

## Como executar

### 1. Preparar o ambiente

É necessário ter Python 3.11 ou superior e Git instalados.

Clone o repositório e entre na pasta do projeto:

```bash
git clone https://github.com/DevOtaviox/Projeto-A3---UniBH-2026.2.git
cd Projeto-A3---UniBH-2026.2
```

Crie um ambiente virtual:

```bash
python -m venv .venv
```

Ative o ambiente virtual conforme o terminal:

```bash
# Bash/Zsh (Linux ou macOS)
source .venv/bin/activate

# Fish (Linux ou macOS)
source .venv/bin/activate.fish

# PowerShell (Windows)
.venv\Scripts\Activate.ps1
```

Instale as dependências:

```bash
python -m pip install -r backend/requirements.txt
```

### 2. Configurar a chave de autenticação

Crie o arquivo `backend/.env` com a variável:

```dotenv
SECRET_KEY=SUA_CHAVE_AQUI
```

Você pode gerar uma chave com:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Substitua `SUA_CHAVE_AQUI` pelo valor gerado.

### 3. Iniciar o servidor

Na raiz do projeto:

```bash
cd backend
python -m uvicorn app.main:app --reload
```

A API ficará disponível em `http://127.0.0.1:8000`.

Para visualizar e testar as rotas pelo navegador, acesse:

http://127.0.0.1:8000/docs

As tabelas do SQLite são criadas na inicialização, caso não existam. O banco fica em `backend/data/agendamento.db`.

As imagens enviadas ficam em `backend/uploads/estabelecimentos/` e podem ser acessadas pela rota pública `/uploads/estabelecimentos/<nome-do-arquivo>`.

### 4. Executar os testes

Com o ambiente virtual ativado, dentro da pasta `backend`:

```bash
python -m pytest -v
```

Para executar todos os arquivos de testes, e verificar a cobertura:

```bash
python -m pytest -v --cov=app --cov-report=term-missing
```

## Principais endpoints

| Método | Rota | Função | Autenticação |
| --- | --- | --- | --- |
| `POST` | `/estabelecimentos` | Cadastrar estabelecimento | Não |
| `GET` | `/estabelecimentos/{identificador}` | Consultar dados públicos do estabelecimento | Não |
| `GET` | `/estabelecimentos/{identificador}/servicos` | Consultar serviços disponíveis ao público | Não |
| `GET` | `/estabelecimentos/me` | Consultar os dados do próprio estabelecimento | Sim |
| `PATCH` | `/estabelecimentos/me` | Atualizar os dados do estabelecimento | Sim |
| `POST` | `/estabelecimentos/me/imagem` | Enviar ou substituir a imagem | Sim |
| `DELETE` | `/estabelecimentos/me/imagem` | Remover a imagem | Sim |
| `GET` | `/uploads/estabelecimentos/{arquivo}` | Acessar uma imagem enviada | Não |
| `POST` | `/servicos` | Cadastrar um serviço | Sim |
| `GET` | `/servicos` | Listar os serviços do proprietário | Sim |
| `GET` | `/servicos/{id_servico}` | Consultar um serviço do proprietário | Sim |
| `PATCH` | `/servicos/{id_servico}` | Atualizar ou ativar/desativar um serviço | Sim |

O backend também possui rotas para login, gerenciamento dos horários de funcionamento e agendamentos. A lista completae os detalhes de cada endpoint estão disponíveis em `/docs`.

## Pacotes Python e suas funções

### Bibliotecas utilizadas

As versões abaixo correspondem ao arquivo `backend/requirements.txt`.

| Pacote | Versão | Função no projeto |
| --- | --- | --- |
| `fastapi` | `0.162.0` | Cria as rotas e recebe as requisições da API. |
| `uvicorn` | `0.54.0` | Executa o servidor do backend. |
| `SQLAlchemy` | `2.1.6` | Trabalha com as tabelas, consultas e sessões do banco de dados. |
| `pydantic` | `2.14.1` | Valida os dados recebidos e define os dados das respostas. |
| `email-validator` | `2.3.0` | Valida os endereços de e-mail. |
| `python-multipart` | `0.0.34` | Permite receber arquivos enviados em formulários, como as imagens. |
| `pytest` | `9.2.0` | Executa os testes automatizados. |
| `pytest-cov` | `7.1.0` | Permite medir a cobertura dos testes. |
| `httpx2` | `2.16.0` | Biblioteca para requisições HTTP, usada como suporte aos testes da API. |
| `pwdlib` | `0.3.1` | Gera e verifica hashes de senhas. |
| `argon2-cffi` | `25.1.0` | Fornece o algoritmo Argon2 usado para proteger as senhas. |
| `PyJWT` | `2.15.1` | Cria e valida tokens JWT para autenticação. |
| `python-dotenv` | `1.2.4` | Carrega as configurações do arquivo `.env`. |

### Organização do backend

| Pasta / arquivo | Função |
| --- | --- |
| `app/api/` | Contém as rotas HTTP e as dependências usadas na autenticação. |
| `app/core/` | Guarda as configurações e as funções de segurança. |
| `app/db/` | Configura o banco SQLite e as sessões do SQLAlchemy. |
| `app/models/` | Define as tabelas e os relacionamentos do banco. |
| `app/schemas/` | Valida os dados enviados e retornados pela API. |
| `app/services/` | Contém as regras de negócio e as operações do sistema. |
| `app/main.py` | Inicia a aplicação e configura as rotas e o acesso às imagens. |
| `tests/` | Contém os testes automatizados. |

## Frontend

### Tecnologias utilizadas

O frontend do sistema foi desenvolvido utilizando tecnologias web:

| Tecnologia | Função no projeto |
| --- | --- |
| `HTML5` | Estruturação das páginas, formulários, tabelas e elementos da interface. |
| `CSS3` | Estilização das páginas, cores, posicionamento dos elementos e responsividade. |
| `JavaScript` | Implementação das funcionalidades, validações, interações e comunicação com a API. |

Não foram utilizados frameworks como React, Angular ou Vue.js no desenvolvimento desta parte do frontend.

### Funcionalidades implementadas

O frontend administrativo possui as seguintes telas:

| Tela | Funcionalidades |
| --- | --- |
| Login | Autenticação do proprietário por e-mail e senha, com integração à API. |
| Tela inicial | Página principal após o login, com navegação entre as funcionalidades do sistema e opção de sair. |
| Gerenciamento de serviços | Consulta, cadastro, edição, ativação e inativação de serviços. |
| Cadastro | Tela pública para cadastrar um novo estabelecimento (CPF ou CNPJ, e-mail, senha e identificador), acessada por um link na tela de login. |
| Agendamentos | Consulta dos agendamentos do estabelecimento e cancelamento, utilizando os status `agendado` e `cancelado`. |
| Estabelecimento | Consulta das informações do negócio, alteração dos dados e do horário de funcionamento, envio, troca e remoção da imagem e troca da senha da conta. |

Também existe uma tela pública, voltada ao cliente final e que não exige login:

| Tela | Funcionalidades |
| --- | --- |
| Agendamento do cliente | Acessada pelo link do estabelecimento (`agendar.html?e=identificador`). Permite consultar os serviços disponíveis, escolher um horário livre e agendar informando apenas nome e telefone. |

### Integração com a API

A comunicação entre o frontend e o backend é realizada por meio de requisições HTTP utilizando JavaScript (`fetch`).

As informações são enviadas e recebidas no formato JSON. Nas funcionalidades que exigem autenticação, o frontend utiliza o token JWT retornado pela API, armazenado no `sessionStorage`, para realizar as requisições protegidas.

As principais operações implementadas no gerenciamento de serviços são:

- `GET /servicos`: consulta os serviços cadastrados.
- `POST /servicos`: cadastra um novo serviço.
- `PATCH /servicos/{id_servico}`: atualiza os dados e o status de um serviço.

As principais operações implementadas nas demais telas são:

- `POST /estabelecimentos`: cadastra um novo estabelecimento (tela de cadastro).
- `GET /estabelecimentos/me`: consulta os dados do próprio estabelecimento.
- `PATCH /estabelecimentos/me`: atualiza os dados do estabelecimento.
- `GET /horario-funcionamento` e `PUT /horario-funcionamento`: consultam e configuram o horário de funcionamento.
- `POST /estabelecimentos/me/imagem` e `DELETE /estabelecimentos/me/imagem`: enviam, substituem e removem a imagem.
- `PATCH /auth/senha`: troca a senha da conta.
- `GET /agendamentos` e `PATCH /agendamentos/{id}`: consultam e cancelam agendamentos.
- `GET /estabelecimentos/{identificador}` e `GET /estabelecimentos/{identificador}/servicos`: rotas públicas usadas pela tela de agendamento do cliente.

### Organização do frontend

| Pasta / arquivo | Função |
| --- | --- |
| `frontend/agendamentos.html` | Tela de consulta e cancelamento de agendamentos. |
| `frontend/agendar.html` | Página pública para o cliente agendar um horário. |
| `frontend/cadastro.html` | Página pública de cadastro de estabelecimento. |
| `frontend/estabelecimento.html` | Tela de informações, horário, imagem e senha do estabelecimento. |
| `frontend/index.html` | Página de login. |
| `frontend/inicio.html` | Tela inicial do sistema. |
| `frontend/servicos.html` | Tela de gerenciamento de serviços. |
| `frontend/css/` | Arquivos responsáveis pela estilização das páginas. |
| `frontend/js/config.js` | Configuração do endereço-base da API. |
| `frontend/js/` | Arquivos JavaScript responsáveis pelas funcionalidades e integração com a API. |

### Como executar o frontend

Com o backend já iniciado, abra um novo terminal na raiz do projeto e execute:

```bash
cd frontend
python -m http.server 5500
```

O servidor disponibilizará os arquivos do frontend no endereço:

http://127.0.0.1:5500

Para acessar o sistema, abra esse endereço no navegador.

Para testar a tela pública do cliente, use o identificador do estabelecimento no link, por exemplo:

http://127.0.0.1:5500/agendar.html?e=identificador-do-estabelecimento

**Importante:** o frontend e o backend utilizam servidores independentes. Portanto, os dois precisam estar em execução para que as funcionalidades integradas à API funcionem corretamente.

## Testes automatizados

Os testes foram escritos com o pytest e verificam, de forma geral:

- Banco de dados: conexão com SQLite, criação de tabelas, campos, restrições e relacionamentos.
- Estabelecimentos: validação dos dados, cadastro, campos únicos, consulta e atualização.
- Autenticação: login, tokens e proteção das rotas que exigem acesso do proprietário.
- Serviços: cadastro, consulta, atualização e verificação de que cada proprietário acessa somente os próprios serviços.
- Horários de funcionamento: configuração de dias, horários e intervalos, incluindo situações inválidas.
- Agendamentos: disponibilidade, regras de horários, prevenção de conflitos, consultas e cancelamentos.
- Imagens: formatos permitidos, limite de 2 MiB, envio, substituição e remoção de arquivos.

Os testes de banco utilizam um SQLite temporário, sem alterar os dados da aplicação. Os testes de imagens também usam diretórios temporários.

Além das funções e regras de negócio, existem testes para os endpoints da API.
