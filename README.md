# RED CORPORATION 2.0 — NIGHT CITY DATABASE

Projeto web para gerenciamento de campanhas Cyberpunk RED, com visual corporativo cyberpunk.

## O que está incluído
- Dashboard e navegação entre 8 módulos.
- CRUD (criar, editar, excluir) para personagens, campanhas, biblioteca, arsenal, cyberware e veículos.
- Busca e filtros para arsenal e cyberware.
- Ferramenta de rolagem de dados e teste genérico.
- Login/cadastro com Supabase Auth.
- Persistência multiusuário na tabela `user_records`, protegida por Row Level Security.
- Modo local quando o Supabase não estiver configurado.

## Arquivos
- `index.html`: estrutura da aplicação.
- `style.css`: interface responsiva.
- `app.js`: navegação, módulos, autenticação e persistência.
- `supabase/schema.sql`: tabela e políticas RLS.

## Ativar o Supabase
O projeto foi preparado com as credenciais do projeto Supabase informado durante a construção. Para segurança, confirme em `app.js` se a Project URL e a publishable key correspondem ao seu projeto. A publishable/anon key pode ser usada no navegador; nunca coloque uma `service_role` key no frontend.

1. No Supabase, abra **SQL Editor**.
2. Crie uma query, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication > URL Configuration**, configure a URL do site depois de publicar no GitHub Pages.
4. Em **Authentication > Providers**, deixe Email habilitado.
5. Publique os arquivos no GitHub.

## Publicar pelo GitHub no navegador
1. Abra o repositório.
2. Clique em **Add file > Upload files**.
3. Extraia este ZIP no computador.
4. Arraste os arquivos e a pasta `supabase` para a área de upload.
5. Clique em **Commit changes**.
6. Abra **Settings > Pages**.
7. Em Build and deployment, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.

Aguarde o GitHub Pages publicar e abra a URL exibida nessa tela.

## Importante
- Os registros de cada usuário ficam separados pelo `user_id` no Supabase.
- O modo local salva somente no navegador e não sincroniza entre dispositivos.
- O banco começa vazio. Os campos permitem cadastrar seu próprio conteúdo. Este pacote não reproduz automaticamente listas extensas de conteúdo oficial de livros/jogos.
- A ferramenta de teste de perícia é genérica e configurável; confira a fórmula com as regras usadas na sua mesa.
- Para um site público, configure também a URL de redirecionamento do Supabase Auth para o endereço publicado.
