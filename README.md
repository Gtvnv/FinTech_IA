<div align="center">

# 💰 Planej.ai

### Educador Financeiro Inteligente

Transforme renda, gastos e um objetivo em um diagnóstico financeiro personalizado, com sugestões práticas, ideias de renda extra e um plano de ação, gerados pelo Google Gemini.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?logo=googlegemini&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-113_testes-6E9F18?logo=vitest&logoColor=white)

[Sobre](#-sobre) · [Funcionalidades](#-funcionalidades) · [Como executar](#-como-executar) · [Testando o fluxo](#-testando-o-fluxo-principal) · [Estrutura](#-estrutura-de-pastas)

</div>

---

## 📖 Sobre

O **Planej.ai** é uma aplicação web de página única (SPA), somente front-end, sem servidor próprio e sem banco de dados remoto. Você preenche um formulário em 3 etapas (renda, gastos e objetivo) e recebe um diagnóstico em quatro cartões. O conteúdo é educativo e não recomenda produtos de investimento específicos.

Os dados ficam no `localStorage` do próprio navegador.

## ✨ Funcionalidades

| Recurso | Descrição |
| --- | --- |
| 📝 **Formulário em 3 etapas** | Renda, gastos e objetivo, com barra de progresso, rascunho automático e máscara de moeda em Real (BRL). |
| 🤖 **Diagnóstico com IA** | Resumo, sugestões práticas, ideias de renda extra e plano de ação, gerados pelo Gemini. |
| 💬 **Chat com o Educador** | Converse sobre a sua simulação; a conversa fica salva no navegador. |
| 🕘 **Histórico de simulações** | Reabra ou exclua simulações anteriores (até 50 salvas). |
| ⏳ **Loading e erros tratados** | Skeletons durante a geração e uma mensagem própria para cada tipo de falha, com "Tentar novamente". |
| 🌗 **Tema claro e escuro** | Segue a preferência do sistema e lembra a sua escolha. |
| ♿ **Acessível** | Rótulos associados, foco visível, região `aria-live` e contraste mínimo de 4,5:1. |

## 📸 Prints

> Adicione as capturas em `docs/prints/` com os nomes abaixo. Enquanto os arquivos não existirem, as imagens não aparecem.

| Tela inicial | Resultado |
| :---: | :---: |
| ![Tela inicial com o formulário de simulação](docs/prints/tela-inicial.png) | ![Resultado com os quatro cartões do diagnóstico](docs/prints/resultado.png) |

| Histórico | Chat |
| :---: | :---: |
| ![Histórico de simulações salvas](docs/prints/historico.png) | ![Chat com o Educador Financeiro](docs/prints/chat.png) |

| Tema escuro |
| :---: |
| ![Aplicação no tema escuro](docs/prints/tema-escuro.png) |

## 🧰 Tecnologias

- ⚛️ **React 19** e **TypeScript**
- ⚡ **Vite**
- 🎨 **Tailwind CSS 4** (`@tailwindcss/vite`)
- 🧭 **react-router-dom 7**
- 🖼️ **lucide-react** (ícones) e **react-loading-skeleton**
- 🔤 **@fontsource/inter** (fonte auto-hospedada)
- 🧠 **API do Google Gemini**
- 🧪 **Vitest**, **Testing Library** e **fast-check** (testes por exemplo e por propriedades)
- 🧹 **ESLint** e **Prettier**

## 🚀 Como executar

### Pré-requisitos

- **Node.js 20.19.0 ou superior** (na linha 22, use 22.13.0 ou superior), versão mínima exigida pelas dependências como o Vite.
- **npm** (já incluído no Node.js).
- Uma **chave de API do Gemini** (passo 3).

### Passo a passo

**1. Clone e instale as dependências**

```bash
git clone https://github.com/Gtvnv/FinTech_IA.git
cd FinTech_IA
npm install
```

**2. Crie o arquivo `.env`**

```bash
# Linux, macOS ou Git Bash
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

**3. Obtenha a chave do Gemini**

1. Acesse <https://aistudio.google.com/apikey> e entre com sua conta Google.
2. Crie uma chave de API e copie o valor.
3. Cole em `VITE_GEMINI_API_KEY` no `.env`. Opcionalmente, informe o modelo em `VITE_GEMINI_MODEL`; vazio usa o modelo padrão do código.

```env
VITE_GEMINI_API_KEY=cole_sua_chave_aqui
VITE_GEMINI_MODEL=
```

> [!WARNING]
> Nunca versione o `.env`. O `.gitignore` já ignora `.env` e `.env.*` (exceto `.env.example`). Não coloque chaves reais em código, no `.env.example` nem em capturas de tela.

**4. Rode em desenvolvimento**

```bash
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`).

**5. Gere a versão de produção**

```bash
npm run build
npm run preview
```

### Scripts disponíveis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` | Executa o ESLint |
| `npm run format` | Formata o código com Prettier |
| `npm test` | Executa os testes uma vez |

### 🔐 Segurança da chave

Como não há backend, a chave `VITE_*` é incorporada ao JavaScript enviado ao navegador e **fica visível** para quem inspecionar o site. Em ambientes públicos, no console da chave:

- restrinja por domínio de origem (HTTP referrer);
- restrinja à API habilitada (Generative Language API);
- defina uma cota máxima de uso.

Para produção com dados sensíveis, o ideal é mediar as chamadas por um backend. Isso está fora do escopo deste projeto.

## 🧪 Testando o fluxo principal

Confirme que o `.env` está configurado e que `npm run dev` está rodando.

| # | Ação | Resultado esperado |
| :-: | --- | --- |
| 1 | Abra a rota `/`. | O formulário aparece na etapa 1 (renda), com "Etapa 1 de 3" e 0%. |
| 2 | Digite a renda (por exemplo `500000` vira `R$ 5.000,00`) e clique em **Avançar**. | Etapa 2, barra em 33%. Com o campo zerado, aparece erro e a etapa não avança. |
| 3 | Informe gastos fixos e variáveis e clique em **Avançar**. | Etapa 3, barra em 67%. |
| 4 | Escolha o tipo do objetivo, descreva-o, informe valor-alvo e prazo (1 a 600 meses) e clique em **Concluir**. | Navega para `/resultado/:id` e mostra skeletons com a mensagem de geração. |
| 5 | Aguarde a resposta. | Resumo da simulação e quatro cartões: resumo, sugestões, renda extra e plano de ação. Em caso de erro, mensagem específica e **Tentar novamente**. |
| 6 | No chat, pergunte algo (por exemplo "Como chego mais rápido ao meu objetivo?") e clique em **Enviar**. | A pergunta aparece, o botão fica desabilitado e a resposta é adicionada. Ao recarregar, a conversa continua. |
| 7 | Clique em **Histórico**. | A simulação criada aparece na lista. |
| 8 | Exclua a simulação. | O item some; com a lista vazia, aparece o estado vazio. A URL antiga mostra "simulação não encontrada". |

## 🗂️ Estrutura de pastas

```text
FinTech_IA/
├── .kiro/          # especificações do projeto (requisitos, design e tarefas)
├── docs/prints/    # capturas de tela usadas neste README
└── src/
    ├── components/
    │   ├── features/   # formulário, diagnóstico e chat
    │   ├── layout/     # layout raiz, cabeçalho, tema e tratamento de erros
    │   └── shared/     # Button, Input, Divider, Header e PageHero
    ├── context/        # contexto do tema
    ├── data/           # tipos e limites da aplicação
    ├── hooks/          # formulário, diagnóstico, chat e status de conexão
    ├── pages/          # formulário, resultado, histórico e não encontrada
    ├── services/       # Gemini, construção do prompt e localStorage
    ├── styles/         # estilos globais e temas claro e escuro
    ├── test/           # configuração dos testes
    └── utils/          # máscara de moeda, validação, progresso, data e truncamento
```

## 🎓 Aprendizados

- Em aplicações somente front-end, qualquer chave `VITE_*` vai para o navegador. Restringir a chave no provedor importa tanto quanto manter o `.env` fora do repositório.
- Isolar a montagem do prompt em uma função pura, sem React e sem rede, torna a saída testável e determinística.
- Validar a resposta da IA contra um formato esperado evita exibir diagnósticos incompletos e permite uma mensagem para cada erro.
- Chamadas assíncronas em React pedem cuidado com `StrictMode`, cancelamento ao sair da página e requisições duplicadas.
- Tratar o `localStorage` como fonte não confiável (JSON inválido, cota excedida, indisponibilidade) evita que um dado corrompido derrube a aplicação.
- Testes por propriedades (ida e volta da máscara de moeda e da persistência) acham casos de borda que testes por exemplo não cobrem.

---

<div align="center">

Feito com ☕ e TypeScript · O conteúdo gerado é educativo e não substitui orientação financeira profissional.

</div>