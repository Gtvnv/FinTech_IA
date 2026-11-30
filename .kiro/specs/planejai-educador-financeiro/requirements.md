# Requirements Document

## Introduction

O Planej.ai é um Educador Financeiro Inteligente: uma aplicação web de página única (SPA), somente front-end e sem backend, construída com React 19, TypeScript, Vite, Tailwind CSS 4 e react-router-dom 7. A pessoa usuária preenche um formulário em etapas com renda, gastos e um objetivo financeiro (por exemplo, uma viagem ou a compra de um bem). Os dados ficam no localStorage do navegador. Uma página de resultado envia um prompt estruturado à API do Google Gemini e exibe um diagnóstico com sugestões práticas, ideias de renda extra e um plano de ação.

Além do fluxo base, o escopo inclui três evoluções: (1) histórico de simulações com reabertura e exclusão, (2) chat com o Educador Financeiro sobre a simulação, com histórico persistido, e (3) experiência aprimorada de loading e erro. O projeto também entrega um README completo em português.

O projeto é criado do zero na raiz do workspace. A estrutura de pastas segue como referência o repositório público planejai (components/features, components/layout, components/shared, context, data, hooks, pages, services, styles, utils).

## Glossary

- **Planejai**: A aplicação web front-end descrita neste documento.
- **Formulario_Simulacao**: Formulário multi-step que coleta renda, gastos e objetivo financeiro.
- **Etapa**: Cada passo do Formulario_Simulacao.
- **Barra_Progresso**: Componente visual que indica a Etapa atual e o total de Etapas.
- **Simulacao**: Conjunto de dados preenchidos (renda, gastos, objetivo) com identificador único, data de criação e, quando disponível, o Diagnostico.
- **Armazenamento_Local**: Camada de persistência sobre o localStorage do navegador.
- **Servico_IA**: Módulo que realiza a chamada HTTP à API do Google Gemini.
- **Gemini**: API de IA generativa do Google usada para gerar o Diagnostico e as respostas do Chat.
- **Construtor_Prompt**: Módulo que monta o prompt estruturado a partir de uma Simulacao.
- **Diagnostico**: Resposta estruturada da IA contendo resumo da situação, sugestões práticas, ideias de renda extra e plano de ação.
- **Pagina_Resultado**: Página que exibe o Diagnostico de uma Simulacao.
- **Pagina_Historico**: Página que lista as Simulacoes salvas.
- **Chat_Educador**: Interface de conversa com o Educador Financeiro sobre uma Simulacao.
- **Mensagem_Chat**: Item do Chat_Educador com papel (pessoa usuária ou Educador Financeiro), texto e data.
- **Gerenciador_Tema**: Módulo responsável pelo tema claro/escuro.
- **Mascara_Moeda**: Função e comportamento de entrada que formatam valores em Real brasileiro (BRL).
- **Skeleton**: Placeholder visual exibido durante o carregamento, usando react-loading-skeleton.
- **Chave_API**: Chave de acesso ao Gemini, lida da variável de ambiente VITE_GEMINI_API_KEY.
- **Roteador**: Configuração de rotas com react-router-dom.
- **README**: Arquivo README.md na raiz do projeto, em português.

## Requirements

### Requirement 1: Estrutura e configuração do projeto

**User Story:** Como desenvolvedor, quero um projeto configurado com a stack definida e uma estrutura de pastas organizada, para que eu consiga evoluir e manter a aplicação com facilidade.

#### Acceptance Criteria

1. THE Planejai SHALL declarar no arquivo de dependências do projeto, na raiz do workspace, as dependências React na versão major 19, react-router-dom na versão major 7, Tailwind CSS na versão major 4 com o plugin @tailwindcss/vite, Vite, TypeScript, lucide-react, react-loading-skeleton e @fontsource/inter.
2. WHEN o comando `npm install` é executado na raiz do projeto com acesso ao registro npm, THE Planejai SHALL instalar todas as dependências declaradas e terminar com código de saída 0.
3. THE Planejai SHALL incluir ESLint e Prettier como dependências de desenvolvimento, com os scripts npm `lint` e `format`.
4. WHEN o comando `npm run lint` é executado em código-fonte sem violações das regras configuradas, THE Planejai SHALL terminar com código de saída 0.
5. WHEN o comando `npm run format` é executado, THE Planejai SHALL aplicar a formatação do Prettier aos arquivos do código-fonte e terminar com código de saída 0.
6. THE Planejai SHALL organizar o código-fonte nos diretórios `src/components/features`, `src/components/layout`, `src/components/shared`, `src/context`, `src/data`, `src/hooks`, `src/pages`, `src/services`, `src/styles` e `src/utils`.
7. THE Planejai SHALL fornecer os scripts npm `dev`, `build` e `preview`.
8. WHEN o comando `npm run build` é executado, THE Planejai SHALL concluir a compilação TypeScript e o empacotamento com código de saída 0, sem erros de compilação e sem erros de empacotamento.
9. IF o comando `npm run build` encontra um erro de tipo TypeScript, THEN THE Planejai SHALL terminar com código de saída diferente de 0 e exibir no terminal o arquivo e a linha do erro.
10. THE Planejai SHALL funcionar integralmente no navegador, sem servidor próprio e sem banco de dados remoto, de modo que, após o carregamento inicial dos arquivos estáticos, nenhuma funcionalidade dependa de requisição a servidor da própria aplicação.
11. THE Planejai SHALL usar a fonte Inter auto-hospedada via @fontsource/inter, servida a partir dos arquivos empacotados pela aplicação e sem requisição a domínios externos de fontes.

