# Implementation Plan: Planej.ai - Educador Financeiro Inteligente

## Overview

A implementação é feita em TypeScript, do zero, na raiz do workspace. A ordem é: configuração do projeto, lógica pura (máscara, validação, armazenamento, prompt, parser do Gemini), tema e layout, componentes compartilhados, e por fim as páginas (formulário, resultado, histórico, chat) e o README. Cada etapa termina integrada à anterior. Os testes de propriedade usam `fast-check` com Vitest, com no mínimo 100 iterações, e cada teste leva o comentário `// Feature: planejai-educador-financeiro, Property N: ...`.

## Tasks

- [x] 1. Configurar o projeto e a base de código
  - [x] 1.1 Criar o projeto Vite + React 19 + TypeScript na raiz do workspace
    - Criar `package.json` com React 19, react-router-dom 7, Tailwind CSS 4 com `@tailwindcss/vite`, Vite, TypeScript, lucide-react, react-loading-skeleton e @fontsource/inter
    - Adicionar como dev dependencies: ESLint, Prettier, Vitest, `@testing-library/react`, `@testing-library/jest-dom`, jsdom e fast-check
    - Criar scripts `dev`, `build`, `preview`, `lint`, `format` e `test` (`vitest --run`)
    - Criar `vite.config.ts` (plugin do Tailwind e configuração do Vitest com jsdom), `tsconfig`, configuração do ESLint e do Prettier
    - Criar `index.html` com `lang="pt-BR"`
    - Criar `.gitignore` com `.env`, `.env.*` e `!.env.example`
    - Criar `.env.example` com `VITE_GEMINI_API_KEY` e `VITE_GEMINI_MODEL` vazios
    - _Requirements: 1.1, 1.3, 1.7, 1.8, 1.10, 10.1, 10.2, 10.3, 15.2_

  - [x] 1.2 Criar a estrutura de pastas, tipos, limites e estilos base
    - Criar os diretórios `src/components/features`, `src/components/layout`, `src/components/shared`, `src/context`, `src/data`, `src/hooks`, `src/pages`, `src/services`, `src/styles` e `src/utils`
    - Criar `src/data/types.ts` (`Simulacao`, `Diagnostico`, `MensagemChat`, `ErroServicoIA`, `TipoErroServicoIA`, `SimulacaoEntrada`) conforme o design
    - Criar `src/data/limites.ts` com todos os limites numéricos e de tamanho (renda, gastos, prazo, descrição, pergunta do chat, 50 simulações, 10 mensagens, timeout de 30 s)
    - Criar `src/styles/theme.css` (variáveis CSS dos temas claro e escuro, selecionadas por `data-tema`, com contraste mínimo de 4.5:1) e `src/styles/globals.css` (Tailwind, fonte Inter via `@fontsource/inter`, indicador de foco visível de 2 px)
    - Criar `src/test/setup.ts` com a configuração do jest-dom
    - _Requirements: 1.6, 1.11, 3.1, 3.6, 4.9_

