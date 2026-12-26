# Vincavo

Gestão técnica integrada para oficinas, manutenção e equipes em campo. Interface responsiva em português, PWA e aplicativo Windows x64.

## Arquitetura

- Netlify hospeda a interface e a função de proxy em `netlify/functions/api.mjs`.
- Cloudflare Workers executa a API e utiliza D1 para persistência. O banco de apresentação usa um binding separado do banco de produção.
- A API exige o segredo compartilhado `PROXY_SECRET`. Configure o mesmo valor em `VINCAVO_PROXY_SECRET` nas variáveis de ambiente da Netlify. Nunca versione o segredo.
- O Worker usa os bindings `DB`, `DEMO_DB` e `SHOWCASE=true`. Migrações ficam em `migrations`.
- Sessões HTTP protegidas, permissões por perfil, isolamento por empresa, histórico e validação no servidor.

## Desenvolvimento

Requer Node.js 24. Execute `npm test` para testar a API e `npm run dev` para abrir a prévia local. A prévia local usa SQLite e dados fictícios. A pasta `.data` é ignorada pelo Git.

Execute `npm run build:worker` para gerar o módulo do Worker e `npm run build:netlify` para gerar os arquivos estáticos de produção. A configuração da Netlify está em `netlify.toml`.

## Windows

O fluxo manual **Vincavo Windows** no GitHub Actions compila a interface local e cria o instalador x64. A versão publicada é disponibilizada em Releases. A primeira autenticação exige conexão. No painel, prepare os dados offline e sincronize a fila ao retornar à rede. Use um dispositivo confiável. Dados locais do WebView são associados ao perfil do Windows. A sessão é protegida pelo DPAPI do usuário. O instalador não possui assinatura Authenticode.

## PWA e Android

O PWA contém manifesto, ícones e service worker. O projeto Android está em `native/android` e requer SDK Android e assinatura própria para distribuição. A instalação PWA depende do suporte do navegador.

## Operação

Os perfis de apresentação possuem credenciais compartilhadas e usam exclusivamente o banco de apresentação. Não insira dados reais nesse ambiente. Pagamentos, WhatsApp e telemetria de demonstração são simulados. A geografia apresenta coordenadas, sem roteamento de trânsito.

## Créditos

Desenvolvido por LMX Soluções Digitais/Segundo Almeida.