### Requirement 2: Roteamento

**User Story:** Como pessoa usuária, quero navegar entre as páginas por URLs, para que eu consiga acessar e compartilhar cada tela diretamente.

#### Acceptance Criteria

1. WHEN a pessoa usuária acessa a rota `/`, THE Roteador SHALL renderizar a página do Formulario_Simulacao dentro do layout raiz.
2. WHEN a pessoa usuária acessa a rota `/resultado/:id` com um identificador que corresponde a uma Simulacao salva, THE Roteador SHALL renderizar a Pagina_Resultado dessa Simulacao dentro do layout raiz.
3. WHEN a pessoa usuária acessa a rota `/historico`, THE Roteador SHALL renderizar a Pagina_Historico dentro do layout raiz.
4. THE Roteador SHALL renderizar todas as páginas dentro de um layout raiz que contém o cabeçalho com um link para `/`, um link para `/historico` e o controle de tema, visíveis em 100% das rotas, incluindo a página "não encontrada".
5. WHEN a pessoa usuária ativa um link de navegação do cabeçalho, THE Roteador SHALL exibir a página de destino sem recarregar a página completa do navegador e atualizar a URL exibida para a rota de destino.
6. WHEN a pessoa usuária acessa diretamente (digitando a URL ou recarregando o navegador) uma das rotas `/`, `/resultado/:id` ou `/historico`, THE Roteador SHALL renderizar a página correspondente à rota sem exigir navegação prévia por outra página.
7. IF a pessoa usuária acessa uma rota que não corresponde a `/`, `/resultado/:id` nem `/historico`, THEN THE Roteador SHALL exibir, dentro do layout raiz, uma página "não encontrada" com um link para a rota `/`.
8. IF a rota `/resultado/:id` recebe um identificador vazio, ou que não corresponde a nenhuma Simulacao salva, THEN THE Pagina_Resultado SHALL exibir uma mensagem informando que a simulação não foi encontrada e um link para a rota `/`, sem exibir dados de nenhuma Simulacao e sem alterar as Simulacoes salvas.

### Requirement 3: Tema claro e escuro

**User Story:** Como pessoa usuária, quero alternar entre tema claro e escuro, para que eu use a aplicação com conforto visual.

#### Acceptance Criteria

1. THE Gerenciador_Tema SHALL oferecer exatamente dois temas, claro e escuro, definidos por variáveis CSS em `src/styles/theme.css`.
2. WHEN a pessoa usuária aciona o controle de tema no cabeçalho, THE Gerenciador_Tema SHALL alternar do tema ativo para o outro tema e aplicar o novo tema a todas as telas visíveis em até 100 ms, sem recarregar a página.
3. WHEN a pessoa usuária altera o tema, THE Gerenciador_Tema SHALL salvar a escolha ("claro" ou "escuro") no Armazenamento_Local, substituindo qualquer valor salvo anteriormente.
4. WHEN a aplicação é carregada e existe no Armazenamento_Local uma escolha de tema salva com valor válido ("claro" ou "escuro"), THE Gerenciador_Tema SHALL aplicar o tema salvo antes da primeira renderização visível, sem exibir o tema oposto.
5. WHEN a aplicação é carregada e não existe escolha de tema salva, THE Gerenciador_Tema SHALL aplicar o tema escuro se `prefers-color-scheme` do sistema operacional for `dark`, e o tema claro se for `light` ou não estiver definido.
6. THE Planejai SHALL manter contraste mínimo de 4.5:1 entre texto e fundo, medido conforme a fórmula de razão de contraste do WCAG 2.1, em todos os textos de ambos os temas.
7. IF o Armazenamento_Local estiver indisponível, ou o valor salvo para o tema for diferente de "claro" e "escuro", THEN THE Gerenciador_Tema SHALL aplicar o tema definido pela preferência `prefers-color-scheme` do sistema operacional, manter a alternância funcional durante a sessão atual e não exibir mensagem de erro à pessoa usuária.

### Requirement 4: Componentes reutilizáveis

**User Story:** Como desenvolvedor, quero componentes compartilhados e tipados, para que a interface seja consistente e o código não se repita.

#### Acceptance Criteria

1. THE Planejai SHALL fornecer em `src/components/shared` os componentes reutilizáveis Button, Input, Divider, Header e PageHero, cada um exportado por nome e importável por qualquer página do Planejai.
2. THE Button SHALL aceitar exatamente as variantes primária, secundária e perigo, sendo primária a variante aplicada quando nenhuma variante for informada, e cada variante SHALL ter aparência visual distinta das demais.
3. WHILE o Button estiver no estado desabilitado, THE Button SHALL ignorar cliques e Enter/Espaço, SHALL ser ignorado na ordem de tabulação, e SHALL indicar o estado desabilitado ao leitor de tela por meio do atributo nativo `disabled`.
4. THE Input SHALL aceitar rótulo, mensagem de erro opcional e todos os atributos nativos de campo de texto, e SHALL associar o rótulo ao campo por meio de `htmlFor` e `id`, de modo que clicar no rótulo coloque o foco no campo.
5. WHEN uma mensagem de erro for informada ao Input, THE Input SHALL exibir a mensagem imediatamente abaixo do campo, SHALL marcar o campo com `aria-invalid="true"` e SHALL associar a mensagem ao campo por meio de `aria-describedby`.
6. IF um Input for renderizado sem `id` informado, THEN THE Input SHALL gerar um `id` único dentro da página para associar rótulo e campo, sem duplicar `id` entre instâncias.
7. THE Planejai SHALL definir tipos TypeScript explícitos para as propriedades de todos os componentes de `src/components/shared`, sem uso do tipo `any`, de modo que a compilação TypeScript conclua com 0 erros de tipo.
8. THE Planejai SHALL permitir que todos os elementos interativos dos componentes compartilhados sejam alcançados e acionados apenas pelo teclado (Tab, Shift+Tab, Enter e Espaço), seguindo a ordem visual da página.
9. WHILE um elemento interativo dos componentes compartilhados estiver com foco pelo teclado, THE Planejai SHALL exibir um indicador de foco visível com contorno de no mínimo 2 px e contraste de no mínimo 3:1 contra o fundo adjacente.