- [x] 2. Implementar máscara de moeda e validação
  - [x] 2.1 Implementar `src/utils/currencyMask.ts`
    - Implementar `digitosParaCentavos`, `formatarBRL`, `parsearBRL` e `aplicarEntradaMascarada`
    - Descartar caracteres não numéricos e rejeitar dígito que leve o valor a 1.000.000.000.000,00 ou mais
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.7_

  - [x] 2.2 Escrever teste de propriedade do round-trip da máscara
    - **Property 1: Round-trip da máscara de moeda**
    - **Validates: Requirements 6.4, 6.5**

  - [x] 2.3 Escrever teste de propriedade de dígitos como centavos
    - **Property 2: Dígitos digitados são interpretados como centavos**
    - **Validates: Requirements 6.1, 6.2**

  - [x] 2.4 Escrever teste de propriedade de invariância a caracteres não numéricos
    - **Property 3: Caracteres não numéricos são invariantes para a máscara**
    - **Validates: Requirements 6.3**

  - [x] 2.5 Escrever teste de propriedade do limite superior da máscara
    - **Property 4: Limite superior da máscara nunca é excedido**
    - **Validates: Requirements 6.7**

  - [x] 2.6 Implementar `src/utils/validation.ts`
    - Implementar `validarRenda`, `validarGasto`, `validarDescricaoObjetivo`, `validarValorAlvo` e `validarPrazoMeses`, retornando `ResultadoValidacao` com mensagem de erro em português
    - Usar as constantes de `src/data/limites.ts` e verificar no máximo 2 casas decimais
    - _Requirements: 5.6, 5.7, 5.8, 5.9, 5.10_

  - [x] 2.7 Escrever teste de propriedade da validação de renda
    - **Property 5: Validação de faixa de renda**
    - **Validates: Requirements 5.6, 5.10**

  - [x] 2.8 Escrever teste de propriedade da validação de gasto e valor-alvo
    - **Property 6: Validação de faixa de gastos e de valor-alvo**
    - **Validates: Requirements 5.7, 5.8**

  - [x] 2.9 Escrever teste de propriedade da validação de prazo
    - **Property 7: Validação de prazo em meses**
    - **Validates: Requirements 5.8, 5.9**

  - [x] 2.10 Escrever teste de propriedade da validação de descrição
    - **Property 8: Validação de descrição do objetivo**
    - **Validates: Requirements 5.8**

- [x] 3. Implementar a camada de armazenamento
  - [x] 3.1 Implementar `src/services/storageService.ts`
    - Implementar `lerChave`, `gravarChave` e `removerChave` com prefixo `planejai:`, JSON, type guards por chave e isolamento de chave corrompida
    - Capturar `QuotaExceededError` e indisponibilidade, retornando `sucesso: false` sem alterar o valor anterior
    - Expor `salvarSimulacao` (limite de 50 itens removendo a mais antiga), `obterSimulacoes` (ordem decrescente de `criadoEm`), `removerSimulacao` (remove antes o chat associado e reverte se falhar), além das funções de rascunho, tema e histórico de chat
    - _Requirements: 7.1, 7.2, 7.3, 7.5, 7.6, 7.7, 13.1, 13.9, 13.10_

  - [x] 3.2 Escrever teste de propriedade do round-trip da Simulacao
    - **Property 11: Round-trip de persistência da Simulacao**
    - **Validates: Requirements 5.11, 7.2, 7.3, 7.4**

  - [x] 3.3 Escrever teste de propriedade do rascunho
    - **Property 12: Rascunho restaurado é idêntico ao rascunho salvo**
    - **Validates: Requirements 5.14**

  - [x] 3.4 Escrever teste de propriedade de chave corrompida
    - **Property 13: Conteúdo corrompido de uma chave não afeta as demais**
    - **Validates: Requirements 7.5**

  - [x] 3.5 Escrever teste de propriedade de falha de escrita
    - **Property 14: Falha de escrita preserva o valor anterior**
    - **Validates: Requirements 7.6**

  - [x] 3.6 Escrever teste de propriedade de ordenação e limite do histórico
    - **Property 26: Ordenação e limite do histórico de simulações**
    - **Validates: Requirements 13.1, 13.9**

