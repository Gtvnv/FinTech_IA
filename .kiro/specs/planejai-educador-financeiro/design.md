# Documento de Design

## Overview

O Planej.ai é uma aplicação web de página única, somente front-end, construída com React 19, TypeScript, Vite, Tailwind CSS 4 e react-router-dom 7. A aplicação coleta dados financeiros da pessoa usuária em um formulário multi-step, persiste tudo em `localStorage`, monta um prompt estruturado e determinístico a partir desses dados, envia o prompt à API do Google Gemini e exibe o diagnóstico resultante em uma página de resultado. O escopo também cobre histórico de simulações, um chat de acompanhamento sobre a simulação e uma experiência cuidada de loading/erro.

A aplicação não possui backend próprio: toda lógica de negócio roda no navegador, e a única comunicação de rede é a chamada direta do navegador para a API REST do Gemini (`generateContent`), autenticada pela chave lida de `import.meta.env.VITE_GEMINI_API_KEY`.

Decisões centrais de design:

- **Separação estrita entre lógica pura e UI**: validação de formulário, máscara de moeda, construção de prompt, parsing de resposta do Gemini e persistência em `localStorage` são implementadas como funções puras e testáveis isoladamente, sem dependência de React. Isso viabiliza testes baseados em propriedades (PBT) sem necessidade de renderização.
- **Camada de armazenamento única**: todo acesso ao `localStorage` passa por um módulo central (`src/services/storageService.ts`), responsável por prefixar chaves com `planejai:`, serializar/desserializar JSON e isolar falhas por chave.
- **Contratos de dados centrais em `src/data`**: tipos TypeScript (`Simulacao`, `Diagnostico`, `MensagemChat`, etc.) e esquemas de validação ficam centralizados, usados tanto pelo formulário quanto pela camada de persistência e pelo construtor de prompt.
- **Biblioteca de PBT**: `fast-check`, a biblioteca de testes baseados em propriedades padrão para o ecossistema TypeScript/JavaScript, integrável com Vitest ([fast-check.dev](https://fast-check.dev/)).

## Architecture

### Visão geral de camadas

```mermaid
graph TD
    subgraph UI["Camada de UI (src/pages, src/components)"]
        FORM[Formulario_Simulacao]
        RESULT[Pagina_Resultado]
        HIST[Pagina_Historico]
        CHAT[Chat_Educador]
        LAYOUT[Layout raiz / Header / Tema]
    end

    subgraph APP["Camada de aplicação (src/hooks, src/context)"]
        HOOKFORM[useFormularioSimulacao]
        HOOKDIAG[useDiagnostico]
        HOOKCHAT[useChatEducador]
        THEMECTX[ThemeContext]
    end

    subgraph DOMAIN["Lógica pura (src/utils, src/services)"]
        MASK[currencyMask]
        VALID[validation]
        PROMPT[promptBuilder]
        PARSE[geminiResponseParser]
    end

    subgraph INFRA["Infraestrutura (src/services)"]
        STORAGE[storageService]
        GEMINI[geminiService]
    end

    FORM --> HOOKFORM --> VALID
    HOOKFORM --> MASK
    HOOKFORM --> STORAGE
    RESULT --> HOOKDIAG --> GEMINI
    HOOKDIAG --> PROMPT
    GEMINI --> PARSE
    HOOKDIAG --> STORAGE
    HIST --> STORAGE
    CHAT --> HOOKCHAT --> GEMINI
    HOOKCHAT --> STORAGE
    LAYOUT --> THEMECTX --> STORAGE
    GEMINI -->|HTTPS| EXT[(API Gemini)]
```

### Estrutura de pastas

```
src/
  components/
    features/      # componentes específicos de uma feature (ex.: EtapaRenda, CartaoDiagnostico, MensagemChatItem)
    layout/         # RootLayout, Header, ThemeToggle
    shared/         # Button, Input, Divider, Header, PageHero, Skeleton wrappers
  context/          # ThemeContext
  data/             # tipos e constantes (Simulacao, Diagnostico, MensagemChat, limites/validação)
  hooks/             # useFormularioSimulacao, useDiagnostico, useChatEducador, useTheme, useOnlineStatus
  pages/             # FormularioPage, ResultadoPage, HistoricoPage, NotFoundPage
  services/          # storageService, geminiService, promptBuilder
  styles/            # theme.css, globals.css
  utils/             # currencyMask, validation, dateFormat, truncate
```

### Fluxo principal (criação de simulação até diagnóstico)

```mermaid
sequenceDiagram
    participant U as Pessoa usuária
    participant F as Formulario_Simulacao
    participant S as storageService
    participant R as Pagina_Resultado
    participant P as promptBuilder
    participant G as geminiService

    U->>F: preenche etapas (renda, gastos, objetivo)
    F->>S: salva rascunho (debounce ≤ 1s)
    U->>F: conclui última etapa
    F->>S: cria e salva Simulacao
    F->>R: navega para /resultado/:id
    R->>S: lê Simulacao por id
    alt sem Diagnostico salvo
        R->>P: constroi prompt(Simulacao)
        R->>G: enviarDiagnostico(prompt)
        G-->>R: Diagnostico | erro
        R->>S: salva Diagnostico na Simulacao
    else com Diagnostico salvo
        R->>R: exibe Diagnostico salvo
    end
```

## Components and Interfaces

### `src/data/types.ts`

Define os tipos centrais usados por toda a aplicação:

```typescript
export type TipoObjetivo = "viagem" | "compra" | "outro";

export interface Simulacao {
  id: string;
  criadoEm: string; // ISO 8601
  renda: number;
  gastosFixos: number;
  gastosVariaveis: number;
  objetivo: {
    tipo: TipoObjetivo;
    descricao: string;
    valorAlvo: number;
    prazoMeses: number;
  };
  diagnostico?: Diagnostico;
}

export interface Diagnostico {
  resumo: string;
  sugestoes: string[];
  rendaExtra: string[];
  planoAcao: string[];
}

export type PapelMensagem = "usuario" | "educador";

export interface MensagemChat {
  id: string;
  papel: PapelMensagem;
  texto: string;
  criadoEm: string; // ISO 8601
}

export type TipoErroServicoIA =
  | "configuracao"
  | "conexao"
  | "limite-uso"
  | "chave-invalida"
  | "indisponibilidade"
  | "tempo-esgotado"
  | "resposta-invalida";

export interface ErroServicoIA {
  tipo: TipoErroServicoIA;
  mensagem: string;
}
```

### `src/utils/currencyMask.ts`

Função pura responsável pela Mascara_Moeda (Requirement 6):

```typescript
export function digitosParaCentavos(digitos: string): number; // trata "" como 0
export function formatarBRL(valorEmReais: number): string; // "R$ 1.234,56"
export function parsearBRL(textoFormatado: string): number; // inverso de formatarBRL
export function aplicarEntradaMascarada(valorAtualExibido: string, tecla: string): string;
```

- `digitosParaCentavos` extrai apenas os caracteres `0-9` da entrada, descartando o restante (Requirement 6.3), e interpreta a sequência resultante como centavos (Requirement 6.2).
- `formatarBRL`/`parsearBRL` formam o par round-trip exigido pelo Requirement 6.5, com limite superior de 1.000.000.000.000,00 (exclusivo) aplicado antes da formatação (Requirement 6.7).
- O componente de Input monetário usa `digitosParaCentavos` + `formatarBRL` a cada tecla e nunca armazena o valor cru digitado, satisfazendo Requirement 6.1 e 6.8 (campo pode ficar vazio durante a digitação, mas ao perder o foco Requirement 6.6 aplica `formatarBRL(0)`).

### `src/utils/validation.ts`

Validações puras usadas pelo formulário (Requirement 5):

```typescript
export interface ResultadoValidacao {
  valido: boolean;
  erro?: string;
}

export function validarRenda(valor: number): ResultadoValidacao;
export function validarGasto(valor: number): ResultadoValidacao;
export function validarDescricaoObjetivo(texto: string): ResultadoValidacao;
export function validarValorAlvo(valor: number): ResultadoValidacao;
export function validarPrazoMeses(valor: number): ResultadoValidacao;
```

Todos os limites (faixas numéricas, tamanho de string, casas decimais) seguem exatamente os critérios de aceitação do Requirement 5 e são centralizados em constantes em `src/data/limites.ts`, evitando números mágicos duplicados entre validação, máscara e construtor de prompt.

### `src/services/storageService.ts`

Camada única de acesso ao `localStorage` (Requirement 7):

```typescript
export type ChaveArmazenamento =
  | "planejai:simulacoes"
  | "planejai:rascunho"
  | "planejai:tema"
  | `planejai:chat:${string}`; // chat:{simulacaoId}

export interface ResultadoLeitura<T> {
  valor: T;
  corrompido: boolean;
}

export function lerChave<T>(chave: ChaveArmazenamento, valorPadrao: T): ResultadoLeitura<T>;
export function gravarChave<T>(chave: ChaveArmazenamento, valor: T): { sucesso: boolean; erro?: string };
export function removerChave(chave: ChaveArmazenamento): { sucesso: boolean; erro?: string };
```

- `lerChave` faz `JSON.parse` dentro de um `try/catch`; se o conteúdo não for JSON válido ou não corresponder ao formato esperado (validado por um type guard específico por chave), retorna `valorPadrao` com `corrompido: true` e **não** remove nem altera as demais chaves (Requirement 7.5).
- `gravarChave` captura exceções de cota excedida (`QuotaExceededError`) ou indisponibilidade de `localStorage`, retornando `sucesso: false` sem alterar o valor previamente gravado (Requirement 7.6).
- Operações de alto nível (`salvarSimulacao`, `obterSimulacoes`, `removerSimulacao`, `salvarRascunho`, `obterRascunho`, `removerRascunho`, `salvarTema`, `obterTema`, `salvarHistoricoChat`, `obterHistoricoChat`, `removerHistoricoChat`) são expostas a partir desse módulo e usadas pelos hooks, nunca pelos componentes de UI diretamente.
- `salvarSimulacao` aplica a política de limite de 50 itens (Requirement 13.9): ao atingir 50 simulações salvas, remove a de `criadoEm` mais antiga antes de adicionar a nova.
- A exclusão de uma simulação (Requirement 13.10) remove primeiro o histórico do chat associado; se essa remoção falhar, a simulação não é removida (operação atômica simulada por ordem de chamadas com rollback em memória antes de persistir).

### `src/services/promptBuilder.ts`

Implementa o Construtor_Prompt (Requirement 8) como função pura:

```typescript
export function construirPromptDiagnostico(simulacao: SimulacaoEntrada): string;
export function construirPromptChat(
  simulacao: SimulacaoEntrada,
  diagnostico: Diagnostico,
  historico: MensagemChat[], // até as 10 mais recentes, em ordem cronológica
  pergunta: string
): string;
```

- `construirPromptDiagnostico` monta as quatro seções fixas (papel, contexto, tarefa, formato de saída), calcula saldo mensal (`renda - gastosFixos - gastosVariaveis`) e valor mensal necessário (`valorAlvo / prazoMeses`), ambos formatados com `formatarBRL`, incluindo sinal negativo textual quando o saldo for negativo (Requirement 8.2).
- Nenhuma das duas funções usa `Date.now()`, `Math.random()` ou qualquer estado externo: a saída é determinística em função exclusiva dos argumentos (Requirement 8.5).
- Validação de entrada (campos ausentes, não finitos, negativos, prazo não inteiro ou `< 1`) ocorre antes de qualquer concatenação de string; em caso de inválido, lança `PromptBuilderError` com o nome do campo e nenhuma string parcial é retornada (Requirement 8.6).
- `construirPromptChat` reaproveita `construirPromptDiagnostico` para a seção de contexto e adiciona a seção de histórico de conversa, truncando para as 10 mensagens mais recentes mantendo a ordem cronológica (Requirement 14.3).

### `src/services/geminiService.ts`

Encapsula a chamada HTTP ao Gemini (Requirement 9):

```typescript
export async function gerarDiagnostico(
  prompt: string,
  opcoes?: { signal?: AbortSignal }
): Promise<Diagnostico>; // lança ErroServicoIA

export async function gerarRespostaChat(
  prompt: string,
  opcoes?: { signal?: AbortSignal }
): Promise<string>; // lança ErroServicoIA
```

- Lê a Chave_API de `import.meta.env.VITE_GEMINI_API_KEY`; se ausente/vazia, lança `ErroServicoIA` do tipo `"configuracao"` **sem** disparar requisição de rede (Requirement 9.6, 10.5).
- Monta a URL do endpoint REST `generateContent` do Gemini via HTTPS, usando `import.meta.env.VITE_GEMINI_MODEL` quando não vazio, ou um modelo padrão constante em código quando ausente/vazio (Requirement 9.2, 9.3).
- Define `generationConfig.responseMimeType = "application/json"` na requisição para que o Gemini retorne diretamente um JSON, reduzindo a chance de texto fora do JSON ([Especificar tipo de resposta MIME para a API Gemini, Google Cloud](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/samples/generativeaionvertexai-gemini-controlled-generation-response-schema)).
- Usa `AbortController` com timeout de 30 segundos (Requirement 9.11); o `AbortSignal` externo opcional permite que a Pagina_Resultado cancele a chamada ao desmontar o componente (Requirement 12.6).
- Mapeia a resposta para `ErroServicoIA` conforme a tabela de status HTTP do Requirement 9 (rede → `conexao`; 429 → `limite-uso`; 400/401/403 → `chave-invalida`; 500–599 → `indisponibilidade`; timeout → `tempo-esgotado`; 2xx com corpo inválido ou qualquer outro código → `resposta-invalida`).
- Delega o parsing e validação estrutural do corpo 2xx para `geminiResponseParser` (função pura e testável isoladamente), que valida os quatro campos do Diagnostico (tipos, tamanhos de lista 1–20/0–20, strings não vazias) antes de retornar; nunca retorna um `Diagnostico` parcial (Requirement 9.4, 9.5).
- Nenhuma mensagem de erro produzida por este módulo inclui o valor da Chave_API ou a URL completa com a chave (Requirement 10.4, 10.6); a URL é logada, quando necessário em desenvolvimento, apenas com a chave redigida.

### `src/context/ThemeContext.tsx`

```typescript
export type Tema = "claro" | "escuro";

export function resolverTemaInicial(
  temaSalvo: string | null,
  prefersDark: boolean
): Tema;

export const ThemeProvider: React.FC<{ children: React.ReactNode }>;
export function useTheme(): { tema: Tema; alternarTema: () => void };
```

- `resolverTemaInicial` é uma função pura: se `temaSalvo` for exatamente `"claro"` ou `"escuro"`, retorna esse valor (Requirement 3.4); caso contrário (incluindo `null`, string vazia ou qualquer valor inesperado), retorna `"escuro"` quando `prefersDark` for `true` e `"claro"` caso contrário (Requirement 3.5, 3.7).
- `ThemeProvider` chama `resolverTemaInicial` de forma síncrona durante a inicialização do estado (antes do primeiro `render` visível) e aplica o tema via atributo `data-tema` no elemento raiz, lido pelas variáveis CSS de `src/styles/theme.css`.
- `alternarTema` grava a escolha oposta via `storageService.salvarTema`, sobrescrevendo qualquer valor anterior (Requirement 3.3).

### Hooks de aplicação

- **`useFormularioSimulacao`**: gerencia estado das 3 etapas, validação por etapa, navegação (`avancar`, `voltar`), persistência de rascunho com debounce de 1s, e submissão final (criação + persistência da `Simulacao` + navegação para `/resultado/:id`). Expõe foco automático no primeiro campo inválido (Requirement 15.6).
- **`useDiagnostico`**: dado um `simulacaoId`, carrega a `Simulacao`; se não houver `diagnostico` salvo, dispara exatamente uma chamada a `gerarDiagnostico` (protegida por uma ref de "requisição em andamento" para evitar duplicação sob StrictMode — Requirement 12.5); expõe `estado` (`"carregando" | "sucesso" | "erro"`), `erro`, `diagnostico` e `regenerar()`.
- **`useChatEducador`**: gerencia envio de perguntas, histórico persistido, indicador de digitação, retry e limpeza de conversa (Requirement 14).
- **`useOnlineStatus`**: expõe o status online/offline do navegador via eventos `online`/`offline` (Requirement 12.12).

### Componentes compartilhados (`src/components/shared`)

- **Button**: variantes `"primaria" | "secundaria" | "perigo"` (padrão `"primaria"`), desabilita via atributo nativo `disabled` quando `disabled={true}`.
- **Input**: aceita `label`, `error?`, `id?` (gera id único via `useId` do React quando omitido), associa `htmlFor`/`id` e, quando há `error`, define `aria-invalid="true"` e `aria-describedby` apontando para o elemento da mensagem.
- **Divider**, **Header**, **PageHero**: componentes visuais de apoio, sem lógica de negócio.

## Data Models

```mermaid
erDiagram
    SIMULACAO {
        string id
        string criadoEm
        number renda
        number gastosFixos
        number gastosVariaveis
        string objetivoTipo
        string objetivoDescricao
        number objetivoValorAlvo
        number objetivoPrazoMeses
    }
    DIAGNOSTICO {
        string resumo
        string[] sugestoes
        string[] rendaExtra
        string[] planoAcao
    }
    MENSAGEM_CHAT {
        string id
        string papel
        string texto
        string criadoEm
    }
    SIMULACAO ||--o| DIAGNOSTICO : "possui"
    SIMULACAO ||--o{ MENSAGEM_CHAT : "possui histórico"
```

Chaves de `localStorage` (todas sob o prefixo `planejai:`):

| Chave | Conteúdo | Formato |
|---|---|---|
| `planejai:simulacoes` | Lista de até 50 `Simulacao` | `Simulacao[]` serializado em JSON |
| `planejai:rascunho` | Rascunho do formulário em preenchimento | `{ etapa: number; valores: Partial<SimulacaoEntrada> }` |
| `planejai:tema` | Preferência de tema | `"claro" \| "escuro"` |
| `planejai:chat:{simulacaoId}` | Histórico de chat de uma simulação | `MensagemChat[]` serializado em JSON |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Round-trip da máscara de moeda

Para todo número `n` não negativo, com no máximo duas casas decimais e abaixo de 1.000.000.000.000, converter `n` para texto formatado em BRL com `formatarBRL` e depois converter esse texto de volta com `parsearBRL` produz exatamente `n`.

**Validates: Requirements 6.4, 6.5**

### Property 2: Dígitos digitados são interpretados como centavos

Para toda string composta apenas de dígitos `0-9` com tamanho entre 1 e 14, `digitosParaCentavos` seguida de `formatarBRL` produz uma string no formato `R$ <milhares>,<dois dígitos>` cujo valor numérico, multiplicado por 100, é igual ao número formado pelos dígitos de entrada interpretados em base 10.

**Validates: Requirements 6.1, 6.2**

### Property 3: Caracteres não numéricos são invariantes para a máscara

Para toda string arbitrária contendo uma mistura de dígitos e caracteres não numéricos, o resultado de `digitosParaCentavos` aplicado a essa string é igual ao resultado de `digitosParaCentavos` aplicado à mesma string após remover todos os caracteres não numéricos (propriedade metamórfica de invariância).

**Validates: Requirements 6.3**

### Property 4: Limite superior da máscara nunca é excedido

Para todo valor atual exibido pela Mascara_Moeda e toda tecla numérica adicional que faria o valor resultante atingir ou ultrapassar 1.000.000.000.000,00, `aplicarEntradaMascarada` retorna o valor exibido anteriormente, inalterado.

**Validates: Requirements 6.7**

### Property 5: Validação de faixa de renda

Para todo número gerado aleatoriamente (incluindo negativos, zero, valores com mais de duas casas decimais e valores acima do limite), `validarRenda` retorna `valido: true` se, e somente se, o número for maior que 0, menor ou igual a 999.999.999,99 e tiver no máximo duas casas decimais.

**Validates: Requirements 5.6, 5.10**

### Property 6: Validação de faixa de gastos e de valor-alvo

Para todo número gerado aleatoriamente, `validarGasto` retorna `valido: true` se, e somente se, o número estiver entre 0 e 999.999.999,99 com no máximo duas casas decimais; `validarValorAlvo` retorna `valido: true` se, e somente se, o número for maior que 0, menor ou igual a 999.999.999,99 e tiver no máximo duas casas decimais.

**Validates: Requirements 5.7, 5.8**

### Property 7: Validação de prazo em meses

Para todo valor gerado aleatoriamente (inteiros, decimais, negativos, zero e valores acima de 600), `validarPrazoMeses` retorna `valido: true` se, e somente se, o valor for um número inteiro entre 1 e 600, inclusive.

**Validates: Requirements 5.8, 5.9**

### Property 8: Validação de descrição do objetivo

Para toda string gerada aleatoriamente (incluindo vazia e com mais de 200 caracteres), `validarDescricaoObjetivo` retorna `valido: true` se, e somente se, o tamanho da string estiver entre 1 e 200 caracteres.

**Validates: Requirements 5.8**

### Property 9: Navegação entre etapas preserva os valores preenchidos

Para toda combinação de valores válidos preenchidos nas 3 etapas do formulário, avançar de uma etapa para a seguinte e depois voltar à etapa anterior preserva exatamente os mesmos valores em todos os campos de todas as etapas.

**Validates: Requirements 5.4**

### Property 10: Cálculo de progresso da Barra_Progresso

Para todo número de etapas concluídas entre 0 e o total de etapas (inclusive), a porcentagem exibida pela Barra_Progresso é igual a `round((etapasConcluidas / totalEtapas) * 100)`, e `aria-valuenow` é igual ao número da etapa atual (um inteiro entre 1 e `aria-valuemax`).

**Validates: Requirements 5.2, 15.3, 15.4**

### Property 11: Round-trip de persistência da Simulacao

Para toda `Simulacao` válida gerada aleatoriamente (respeitando as faixas dos Requirements 5.6–5.9), salvar a simulação no Armazenamento_Local e em seguida lê-la produz uma `Simulacao` equivalente, com todos os campos de valor idênticos.

**Validates: Requirements 5.11, 7.2, 7.3, 7.4**

### Property 12: Rascunho restaurado é idêntico ao rascunho salvo

Para todo rascunho válido gerado aleatoriamente (valores parciais de qualquer etapa e número de etapa entre 1 e 3), salvar o rascunho e depois abrir o formulário restaura exatamente os mesmos valores e a mesma etapa.

**Validates: Requirements 5.14**

### Property 13: Conteúdo corrompido de uma chave não afeta as demais

Para toda string arbitrária gravada diretamente sob uma chave `planejai:*` que não seja um JSON válido ou não corresponda ao formato esperado dessa chave, e para todo conjunto de valores válidos previamente gravados sob as demais chaves `planejai:*`, ler a chave corrompida retorna o valor padrão dessa chave, e ler as demais chaves retorna exatamente os valores previamente gravados, inalterados.

**Validates: Requirements 7.5**

### Property 14: Falha de escrita preserva o valor anterior

Para todo valor previamente gravado com sucesso em uma chave `planejai:*`, se uma escrita subsequente para essa chave falhar (simulada por mock de exceção de armazenamento), `gravarChave` sinaliza a falha ao chamador e uma leitura posterior da mesma chave retorna o valor gravado anteriormente, sem alteração.

**Validates: Requirements 7.6**

### Property 15: Determinismo do Construtor_Prompt

Para toda `Simulacao` válida gerada aleatoriamente, construir o prompt de diagnóstico duas vezes a partir dos mesmos dados produz duas strings idênticas caractere a caractere.

**Validates: Requirements 8.5, 8.7**

### Property 16: Estrutura e cálculos do prompt de diagnóstico

Para toda `Simulacao` válida gerada aleatoriamente, o prompt produzido por `construirPromptDiagnostico` contém as quatro seções (papel, contexto, tarefa, formato de saída) em ordem crescente de posição na string, e contém o saldo mensal (`renda - gastosFixos - gastosVariaveis`) e o valor mensal necessário (`valorAlvo / prazoMeses`) formatados em BRL com duas casas decimais, com sinal negativo textual presente se, e somente se, o saldo mensal calculado for negativo.

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 17: Entradas inválidas são sempre rejeitadas sem prompt parcial

Para toda `Simulacao` malformada gerada aleatoriamente (com um campo obrigatório ausente, um valor numérico não finito, renda ou gastos negativos, valor-alvo menor ou igual a zero, ou prazo não inteiro ou menor que 1), `construirPromptDiagnostico` lança um erro identificando o campo inválido e não retorna nenhuma string.

**Validates: Requirements 8.6**

### Property 18: Seleção de modelo do Gemini

Para toda string gerada aleatoriamente usada como `VITE_GEMINI_MODEL` (incluindo string vazia), a função de seleção de modelo usada por `geminiService` retorna essa string quando ela não for vazia, e retorna o modelo padrão constante em código quando ela for vazia ou ausente.

**Validates: Requirements 9.2, 9.3**

### Property 19: Parsing válido do corpo de resposta do Gemini

Para todo corpo de resposta JSON gerado aleatoriamente que respeita o formato exigido (campo `resumo` como string não vazia; `sugestoes` e `planoAcao` como listas de 1 a 20 strings não vazias; `rendaExtra` como lista de 0 a 20 strings não vazias), `geminiResponseParser` retorna um `Diagnostico` cujos campos são exatamente iguais aos do corpo de entrada.

**Validates: Requirements 9.4**

### Property 20: Corpo de resposta malformado nunca produz Diagnostico parcial

Para todo corpo de resposta gerado aleatoriamente que viole o formato exigido (JSON inválido, campo ausente, tipo incorreto, string vazia onde não permitido, ou lista fora dos limites de tamanho), `geminiResponseParser` sinaliza um erro de resposta inválida e não retorna nenhum `Diagnostico`.

**Validates: Requirements 9.5**

### Property 21: Mapeamento de status HTTP para tipo de erro

Para todo código de status HTTP gerado aleatoriamente, a função de mapeamento de `geminiService` classifica o erro como `"limite-uso"` se e somente se o código for 429; como `"chave-invalida"` se e somente se o código estiver em {400, 401, 403}; como `"indisponibilidade"` se e somente se o código estiver entre 500 e 599; e como `"resposta-invalida"` para qualquer outro código fora da faixa 200–299.

**Validates: Requirements 9.7, 9.8, 9.9, 9.10, 9.12**

### Property 22: Round-trip de serialização do Diagnostico

Para todo `Diagnostico` válido gerado aleatoriamente, serializar em JSON e desserializar novamente produz um `Diagnostico` equivalente, com os mesmos valores em `resumo`, `sugestoes`, `rendaExtra` e `planoAcao`, preservando a ordem dos itens de cada lista.

**Validates: Requirements 9.13**

### Property 23: Mensagens de erro nunca expõem a Chave_API

Para todo tipo de erro conhecido do Servico_IA e todo valor arbitrário de Chave_API usado internamente, a mensagem de erro produzida para exibição à pessoa usuária não contém esse valor como substring.

**Validates: Requirements 10.4, 10.6**

### Property 24: Associação de rótulo, erro e id no Input

Para todo texto de rótulo e todo texto de mensagem de erro gerados aleatoriamente (incluindo ausência de `id` informado), o Input renderizado associa `label` e campo via `htmlFor`/`id` iguais e, quando há mensagem de erro, define `aria-invalid="true"` e um `aria-describedby` que referencia o `id` do elemento que contém exatamente essa mensagem.

**Validates: Requirements 4.4, 4.5**

### Property 25: Unicidade de id gerado para múltiplos Inputs

Para qualquer quantidade `N` (1 a 50) de instâncias de Input renderizadas simultaneamente sem `id` informado, todos os `N` ids gerados são distintos entre si.

**Validates: Requirements 4.6**

### Property 26: Ordenação e limite do histórico de simulações

Para toda lista de `Simulacao` geradas aleatoriamente (até 200 itens, com datas de criação arbitrárias), a lista exibida pela Pagina_Historico está ordenada em ordem decrescente de `criadoEm` e contém no máximo 50 itens; ao salvar uma 51ª simulação quando já existem 50, a simulação removida é sempre a de `criadoEm` mais antiga entre as 51.

**Validates: Requirements 13.1, 13.9**

### Property 27: Truncamento de descrição no histórico

Para toda string de descrição gerada aleatoriamente, a exibição no item do histórico é igual à própria string quando seu tamanho é menor ou igual a 100 caracteres, e é igual aos primeiros 100 caracteres seguidos de indicação de truncamento quando seu tamanho excede 100 caracteres.

**Validates: Requirements 13.2**

### Property 28: Validação de tamanho da pergunta do chat

Para toda string gerada aleatoriamente usada como pergunta do Chat_Educador, o envio é aceito se, e somente se, a string após remover espaços nas extremidades tiver entre 1 e 500 caracteres.

**Validates: Requirements 14.2, 14.7, 14.8**

### Property 29: Seleção das mensagens mais recentes do chat para o prompt

Para todo histórico de `MensagemChat` gerado aleatoriamente com tamanho entre 0 e 100, a lista incluída no prompt do chat contém exatamente as últimas `min(10, tamanho do histórico)` mensagens, na mesma ordem cronológica em que aparecem no histórico original.

**Validates: Requirements 14.3**

### Property 30: Round-trip de persistência do histórico de chat

Para todo histórico de `MensagemChat` válido gerado aleatoriamente, salvar o histórico no Armazenamento_Local e em seguida lê-lo produz uma lista equivalente, com as mesmas mensagens, o mesmo conteúdo de cada campo e a mesma ordem.

**Validates: Requirements 14.5, 14.6, 14.15**

## Property Reflection

Antes de finalizar a lista acima, propriedades candidatas redundantes foram eliminadas ou consolidadas:

- A propriedade de exibição formatada ao digitar (Requirement 6.1) foi absorvida pela Property 2 (interpretação de dígitos como centavos), pois ambas descrevem a mesma função `digitosParaCentavos` + `formatarBRL`.
- A conversão texto→número e número→texto (Requirement 6.4) foi absorvida pela Property 1 (round-trip), que já implica a correção de ambas as direções.
- A leitura ao carregar a aplicação (Requirement 7.2) e a serialização/desserialização em JSON (Requirement 7.3) foram absorvidas pela Property 11 (round-trip de persistência da Simulacao), que exercita gravação, serialização, leitura e desserialização em um único enunciado.
- A propriedade de função pura sem efeitos colaterais do Construtor_Prompt (Requirement 8.7) é uma consequência direta da Property 15 (determinismo): uma função com efeitos colaterais ou dependência de estado externo não produziria saídas idênticas de forma confiável em execuções repetidas com a mesma entrada.
- A seleção de modelo padrão quando a variável está ausente (Requirement 9.3) foi unificada com a Property 18 (seleção de modelo), cobrindo string vazia e não vazia no mesmo enunciado em vez de duas propriedades separadas.
- A validação de renda menor ou igual a zero (Requirement 5.10) foi unificada com a Property 5 (faixa completa de renda), já que é um subconjunto do espaço de entradas inválidas coberto pela faixa.
- A indicação "Com diagnóstico"/"Sem diagnóstico" no histórico não recebeu propriedade própria: é uma leitura direta de um campo opcional já coberto pelo round-trip da Property 11.

## Error Handling

A aplicação usa um modelo de erro único e tipado (`ErroServicoIA`) para toda falha relacionada ao Gemini, permitindo que a UI mapeie cada tipo para uma mensagem fixa em português e um comportamento específico:

| Tipo | Origem | Comportamento na UI |
|---|---|---|
| `configuracao` | Chave_API ausente/vazia | Não dispara requisição; mostra instrução para criar `.env` a partir de `.env.example` (Requirement 12.10) |
| `conexao` | Falha de rede antes de resposta HTTP | Mensagem de erro de conexão + botão "Tentar novamente" |
| `limite-uso` | HTTP 429 | Mensagem de limite de uso excedido + botão "Tentar novamente" |
| `chave-invalida` | HTTP 400/401/403 | Mensagem de chave ou requisição inválida + botão "Tentar novamente" |
| `indisponibilidade` | HTTP 500–599 | Mensagem de indisponibilidade do serviço + botão "Tentar novamente" |
| `tempo-esgotado` | Sem resposta em 30s | Mensagem de tempo esgotado + botão "Tentar novamente" |
| `resposta-invalida` | Corpo 2xx malformado ou status desconhecido | Mensagem de resposta inválida + botão "Tentar novamente" |

Princípios gerais de tratamento de erro:

- **Nunca perder dados do usuário**: qualquer falha (validação, armazenamento, rede) preserva os valores já informados em tela e os dados já persistidos; nenhuma operação de erro remove uma `Simulacao`, rascunho ou histórico de chat existente.
- **Sem estado parcial**: `construirPromptDiagnostico`, `geminiResponseParser` e a criação de `Simulacao` seguem tudo-ou-nada — em caso de erro, nenhuma estrutura parcialmente preenchida é retornada ou persistida.
- **Cancelamento correto**: ao desmontar `Pagina_Resultado` durante uma requisição pendente, o `AbortController` é acionado; a resposta tardia (sucesso ou erro) é descartada via verificação de uma flag `cancelado`/comparação de `AbortSignal.aborted`, sem atualizar estado React após o desmonte e sem exibir componente de erro causado pelo próprio cancelamento (Requirement 12.6).
- **Erro de renderização**: um `ErrorBoundary` no layout raiz captura exceções não tratadas de renderização e exibe uma tela de erro em português com link para `/`, em vez de tela branca (Requirement 12.11).
- **Offline**: `useOnlineStatus` alimenta um aviso específico, removido em até 1s após o navegador voltar a ficar `online` (Requirement 12.12).

## Testing Strategy

A estratégia combina testes de propriedade (PBT) para a lógica pura de domínio e testes de exemplo/integração para comportamento de UI, roteamento, acessibilidade e integração com infraestrutura externa.

### Ferramentas

- **Vitest** como test runner (compatível com Vite, usado para testes unitários e de integração de componentes).
- **Testing Library (`@testing-library/react`)** para testes de exemplo de componentes e páginas.
- **fast-check** como biblioteca de testes baseados em propriedades para TypeScript, integrada ao Vitest ([fast-check.dev](https://fast-check.dev/)).

### Testes baseados em propriedades (fast-check)

- Cada uma das 30 propriedades da seção **Correctness Properties** é implementada como **um único teste de propriedade**, configurado para rodar no mínimo 100 iterações (`fc.assert(fc.property(...), { numRuns: 100 })`).
- Cada teste é identificado por um comentário no formato: `// Feature: planejai-educador-financeiro, Property {numero}: {enunciado resumido}`.
- Geradores (`fc.record`, `fc.float`, `fc.string`, `fc.array`, etc.) respeitam os limites de domínio definidos em `src/data/limites.ts`, evitando duplicar números mágicos entre teste e implementação.
- Funções-alvo das propriedades são todas puras (`currencyMask`, `validation`, `promptBuilder`, `geminiResponseParser`, `storageService` com `localStorage` em memória via `jsdom`, lógica de ordenação/truncamento do histórico, seleção de mensagens do chat, resolução de tema), permitindo execução rápida sem rede nem renderização.
- Chamadas reais ao Gemini **nunca** ocorrem durante PBT: `geminiService` é testado com `fetch` mockado controlando status HTTP e corpo de resposta.

### Testes de exemplo e integração

Cobrem os comportamentos classificados como `EXAMPLE`, `EDGE_CASE` ou `INTEGRATION` na análise de prework, entre eles:

- Roteamento: renderização de cada rota, navegação sem reload completo, rota "não encontrada", `/resultado/:id` com id vazio ou inexistente.
- Tema: aplicação do tema em até 100ms ao alternar, contraste mínimo 4.5:1 nos pares de cor fixos do design system.
- Formulário: fluxo completo de 3 etapas com valores de exemplo, foco no primeiro campo inválido, debounce de rascunho.
- Página de resultado: estados de carregamento (Skeletons), erro (um exemplo por tipo de `ErroServicoIA`), sucesso, "Gerar novamente", comportamento sob `StrictMode` (uma única chamada), cancelamento ao desmontar.
- Histórico: abrir, excluir com confirmação/cancelamento, lista vazia.
- Chat: envio, indicador de digitação, retry sem duplicar pergunta, scroll automático, aviso educativo fixo, limpeza de conversa com confirmação.
- Acessibilidade: `lang="pt-BR"`, navegação por teclado, indicador de foco visível, `aria-live` de status de carregamento e de erro.
- Build e lint: execução real de `npm run build` e `npm run lint` como verificação de CI, fora do runner de testes unitários.

### Balanceamento

Testes de exemplo ficam restritos a demonstrar comportamento específico, pontos de integração entre componentes e casos de borda já não cobertos pelos geradores das propriedades; a cobertura de amplitude de entradas é responsabilidade dos testes de propriedade, evitando duplicação de esforço entre as duas abordagens.