### Requirement 5: Formulário multi-step

**User Story:** Como pessoa usuária, quero preencher meus dados financeiros em etapas, para que o preenchimento seja simples e guiado.

#### Acceptance Criteria

1. THE Formulario_Simulacao SHALL organizar a coleta em 3 Etapas, nesta ordem: renda, gastos e objetivo financeiro.
2. THE Barra_Progresso SHALL exibir o número da Etapa atual, o total de 3 Etapas e a porcentagem concluída, calculada como (número de Etapas já concluídas ÷ 3) × 100 e arredondada para o inteiro mais próximo (0% na primeira Etapa, 33% na segunda, 67% na terceira).
3. WHEN a pessoa usuária aciona "Próximo" e todos os campos da Etapa atual são válidos, THE Formulario_Simulacao SHALL avançar para a Etapa seguinte.
4. WHEN a pessoa usuária aciona "Voltar" a partir da segunda ou da terceira Etapa, THE Formulario_Simulacao SHALL retornar à Etapa anterior preservando os valores já preenchidos em todas as Etapas.
5. IF a pessoa usuária aciona "Próximo" com um campo obrigatório vazio ou inválido, THEN THE Formulario_Simulacao SHALL permanecer na Etapa atual, exibir uma mensagem de erro indicando o motivo junto a cada campo vazio ou inválido e preservar os valores já informados.
6. THE Formulario_Simulacao SHALL coletar na Etapa de renda o valor da renda mensal líquida em BRL, como número maior que 0 e menor ou igual a 999.999.999,99, com no máximo 2 casas decimais.
7. THE Formulario_Simulacao SHALL coletar na Etapa de gastos os valores mensais de gastos fixos e gastos variáveis em BRL, cada um como número entre 0 e 999.999.999,99, com no máximo 2 casas decimais.
8. THE Formulario_Simulacao SHALL coletar na Etapa de objetivo financeiro o tipo do objetivo (viagem, compra de bem ou outro), a descrição do objetivo com 1 a 200 caracteres, o valor-alvo em BRL maior que 0 e menor ou igual a 999.999.999,99, com no máximo 2 casas decimais, e o prazo em meses.
9. IF o valor do prazo em meses não é um número inteiro entre 1 e 600, THEN THE Formulario_Simulacao SHALL exibir uma mensagem de erro de prazo inválido junto ao campo e impedir o avanço da Etapa.
10. IF o valor da renda mensal é menor ou igual a zero, THEN THE Formulario_Simulacao SHALL exibir uma mensagem de erro de renda inválida junto ao campo e impedir o avanço da Etapa.
11. WHEN a pessoa usuária conclui a última Etapa com todos os campos válidos, THE Formulario_Simulacao SHALL criar uma Simulacao, salvá-la no Armazenamento_Local e navegar para `/resultado/:id` dessa Simulacao.
12. IF o salvamento da Simulacao no Armazenamento_Local falha, THEN THE Formulario_Simulacao SHALL permanecer na última Etapa, exibir uma mensagem de erro indicando falha ao salvar, preservar os valores informados e manter o rascunho.
13. WHILE a pessoa usuária preenche o Formulario_Simulacao, THE Armazenamento_Local SHALL manter um rascunho com os valores informados e a Etapa atual, atualizado em até 1 segundo após cada alteração de campo ou mudança de Etapa.
14. WHEN a página do Formulario_Simulacao é aberta e existe um rascunho salvo, THE Formulario_Simulacao SHALL restaurar os valores e a Etapa do rascunho.
15. WHEN uma Simulacao é criada e salva com sucesso a partir do Formulario_Simulacao, THE Armazenamento_Local SHALL remover o rascunho.

### Requirement 6: Máscara de moeda

**User Story:** Como pessoa usuária, quero que os valores em dinheiro sejam formatados enquanto digito, para que eu informe os valores sem erros.

#### Acceptance Criteria

