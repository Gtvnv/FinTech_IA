# Planej.ai

Educador Financeiro Inteligente: uma aplicação web que transforma renda, gastos e um objetivo financeiro em um diagnóstico com sugestões práticas, ideias de renda extra e um plano de ação.

## O que o projeto faz

O Planej.ai é uma aplicação de página única (SPA), somente front-end, sem servidor próprio e sem banco de dados remoto. A pessoa usuária preenche um formulário em 3 etapas (renda, gastos e objetivo financeiro), com valores em Real (BRL) formatados enquanto digita.

Ao concluir, a aplicação salva a simulação no `localStorage` do navegador e envia um prompt estruturado à API do Google Gemini. O resultado é exibido em quatro cartões: resumo, sugestões práticas, ideias de renda extra e plano de ação. O conteúdo tem caráter educativo e não recomenda produtos de investimento específicos.

Também há tema claro e escuro, histórico de simulações e um chat com o Educador Financeiro.

## Como executar

### Pré-requisitos

- Node.js 20.19.0 ou superior (na linha 22, use 22.13.0 ou superior). Essa é a versão mínima exigida pelas dependências instaladas, como Vite e o plugin do React.
- npm (já incluído no Node.js).
- Uma chave de API do Gemini (veja o passo 3).

### Passo a passo

1. Instale as dependências na raiz do projeto:

   ```bash
   npm install
   ```

2. Crie o arquivo `.env` a partir do modelo `.env.example`:

   ```bash
   # Linux, macOS ou Git Bash
   cp .env.example .env

   # Windows (PowerShell)
   Copy-Item .env.example .env
   ```

3. Obtenha a chave do Gemini no Google AI Studio:
   1. Acesse <https://aistudio.google.com/apikey> e entre com sua conta Google.
   2. Escolha a opção de criar uma chave de API e copie o valor gerado.
   3. Abra o `.env` e cole a chave em `VITE_GEMINI_API_KEY`. Opcionalmente, informe em `VITE_GEMINI_MODEL` o nome do modelo; se ficar vazio, o modelo padrão do código é usado.

   ```env
   VITE_GEMINI_API_KEY=cole_sua_chave_aqui
   VITE_GEMINI_MODEL=
   ```

   > Nunca versione o `.env`. O `.gitignore` já ignora `.env` e `.env.*` (exceto `.env.example`). Não coloque chaves reais no `.env.example`, em código ou em capturas de tela.

4. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

   Abra o endereço exibido no terminal (normalmente `http://localhost:5173`).

5. Gere a versão de produção:

   ```bash
   npm run build
   ```

   Os arquivos são gerados em `dist/`. Para visualizar o resultado localmente, use `npm run preview`.

Outros scripts: `npm run lint`, `npm run format` e `npm test`.

### Aviso de segurança sobre a chave

Como a aplicação não tem backend, a chave `VITE_*` é incorporada ao pacote JavaScript enviado ao navegador e **fica visível** para quem inspecionar o site. Para ambientes públicos, no console da chave:

- restrinja a chave por domínio de origem (HTTP referrer);
- restrinja a chave à API habilitada (Generative Language API);
- defina uma cota máxima de uso.

Para uso em produção com dados sensíveis, o ideal é mediar as chamadas por um backend. Isso está fora do escopo deste projeto.

## Tecnologias

- React 19 e TypeScript
- Vite
- Tailwind CSS 4 (com `@tailwindcss/vite`)
- react-router-dom 7
- lucide-react (ícones)
- react-loading-skeleton (estados de carregamento)
- @fontsource/inter (fonte auto-hospedada)
- API do Google Gemini (geração do diagnóstico e do chat)
- ESLint e Prettier
- Vitest, Testing Library e fast-check (testes)

## Melhoria implementada

- **Histórico de simulações:** a página `/historico` lista as simulações salvas no navegador, permite reabrir cada uma e excluir as que não interessam mais.
- **Chat_Educador:** na página de resultado, a pessoa usuária conversa com o Educador Financeiro sobre a própria simulação. A conversa é enviada ao Gemini com o contexto da simulação e o histórico do chat fica salvo no navegador.
- **Experiência de loading e erro:** enquanto o diagnóstico é gerado, a tela mostra skeletons com o formato dos cartões e uma mensagem de status acessível para leitores de tela. Cada tipo de falha (chave ausente, conexão, limite de uso, chave inválida, indisponibilidade, tempo esgotado e resposta inválida) tem mensagem própria e o botão "Tentar novamente". Chamadas duplicadas para a mesma simulação são evitadas e a requisição é cancelada ao sair da página.

## Como testar o fluxo principal

Antes de começar, confirme que o `.env` está configurado e que `npm run dev` está em execução.