- [x] 4. Implementar o construtor de prompt
  - [x] 4.1 Implementar `src/services/promptBuilder.ts`
    - Implementar `construirPromptDiagnostico` com as quatro seções, saldo mensal e valor mensal necessário em BRL, instrução de JSON com os quatro campos, em português do Brasil, sem recomendar produtos de investimento específicos
    - Validar a entrada antes de concatenar e lançar `PromptBuilderError` com o nome do campo inválido
    - Implementar `construirPromptChat` com dados da simulação, diagnóstico e as 10 mensagens mais recentes em ordem cronológica
    - Garantir função pura, sem `Date.now()`, `Math.random()` nem imports de React
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 14.3_

  - [x] 4.2 Escrever teste de propriedade de determinismo do prompt
    - **Property 15: Determinismo do Construtor_Prompt**
    - **Validates: Requirements 8.5, 8.7**

  - [x] 4.3 Escrever teste de propriedade da estrutura e cálculos do prompt
    - **Property 16: Estrutura e cálculos do prompt de diagnóstico**
    - **Validates: Requirements 8.1, 8.2, 8.3**

  - [x] 4.4 Escrever teste de propriedade de entradas inválidas
    - **Property 17: Entradas inválidas são sempre rejeitadas sem prompt parcial**
    - **Validates: Requirements 8.6**

  - [x] 4.5 Escrever teste de propriedade da seleção de mensagens do chat
    - **Property 29: Seleção das mensagens mais recentes do chat para o prompt**
    - **Validates: Requirements 14.3**

- [x] 5. Implementar a integração com o Gemini
  - [x] 5.1 Implementar o parser, o mapeamento de erros e a seleção de modelo
    - Criar `src/services/geminiResponseParser.ts` que valida os quatro campos do Diagnostico (tipos, strings não vazias, listas de 1–20 e 0–20) e nunca retorna Diagnostico parcial
    - Criar as funções puras `selecionarModelo` (modelo padrão constante quando vazio ou ausente) e `mapearStatusParaErro` (429, 400/401/403, 500–599 e demais códigos) com mensagens fixas em português por tipo de `ErroServicoIA`
    - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.7, 9.8, 9.9, 9.10, 9.12, 12.7_

  - [x] 5.2 Implementar `src/services/geminiService.ts`
    - Implementar `gerarDiagnostico` e `gerarRespostaChat` via `fetch` HTTPS ao endpoint `generateContent` com `responseMimeType: "application/json"` para o diagnóstico
    - Ler `import.meta.env.VITE_GEMINI_API_KEY` e lançar erro `configuracao` sem requisição quando ausente ou vazia
    - Aplicar `AbortController` com timeout de 30 s (erro `tempo-esgotado`), aceitar `AbortSignal` externo e mapear falha de rede para `conexao`
    - Garantir que nenhuma mensagem de erro, log ou URL exposta contenha a chave
    - _Requirements: 9.1, 9.6, 9.7, 9.11, 10.4, 10.5, 10.6_

  - [x] 5.3 Escrever teste de propriedade da seleção de modelo
    - **Property 18: Seleção de modelo do Gemini**
    - **Validates: Requirements 9.2, 9.3**

  - [x] 5.4 Escrever teste de propriedade do parsing válido
    - **Property 19: Parsing válido do corpo de resposta do Gemini**
    - **Validates: Requirements 9.4**

  - [x] 5.5 Escrever teste de propriedade do corpo malformado
    - **Property 20: Corpo de resposta malformado nunca produz Diagnostico parcial**
    - **Validates: Requirements 9.5**

  - [x] 5.6 Escrever teste de propriedade do mapeamento de status HTTP
    - **Property 21: Mapeamento de status HTTP para tipo de erro**
    - **Validates: Requirements 9.7, 9.8, 9.9, 9.10, 9.12**

  - [x] 5.7 Escrever teste de propriedade do round-trip do Diagnostico
    - **Property 22: Round-trip de serialização do Diagnostico**
    - **Validates: Requirements 9.13**

  - [x] 5.8 Escrever teste de propriedade de não exposição da chave
    - **Property 23: Mensagens de erro nunca expõem a Chave_API**
    - **Validates: Requirements 10.4, 10.6**