1. WHEN a pessoa usuária digita em um campo monetário, THE Mascara_Moeda SHALL exibir o valor no formato BRL com prefixo `R$ `, ponto como separador de milhar, vírgula decimal e exatamente duas casas decimais (exemplo: `R$ 1.234,56`), atualizando a exibição a cada caractere digitado.
2. WHEN a pessoa usuária digita apenas dígitos, THE Mascara_Moeda SHALL interpretar os dígitos como centavos (exemplos: digitar `1` exibe `R$ 0,01`; digitar `123456` exibe `R$ 1.234,56`).
3. WHEN a pessoa usuária digita caracteres não numéricos em um campo monetário, THE Mascara_Moeda SHALL descartar esses caracteres e preservar o valor exibido anteriormente.
4. THE Mascara_Moeda SHALL converter o texto formatado em um número com duas casas decimais e converter um número em texto formatado.
5. FOR ALL números `n` não negativos com no máximo duas casas decimais e abaixo de 1.000.000.000.000, converter `n` em texto formatado e depois converter esse texto em número SHALL produzir `n` (propriedade de ida e volta).
6. WHEN um campo monetário está vazio e perde o foco, THE Mascara_Moeda SHALL exibir o valor `R$ 0,00`.
7. IF a pessoa usuária digita um dígito que faria o valor atingir ou ultrapassar 1.000.000.000.000,00, THEN THE Mascara_Moeda SHALL rejeitar esse dígito e manter o valor exibido anteriormente.
8. WHEN a pessoa usuária remove todos os caracteres de um campo monetário durante a digitação (por exemplo, com a tecla Backspace), THE Mascara_Moeda SHALL manter o campo vazio até que o campo perca o foco.

### Requirement 7: Persistência no localStorage

**User Story:** Como pessoa usuária, quero que meus dados fiquem salvos no navegador, para que eu não perca minhas simulações ao recarregar a página.

#### Acceptance Criteria

1. WHEN a pessoa usuária cria ou altera uma Simulacao, o rascunho do formulário, a preferência de tema ou o histórico do Chat_Educador, THE Armazenamento_Local SHALL gravar o dado correspondente no localStorage sob uma chave com o prefixo `planejai:`, em no máximo 500 ms após a alteração.
2. WHEN a Planejai é carregada, THE Armazenamento_Local SHALL ler do localStorage as Simulacoes, o rascunho do formulário, a preferência de tema e o histórico do Chat_Educador gravados sob chaves com o prefixo `planejai:`.
3. THE Armazenamento_Local SHALL serializar os dados em JSON ao gravar e desserializar JSON ao ler.
4. FOR ALL Simulacoes válidas, salvar uma Simulacao e depois lê-la SHALL produzir uma Simulacao equivalente, com todos os campos de valor idêntico (propriedade de ida e volta).
5. IF o conteúdo lido de uma chave `planejai:` não é um JSON válido ou não corresponde ao formato esperado para essa chave, THEN THE Armazenamento_Local SHALL descartar apenas o conteúdo dessa chave, retornar o valor padrão da chave e preservar o conteúdo das demais chaves `planejai:`.
6. IF o localStorage está indisponível ou a escrita excede a cota, THEN THE Armazenamento_Local SHALL sinalizar a falha ao chamador, manter inalterado o valor previamente gravado na chave e THE Planejai SHALL exibir à pessoa usuária uma mensagem de erro de armazenamento indicando que os dados não foram salvos.
7. THE Planejai SHALL manter os dados exclusivamente no navegador da pessoa usuária, sem enviá-los a servidores, exceto nas chamadas ao Gemini.

### Requirement 8: Prompt estruturado

**User Story:** Como pessoa usuária, quero que a IA receba meus dados de forma organizada, para que o diagnóstico seja relevante e consistente.

#### Acceptance Criteria

1. WHEN uma Simulacao válida é fornecida, THE Construtor_Prompt SHALL montar um prompt de texto contendo, nesta ordem, as quatro seções: papel do Educador Financeiro, contexto da pessoa usuária (renda, gastos fixos, gastos variáveis, objetivo, valor-alvo e prazo em meses), tarefa e formato de saída.
2. WHEN uma Simulacao válida é fornecida, THE Construtor_Prompt SHALL incluir no prompt o saldo mensal calculado (renda menos soma de gastos fixos e variáveis) e o valor mensal necessário para atingir o objetivo (valor-alvo dividido pelo prazo em meses), ambos em reais com duas casas decimais, sendo o saldo mensal exibido com sinal negativo quando os gastos superarem a renda.
3. WHEN uma Simulacao válida é fornecida, THE Construtor_Prompt SHALL instruir o Gemini a responder em português do Brasil e em JSON contendo exatamente os campos `resumo`, `sugestoes`, `rendaExtra` e `planoAcao`, sem texto fora do JSON.
4. WHEN uma Simulacao válida é fornecida, THE Construtor_Prompt SHALL instruir o Gemini a não recomendar produtos de investimento específicos (nomes de ativos, fundos, corretoras ou instituições) e a manter caráter educativo.
5. WHEN o mesmo conjunto de dados de Simulacao é fornecido mais de uma vez, THE Construtor_Prompt SHALL produzir prompts idênticos caractere a caractere, sem depender de data, hora, valores aleatórios ou estado externo.
6. IF a Simulacao fornecida tiver campo obrigatório ausente, valor numérico não finito, renda ou gastos negativos, valor-alvo menor ou igual a zero, ou prazo que não seja inteiro maior ou igual a 1, THEN THE Construtor_Prompt SHALL rejeitar a entrada com erro indicando o campo inválido e não SHALL produzir prompt parcial.
7. THE Construtor_Prompt SHALL ser uma função pura, sem efeitos colaterais, sem chamadas de rede e sem importar componentes React, de modo que seja executável em testes unitários sem renderização de interface.

### Requirement 9: Integração com o Gemini

**User Story:** Como pessoa usuária, quero receber um diagnóstico gerado por IA, para que eu entenda minha situação e saiba o que fazer.

#### Acceptance Criteria

