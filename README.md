# Otimização em Compiladores C

Este repositório contém a apresentação em **Astro** sobre otimização em compiladores C, localizada em [`apresentations/`](./apresentations).

## Pré-requisitos

- **Node.js** e **npm**
- **GCC** disponível no `PATH` (opcional para navegar pelos slides; necessário para executar as demos ao vivo com compilação real via API local)

## Como rodar localmente

1. Acesse a pasta da apresentação:
   ```bash
   cd apresentations
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   Abra **http://localhost:4321** no navegador.

### Modo de produção (build + preview)

```bash
cd apresentations
npm run build
npm run preview
```

## Mais detalhes

Consulte [`apresentations/README.md`](./apresentations/README.md) para instruções de navegação nos slides, detalhes das demos ao vivo e estrutura do projeto.