- [x] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implementar tema, layout raiz e roteamento
  - [x] 7.1 Implementar `src/context/ThemeContext.tsx`
    - Implementar `resolverTemaInicial` pura, `ThemeProvider` (estado inicial síncrono, atributo `data-tema` no elemento raiz) e `useTheme` com `alternarTema` gravando via `storageService`
    - Manter a alternância funcional na sessão mesmo com armazenamento indisponível, sem mensagem de erro
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7_

  - [x] 7.2 Implementar layout raiz, ErrorBoundary, roteador e ponto de entrada
    - Criar `RootLayout`, `ThemeToggle`, `ErrorBoundary` (tela de erro em português com link para `/`) e `NotFoundPage`, usando o Header compartilhado com links para `/` e `/historico`
    - Criar `src/main.tsx` com `StrictMode`, `ThemeProvider` e o roteador (`/`, `/resultado/:id`, `/historico`, `*`)
    - Criar páginas mínimas provisórias `FormularioPage`, `ResultadoPage` e `HistoricoPage`, substituídas pelas tarefas 9.2, 10.2 e 11.1
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 12.11, 13.8_

  - [x] 7.3 Escrever testes de exemplo de roteamento e tema
    - Testar a renderização de cada rota, a rota não encontrada, o cabeçalho em todas as rotas e a aplicação do tema salvo
    - _Requirements: 2.1, 2.3, 2.4, 2.7, 3.2, 3.4, 3.7_

- [x] 8. Implementar os componentes compartilhados
  - [x] 8.1 Implementar os componentes em `src/components/shared`
    - Criar `Button` (variantes `primaria`, `secundaria`, `perigo`, padrão `primaria`, atributo `disabled`), `Input` (rótulo, erro, `useId`, `aria-invalid`, `aria-describedby`), `Divider`, `Header` e `PageHero`, com props tipadas e sem `any`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [x] 8.2 Escrever teste de propriedade de associação de rótulo e erro no Input
    - **Property 24: Associação de rótulo, erro e id no Input**
    - **Validates: Requirements 4.4, 4.5**

  - [x] 8.3 Escrever teste de propriedade de unicidade de ids
    - **Property 25: Unicidade de id gerado para múltiplos Inputs**
    - **Validates: Requirements 4.6**

- [x] 9. Implementar o formulário multi-step
  - [x] 9.1 Implementar `useFormularioSimulacao` e o cálculo de progresso
    - Criar `src/utils/progresso.ts` com o cálculo `round((etapasConcluidas / total) * 100)`
    - Implementar o hook com estado das 3 etapas, validação por etapa, `avancar`/`voltar` preservando valores, rascunho com debounce de até 1 s, restauração do rascunho, criação e salvamento da Simulacao, remoção do rascunho e navegação para `/resultado/:id`
    - Em caso de falha ao salvar, permanecer na última etapa com erro, valores e rascunho preservados
    - Expor o foco no primeiro campo inválido
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.11, 5.12, 5.13, 5.14, 5.15, 15.6_

  - [x] 9.2 Implementar a interface do formulário
    - Criar `BarraProgresso` (`role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`), o campo monetário com `Mascara_Moeda` (`R$ 0,00` ao perder o foco vazio, vazio durante a digitação), as etapas de renda, gastos e objetivo e a `FormularioPage` real, substituindo a provisória
    - Associar erros por `aria-describedby` e mover o foco ao primeiro campo inválido
    - _Requirements: 5.1, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 6.1, 6.6, 6.8, 7.6, 15.1, 15.3, 15.4, 15.5, 15.6_

  - [x] 9.3 Escrever teste de propriedade de navegação entre etapas
    - **Property 9: Navegação entre etapas preserva os valores preenchidos**
    - **Validates: Requirements 5.4**

  - [x] 9.4 Escrever teste de propriedade do cálculo de progresso
    - **Property 10: Cálculo de progresso da Barra_Progresso**
    - **Validates: Requirements 5.2, 15.3, 15.4**

  - [x] 9.5 Escrever testes de exemplo do formulário
    - Testar o fluxo completo de 3 etapas, o foco no primeiro campo inválido, o debounce do rascunho e a falha de salvamento
    - _Requirements: 5.3, 5.5, 5.11, 5.12, 5.13, 15.6_