1. WHEN o Servico_IA envia uma requisição ao Gemini, THE Servico_IA SHALL usar o protocolo HTTPS e a Chave_API lida de `import.meta.env.VITE_GEMINI_API_KEY`.
2. WHERE `import.meta.env.VITE_GEMINI_MODEL` contém uma string não vazia, THE Servico_IA SHALL usar o valor dessa variável como nome do modelo.
3. IF `import.meta.env.VITE_GEMINI_MODEL` está ausente ou contém string vazia, THEN THE Servico_IA SHALL usar o modelo padrão definido no código.
4. WHEN o Servico_IA recebe uma resposta com status HTTP 200 a 299 do Gemini, THE Servico_IA SHALL converter o conteúdo em um Diagnostico com os campos `resumo` (texto não vazio), `sugestoes` (lista com 1 a 20 textos não vazios), `rendaExtra` (lista com 0 a 20 textos não vazios) e `planoAcao` (lista com 1 a 20 textos não vazios).
5. IF a resposta do Gemini com status HTTP 200 a 299 não contém conteúdo em formato JSON, ou contém JSON sem algum dos quatro campos obrigatórios, ou contém campo com tipo ou tamanho fora do definido no critério 4, THEN THE Servico_IA SHALL sinalizar um erro de resposta inválida e não retornar Diagnostico parcial.
6. IF a Chave_API está ausente ou contém string vazia, THEN THE Servico_IA SHALL sinalizar um erro de configuração sem realizar a requisição.
7. IF a requisição ao Gemini falha por erro de rede antes de qualquer resposta HTTP, THEN THE Servico_IA SHALL sinalizar um erro de conexão.
8. IF o Gemini responde com status HTTP 429, THEN THE Servico_IA SHALL sinalizar um erro de limite de uso excedido.
9. IF o Gemini responde com status HTTP 400, 401 ou 403, THEN THE Servico_IA SHALL sinalizar um erro de chave ou requisição inválida.
10. IF o Gemini responde com status HTTP 500 a 599, THEN THE Servico_IA SHALL sinalizar um erro de indisponibilidade do serviço.
11. IF o Gemini não conclui a resposta em 30 segundos contados do envio da requisição, THEN THE Servico_IA SHALL cancelar a requisição e sinalizar um erro de tempo esgotado.
12. IF o Gemini responde com status HTTP diferente de 200 a 299, 400, 401, 403, 429 e 500 a 599, THEN THE Servico_IA SHALL sinalizar um erro de resposta inválida.
13. FOR ALL Diagnosticos válidos, serializar o Diagnostico em JSON e interpretá-lo novamente SHALL produzir um Diagnostico equivalente, com valores iguais em `resumo`, `sugestoes`, `rendaExtra` e `planoAcao`, e com a mesma ordem dos itens das listas (propriedade de ida e volta).

### Requirement 10: Segurança da chave de API

**User Story:** Como desenvolvedor, quero manter a chave da API fora do repositório, para que ela não seja exposta publicamente.

#### Acceptance Criteria

1. THE Planejai SHALL ler a Chave_API exclusivamente da variável de ambiente do Vite `VITE_GEMINI_API_KEY`.
2. THE Planejai SHALL incluir no `.gitignore` as entradas `.env` e `.env.*`, com exceção `!.env.example`, de modo que `git status` não liste nenhum arquivo `.env` ou `.env.*` (exceto `.env.example`) como não rastreado.
3. THE Planejai SHALL incluir um arquivo `.env.example` versionado contendo as variáveis `VITE_GEMINI_API_KEY` e `VITE_GEMINI_MODEL`, com valor vazio ou valor de exemplo explicitamente fictício, sem nenhuma chave real.
4. THE Planejai SHALL manter o valor da Chave_API fora do código-fonte versionado, de todas as saídas de console (log, aviso e erro) e de todas as mensagens exibidas à pessoa usuária.
5. IF a variável `VITE_GEMINI_API_KEY` estiver ausente ou vazia ao iniciar uma chamada à API, THEN THE Planejai SHALL cancelar a chamada sem enviar requisição de rede, exibir à pessoa usuária uma mensagem indicando que a chave de API não está configurada e preservar os dados já preenchidos na tela.
6. IF uma chamada à API falhar, THEN THE Planejai SHALL exibir uma mensagem de erro que não contenha o valor da Chave_API nem a URL de requisição com a chave.
7. THE README SHALL informar que a chave em uma aplicação front-end fica visível no pacote enviado ao navegador e SHALL recomendar, para ambientes públicos, restringir a chave por domínio de origem (HTTP referrer) e por API habilitada, além de definir cota de uso máxima.

### Requirement 11: Página de resultado e exibição dos insights

**User Story:** Como pessoa usuária, quero ver meu diagnóstico de forma clara e organizada, para que eu entenda e aplique as sugestões.

#### Acceptance Criteria

