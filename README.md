# NowPlace — atividade SA02

Projeto front-end atualizado para consumir a API NowPlace.

## Arquivos
- `index.html`: estrutura da aplicação.
- `style.css`: estilos.
- `script.js`: câmera, localização e requisições HTTP.

## Como executar
1. Abra a pasta no Visual Studio Code.
2. Inicie o Live Server pelo arquivo `index.html`.
3. Permita o acesso à câmera e à localização quando o navegador solicitar.
4. Informe seu nome, capture as fotos e publique um Now.
5. Depois da publicação, use a aba **Explorar** para buscar publicações próximas.

## Requisições implementadas
- `GET https://nowplace.onrender.com/` — verifica se a API está ativa.
- `POST https://nowplace.onrender.com/api/posts` — cria uma publicação.
- `GET https://nowplace.onrender.com/api/posts/status/:usuario` — verifica a liberação do usuário.
- `GET https://nowplace.onrender.com/api/posts?usuario=...&lat=...&lng=...&raioKm=...` — lista publicações próximas.

Observação: pela regra da API, o usuário precisa ter publicado um Now nas últimas 24 horas para visualizar o feed. A primeira requisição pode demorar enquanto o servidor Render inicia.