1. Abra a aplicação na rota `/`. **Esperado:** o formulário aparece na etapa 1 (renda), com a barra de progresso em "Etapa 1 de 3" e 0%.
2. Preencha a renda mensal (por exemplo, digite `500000` para ver `R$ 5.000,00`) e clique em "Avançar". **Esperado:** a etapa 2 é exibida e a barra mostra 33%. Se deixar o campo zerado, uma mensagem de erro aparece junto ao campo e a etapa não avança.
3. Informe gastos fixos e variáveis e clique em "Avançar". **Esperado:** a etapa 3 é exibida e a barra mostra 67%.
4. Escolha o tipo do objetivo, descreva-o, informe o valor-alvo e o prazo em meses (de 1 a 600) e clique em "Concluir". **Esperado:** a aplicação navega para `/resultado/:id` e exibe skeletons com a mensagem de que o diagnóstico está sendo gerado.
5. Aguarde a resposta. **Esperado:** o resumo da simulação (renda, gastos, saldo mensal, objetivo, valor-alvo e prazo) e quatro cartões aparecem: resumo, sugestões práticas, ideias de renda extra e plano de ação. Se ocorrer erro, uma mensagem específica é exibida com o botão "Tentar novamente".
6. No chat, escreva uma pergunta sobre a simulação (por exemplo, "Como chego mais rápido ao meu objetivo?") e clique em "Enviar". **Esperado:** a mensagem aparece na conversa, o botão fica desabilitado durante o envio e a resposta do Educador Financeiro é adicionada. Ao recarregar a página, a conversa continua visível.
7. Clique em "Histórico". **Esperado:** a simulação criada aparece na lista.
8. Exclua a simulação pelo histórico. **Esperado:** o item some da lista e, se a lista ficar vazia, uma mensagem de estado vazio é exibida. Acessar a URL antiga de `/resultado/:id` mostra que a simulação não foi encontrada.

## Aprendizados

- Em aplicações somente front-end, qualquer chave `VITE_*` vai para o pacote do navegador. Por isso, a restrição da chave no console do provedor é tão importante quanto manter o `.env` fora do repositório.
- Isolar a montagem do prompt em uma função pura, sem React e sem rede, facilita testar a saída de forma determinística.
- Validar a resposta da IA contra um formato esperado (JSON com campos e tamanhos definidos) evita exibir diagnósticos incompletos e permite tratar cada erro com uma mensagem própria.
- Chamadas assíncronas em React exigem cuidado com o `StrictMode`, o cancelamento ao sair da página e a prevenção de requisições duplicadas.
- Tratar o `localStorage` como fonte não confiável (JSON inválido, cota excedida, indisponibilidade) evita que um dado corrompido derrube a aplicação.
- Testes baseados em propriedades (como as de ida e volta da máscara de moeda e da persistência) encontram casos de borda que testes por exemplo não cobrem.

## Prints

Adicione as capturas de tela em `docs/prints/` com os nomes abaixo. Enquanto os arquivos não existirem, as imagens não serão exibidas.

![Tela inicial com o formulário de simulação na etapa de renda](docs/prints/tela-inicial.png)

![Página de resultado com o resumo da simulação e os quatro cartões do diagnóstico](docs/prints/resultado.png)

![Página de histórico com a lista de simulações salvas](docs/prints/historico.png)

![Chat com o Educador Financeiro sobre a simulação](docs/prints/chat.png)

![Aplicação exibida no tema escuro](docs/prints/tema-escuro.png)

## Estrutura de pastas

Pastas de primeiro nível:

- `.kiro/`: especificações e configurações do ambiente de desenvolvimento assistido.
- `dist/`: saída gerada por `npm run build` (não versionada).
- `docs/`: documentação do projeto; `docs/prints/` guarda as capturas de tela do README.
- `node_modules/`: dependências instaladas pelo npm (não versionada).
- `src/`: código-fonte da aplicação.

Dentro de `src/`:

- `components/features/`: componentes ligados a funcionalidades específicas (formulário, diagnóstico, histórico, chat).
- `components/layout/`: layout raiz com cabeçalho, navegação e controle de tema.
- `components/shared/`: componentes reutilizáveis, como Button, Input, Divider, Header e PageHero.
- `context/`: contextos React, como o do tema.
- `data/`: dados estáticos e constantes da aplicação.
- `hooks/`: hooks personalizados.
- `pages/`: páginas associadas às rotas (formulário, resultado, histórico e "não encontrada").
- `services/`: integração com o Gemini (incluindo construção do prompt e leitura da resposta) e acesso ao `localStorage`.
- `styles/`: estilos globais e variáveis CSS dos temas claro e escuro.
- `test/`: configuração e utilitários compartilhados dos testes.
- `utils/`: funções puras, como máscara de moeda, validação, progresso, truncamento de texto e formatação de data.