1. WHEN a Pagina_Resultado é aberta para uma Simulacao sem Diagnostico salvo, THE Pagina_Resultado SHALL enviar exatamente uma solicitação de Diagnostico ao Servico_IA e exibir um indicador de carregamento até a resposta ou o erro ser recebido.
2. WHEN a Pagina_Resultado é aberta para uma Simulacao com Diagnostico salvo, THE Pagina_Resultado SHALL exibir o Diagnostico salvo sem enviar nenhuma solicitação ao Servico_IA.
3. WHEN o Servico_IA retorna um Diagnostico, THE Pagina_Resultado SHALL salvar o Diagnostico na Simulacao correspondente no Armazenamento_Local e exibi-lo em até 1 segundo após o recebimento da resposta.
4. IF o Servico_IA retornar erro, não responder em até 30 segundos ou retornar um Diagnostico sem algum dos quatro blocos (resumo, sugestões práticas, ideias de renda extra, plano de ação), THEN THE Pagina_Resultado SHALL interromper o carregamento, exibir uma mensagem de erro indicando a falha na geração do Diagnostico, oferecer a ação "Tentar novamente" e manter inalterados os dados da Simulacao e o Diagnostico previamente salvo, se houver.
5. IF a Simulacao solicitada não existir no Armazenamento_Local, THEN THE Pagina_Resultado SHALL exibir uma mensagem indicando que a simulação não foi encontrada, oferecer a ação de ir ao histórico e não enviar solicitação ao Servico_IA.
6. THE Pagina_Resultado SHALL exibir um resumo dos dados da Simulacao (renda, gastos, saldo mensal, objetivo, valor-alvo e prazo), com valores monetários formatados em BRL com símbolo "R$", separador de milhar ".", separador decimal "," e 2 casas decimais, e o prazo expresso em meses.
7. THE Pagina_Resultado SHALL exibir o Diagnostico em exatamente 4 cartões separados, na ordem: resumo, sugestões práticas, ideias de renda extra e plano de ação.
8. THE Pagina_Resultado SHALL exibir exatamente um ícone de lucide-react em cada um dos 4 cartões de insight, com ícones distintos entre si.
9. THE Pagina_Resultado SHALL oferecer três ações visíveis: "Nova simulação", "Histórico" e "Gerar novamente". A ação "Gerar novamente" SHALL permanecer visível e desabilitada durante o carregamento inicial do Diagnostico, até a resposta ou o erro ser recebido.
10. WHEN a pessoa usuária aciona "Gerar novamente", THE Pagina_Resultado SHALL enviar exatamente uma nova solicitação de Diagnostico ao Servico_IA, manter o Diagnostico atual exibido com indicador de carregamento e desabilitar a ação "Gerar novamente" até a resposta ou o erro ser recebido.
11. WHEN o Servico_IA retorna com sucesso um novo Diagnostico após "Gerar novamente", THE Pagina_Resultado SHALL substituir o Diagnostico salvo no Armazenamento_Local e o Diagnostico exibido pelo novo Diagnostico.
12. IF a solicitação de "Gerar novamente" falhar conforme o critério 4, THEN THE Pagina_Resultado SHALL manter o Diagnostico salvo anterior no Armazenamento_Local e exibido, e exibir uma mensagem de erro indicando a falha na geração.

### Requirement 12: Loading, erros e prevenção de chamadas duplicadas

**User Story:** Como pessoa usuária, quero feedback claro enquanto a IA responde e quando algo falha, para que eu saiba o que está acontecendo e possa tentar novamente.

#### Acceptance Criteria

1. WHILE o Servico_IA processa a solicitação do Diagnostico, THE Pagina_Resultado SHALL exibir Skeletons com o mesmo número (um por cartão) e o mesmo formato dos cartões de insight, e SHALL removê-los em até 500 ms após o recebimento da resposta ou do erro.
2. WHILE o Servico_IA processa a solicitação do Diagnostico, THE Pagina_Resultado SHALL exibir uma mensagem de status acessível por leitores de tela (região `aria-live` com politeness "polite") contendo texto em português informando que o diagnóstico está sendo gerado, e a região SHALL permanecer sempre presente no DOM, com conteúdo vazio quando não há processamento e com o texto atualizado apenas durante o processamento.
3. WHILE existe uma solicitação ao Servico_IA em andamento para uma Simulacao, THE Planejai SHALL ignorar, sem disparar nova chamada ao Servico_IA e sem exibir erro, qualquer nova solicitação para a mesma Simulacao.
4. WHILE existe uma solicitação ao Servico_IA em andamento, THE Planejai SHALL desabilitar os botões "Gerar novamente" e "Enviar" do Chat_Educador e SHALL reabilitá-los em até 500 ms após a conclusão, o erro ou o cancelamento da solicitação.
5. WHEN a Pagina_Resultado é renderizada duas vezes em sequência em modo de desenvolvimento do React (StrictMode) para a mesma Simulacao, THE Pagina_Resultado SHALL realizar exatamente uma chamada ao Servico_IA.
6. WHEN a pessoa usuária sai da Pagina_Resultado durante uma solicitação em andamento, THE Planejai SHALL cancelar a requisição pendente, SHALL descartar a resposta tardia sem atualizar a interface e SHALL NOT exibir componente de erro por causa do cancelamento.
7. IF o Servico_IA sinaliza um erro, THEN THE Pagina_Resultado SHALL substituir os Skeletons por um componente de erro com mensagem em português distinta para cada um dos tipos: configuração, conexão, limite de uso, chave inválida, indisponibilidade, tempo esgotado e resposta inválida, preservando os dados da Simulacao.
8. IF o Servico_IA sinaliza um erro, THEN THE componente de erro SHALL exibir o botão "Tentar novamente" habilitado e SHALL anunciar a mensagem de erro a leitores de tela (região `aria-live` com politeness "assertive" ou `role="alert"`).
9. WHEN a pessoa usuária aciona "Tentar novamente", THE Pagina_Resultado SHALL remover o componente de erro, exibir os Skeletons e realizar exatamente uma nova solicitação do Diagnostico ao Servico_IA para a mesma Simulacao.
10. IF o erro é de configuração por Chave_API ausente, THEN THE componente de erro SHALL exibir instrução em português para criar o arquivo `.env` a partir de `.env.example` e informar a Chave_API nele.
11. IF ocorre um erro de renderização não tratado, THEN THE Planejai SHALL exibir uma tela de erro com mensagem em português e um link para a rota `/` em vez de uma página em branco.
12. WHILE a conexão do navegador está offline, THE Pagina_Resultado SHALL exibir um aviso em português de ausência de conexão junto às ações que dependem do Gemini e SHALL remover o aviso em até 1 s após o navegador voltar a ficar online.

