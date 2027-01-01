/* Copia do sw.js da raiz dentro de assets/, para o arquivo entrar no
   pacote do artefato (a casca do Muse so serve index.html e assets/).
   Quem registra continua sendo o sw.js da raiz, ao lado da pagina,
   porque o alcance de um service worker e a pasta onde ele mora:
   registrado daqui, ele nao controlaria a pagina. Codigo identico ao
   da raiz; ao mexer em um, mexer no outro. */
/* Offline do aplicativo (item 6, 27/12/2026).
   Estrategia: rede primeiro, copia guardada como reserva.
   - Com internet, a pagina sempre vem nova da rede e a copia
     guardada e atualizada na mesma visita. Versao velha nao
     fica presa: nao existe caminho que sirva a copia guardada
     tendo rede.
   - Sem internet, abre a ultima copia guardada da pagina, que
     traz o indice das 1.029 questoes reais e das 420 produzidas; o arquivo de cada prova
     ja aberta fica guardado do mesmo jeito, pelo uso.
   - So pedidos do mesmo endereco entram aqui. Conta, nuvem e
     Firebase sao de outro endereco e passam direto, sem cache
     e sem interceptacao.
   - O progresso da pessoa fica guardado no aparelho, fora
     deste cache: atualizar o aplicativo nao apaga progresso.
   Ao publicar versao nova, trocar o numero da versao abaixo
   limpa as copias antigas na ativacao.
   Este arquivo e o par do sw.js publicado no trilha-teste; a
   unica diferenca e a lista de guardar, que aqui aponta para
   os icones PNG que ja moram em assets/ no esboco. */
var VERSAO = "trilha-0.1-v33";
var COPIA = VERSAO + "-copia";
var GUARDAR = ["./", "./manifest.webmanifest", "./assets/manifest.webmanifest",
  "./assets/icone-kitsu-192.png", "./assets/icone-kitsu-512.png",
  "./assets/icone-kitsu-maskable-512.png", "./assets/apple-touch-icon-kitsu.png",
  "./assets/icone-nav-inicio.png.b64", "./assets/icone-nav-revisao.png.b64",
  "./assets/icone-nav-edital.png.b64", "./assets/icone-questoes-principal.png.b64",
  "./apple-touch-icon-kitsu.png", "./icon-kitsu-192.png", "./icon-kitsu-512.png",
  "./assets/dados/prova-2003.json","./assets/dados/prova-2008.json",
  "./assets/dados/prova-2015-2016.json","./assets/dados/prova-2022-guarulhos.json",
  "./assets/dados/prova-2022-nacional.json","./assets/dados/prova-cf-2023.json",
  "./assets/dados/prova-cf-2024.json","./assets/dados/prova-cf-2025.json",
  "./assets/dados/prova-cf-2026.json","./assets/dados/produzidas.json"];

self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(COPIA).then(function (cache) {
      return Promise.all(GUARDAR.map(function (url) {
        return fetch(url, { cache: "reload" }).then(function (resposta) {
          if (resposta.ok) return cache.put(url, resposta);
        }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (nome) {
        if (nome !== COPIA) return caches.delete(nome);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (evento) {
  var pedido = evento.request;
  if (pedido.method !== "GET") return;
  var url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  evento.respondWith(
    fetch(pedido).then(function (resposta) {
      if (resposta.ok) {
        var copia = resposta.clone();
        var chave = pedido.mode === "navigate" ? "./" : pedido;
        caches.open(COPIA).then(function (cache) {
          cache.put(chave, copia);
        }).catch(function () {});
      }
      return resposta;
    }).catch(function () {
      return caches.open(COPIA).then(function (cache) {
        return cache.match(pedido.mode === "navigate" ? "./" : pedido,
          { ignoreSearch: true });
      }).then(function (guardada) {
        if (guardada) return guardada;
        return new Response(
          "Sem internet e ainda sem copia guardada neste aparelho. " +
          "Abra o aplicativo uma vez com internet para guardar a copia.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      });
    })
  );
});
