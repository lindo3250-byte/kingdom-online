# Kingdom Online

Prototipo de MMORPG 2D para navegador com servidor Node.js e WebSocket.

## Executar localmente

```bash
npm install
npm start
```

Abra http://localhost:3000 em duas abas para testar o multiplayer.

## Executar com Docker

```bash
docker build -t kingdom-online .
docker run --rm -p 3000:3000 kingdom-online
```