### Requirement 13: Histórico de simulações

**User Story:** Como pessoa usuária, quero consultar minhas simulações anteriores, para que eu reabra análises e remova as que não quero mais.

#### Acceptance Criteria

1. WHEN a pessoa usuária abre a Pagina_Historico, THE Pagina_Historico SHALL listar todas as Simulacoes salvas em ordem decrescente de data de criação, com no máximo 50 itens, e SHALL exibir a lista em até 1 segundo após o carregamento da página.
2. THE Pagina_Historico SHALL exibir em cada item a data de criação no formato dd/mm/aaaa, o tipo do objetivo, a descrição do objetivo truncada em 100 caracteres com indicação de truncamento quando excedida, o valor-alvo em reais com duas casas decimais, o prazo em meses e a indicação "Com diagnóstico" ou "Sem diagnóstico" conforme a existência de Diagnostico.
3. WHEN a pessoa usuária aciona "Abrir" em um item, THE Pagina_Historico SHALL navegar para `/resultado/:id` da Simulacao correspondente.
4. WHEN a pessoa usuária aciona "Excluir" em um item, THE Pagina_Historico SHALL exibir uma confirmação com as opções "Confirmar" e "Cancelar" e SHALL manter a Simulacao inalterada até que a pessoa usuária escolha uma das opções.
5. WHEN a pessoa usuária confirma a exclusão, THE Armazenamento_Local SHALL remover a Simulacao e o histórico do Chat_Educador associado, e THE Pagina_Historico SHALL remover o item da lista em até 1 segundo sem recarregar a página.
6. WHEN a pessoa usuária cancela a confirmação, THE Pagina_Historico SHALL fechar a confirmação e manter a Simulacao na lista, sem alterar o Armazenamento_Local.
7. IF não existem Simulacoes salvas, THEN THE Pagina_Historico SHALL exibir uma mensagem de lista vazia e um link para criar uma nova simulação.
8. THE Pagina_Historico SHALL ser acessível por um link "Histórico" no cabeçalho.
9. IF o número de Simulacoes salvas é igual a 50 ao salvar uma nova Simulacao, THEN THE Armazenamento_Local SHALL remover a Simulacao com a data de criação mais antiga e SHALL salvar a nova, mantendo o total em 50.
10. IF a remoção da Simulacao no Armazenamento_Local falhar após a confirmação, THEN THE Pagina_Historico SHALL manter o item na lista, exibir uma mensagem de erro indicando que a exclusão não foi concluída e não remover nenhum dado. IF a remoção da Simulacao for bem-sucedida e a remoção do histórico do Chat_Educador associado falhar, THEN THE Armazenamento_Local SHALL reverter a remoção da Simulacao, e THE Pagina_Historico SHALL manter o item na lista e exibir a mesma mensagem de erro.

### Requirement 14: Chat com o Educador Financeiro

**User Story:** Como pessoa usuária, quero conversar com o Educador Financeiro sobre minha simulação, para que eu tire dúvidas e aprofunde as sugestões.

#### Acceptance Criteria

1. WHERE uma Simulacao possui Diagnostico, THE Pagina_Resultado SHALL exibir o Chat_Educador abaixo do Diagnostico.
2. WHEN a pessoa usuária envia uma pergunta com 1 a 500 caracteres após remover espaços nas extremidades, THE Chat_Educador SHALL adicionar a pergunta à conversa, limpar o campo de entrada e solicitar a resposta ao Servico_IA.
3. WHEN o Chat_Educador solicita uma resposta, THE Construtor_Prompt SHALL incluir no prompt os dados da Simulacao, o Diagnostico e as 10 Mensagens_Chat mais recentes da conversa, em ordem cronológica. Se a conversa tiver menos de 10 Mensagens_Chat, THE Construtor_Prompt SHALL incluir todas.
4. WHEN o Servico_IA retorna a resposta, THE Chat_Educador SHALL adicionar a resposta à conversa, abaixo da pergunta correspondente.
5. WHEN uma Mensagem_Chat é adicionada, THE Armazenamento_Local SHALL salvar o histórico completo da conversa associado ao identificador da Simulacao, preservando a ordem cronológica.
6. WHEN a Pagina_Resultado é aberta para uma Simulacao com conversa salva, THE Chat_Educador SHALL exibir todas as Mensagens_Chat salvas em ordem cronológica, da mais antiga para a mais recente.
7. IF a pessoa usuária envia uma pergunta vazia ou composta apenas de espaços, THEN THE Chat_Educador SHALL manter o conteúdo atual do campo, não adicionar mensagem à conversa e não solicitar resposta ao Servico_IA.
8. IF a pergunta excede 500 caracteres, THEN THE Chat_Educador SHALL exibir um aviso indicando o limite de 500 caracteres, impedir o envio, não solicitar resposta ao Servico_IA e manter o texto digitado no campo.
9. WHILE o Servico_IA processa uma pergunta do Chat_Educador, THE Chat_Educador SHALL exibir um indicador de digitação em Skeleton e desabilitar o botão "Enviar".
10. IF o Servico_IA sinaliza um erro ao responder uma pergunta, THEN THE Chat_Educador SHALL remover o indicador de digitação, reabilitar o botão "Enviar", manter a pergunta na conversa, exibir uma mensagem de erro específica do tipo do erro e exibir o botão "Tentar novamente".
11. WHEN a pessoa usuária aciona "Tentar novamente", THE Chat_Educador SHALL reenviar ao Servico_IA a mesma pergunta sem duplicá-la na conversa.
12. WHEN uma nova Mensagem_Chat é adicionada, THE Chat_Educador SHALL rolar a conversa até que a mensagem mais recente fique visível.
13. WHEN a pessoa usuária aciona "Limpar conversa", THE Chat_Educador SHALL solicitar confirmação antes de qualquer remoção.
14. WHEN a pessoa usuária confirma "Limpar conversa", THE Armazenamento_Local SHALL remover o histórico de Mensagens_Chat da Simulacao e THE Chat_Educador SHALL exibir a conversa vazia. Se a pessoa usuária cancelar a confirmação, THE Armazenamento_Local SHALL manter o histórico inalterado.
15. FOR ALL históricos de Mensagens_Chat válidos, salvar o histórico e depois lê-lo SHALL produzir uma lista equivalente, com as mesmas mensagens, o mesmo conteúdo e a mesma ordem (propriedade de ida e volta).
16. THE Chat_Educador SHALL exibir permanentemente, enquanto estiver visível, um aviso de que as respostas têm caráter educativo e não substituem aconselhamento financeiro profissional.