- [x] 10. Implementar a página de resultado
  - [x] 10.1 Implementar os hooks `useDiagnostico` e `useOnlineStatus`
    - `useDiagnostico` carrega a Simulacao, dispara uma única chamada ao Gemini quando não há Diagnostico salvo (ref de requisição em andamento, seguro sob StrictMode), salva o resultado, expõe `estado`, `erro`, `diagnostico` e `regenerar`, e cancela via `AbortController` ao desmontar descartando respostas tardias
    - Preservar o Diagnostico anterior quando "Gerar novamente" ou "Tentar novamente" falhar
    - `useOnlineStatus` expõe o estado online/offline pelos eventos `online` e `offline`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.10, 11.11, 11.12, 12.3, 12.5, 12.6, 12.9, 12.12_

  - [x] 10.2 Implementar a `ResultadoPage` e seus componentes
    - Criar o resumo da Simulacao (valores em BRL, saldo mensal, prazo em meses), os 4 cartões de insight com ícones distintos de lucide-react, os Skeletons com o formato dos cartões e a região `aria-live="polite"` sempre presente
    - Criar o componente de erro com mensagem por tipo, instrução de `.env` para erro de configuração, `role="alert"` e botão "Tentar novamente"
    - Criar as ações "Nova simulação", "Histórico" e "Gerar novamente" (desabilitada durante o carregamento) e o aviso de ausência de conexão
    - Exibir "simulação não encontrada" com ação de ir ao histórico, sem chamar o Servico_IA
    - Substituir a `ResultadoPage` provisória
    - _Requirements: 2.2, 2.8, 11.5, 11.6, 11.7, 11.8, 11.9, 12.1, 12.2, 12.4, 12.7, 12.8, 12.10, 12.12_

  - [x] 10.3 Escrever testes de exemplo da página de resultado
    - Testar carregamento com Skeletons, um exemplo de erro por tipo de `ErroServicoIA`, sucesso, "Gerar novamente", uma única chamada sob StrictMode e cancelamento ao desmontar, com `fetch` mockado
    - _Requirements: 11.1, 11.2, 11.4, 11.10, 12.1, 12.5, 12.6, 12.7_

- [x] 11. Implementar o histórico de simulações
  - [x] 11.1 Implementar a `HistoricoPage`
    - Criar `src/utils/truncate.ts` (100 caracteres com indicação de truncamento) e `src/utils/dateFormat.ts` (dd/mm/aaaa)
    - Listar as simulações em ordem decrescente de data com data, tipo, descrição truncada, valor-alvo, prazo e "Com diagnóstico" ou "Sem diagnóstico"
    - Implementar "Abrir" (navega para `/resultado/:id`), "Excluir" com confirmação "Confirmar" e "Cancelar", mensagem de erro quando a exclusão falhar e estado de lista vazia com link para nova simulação
    - Substituir a `HistoricoPage` provisória
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.10_

  - [x] 11.2 Escrever teste de propriedade de truncamento da descrição
    - **Property 27: Truncamento de descrição no histórico**
    - **Validates: Requirements 13.2**

  - [x] 11.3 Escrever testes de exemplo do histórico
    - Testar abrir, excluir com confirmação e com cancelamento, lista vazia e falha de exclusão
    - _Requirements: 13.3, 13.4, 13.5, 13.6, 13.7, 13.10_

