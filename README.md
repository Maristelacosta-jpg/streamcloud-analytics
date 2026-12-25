# StreamCloud Analytics

Dashboard de streaming de dados em tempo real com Node.js e Server-Sent Events (SSE). Um simulador publica eventos de vendas, entregas, transações financeiras e monitoramento de servidores.

## Demonstração

A interface exibe indicadores dos últimos 60 segundos, gráfico de volume, tabela de eventos e filtros por módulo. O usuário pode pausar e retomar a conexão.

## Tecnologias

- Node.js com módulos nativos
- Server-Sent Events para comunicação do servidor com o navegador
- HTML, CSS, JavaScript e SVG
- Docker para empacotamento

## Executar localmente

Requisitos: Node.js 20 ou superior.

Para uma prévia visual sem servidor, abra `public/index.html` diretamente. Essa opção gera eventos no navegador e exibe o status **Simulação local**.

Para testar o streaming SSE do servidor, execute na pasta do projeto.

```bash
npm start
```

Abra http://localhost:3000. O servidor começa a gerar um evento simulado a cada 800 ms. Não há dependências externas para instalar.

Para executar os testes:

```bash
npm test
```

## Executar com Docker

```bash
docker build -t streamcloud-analytics .
docker run --rm -p 3000:3000 streamcloud-analytics
```

Abra http://localhost:3000.

## Publicar na nuvem

Use um serviço de hospedagem de contêineres compatível com conexões HTTP de longa duração. Construa a imagem com o Dockerfile, configure a porta indicada pela variável `PORT` e habilite o encaminhamento de SSE sem buffering. O endpoint `/health` pode ser usado para verificação de saúde. Confira preços e limites do provedor antes de ativar recursos.

GitHub Pages hospeda arquivos estáticos e não executa este servidor Node.js. Para uma demonstração pública, publique o contêiner em um serviço que execute o backend.

## Arquitetura

```text
Simulador → Servidor Node.js → SSE /events → Dashboard
                   ↓
          Histórico em memória
```

O servidor mantém até 600 eventos em memória e envia um histórico inicial a cada conexão. Os dados são fictícios e desaparecem quando o processo reinicia. A demonstração usa uma única instância, sem autenticação ou banco de dados. Uma implantação de produção exigiria controles de acesso, observabilidade e uma camada de eventos compartilhada para múltiplas instâncias.

## Estrutura

```text
streamcloud-analytics/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── test/
│   └── events.test.js
├── events.js
├── server.js
├── package.json
└── Dockerfile
```