### Requirement 15: Acessibilidade e responsividade

**User Story:** Como pessoa usuária, quero usar a aplicação em qualquer dispositivo e com tecnologias assistivas, para que eu consiga acessar todas as funções.

#### Acceptance Criteria

1. THE Planejai SHALL exibir todas as telas sem rolagem horizontal do conteúdo principal em qualquer largura de viewport de 320 px a 1920 px, com todas as funções disponíveis em toda essa faixa.
2. THE Planejai SHALL declarar `lang="pt-BR"` no elemento raiz `html` de todas as páginas.
3. THE Barra_Progresso SHALL expor o progresso por `role="progressbar"` com `aria-valuemin="0"`, `aria-valuemax` igual ao número total de Etapas e `aria-valuenow` igual ao número da Etapa atual (inteiro de 1 até o valor de `aria-valuemax`).
4. WHEN a Etapa atual avança ou retrocede, THE Barra_Progresso SHALL atualizar `aria-valuenow` para o número da nova Etapa em até 500 ms.
5. IF um campo possui mensagem de erro de validação visível, THEN THE Planejai SHALL associar a mensagem ao campo por `aria-describedby`, referenciando o `id` do elemento que contém o texto do erro, e SHALL remover essa associação em até 500 ms após o erro ser corrigido.
6. IF um erro de validação impede o avanço de Etapa, THEN THE Formulario_Simulacao SHALL manter a Etapa atual, mover o foco do teclado para o primeiro campo inválido na ordem de leitura do documento e preservar os valores já preenchidos.

### Requirement 16: Documentação (README)

**User Story:** Como pessoa que acessa o repositório, quero um README completo em português, para que eu entenda, execute e teste o projeto.

#### Acceptance Criteria

1. THE README SHALL estar escrito integralmente em português do Brasil, sem parágrafos em outro idioma, exceto nomes de tecnologias, comandos e nomes de arquivos.
2. THE README SHALL conter exatamente as seguintes seções com título próprio, nesta ordem: "O que o projeto faz", "Como executar", "Tecnologias", "Melhoria implementada", "Como testar o fluxo principal", "Aprendizados", "Prints" e "Estrutura de pastas".
3. THE README SHALL descrever na seção "Como executar" os pré-requisitos (incluindo a versão mínima do Node.js exigida pelo projeto), a instalação das dependências, a criação do `.env` a partir de `.env.example`, a obtenção da chave do Gemini e os comandos `npm run dev` e `npm run build`, cada um em um passo numerado e em bloco de código copiável.
4. THE README SHALL descrever na seção "Melhoria implementada" o histórico de simulações, o Chat_Educador e a experiência aprimorada de loading e erro, com no mínimo uma frase para cada um dos três itens.
5. THE README SHALL descrever na seção "Como testar o fluxo principal" uma lista numerada de passos, na ordem: preenchimento do Formulario_Simulacao, envio, visualização do Diagnostico, uso do Chat_Educador e exclusão de uma simulação pelo histórico, indicando para cada passo o resultado esperado observável.
6. THE README SHALL reservar na seção "Prints" exatamente cinco espaços de imagem em Markdown, cada um com texto alternativo não vazio, para: tela inicial, resultado, histórico, chat e tema escuro.
7. THE README SHALL listar na seção "Estrutura de pastas" as pastas de primeiro nível do projeto e, para cada uma, uma descrição de uma linha do seu propósito.
8. THE README SHALL conter apenas conteúdo autoral do projeto Planej.ai, sem nenhuma ocorrência de nomes de instituições ou plataformas de ensino.
9. IF o `.env.example` ou a chave do Gemini forem mencionados, THEN THE README SHALL instruir que o arquivo `.env` não deve ser versionado e SHALL NOT conter nenhum valor real de chave de API.