- [x] 12. Implementar o chat com o Educador Financeiro
  - [x] 12.1 Implementar `useChatEducador` e a validação da pergunta
    - Adicionar `validarPerguntaChat` em `src/utils/validation.ts` (1 a 500 caracteres após `trim`)
    - Implementar o hook com envio da pergunta, montagem do prompt via `construirPromptChat`, indicador de digitação, persistência do histórico a cada mensagem, retry da mesma pergunta sem duplicá-la, erro por tipo e limpeza de conversa
    - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.7, 14.8, 14.9, 14.10, 14.11, 14.14_

  - [x] 12.2 Implementar o componente `ChatEducador` e integrá-lo à `ResultadoPage`
    - Criar a lista de mensagens em ordem cronológica, o campo de entrada com aviso de limite de 500 caracteres, o botão "Enviar" desabilitado durante o processamento, o indicador de digitação em Skeleton, o erro com "Tentar novamente", o scroll automático até a última mensagem, "Limpar conversa" com confirmação e o aviso educativo permanente
    - Exibir o chat abaixo do Diagnostico somente quando a Simulacao tiver Diagnostico e restaurar a conversa salva
    - _Requirements: 14.1, 14.6, 14.7, 14.8, 14.9, 14.10, 14.12, 14.13, 14.14, 14.16, 12.4_

  - [x] 12.3 Escrever teste de propriedade de validação da pergunta
    - **Property 28: Validação de tamanho da pergunta do chat**
    - **Validates: Requirements 14.2, 14.7, 14.8**

  - [x] 12.4 Escrever testes de propriedade e de exemplo do chat
    - **Property 30: Round-trip de persistência do histórico de chat**
    - **Validates: Requirements 14.5, 14.6, 14.15**
    - Testar também o envio, o retry sem duplicação e a limpeza de conversa com confirmação e cancelamento

- [x] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 14. Documentação e verificação final
  - [x] 14.1 Criar o `README.md` em português do Brasil
    - Incluir, nesta ordem, as seções "O que o projeto faz", "Como executar", "Tecnologias", "Melhoria implementada", "Como testar o fluxo principal", "Aprendizados", "Prints" e "Estrutura de pastas"
    - Em "Como executar": pré-requisitos com versão mínima do Node.js, instalação, criação do `.env` a partir de `.env.example`, obtenção da chave do Gemini, `npm run dev` e `npm run build`, em passos numerados com blocos de código
    - Em "Melhoria implementada": histórico de simulações, Chat_Educador e experiência de loading e erro
    - Em "Como testar o fluxo principal": passos numerados com resultado esperado (formulário, envio, diagnóstico, chat, exclusão pelo histórico)
    - Em "Prints": cinco imagens com texto alternativo (tela inicial, resultado, histórico, chat, tema escuro)
    - Em "Estrutura de pastas": pastas de primeiro nível com descrição de uma linha
    - Avisar que a chave fica visível no pacote do navegador, recomendar restrição por referrer, por API e cota máxima, e instruir a não versionar o `.env`, sem nenhum valor real de chave
    - _Requirements: 10.7, 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9_

  - [x] 14.2 Ajustes finais de lint, formatação e build
    - Executar `npm run format`, `npm run lint`, `npm run test` e `npm run build` e corrigir todos os problemas encontrados, sem erros de tipo e sem uso de `any`
    - _Requirements: 1.4, 1.5, 1.8, 1.9, 4.7_

- [x] 15. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tarefas marcadas com `*` são opcionais (testes) e podem ser puladas para um MVP mais rápido.
- Cada tarefa referencia requisitos específicos para rastreabilidade.
- Os testes de propriedade validam as propriedades de correção universais do design; os testes de exemplo validam comportamentos de UI e casos de borda.
- As páginas provisórias criadas na tarefa 7.2 são substituídas pelas tarefas 9.2, 10.2 e 11.1, então nenhum código fica órfão.
- Chamadas reais ao Gemini nunca ocorrem nos testes: `fetch` é sempre mockado.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.6", "3.1", "5.1", "8.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.7", "2.8", "2.9", "2.10", "3.2", "3.3", "3.4", "3.5", "3.6", "4.1", "5.2", "5.3", "5.4", "5.5", "5.6", "7.1", "8.2", "8.3"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4", "4.5", "5.7", "5.8", "7.2", "9.1"] },
    { "id": 5, "tasks": ["7.3", "9.2", "9.3", "9.4", "10.1", "11.1"] },
    { "id": 6, "tasks": ["9.5", "10.2", "11.2", "11.3", "12.1"] },
    { "id": 7, "tasks": ["10.3", "12.2", "12.3"] },
    { "id": 8, "tasks": ["12.4", "14.1"] },
    { "id": 9, "tasks": ["14.2"] }
  ]
}
```
